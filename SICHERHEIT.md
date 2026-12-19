# Sicherheit

Courtplan ist eine reine Browser-App: kein Server, keine Konten, keine Datenbank, kein Login. Alles liegt auf dem Gerät (IndexedDB). Deshalb trifft ein Teil der üblichen „20 Wege, wie eine App gehackt wird“ heute nicht zu. Diese Seite hält fest, was für jeden Punkt gilt, was geprüft wird (`tests/`) und **welche Regel gilt, falls Courtplan einmal woanders veröffentlicht wird oder einen Server bekommt**.

Prüfen: `sh build.sh && node tests/sicherheit-test.js` (dazu `csp-test.js`, `schadcode-import-test.js`, `datenschutz-test.js`).

## Die 20 Punkte

| # | Punkt | Heute | Wenn sich etwas ändert |
|---|-------|-------|------------------------|
| 1 | Next.js-Middleware | Nicht vorhanden (statisches HTML). | Nie allein auf Middleware für den Zugriffsschutz verlassen: jede Route und jede API prüft selbst, wer fragt (Versions-Update von Next.js einplanen, Header `x-middleware-subrequest` am Proxy verwerfen). |
| 2 | Offener `.git`-Ordner | Veröffentlicht wird nur `dist/` (Pages-Workflow). `build.sh` bricht ab, wenn dort versteckte Dateien, `.map`, `.md`, `.env`, Schlüssel oder `package*.json` liegen. Test: `sicherheit-test.js`. | Bei anderem Hosting nur `dist/` als Wurzel ausliefern, nie das Repository. `.git`, `.env` im Webserver sperren. |
| 3 | Supabase-Storage | Nicht genutzt. | Buckets privat, Row-Level-Security auf jeder Tabelle und jedem Bucket, Zugriff über signierte, kurzlebige URLs; kein `service_role`-Schlüssel im Browser. |
| 4 | Preis im Browser | Kein Bezahlen. | Preise, Rabatte und Rechte immer auf dem Server berechnen; vom Browser nur IDs und Mengen annehmen. |
| 5 | Credential Stuffing | Keine Konten. | Rate-Limit pro IP und Konto, Sperre mit Wartezeit, Prüfung gegen bekannte Passwort-Leaks, Zwei-Faktor anbieten. |
| 6 | Offene Datenbank | Keine Datenbank. In der Claude-Version liegen die Daten unter `data/users/<id>/`, den Zugriff regelt Claude. | Standard: alles verboten, dann gezielt erlauben; Zugriffsregeln pro Besitzer:in; von außen nicht erreichbar. |
| 7 | Fremde Skripte | Content-Security-Policy mit der SHA-256-Prüfsumme des einen Programms: kein fremdes Skript, kein Inline-Handler, kein `eval`, kein Verbindungsziel außer der eigenen Adresse. Eigene Schriften, nichts von Google. Test: `csp-test.js`, `sicherheit-test.js` (keine fremde Adresse in `dist/`). | Neue Skripte nur mit Subresource Integrity (`integrity=`) oder selbst gehostet; Neuerungen in `connect-src` nur Host für Host. |
| 8 | SMS-Pumping | Keine SMS. | Länder einschränken, Limit pro Nummer und IP, CAPTCHA vor dem Versand. |
| 9 | Prompt Injection | Courtplan ruft kein Sprachmodell auf. Importierte Texte werden nur als Text angezeigt (`schadcode-import-test.js`). | Eingaben von außen sind Daten, nie Anweisungen; dem Modell keine Rechte geben, die es nicht für die Aufgabe braucht; Ausgaben vor dem Anzeigen maskieren. |
| 10 | Schwaches JWT | Keine Token. | Feste Algorithmen (kein `none`), starkes Geheimnis oder Schlüsselpaar, kurze Laufzeit, `exp`/`aud`/`iss` prüfen, Widerruf ermöglichen. |
| 11 | Race Condition | Kein Server. Beim Import ist jeder Klick einmalig (der Dialog gibt die Daten frei, bevor er sie übernimmt). | Zustandsänderungen (Guthaben, Einlösen, Buchen) in einer Transaktion mit Sperre oder eindeutigem Schlüssel. |
| 12 | Pre-Hijacking | Keine Konten. | E-Mail erst nach Bestätigung dem Konto zuordnen; Anmeldungen über Anbieter nur mit bestätigter E-Mail verknüpfen. |
| 13 | Subdomain-Takeover | Keine eigene Domain, nur `pl-a11y-ctrl.github.io` (kein `CNAME` in `dist/`, `sicherheit-test.js` prüft das). | Bei eigener Domain: DNS-Einträge auf nicht mehr genutzte Dienste sofort löschen, Domain in GitHub Pages bestätigen. |
| 14 | SSRF | Kein Server, die App ruft nur die eigene Adresse auf (`connect-src 'self'`). Die Mac-App lädt nur Courtplan oder `localhost` (Prüfung in `mac/main.js`). | Server holt nie eine vom Menschen angegebene Adresse; sonst Allowlist, keine privaten Adressbereiche, keine Weiterleitungen. |
| 15 | Path Traversal | Dateinamen beim Export werden bereinigt (`ioName`), importierte Dateien werden nie als Pfad benutzt. Der Service Worker liefert nur Dateien aus seiner Liste. | Pfade aus Eingaben normalisieren und gegen das Basisverzeichnis prüfen; nie direkt an das Dateisystem geben. |
| 16 | Reset-Poisoning | Kein Passwort-Reset. | Links in Mails aus fest hinterlegter Adresse bauen, nie aus dem `Host`-Header. Token einmalig und kurz gültig. |
| 17 | Source Maps | Es werden keine erzeugt; `build.sh` bricht ab, wenn `dist/` eine `.map`-Datei oder `sourceMappingURL` enthält. | Source Maps nur an Fehlerdienste hochladen, nicht ausliefern. |
| 18 | Clickjacking | `dist/_headers` setzt `frame-ancestors 'none'` und `X-Frame-Options: DENY` (Netlify, Cloudflare Pages u. ä.). Auf GitHub Pages geht das nicht: dort versteckt sich die Seite selbst, wenn sie in einem fremden Rahmen steckt (`a1.js`, `head-app.html`), auch im Rahmen ohne Skripte. Test: `sicherheit-test.js`. | Bei jedem Hosting, das Header setzen kann, `dist/_headers` bzw. dieselben Header am Server eintragen (nginx: `add_header`). |
| 19 | Offene Weiterleitung | Es gibt keine Weiterleitung. `location.hash` nimmt nur vier feste Ansichten an; Links nach draußen gibt es in der App nicht. Die Mac-App öffnet nur `http(s)`/`mailto` im Browser und lässt „Erneut versuchen“ nur auf Courtplan oder `localhost` zeigen. | Ziele für `redirect`/`next` nur aus einer Liste erlauben oder als relativen Pfad prüfen. |
| 20 | User Enumeration | Keine Konten. | Bei Anmeldung, Registrierung und Passwort vergessen immer dieselbe Meldung und dieselbe Antwortzeit, egal ob die E-Mail existiert. |

