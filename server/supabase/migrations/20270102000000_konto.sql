-- Courtplan: the entries of an account, its subscription, and the only ways to reach them.
-- No table can be read or written directly by the app. It calls three functions (sync_pull, sync_push, konto_stand), and each
-- of them works on auth.uid() alone, so an account never sees another one. abo_setzen is for the server's own functions.

create table public.konto(
  user_id uuid primary key references auth.users(id) on delete cascade,
  stand bigint not null default 0,             -- counts every change of this account; each entry carries its number (rev)
  angelegt timestamptz not null default now()
);

create table public.eintrag(
  user_id uuid not null references auth.users(id) on delete cascade,
  col text not null check (col in ('items','plans','videos','systems','prefs')),
  id text not null check (char_length(id) between 1 and 120),
  rev bigint not null,
  at bigint not null,                          -- when it was changed, by the clock of the device (ms)
  del boolean not null default false,          -- deleted: the content is gone, the mark stays so other devices learn of it
  data jsonb,
  primary key (user_id, col, id),
  check (del = (data is null))
);
create unique index eintrag_rev on public.eintrag(user_id, rev);

create table public.abo(
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null check (plan in ('monat','jahr')),
  status text not null check (status in ('aktiv','gekuendigt','zahlung_offen','pausiert','abgelaufen')),
  bis timestamptz not null,
  probe boolean not null default false,
  kauf_hash text not null unique,              -- sha-256 of Google's purchase token: one purchase, one account
  geaendert timestamptz not null default now()
);

-- kept after an account is deleted, without any link to the person
create table public.kaufbeleg(
  bestellnr text primary key,
  plan text not null,
  am timestamptz not null default now(),
  user_id uuid references auth.users(id) on delete set null
);

alter table public.konto enable row level security;
alter table public.eintrag enable row level security;
alter table public.abo enable row level security;
alter table public.kaufbeleg enable row level security;
revoke all on public.konto, public.eintrag, public.abo, public.kaufbeleg from anon, authenticated;

create function public.abo_aktiv(wer uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.abo a where a.user_id = wer and a.bis > now()
    and a.status in ('aktiv','gekuendigt','zahlung_offen'))
$$;

-- everything that changed after „seit“. Works without a subscription too: what is there stays readable.
create function public.sync_pull(seit bigint, anzahl int default 200) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare wer uuid := auth.uid(); n int := least(greatest(coalesce(anzahl,200),1),500); liste jsonb; letzte bigint; kopf bigint;
begin
  if wer is null then raise exception 'anmelden' using errcode = '28000'; end if;
  select coalesce(max(k.stand),0) into kopf from public.konto k where k.user_id = wer;
  select coalesce(jsonb_agg(jsonb_build_object('col',e.col,'id',e.id,'rev',e.rev,'at',e.at,'del',e.del,'data',e.data) order by e.rev),'[]'::jsonb), max(e.rev)
    into liste, letzte
    from (select * from public.eintrag x where x.user_id = wer and x.rev > greatest(coalesce(seit,0),0) order by x.rev limit n) e;
  return jsonb_build_object('eintraege',liste,'stand',coalesce(letzte,greatest(coalesce(seit,0),0)),'mehr',coalesce(letzte,kopf) < kopf);
end $$;

