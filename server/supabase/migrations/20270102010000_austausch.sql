-- Courtplan: the exchange, where coaches share drills with each other. Reading needs an account, sharing a running
-- subscription. The first drill of a coach is looked at before others see it; after that new ones are visible at once. Three
-- reports hide a drill until it has been looked at. Only drawings and words: never a video, a picture or an e-mail address.

alter table public.konto add column name text, add column regeln timestamptz, add column vertraut boolean not null default false, add column austausch_gesperrt boolean not null default false;

create table public.drill(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quelle text not null check (char_length(quelle) between 1 and 120),   -- the entry it was made from: sharing again updates it
  stand text not null default 'neu' check (stand in ('neu','offen','gesperrt')),
  daten jsonb not null,
  suche text not null,
  geholt int not null default 0,
  am timestamptz not null default now(),
  geaendert timestamptz not null default now(),
  unique (user_id, quelle)
);
create index drill_offen on public.drill(am desc) where stand = 'offen';
create table public.drill_meldung(
  drill uuid not null references public.drill(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  grund text not null, text text not null default '', erledigt boolean not null default false, am timestamptz not null default now(),
  primary key (drill, user_id)
);
create table public.drill_ausgeblendet(
  user_id uuid not null references auth.users(id) on delete cascade,
  autor uuid not null references auth.users(id) on delete cascade,
  primary key (user_id, autor)
);
alter table public.drill enable row level security;
alter table public.drill_meldung enable row level security;
alter table public.drill_ausgeblendet enable row level security;
revoke all on public.drill, public.drill_meldung, public.drill_ausgeblendet from anon, authenticated;

-- small letters, ä as ae, hyphens as blanks: „Wuerfe“ finds „Würfe“, „pick and roll“ finds „Pick & Roll“
create function public.such_text(t text) returns text language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(replace(replace(replace(replace(replace(replace(lower(coalesce(t,'')),'ä','ae'),'ö','oe'),'ü','ue'),'ß','ss'),'&',' '),' and ',' '),'[^a-z0-9]+',' ','g'))
$$;
create function public.drill_karte(d public.drill, wer uuid, ganz boolean) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id',d.id,'name',(select k.name from public.konto k where k.user_id = d.user_id),'mein',d.user_id = wer,'geholt',d.geholt,'am',(extract(epoch from d.am)*1000)::bigint,
    'daten',case when ganz then d.daten else (d.daten - 'desc' - 'points' - 'diagram') || jsonb_build_object('diagram',jsonb_build_object('court',d.daten->'diagram'->'court','frames',jsonb_build_array(d.daten->'diagram'->'frames'->0))) end)
    || case when d.user_id = wer then jsonb_build_object('stand',d.stand,'quelle',d.quelle) else '{}'::jsonb end
$$;

-- p: {suche, art, kat, stufen: [], sort: 'neu'|'beliebt', ab, anzahl}
create function public.austausch_liste(p jsonb) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare wer uuid := auth.uid(); n int := least(greatest(coalesce((p->>'anzahl')::int,24),1),50); von int := greatest(coalesce((p->>'ab')::int,0),0); worte text[]; liste jsonb; anz int;
begin
  if wer is null then raise exception 'anmelden' using errcode = '28000'; end if;
  worte := array_remove(string_to_array(public.such_text(left(p->>'suche',200)),' '),'');
  select coalesce(jsonb_agg(x.k order by x.nr),'[]'::jsonb), count(*) into liste, anz from (
    select public.drill_karte(d,wer,false) k, row_number() over (order by case when p->>'sort' = 'beliebt' then d.geholt else 0 end desc, d.am desc, d.id) nr
    from public.drill d where d.stand = 'offen'
      and (coalesce(p->>'art','') = '' or d.daten->>'kind' = p->>'art') and (coalesce(p->>'kat','') = '' or d.daten->>'cat' = p->>'kat') and (jsonb_typeof(p->'stufen') is distinct from 'array' or p->'stufen' ? coalesce(d.daten->>'level',''))
      and not exists (select 1 from public.drill_ausgeblendet a where a.user_id = wer and a.autor = d.user_id)
      and not exists (select 1 from unnest(worte) w where position(w in d.suche) = 0)
    order by nr offset von limit n + 1) x;
  return jsonb_build_object('drills',case when anz > n then liste - n else liste end,'mehr',anz > n);
end $$;