## Was darüber hinaus gehärtet ist

- **Import-Dateien**: Größe bis 20 MB, höchstens 5000 Einträge je Liste, jedes Feld auf Typ und Länge geprüft, unbekannte Felder fallen weg. Namen wie `__proto__`, `constructor` und `prototype` sind als Kennung (Eintrag, Plan, Figur, Linie) nicht zugelassen; Zuordnungen beim Kopieren laufen über `Map`. Das schließt die Möglichkeit aus, dass eine Datei Programmteile als Verweis in einen Plan schreibt.
- **Referrer**: `no-referrer`, damit beim Klick nach draußen nichts über die Adresse verraten wird.
- **Mac-App** (`mac/main.js`): Sandbox und `contextIsolation` an, kein `<webview>`, keine Weiterleitung auf fremde Adressen, Geräterechte (Kamera, Mikrofon, Ort, USB …) gesperrt, `COURTPLAN_URL` nur für `localhost`.
- **Abhängigkeiten**: Dependabot für `mac/` und die GitHub-Actions (`.github/dependabot.yml`). Die Web-App hat keine Abhängigkeiten.
- **Workflows**: `permissions` nur so weit wie nötig (`contents: read`; Schreibrechte nur für das Release).

## Falls Courtplan woanders veröffentlicht wird

1. `sh build.sh` und **`dist/` als Wurzel** ausliefern, sonst nichts.
2. Hosting mit Headern bevorzugen: Netlify und Cloudflare Pages lesen `dist/_headers` selbst. Für nginx oder Apache dieselben Zeilen übernehmen (die Prüfsumme in `Content-Security-Policy` ändert sich mit jedem Build, also aus `dist/_headers` erzeugen, nicht abtippen).
3. Nur HTTPS, mit HSTS (steht in `_headers`).
4. `Cache-Control: no-cache` für `index.html` und `sw.js`, damit neue Versionen ankommen.
5. Bekommt Courtplan einen Server oder Konten: die Spalte „Wenn sich etwas ändert“ oben ist dann Pflicht, und `connect-src` in `build.sh` muss um genau diese eine Adresse erweitert werden (dazu `csp-test.js` anpassen).

## Fehler melden

Eine Sicherheitslücke bitte nicht als öffentliches Issue, sondern direkt an die Betreiber:in des Repositorys melden (oder, wo eingeschaltet, über „Security → Report a vulnerability“ auf GitHub).
