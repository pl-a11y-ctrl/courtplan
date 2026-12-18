# Plan: Courtplan – Basketball-Coaching-App

## Referenz: Was die FIBA-App „Basketball Coaching“ bietet

- Eigene Spielzüge und Übungen zeichnen, persönliche Bibliothek
- Trainingsplaner
- Taktiktafel für schnelle Skizzen
- Offline nutzbar in der Halle

Courtplan übernimmt diesen **Funktionsumfang**, aber mit eigenem Namen, eigenem Design und selbst geschriebenen Inhalten. Dazu kommen Schritt-Animation, Aufstellungs-Vorlagen und ein Live-Modus mit Timer.

## Architektur

| Baustein | Umsetzung |
|---|---|
| App-Hülle | Eine HTML-Datei, Vanilla-JS, Hash-Routing (`#tafel`, `#bibliothek`, `#training`) |
| Spielfeld | SVG nach FIBA-Maßen, 1 Einheit = 10 cm (Halbfeld 150 × 140, ganzes Feld 280 × 150) |
| Diagramme | Eine Render-Funktion für Tafel, Karten, Detailansicht und Live-Modus |
| Speicherung | Konto-Speicher (privater Bereich pro Person) + lokaler Zwischenspeicher als Fallback |
| Design | Holzboden, türkise Zone, orange Akzente, Barlow / Barlow Condensed, Hell/Dunkel |

## Phasen

### Phase 0 – Prompt & Plan ✅
- [x] Funktionsumfang der Vorbild-App recherchieren
- [x] Prompt (`PROMPT.md`) und Plan (`PLAN.md`) schreiben

### Phase 1 – Spielfeld & Taktiktafel ✅
- [x] Halbfeld / ganzes Feld als SVG mit korrekten Linien
- [x] Werkzeuge: Auswahl, Angreifer, Verteidiger, Ball, Hütchen, Trainer
- [x] Linien: Laufweg, Dribbling, Pass, Block, Freihand (geglättet, Pfeilspitzen)
- [x] Drag & Drop, Auswahl, Löschen, Rückgängig/Wiederholen, Tastenkürzel
- [x] Aufstellungs-Vorlagen für Angriff und Verteidigung

### Phase 2 – Schritte & Animation ✅
- [x] Mehrere Schritte pro Diagramm, Vorschaubilder
- [x] Neuer Schritt übernimmt Endpositionen der Laufwege und Pässe
- [x] Abspielen entlang der gezeichneten Wege (reduzierte Bewegung respektieren)

### Phase 3 – Bibliothek ✅
- [x] 14 Beispiel-Übungen und -Spielzüge mit Diagrammen
- [x] Karten, Suche, Filter, Detailansicht mit Animation
- [x] Speichern, Bearbeiten, Duplizieren, Löschen eigener Einträge

### Phase 4 – Trainingsplaner ✅
- [x] Plan anlegen, Vorlage „U14 Grundlagen“
- [x] Blöcke aus Bibliothek oder frei, Minuten, Reihenfolge, Notizen
- [x] Uhrzeiten, Summe vs. Ziel, Minuten je Kategorie
- [x] Als Text kopieren

### Phase 5 – Live-Modus ✅
- [x] Countdown pro Block, Start/Pause, Weiter/Zurück
- [x] Diagramm + Coaching-Punkte der aktuellen Übung
- [x] Signalton und Überziehungszeit

### Phase 6 – Speicherung, Test & Veröffentlichung ✅
- [x] Konto-Speicher (privat) mit lokalem Fallback
- [x] Test im Browser (Desktop + 390 px Handy), hell und dunkel
- [x] Als Artefakt veröffentlichen

