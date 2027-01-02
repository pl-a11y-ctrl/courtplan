# Was vor dem Start mit Konto und Abo noch fehlt

Stand: Januar 2027. Das ist eine Arbeitsliste, keine Rechtsberatung.

## Entschieden

- Kostenlos: Tafel, Trainingsplan, bis zu 10 eigene Einträge. Mit Konto auch: Übungen aus dem Austausch übernehmen. Mit jedem Abo: beliebig viele Einträge und Spielsysteme. Nur mit „Auf allen Geräten“: Abgleich und eigene Übungen teilen.
- „Nur auf diesem Gerät“, ohne Konto: 59,99 € im Jahr mit 14 Tagen Probe, 5,99 € im Monat.
- „Auf allen Geräten“, mit Konto: 119,99 € im Jahr mit 14 Tagen Probe, 11,99 € im Monat.
- Ausprobieren ohne Konto. Anmelden mit E-Mail und Code, ohne Passwort.
- Nach dem Abo bleibt alles lesbar und exportierbar.
- Vorbereitet für Supabase, Speicherort Frankfurt.

## Noch zu entscheiden

- [ ] Was wird aus der kostenlosen Web-App? Ihr Code ist öffentlich. Die Grenze von 10 Einträgen gilt nur in der App und lässt sich am Computer umgehen. Den Abgleich gibt dagegen der Server frei, der lässt sich nicht umgehen.

## Fertig und geprüft (mit dem Übungsserver, noch nicht mit einem echten)

- [x] Anmelden, Abgleich, Abo-Regeln, Konto löschen: `src/k1.js`, `src/k2.js`
- [x] Datenbank, in der jedes Konto nur die eigenen Daten sieht: `server/`
- [x] Löschseite ohne App, Datenschutz, Impressum, Nutzungsbedingungen: `recht/`
- [x] Sperre: Solange in `recht/angaben.json` etwas fehlt, entsteht keine Fassung für Google Play

## Noch zu prüfen

- [ ] Echte Testkäufe auf einem Handy mit Google Play: beide Abos, der Wechsel in beide Richtungen, Kündigen, neues Handy

## Austausch

- [x] Teilen, Übernehmen, Melden, Ausblenden und Sperren: `src/k4.js`, `server/`
- [ ] Jemand sieht regelmäßig nach, was wartet und was gemeldet wurde (`server/README.md`, „Der Austausch“). Ohne das bleibt jede erste Übung unsichtbar.
- [ ] In der Play Console angeben, dass die App Inhalte von Nutzern zeigt (Altersfreigabe, Datensicherheit)
- [ ] Regeln für den Austausch prüfen lassen, auch die Pflichten aus dem Digital Services Act: Kontaktstelle, Meldeweg, Begründung bei einer Sperre

## Dokumente und Verträge

- [ ] `recht/angaben.json` ausfüllen: Name, Anschrift, E-Mail, Telefon, Umsatzsteuer, Widerruf, Haftung und so weiter
- [ ] Texte in `recht/vorlagen/` prüfen lassen, danach „RECHTLICH GEPRÜFT AM“ eintragen
- [ ] Vertrag zur Auftragsverarbeitung mit dem Serveranbieter und dem Mailanbieter
- [ ] Vertrag zur Auftragsverarbeitung, den Vereine mit dir schließen können
- [ ] Verzeichnis der Verarbeitungstätigkeiten (interne Liste)
- [ ] Ablauf für Datenpannen: Meldung an die Behörde in der Regel binnen 72 Stunden

## Rund um das Geld

- [ ] Gewerbe anmelden und steuerliche Einordnung klären, zum Beispiel Kleinunternehmerregelung
- [ ] Google-Konto mit Händlerstatus. Wer Geld verdient, gilt als Händler. Bei einem persönlichen Konto zeigt Google dann Anschrift und Telefonnummer öffentlich, laut Berichten ab März 2027 weltweit und ohne Postfach. Bestehende Konten müssen den Status bis 1. Februar 2027 melden. Vorher klären, welche Anschrift du nutzen willst.
- [ ] Gebühr von Google einrechnen: nach Fachberichten rund 15 % bei Abos. In der Play Console prüfen.

## Mit einer Anwältin oder einem Anwalt klären

- [ ] Gelten Kündigungsbutton (§ 312k BGB) und Widerrufsbutton (§ 356a BGB, seit 19. Juni 2026) auch beim Abo über Google Play? Beim Verkauf auf einer eigenen Website ist davon auszugehen.
- [ ] Barrierefreiheit (BFSG): Gilt die Ausnahme für Kleinstunternehmen?
- [ ] Namen von Jugendlichen auf dem Server, Nutzung durch Vereine, Mindestalter 16
- [ ] Wie lange Kaufbelege aufbewahrt werden müssen
- [ ] Alle Texte in `recht/vorlagen/`
