# Der Server für Konto, Abo und Abgleich

Die App im Internet benutzt ihn nicht. Erst wenn sie mit `KONTO_DATEI` gebaut wird, entsteht daneben `dist-konto/` mit Konto.

## Ausprobieren ohne echten Server

```bash
KONTO_DATEI=server/uebung.json sh build.sh
```

```bash
node server/uebung.js
```

Der Übungsserver schreibt den Anmeldecode in dieses Fenster statt eine E-Mail zu schicken. Beim Beenden ist alles weg.

## Den echten Server einrichten

Das geht in dieser Reihenfolge. Bei jedem Schritt kann Claude helfen, nur die geheimen Schlüssel gibst du selbst ein.

1. Bei supabase.com ein Projekt anlegen, Region **Frankfurt (eu-central-1)**. Den Vertrag zur Auftragsverarbeitung dort abschließen.
2. Mail: Unter Authentication einen eigenen Mailversand (SMTP) eintragen. Der eingebaute ist nur zum Testen gedacht.
3. Datenbank und Funktionen übertragen, aus dem Ordner `server/` heraus:

```bash
npx supabase link
```

```bash
npx supabase db push
```

```bash
npx supabase config push
```

```bash
npx supabase functions deploy
```

4. `server/.env.beispiel` nach `server/.env` kopieren und ausfüllen (Erklärung unten), dann:

```bash
npx supabase secrets set --env-file .env
```

5. `server/echt.beispiel.json` nach `server/echt.json` kopieren, Adresse und **öffentlichen** Schlüssel eintragen. Den geheimen lehnt der Bau ab.
6. Im Projekt nachsehen, wie lange Protokolle und Sicherungen bleiben. Die Datenschutzerklärung verspricht höchstens 30 Tage.

`server/.env` und `server/echt.json` landen nie im Repository.

## Das Abo bei Google Play

1. In der Play Console zwei Abos anlegen, jedes mit zwei Basis-Abos `jahr` und `monat` und automatischer Verlängerung:

   | Kennung | Name | `jahr` | `monat` |
   |---|---|---|---|
   | `courtplan_plus` | Auf allen Geräten | 119,99 € | 11,99 € |
   | `courtplan_lokal` | Nur auf diesem Gerät | 59,99 € | 5,99 € |

2. Legst du `courtplan_lokal` nicht an, zeigt die App die Auswahl nicht und verkauft nur das andere.
3. Bei beiden Jahres-Abos ein Angebot `probe14`: 14 Tage kostenlos, nur für neue Abonnenten.
4. In der Google Cloud ein Dienstkonto anlegen, die Android Publisher API einschalten und das Konto in der Play Console zulassen (Bestellungen und Abos ansehen und verwalten). Seine JSON-Datei kommt in einer Zeile nach `GOOGLE_DIENSTKONTO`.
5. Ein Pub/Sub-Thema anlegen und in der Play Console für Echtzeit-Meldungen eintragen. Dazu ein Push-Abo mit Anmeldung an die Adresse `https://DEIN-PROJEKT.supabase.co/functions/v1/abo-google`. Diese Adresse ist `GOOGLE_MELDUNG_FUER`, die E-Mail-Adresse des Absenderkontos ist `GOOGLE_MELDUNG_VON`.
6. `ERLAUBTE_HERKUNFT`: die Adresse, unter der die Löschseite im Internet steht, ohne Pfad.

Das Abo „Nur auf diesem Gerät“ läuft ohne Server: Die App fragt Google Play auf dem Handy und bestätigt den Kauf selbst. Ohne Internet gilt die letzte Antwort 30 Tage. Meldungen von Google dazu beachtet der Server nicht. Wie die Grenze von 10 Einträgen prüft das nur die App, wer sie umbaut, kann es umgehen.

## Was wo liegt

| Datei | Aufgabe |
|---|---|
| `supabase/migrations/` | Tabellen und Regeln. Die App erreicht sie nur über Funktionen: drei für das eigene Konto, sieben für den Austausch (`austausch_…`) |
| `supabase/functions/` | Kauf prüfen, Meldungen von Google, Konto löschen |
| `supabase/templates/` | die E-Mail mit dem Code |
| `uebung.js`, `kern.js` | der Übungsserver |
| `../src/k1.js` | Konto und Abo in der App. Wer den Anbieter wechselt, ändert nur die Adressen und Antworten hier und die beiden `sync_…`-Aufrufe in `k2.js` |
| `../src/k2.js` | der Abgleich |
| `../src/k4.js` | der Austausch in der App |
| `../recht/` | Datenschutz, Impressum, Bedingungen, Löschseite |

## Der Austausch

Trainer können gezeichnete Übungen teilen und fremde übernehmen. Lesen geht mit Konto, Hochladen nur mit laufendem Abo. Videos, Bilder und E-Mail-Adressen gehen nie mit.

- Die erste Übung eines Trainers ist erst sichtbar, wenn du sie freigegeben hast. Danach sind seine neuen sofort sichtbar.
- Nach drei Meldungen verschwindet eine Übung, bis du sie angesehen hast.

Was wartet, zeigt im SQL-Editor von Supabase:

```sql
select * from public.austausch_wartet();
```

Freigeben (`true`) oder sperren (`false`), mit der Kennung aus der Liste:

```sql
select public.austausch_entscheiden('KENNUNG', true);
```

Übung sperren und den Trainer vom Austausch ausschließen:

```sql
select public.austausch_entscheiden('KENNUNG', false, true);
```

Die Regeln für geteilte Inhalte stehen in `recht/vorlagen/nutzungsbedingungen.html`. Lass sie vor dem Start prüfen.

## Prüfen

```bash
node server/test/regeln-test.js
```

```bash
node server/test/google-test.mjs
```

```bash
node tests/konto-test.js
```

```bash
node tests/austausch-test.js
```

```bash
node tests/austausch-seiten-test.js
```

```bash
node tests/nutzerfehler-test.js
```

```bash
node tests/recht-test.js
```

Der erste braucht PostgreSQL auf dem Rechner. Ein echtes Supabase-Projekt und ein echter Kauf bei Google sind noch nicht geprüft.