### Phase 7 – Logik der Symbole und Pfeile ✅ (nach `PROMPT-SYMBOLE.md`)
- [x] Pfeile docken an Figuren an (`from`/`to`) und wandern beim Verschieben mit
- [x] Pfeilspitzen und Blöcke enden am Rand der Figur, Wurf am Ring
- [x] Ballbesitz gespeichert (`holder`), „Hat den Ball“ in der Auswahl
- [x] Reihenfolge (`order`) mit Nummern an den Linien, Animation gruppenweise
- [x] Griffe, Knickpunkte per Doppeltipp, Pass gerade/Bogen, Richtung umkehren
- [x] Neue Symbole: Übergabe, Wurf, Verteidigungsschritt; Legende
- [x] Alte Daten laden weiter (Ergänzung nur im Speicher)
- [x] Änderungsliste: `AENDERUNGEN-SYMBOLE.md`, Bilder in `screenshots/`
- [x] Pfeile von Punkt zu Punkt: gerade als Standard, im Bogen gezogen ein assistierter leichter Bogen (max. 20 %), danach Feinanpassung am „+“ und an den Griffen

### Phase 8 – Video-Analyse ✅ (nach `PROMPT-VIDEO.md`)
- [x] Bereich „Video“: Video laden, abspielen, Bild für Bild, Tastatur, Handy
- [x] Zeichnen mit den Tafel-Werkzeugen, perspektivisch auf dem Boden (SVG, Abschneiden am Horizont)
- [x] Feldlinien automatisch erkennen und mit der Tafel abgleichen (Worker), Sicherheit mit Rückfrage
- [x] Von Hand einmessen (4 Punkte, Lupe, einrastende Griffe), Weitwinkel, ganzes Feld mit Korbseite
- [x] Einmessen von Hand robuster: echtes Kameramodell statt freier 4-Punkte-Abbildung, zweistufiges Einrasten, Punkte aus beiden Hälften, Bodengitter, vertauschtes Links/Rechts, unpassende Punkte werden genannt
- [x] Pfeile im Video dezenter; Zeit pro Pfeil (Beginn/Ende am Abspielkopf, live mit I/O, Balken unter der Zeitleiste, Pfeil wächst mit dem Video), Zoom der Zeitleiste
- [x] Ball wechselt mit dem Pass in den nächsten Schritt, wo möglich (auch knapp daneben, loser Ball, bestehender Folgeschritt)
- [x] Pipette für Boden- und Linienfarbe (`src/v4.js`): Lupe, pinke Vorschau, Toleranz, weitere Bodenfarben; Erkennung mit Farben, Anpassung je Bild, Nachmessen nach sicherem Treffer, Nachführen beim Verfolgen (Licht), Rückfall ohne Farben (künstlich 96 → 112 von 160 erkannt)
- [x] Zeitleiste mit Szenen, Standbild, Aufzeichnen in Reihenfolge
- [x] Mini-Tafel mit Sichtbereich der Kamera, Zeichnen in der Mini-Tafel
- [x] Bibliothek ↔ Video, Szenen ins Taktikboard übernehmen
- [x] Kamera verfolgen (Schwenk, Zoom, Schnitte), Ausfälle in der Zeitleiste
- [x] Export als PNG und Video über `downloads`
- [x] Speichern in der Sammlung `videos` mit Fingerabdruck der Datei
- [x] Testbericht, Grenzen und Abweichungen: `AENDERUNGEN-VIDEO.md`, Bilder in `screenshots/`
- [x] Erkennung an echten Aufnahmen gemessen (NBA-Fernsehbilder, Test 10 in `AENDERUNGEN-ERKENNUNG.md`): Verfolgen besser (16 statt 11 von 24, Schwenk hält)
- [ ] Offen: Fernsehbilder ohne Hilfe finden (heute 0 von 8: Zuschauer und Banden stören), Feldwahl NBA, Pipette mit mehreren Linienfarben
- [ ] Offen: optionale KI-Hilfe für schwierige Bilder (4.6)
- [ ] Geplant: Erkennung in allen Szenen trotz Kamerawechsel, Linien aus Linien herleiten (Seitenlinien aus der Zonenkante), verdickte Linien messen – nach `PROMPT-ERKENNUNG.md`