create function public.austausch_holen(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare wer uuid := auth.uid(); d public.drill;
begin
  if wer is null then raise exception 'anmelden' using errcode = '28000'; end if;
  select * into d from public.drill x where x.id::text = p->>'id' and (x.stand = 'offen' or x.user_id = wer);
  if not found then return '{"fehler":"weg"}'; end if;
  -- „nehmen“: taken into the own library, not only looked at
  if (p->>'nehmen')::boolean and d.user_id <> wer then update public.drill set geholt = geholt + 1 where id = d.id returning * into d; end if;
  return jsonb_build_object('drill',public.drill_karte(d,wer,true));
end $$;

-- p: {quelle, name, regeln: true, daten}
create function public.austausch_teilen(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare wer uuid := auth.uid(); k public.konto; d public.drill; x jsonb := p->'daten'; rein jsonb; nm text := btrim(regexp_replace(coalesce(p->>'name',''),'\s+',' ','g')); st text;
begin
  if wer is null then raise exception 'anmelden' using errcode = '28000'; end if;
  if not public.abo_aktiv(wer) then return '{"fehler":"abo"}'; end if;
  insert into public.konto(user_id) values (wer) on conflict do nothing;
  select * into k from public.konto q where q.user_id = wer for update;
  if k.austausch_gesperrt then return '{"fehler":"gesperrt"}'; end if;
  if (p->>'regeln')::boolean is not true and k.regeln is null then return '{"fehler":"regeln"}'; end if;
  if char_length(nm) not between 2 and 40 or nm ~* '@|https?:|www\.|[0-9]{5}' then return '{"fehler":"name"}'; end if;
  if jsonb_typeof(x) is distinct from 'object' or char_length(coalesce(p->>'quelle','')) not between 1 and 120 or btrim(coalesce(x->>'title','')) = '' or coalesce(x->>'kind','') not in ('drill','play','action')
    or jsonb_typeof(x->'diagram'->'frames') is distinct from 'array' then return '{"fehler":"ungueltig"}'; end if;
  if jsonb_array_length(x->'diagram'->'frames') = 0 then return '{"fehler":"ungueltig"}'; end if;
  -- only what belongs to a drill: nothing else of the entry goes along
  rein := jsonb_build_object('kind',x->>'kind','title',left(btrim(x->>'title'),120),'cat',left(coalesce(x->>'cat',''),80),'level',left(coalesce(x->>'level',''),40),'players',left(coalesce(x->>'players',''),40),
    'minutes',case when jsonb_typeof(x->'minutes') = 'number' then x->'minutes' else '10'::jsonb end,'desc',left(coalesce(x->>'desc',''),4000),'points',case when jsonb_typeof(x->'points') = 'array' then x->'points' else '[]'::jsonb end,'diagram',x->'diagram');
  if octet_length(rein::text) > 120000 then return '{"fehler":"gross"}'; end if;
  select * into d from public.drill q where q.user_id = wer and q.quelle = p->>'quelle';
  if found and d.stand = 'gesperrt' then return '{"fehler":"gesperrt"}'; end if;
  if d.id is null and ((select count(*) from public.drill q where q.user_id = wer and q.am > now() - interval '1 day') >= 20 or (select count(*) from public.drill q where q.user_id = wer) >= 500) then return '{"fehler":"viele"}'; end if;
  update public.konto set name = nm, regeln = coalesce(regeln,now()) where user_id = wer;
  st := case when k.vertraut and (d.id is null or d.stand = 'offen') then 'offen' else 'neu' end;
  insert into public.drill(user_id,quelle,stand,daten,suche) values (wer,p->>'quelle',st,rein,public.such_text(concat_ws(' ',rein->>'title',rein->>'cat',rein->>'desc',nm)))
    on conflict (user_id,quelle) do update set stand = excluded.stand, daten = excluded.daten, suche = excluded.suche, geaendert = now() returning * into d;
  return jsonb_build_object('id',d.id,'stand',d.stand);
end $$;

create function public.austausch_meine(p jsonb) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare wer uuid := auth.uid();
begin
  if wer is null then raise exception 'anmelden' using errcode = '28000'; end if;
  return jsonb_build_object('name',(select k.name from public.konto k where k.user_id = wer),'regeln',(select k.regeln is not null from public.konto k where k.user_id = wer),
    'drills',(select coalesce(jsonb_agg(public.drill_karte(d,wer,false) order by d.am desc, d.id),'[]'::jsonb) from public.drill d where d.user_id = wer));
end $$;

-- taking back works without a subscription. A blocked one keeps its mark, without content, so it cannot simply come again.
create function public.austausch_weg(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare wer uuid := auth.uid();
begin
  if wer is null then raise exception 'anmelden' using errcode = '28000'; end if;
  delete from public.drill d where d.user_id = wer and d.id::text = p->>'id' and d.stand <> 'gesperrt';
  update public.drill d set daten = '{}', suche = '' where d.user_id = wer and d.id::text = p->>'id';
  return '{"ok":true}';
end $$;

create function public.austausch_melden(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare wer uuid := auth.uid(); d public.drill;
begin
  if wer is null then raise exception 'anmelden' using errcode = '28000'; end if;
  if coalesce(p->>'grund','') not in ('kopiert','person','unpassend','falsch','anderes') then return '{"fehler":"ungueltig"}'; end if;
  select * into d from public.drill x where x.id::text = p->>'id' and x.user_id <> wer for update;
  if not found then return '{"fehler":"weg"}'; end if;
  insert into public.drill_meldung(drill,user_id,grund,text) values (d.id,wer,p->>'grund',left(coalesce(p->>'text',''),1000)) on conflict do nothing;
  if d.stand = 'offen' and (select count(*) from public.drill_meldung m where m.drill = d.id and not m.erledigt) >= 3 then update public.drill set stand = 'neu' where id = d.id; end if;
  return '{"ok":true}';
end $$;

-- p: {id}: nothing more from the coach of this drill; {id, zurueck: true}: this one again; {alle: true}: show everybody again
create function public.austausch_ausblenden(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare wer uuid := auth.uid(); a uuid;
begin
  if wer is null then raise exception 'anmelden' using errcode = '28000'; end if;
  if (p->>'alle')::boolean then delete from public.drill_ausgeblendet where user_id = wer; return '{"ok":true}'; end if;
  select d.user_id into a from public.drill d where d.id::text = p->>'id' and d.user_id <> wer;
  if a is null then return '{"fehler":"weg"}'; end if;
  if (p->>'zurueck')::boolean then delete from public.drill_ausgeblendet where user_id = wer and autor = a; return '{"ok":true}'; end if;
  insert into public.drill_ausgeblendet values (wer,a) on conflict do nothing;
  return '{"ok":true}';
end $$;

-- for the operator alone (Supabase, SQL editor): what waits, and the decision
create function public.austausch_wartet() returns table(id uuid, titel text, name text, meldungen bigint, gruende text, text text, am timestamptz)
language sql stable security definer set search_path = '' as $$
  select d.id, d.daten->>'title', k.name, count(m.drill), string_agg(m.grund || case when m.text <> '' then ': '||m.text else '' end,' / '), concat_ws(' ',d.daten->>'desc',d.daten->>'points'), d.am
  from public.drill d left join public.konto k on k.user_id = d.user_id left join public.drill_meldung m on m.drill = d.id and not m.erledigt
  where d.stand = 'neu' or m.drill is not null group by d.id, k.name order by count(m.drill) desc, d.am
$$;
create function public.austausch_entscheiden(welcher uuid, frei boolean, autor_sperren boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
declare wer uuid;
begin
  update public.drill set stand = case when frei then 'offen' else 'gesperrt' end where id = welcher returning user_id into wer;
  if wer is null then return 'unbekannt'; end if;
  update public.drill_meldung set erledigt = true where drill = welcher;
  if frei then update public.konto set vertraut = true where user_id = wer; else update public.konto set vertraut = false where user_id = wer; end if;
  if autor_sperren then update public.konto set austausch_gesperrt = true where user_id = wer; update public.drill set stand = 'gesperrt' where user_id = wer; end if;
  return 'ok';
end $$;

revoke execute on function public.such_text(text), public.drill_karte(public.drill,uuid,boolean), public.austausch_liste(jsonb), public.austausch_holen(jsonb), public.austausch_teilen(jsonb), public.austausch_meine(jsonb),
  public.austausch_weg(jsonb), public.austausch_melden(jsonb), public.austausch_ausblenden(jsonb), public.austausch_wartet(), public.austausch_entscheiden(uuid,boolean,boolean) from public, anon, authenticated;
grant execute on function public.austausch_liste(jsonb), public.austausch_holen(jsonb), public.austausch_teilen(jsonb), public.austausch_meine(jsonb), public.austausch_weg(jsonb), public.austausch_melden(jsonb), public.austausch_ausblenden(jsonb) to authenticated;
grant execute on function public.austausch_wartet(), public.austausch_entscheiden(uuid,boolean,boolean) to service_role;