-- changes of a device. „rev“ is the number the device knew: if the entry has moved on since, nothing is written and the
-- device gets the newer one back to sort it out. Deleting works without a subscription.
create function public.sync_push(aenderungen jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare wer uuid := auth.uid(); a jsonb; alt public.eintrag; da boolean; nr bigint; weg boolean; darf boolean; anz int; erg jsonb := '[]'::jsonb; t bigint; antwort jsonb;
begin
  if wer is null then raise exception 'anmelden' using errcode = '28000'; end if;
  if jsonb_typeof(aenderungen) is distinct from 'array' or jsonb_array_length(aenderungen) > 100 then raise exception 'ungueltig' using errcode = '22023'; end if;
  insert into public.konto(user_id) values (wer) on conflict do nothing;
  select k.stand into nr from public.konto k where k.user_id = wer for update;   -- one device after the other
  darf := public.abo_aktiv(wer);
  select count(*) into anz from public.eintrag e where e.user_id = wer and not e.del;
  for a in select * from jsonb_array_elements(aenderungen) loop
    antwort := jsonb_build_object('col',a->'col','id',a->'id');
    weg := coalesce((a->>'del')::boolean,false);
    if coalesce(a->>'col','') not in ('items','plans','videos','systems','prefs') or char_length(coalesce(a->>'id','')) not between 1 and 120
       or (not weg and jsonb_typeof(a->'data') is distinct from 'object') then
      erg := erg || (antwort || '{"fehler":"ungueltig"}'); continue;
    end if;
    select * into alt from public.eintrag e where e.user_id = wer and e.col = a->>'col' and e.id = a->>'id';
    da := found;
    -- the same change again (the answer got lost on the way): already done
    if da and alt.del = weg and alt.data is not distinct from (case when weg then null else a->'data' end) then
      erg := erg || (antwort || jsonb_build_object('rev',alt.rev)); continue;
    end if;
    if not da and weg then erg := erg || (antwort || '{"rev":0}'); continue; end if;
    if not weg and not darf then erg := erg || (antwort || '{"fehler":"abo"}'); continue; end if;
    if da and alt.rev <> coalesce((a->>'rev')::bigint,0) then
      erg := erg || (antwort || jsonb_build_object('konflikt',jsonb_build_object('col',alt.col,'id',alt.id,'rev',alt.rev,'at',alt.at,'del',alt.del,'data',alt.data))); continue;
    end if;
    if not weg and octet_length((a->'data')::text) > 1000000 then erg := erg || (antwort || '{"fehler":"gross"}'); continue; end if;
    if not weg and (not da or alt.del) then
      if anz >= 5000 then erg := erg || (antwort || '{"fehler":"voll"}'); continue; end if;
      anz := anz + 1;
    elsif weg and not alt.del then anz := anz - 1; end if;
    nr := nr + 1;
    t := least(greatest(coalesce((a->>'at')::bigint,0),0),(extract(epoch from now())*1000)::bigint + 300000);
    insert into public.eintrag(user_id,col,id,rev,at,del,data) values (wer,a->>'col',a->>'id',nr,t,weg,case when weg then null else a->'data' end)
      on conflict (user_id,col,id) do update set rev = excluded.rev, at = excluded.at, del = excluded.del, data = excluded.data;
    erg := erg || (antwort || jsonb_build_object('rev',nr));
  end loop;
  update public.konto set stand = nr where user_id = wer;
  return jsonb_build_object('ergebnis',erg,'stand',nr);
end $$;

create function public.konto_stand() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare wer uuid := auth.uid();
begin
  if wer is null then raise exception 'anmelden' using errcode = '28000'; end if;
  return jsonb_build_object('zeit',(extract(epoch from now())*1000)::bigint,
    'eintraege',(select count(*) from public.eintrag e where e.user_id = wer and not e.del and e.col <> 'prefs'),
    'abo',(select jsonb_build_object('aktiv',public.abo_aktiv(wer),'plan',a.plan,'status',a.status,'bis',(extract(epoch from a.bis)*1000)::bigint,'probe',a.probe) from public.abo a where a.user_id = wer));
end $$;

-- what Google says about a purchase. „wer“ null: a message from Google, the purchase has to be known already. A late message
-- about an old purchase (after a change from month to year) finds no row and changes nothing.
create function public.abo_setzen(wer uuid, p_plan text, p_status text, p_bis timestamptz, p_probe boolean, p_hash text, p_bestellnr text) returns text
language plpgsql security definer set search_path = '' as $$
declare besitzer uuid;
begin
  select a.user_id into besitzer from public.abo a where a.kauf_hash = p_hash;
  if wer is null and besitzer is null then return 'unbekannt'; end if;
  if wer is not null and besitzer is not null and besitzer <> wer then return 'vergeben'; end if;
  wer := coalesce(wer,besitzer);
  insert into public.abo(user_id,plan,status,bis,probe,kauf_hash) values (wer,p_plan,p_status,p_bis,p_probe,p_hash)
    on conflict (user_id) do update set plan = excluded.plan, status = excluded.status, bis = excluded.bis, probe = excluded.probe, kauf_hash = excluded.kauf_hash, geaendert = now()
    -- an ended purchase does not take the place of a running one
    where public.abo.kauf_hash = excluded.kauf_hash or excluded.bis >= public.abo.bis;
  if p_bestellnr is not null then insert into public.kaufbeleg(bestellnr,plan,user_id) values (p_bestellnr,p_plan,wer) on conflict do nothing; end if;
  return 'ok';
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.sync_pull(bigint,int), public.sync_push(jsonb), public.konto_stand() to authenticated;
grant execute on function public.abo_setzen(uuid,text,text,timestamptz,boolean,text,text) to service_role;