### Phase 9 – Schlichtes Design und anpassbares HUD ✅ (nach `PROMPT-DESIGN.md`)
- [x] Neue Farb-Tokens (hell/dunkel), eine Akzentfarbe, helle Kopfleiste, ruhigeres Spielfeld, einheitliche Knöpfe und Abschnitte
- [x] Panel „Ansicht anpassen“ (`src/a7.js`): Voreinstellungen Standard, Minimal, Präsentation, Spielfeldrand
- [x] Erscheinungsbild (Schema, 6 Akzentfarben, Dichte, Schrift, Kontrast), Werkzeugleiste (Lage, Größe, Namen, Kürzel, Auswahl und Reihenfolge je Bereich, „Weitere“)
- [x] Seitenleiste (Lage, Breite, Abschnitte zeigen/ordnen/zuklappen), Spielfeld, Schritte, Video, Fokus-Modus (Umschalt+F)
- [x] Speichern auf dem Gerät und im privaten Datensatz `prefs/hud`, robustes Laden
- [x] Werkzeugleiste zweispaltig, wenn sie nicht in die Fensterhöhe passt
- [x] Spielfeld-Designs (`src/a8.js`): 12 Vorlagen, eigene Designs mit freien Farben, Linienstärke, Dielen, Kontrollhinweis; Dunkelmodus von Holz und Flach lesbarer
- [x] Test `hud-test.js`, Bericht `AENDERUNGEN-DESIGN.md`, Bilder in `screenshots/design/`
- [ ] Offen: Abgleich der Ansicht über Geräte mit echter Anmeldung prüfen

### Phase 10 – Feldlinien in jeder Szene ✅ (nach `PROMPT-ERKENNUNG.md`)
- [x] Messbasis: Generator für Zone, verdeckte, fehlende und verdickte Linien; Messskript `tests/field-eval.js` für alle Modelllinien
- [x] Linienmodell mit Rollen, Messung als Streifen mit zwei Kanten, erwartete Breite und geschätzte Unschärfe (`src/v5.js`)
- [x] Linien aus Linien: Seitenlinien aus dem Winkel der Zonenkanten (Fluchtpunkt, Doppelverhältnis), Regeln für alle geraden Linien, gemeinsamer Kameraausgleich, Unsicherheit je Linie
- [x] Kameraplätze wiedererkennen, Anker mit Kandidatenprüfung, Feldhälfte und „Anderer Korb“ je Platz
- [x] Szenen-Analyse: Schnitte (auch bei ähnlichen Ansichten, nicht bei Lichtwechsel), vor- und zurückverfolgen, Handkamera, Hintergrund-Analyse neuer Szenen, Hand-Schlüssel mit Neuverfolgen
- [x] Oberfläche: Statusstreifen je Szene, gemessene Linien durchgezogen, errechnete gestrichelt mit Band, Knöpfe „Nur dieses Bild“ und „Ganzes Video“
- [x] Sehr unscharfe Bilder, Farben folgen dem Licht auch in der Szenen-Analyse
- [x] Alle Tests grün, Bericht `AENDERUNGEN-ERKENNUNG.md`, Bilder `screenshots/erk-*.png`
- [x] Messung an echten Aufnahmen (Test 10), Linienprüfung über die ganze Linie, Kante der bemalten Zone, halber Schritt nach Verlust
- [ ] Offen: 40 cm breite Linien, sehr starke Unschärfe (σ 6 px) und starke Bewegungsunschärfe bleiben schwach; sehr schnelle Schwenks rückwärts wackelig

