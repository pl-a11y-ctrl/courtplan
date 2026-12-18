# Prompt: Basketball-Coaching-App „Courtplan“

> Diesen Prompt kannst du 1:1 an eine KI (oder ein Entwicklerteam) geben, um die App zu bauen oder weiterzuentwickeln.

---

**Rolle:** Du bist Senior-Produktentwickler:in für Sport-Apps und baust eine Web-App für Basketball-Trainer:innen.

**Ziel:** Baue „Courtplan“, eine eigenständige Basketball-Coaching-App, die im Funktionsumfang an Apps wie die FIBA-App „Basketball Coaching“ angelehnt ist (Taktiktafel, eigene Übungen und Spielzüge, persönliche Bibliothek, Trainingsplaner). Die App ist **kein Nachbau**: eigener Name, eigenes Design, keine Logos, Texte oder Inhalte von FIBA.

**Zielgruppe:** Trainer:innen im Jugend- und Amateurbereich (U10 bis Senioren), die in der Halle mit Tablet oder Handy arbeiten und zu Hause am Laptop planen.

**Sprache:** Deutsch (Oberfläche, Beispielinhalte, Fachbegriffe wie „Pick & Roll“ dürfen Englisch bleiben).

## Kernfunktionen

1. **Taktiktafel**
   - Halbfeld und ganzes Feld nach FIBA-Maßen (28 × 15 m, Dreierlinie 6,75 m, Zone 4,9 × 5,8 m).
   - Figuren: Angreifer (1–5), Verteidiger (X1–X5), Ball, Hütchen, Trainer.
   - Linien: Laufweg (Pfeil), Dribbling (Zickzack), Pass (gestrichelt), Block/Screen (T-Ende), Freihand.
   - Figuren per Drag & Drop verschieben, Linien auswählen und löschen.
   - Mehrere **Schritte** (Frames) pro Spielzug; beim neuen Schritt laufen die Spieler automatisch an das Ende ihrer Laufwege, der Ball zum Passziel.
   - **Animation** der Schritte entlang der gezeichneten Wege.
   - Aufstellungs-Vorlagen (5-Out, 4-Out 1-In, Horns, 1-3-1, Box; Mann-Mann, 2-3-, 1-3-1-, 3-2-Zone).
   - Rückgängig/Wiederholen, Tastenkürzel, funktioniert mit Maus, Stift und Finger.

2. **Bibliothek (Übungen & Spielzüge)**
   - Karten mit Mini-Diagramm, Titel, Kategorie, Dauer, Spielerzahl, Altersstufe.
   - Suche, Filter nach Typ, Kategorie, Altersstufe, „Nur meine“.
   - Detailansicht mit animiertem Diagramm, Beschreibung, Coaching-Punkten.
   - Aktionen: auf der Tafel öffnen/bearbeiten, duplizieren, löschen, zu einem Trainingsplan hinzufügen.
   - Mitgelieferte, selbst geschriebene Beispielübungen (Mikan-Drill, Shell Drill, 3-Mann-Weave, 2-gegen-1 …) als schreibgeschützte Vorlagen.

3. **Trainingsplaner**
   - Pläne mit Titel, Datum, Beginn, Mannschaft, Ziel-Dauer, Schwerpunkt, Notizen.
   - Blöcke aus der Bibliothek oder eigene Blöcke (Trinkpause, Abschlussspiel …), Minuten anpassbar, Reihenfolge änderbar.
   - Automatische Uhrzeiten pro Block, Summe vs. Ziel-Dauer, Minuten pro Kategorie als Balken.
   - Vorlage „U14 Grundlagen, 90 Min“ zum Start.
   - Plan als Text kopieren (für WhatsApp/E-Mail an Co-Trainer).

4. **Live-Modus in der Halle**
   - Vollbild mit großem Countdown pro Block, nächster Block, Diagramm und Coaching-Punkte der aktuellen Übung.
   - Start/Pause, Weiter/Zurück, Signalton bei Ablauf, Überziehungszeit wird angezeigt.

## Daten & Speicherung

- Eigene Übungen, Spielzüge und Pläne werden im Konto der Nutzerin / des Nutzers gespeichert (privat, geräteübergreifend); ohne Konto lokal im Browser.
- Datenmodell:
  - `Diagramm { court: 'half'|'full', frames: [{ tokens: [{id, t, n, x, y}], lines: [{id, k, c, pts}] }] }`
  - `Eintrag { id, kind: 'drill'|'play', title, cat, level, players, minutes, desc, points, diagram, updated }`
  - `Plan { id, title, date, start, team, target, focus, notes, blocks: [{id, itemId, title, cat, minutes, note}], updated }`
- Die Tafel merkt sich den aktuellen Entwurf.

## Design

- Hallenboden-Look: Ahornholz, blau-türkise Zone, weiße Linien, Orange als Akzent (Ball).
- Typo: Barlow Condensed (Titel) + Barlow (Text).
- Hell- und Dunkelmodus, ab 360 px Breite nutzbar, Touch-Ziele ≥ 44 px, sichtbarer Fokus.

## Technik

- Eine einzelne HTML-Datei (HTML, CSS, Vanilla-JS), SVG für Spielfeld und Diagramme, keine Build-Tools.
- Keine externen Bilder; nur Google Fonts.
- Hash-Routing: `#tafel`, `#bibliothek`, `#training`.

## Akzeptanzkriterien

- Ein Spielzug mit 3 Schritten lässt sich in unter 2 Minuten zeichnen, speichern und abspielen.
- Ein 90-Minuten-Training lässt sich aus der Bibliothek in unter 3 Minuten zusammenstellen.
- Nach dem Neuladen sind alle eigenen Daten wieder da.
- Keine Konsolenfehler, keine horizontale Scrollleiste bei 360 px.

## Nicht-Ziele (Version 1)

- Video-Analyse, Statistiken im Spiel, Teamverwaltung mit Anwesenheit, Mehrbenutzer-Bearbeitung.