### Phase 11 – Bibliothek mit Actions ✅ (nach `ENTWURF-ACTIONS.md`)
- [x] Neue Art „Action“ mit fünf Kategorien (Pick & Roll, Blöcke ohne Ball, Übergaben, Schnitte, Post) in Formular, Bibliothek und Trainingsplan
- [x] 37 feste Angriffs-Actions als Beispiele (`src/a9.js`), jede mit Beschreibung, Coaching-Punkten und 2–4 abspielbaren Schritten
- [x] Filter „Actions“, Suche nach englischem und deutschem Namen
- [x] Test `tests/actions-test.js`, Bilderbögen `tests/actions-sheet.js`, Bericht `AENDERUNGEN-ACTIONS.md`, Bild `screenshots/actions-bibliothek.png`
- [ ] Offen: Verteidigungs-Actions; Action per Knopf in einen Spielzug einfügen

### Phase 12 – Überarbeitetes HUD ✅ (nach `docs/superpowers/specs/2026-12-17-hud-ueberarbeitung-design.md`)
- [x] Speichern im eigenen Fenster (Knopf „Speichern“, Strg+S), Seitenleiste nur noch Legende und Aufstellung
- [x] Werkzeugsymbole aus den echten Linien, Namensschild „Name · Taste“ beim Zeigen und langem Drücken
- [x] Neue Zeichen: Übergabe ohne Pfeil mit zwei Querstrichen, Wurf als deutlicher Doppelpfeil (Tafel und Video); Verteidigungsschritt ganz entfernt, alte Linien laden als Laufweg
- [x] Hinweis nur beim Werkzeugwechsel als Einblendung über dem Feld, etwa 4 Sekunden; „Schritt löschen“ als Symbol
- [x] Handy: Werkzeugleiste ohne Abschneiden, Rest unter „⋯ Weitere“; Feld, Schritte und Werkzeuge ohne Scrollen
- [x] „Ansicht anpassen“ kürzer, Seltenes unter „Weitere Einstellungen“
- [x] Tests `tests/hud-ueberarbeitung-test.js`, `tests/symbole-test.js`, Bericht `AENDERUNGEN-HUD.md`, Bilder `screenshots/hud2/`
- [ ] Offen: eigene Werkzeug-Reihenfolge auf dem Handy auch für die Auswahl der Leiste nutzen

### Phase 13 – Eigenständige App für PC, Tablet und Handy ✅ (nach `PROMPT-APP.md`)
- [x] Zwei Ausgaben aus einem Quellcode: `index.html` für Claude, `dist/` als installierbare App mit eigenen Schriften
- [x] Anordnung nach Breite und Höhe (Handy quer, Handy, Tablet, PC), Ränder für Notch und Home-Leiste, Finger-Größen ab 44 px
- [x] Tablet: Seitenleiste als Blatt; Handy: Fenster als Blatt von unten; Drehen behält den Zustand
- [x] Speicher auf dem Gerät (IndexedDB, Umzug aus `localStorage`, Rückfall ohne IndexedDB), Speicher-Fenster
- [x] Export und Import als `.courtplan.json` mit Vorschau und „Rückgängig“, Teilen auf Handy und Tablet, Herunterladen ohne Claude
- [x] App-Hülle: Manifest, Symbole, Service Worker (offline), Meldung „Neue Version bereit“, „App installieren“, Zurück-Taste
- [x] Tests `tests/geraete-test.js`, `tests/app-*-test.js`, Bericht `AENDERUNGEN-APP.md`, Anleitung `INSTALLIEREN.md`, Bilder `screenshots/app/`
- [x] Veröffentlicht auf GitHub Pages: https://pl-a11y-ctrl.github.io/courtplan/ (baut bei jedem Push auf `main` neu)
- [ ] Offen: Abhakliste auf echten Geräten (iPhone, iPad, Android) aus `INSTALLIEREN.md` durchgehen

## Ideen für Version 2

- Kader & Anwesenheit, Spielstatistik
- Export als PDF / Bild
- Pläne mit Co-Trainer:innen teilen
- Video-Clips an Übungen hängen (Video-Analyse gibt es seit Phase 8)
