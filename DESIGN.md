---
name: Courtplan
description: Taktiktafel, Bibliothek, Trainingsplaner und Video-Zeichnungen für Basketball-Trainer:innen. Ein warmes Hallenparkett als einziger Farbträger, darum ein ruhiger neutraler Rand und ein Akzent in Hallenband-Gelb.
colors:
  hallenweiss: "#f5f4f0"
  bankgrau: "#ebeae5"
  mappe: "#ffffff"
  tafelschwarz: "#14171a"
  kreide: "#eceae6"
  nacht: "#0f1114"
  nacht-flaeche: "#171a1e"
  nacht-bank: "#1e2227"
  hallenband: "#f2c200"
  hallenband-tinte: "#7a5c00"
  ball: "#f26a21"
  parkett: "#e3c49b"
  parkett-nacht: "#6a543e"
  zone: "#2f6b7d"
  zone-nacht: "#2a5563"
  fehler: "#b3261e"
  erfolg: "#1e7d3a"
  warnung: "#9a6200"
typography:
  zahl-timer: {fontFamily: "Barlow Condensed", fontWeight: 700, fontSize: "clamp(3.5rem,12vw,7rem)", lineHeight: 1, fontFeature: "tabular-nums"}
  titel: {fontFamily: "Barlow Condensed", fontWeight: 700, fontSize: "2rem", lineHeight: 1.05, letterSpacing: "0.01em"}
  zahl: {fontFamily: "Barlow Condensed", fontWeight: 700, fontSize: "1rem", fontFeature: "tabular-nums"}
  abschnitt: {fontFamily: "Barlow", fontWeight: 600, fontSize: "1rem", lineHeight: 1.15}
  text: {fontFamily: "Barlow", fontWeight: 400, fontSize: "0.9375rem", lineHeight: 1.5}
  knopf: {fontFamily: "Barlow", fontWeight: 600, fontSize: "0.875rem"}
  hinweis: {fontFamily: "Barlow", fontWeight: 400, fontSize: "0.8125rem", lineHeight: 1.45}
rounded: {feld: 6px, karte: 10px, blatt: 14px, rund: 9999px}
spacing: {s1: 4px, s2: 8px, s3: 12px, s4: 16px, s5: 24px, s6: 32px}
sizes: {steuerung: 36px, steuerung-kompakt: 32px, steuerung-gross: 44px, beruehrung: 44px, beruehrung-gross: 56px, werkzeug: 48px}
---

# Courtplan – Design

Dieses Dokument legt fest, wie Courtplan aussieht und sich anfühlt. Es ist die Vorlage für Änderungen an `src/head.html` (Tokens, Stile) und `src/body.html` (Aufbau). Das Format folgt den DESIGN.md-Dateien aus dem Katalog von getdesign.md: Tokens oben, darunter Begründung und Regeln je Bereich.

## Overview

**Wofür:** Trainer:innen zeichnen Spielzüge, legen sie ab, spielen sie ab, planen Einheiten mit Timer und markieren Szenen im Video. Am Hallenrand mit dem Tablet, zu Hause am Laptop, oft offline, mit Fingern statt Maus, bei schlechtem Licht.

**Leitidee: Das Spielfeld ist die Farbe, alles andere ist Hallenrand.** Das Parkett ist das Einzige in der App mit Wärme und Charakter. Leisten, Listen und Dialoge sind neutral und treten zurück. Das gleiche Prinzip nutzt Nikes Oberfläche, deren Farbe allein aus den Fotos kommt; bei Courtplan kommt sie aus dem Spielfeld und seinen Daten.

Drei Regeln folgen daraus:

1. **Der Ball bleibt das Orange.** Orange gehört dem Ball und den Daten auf dem Feld. Die Bedienung bekommt eine andere Akzentfarbe, damit Bedienelement und Spielinhalt nie verwechselt werden.
2. **Zahlen sind Trikotnummern.** Schritt, Spielernummer, Dauer und Timer stehen in der schmalen Zahlenschrift, wie auf Trikot und Anzeigetafel.
3. **Eine Handlungsfarbe.** Wie bei Todoist (eine einzige, greifbare Aktionsfarbe) hat die ganze Oberfläche genau einen Akzent. Er heißt „auswählen und handeln“ und sonst nichts.

**Herkunft der Richtung:** Die Mobbin-Suche war nicht möglich (Bezahlplan nötig), und die getdesign.md-MCP braucht ein Login, das in dieser Sitzung fehlt. Gelesen wurden die frei zugänglichen Katalogeinträge Nike (Sport, Monochrom plus Inhalt), Todoist (ein Akzent, Planer), Loom (Video) und Figma (Werkzeugleiste und Zeichenfläche). Nichts davon wird nachgebaut; übernommen sind nur die Prinzipien oben.

## Colors

### Oberfläche

| Token | Hell | Dunkel | Variable |
|---|---|---|---|
| Grund | `hallenweiss` #f5f4f0 | `nacht` #0f1114 | `--bg` |
| Leiste, Auswahl, Hover | `bankgrau` #ebeae5 | `nacht-bank` #1e2227 | `--pan` |
| Karte, Dialog | `mappe` #ffffff | `nacht-flaeche` #171a1e | `--card` |
| Text und Linien | `tafelschwarz` #14171a | `kreide` #eceae6 | `--ink` |

### Akzent

| Token | Wert | Variable | Einsatz |
|---|---|---|---|
| `hallenband` | #f2c200 | `--acc` | Füllung: Hauptknopf, gewähltes Werkzeug, Fortschritt, aktive Reiterkante |
| `hallenband-tinte` | #7a5c00 (hell) | neu: `--acc-ink` | Akzent als Schrift oder dünne Linie auf Hell, über 5:1 |
| `tafelschwarz` auf Gelb | #14171a | `--acct` | Schrift und Symbole auf Gelb, über 10:1 |

Hallenband-Gelb ist die Farbe des Klebebands, mit dem Linien auf Hallenböden markiert werden, und des Textmarkers an der Taktikmappe. Es ersetzt das bisherige Orange (`#c04a1a` / `#f0874f`), das dem Ball zu nahe lag.

**Gelb trägt immer schwarze Schrift, nie weiße.** Gelb auf hellem Grund hat nur etwa 1,5:1 Kontrast und genügt deshalb nicht als alleiniges Zeichen. Wo etwas „gewählt“ ist, kommt zur gelben Fläche eine zweite Markierung dazu: ein `2px`-Rahmen in `--ink` oder die gelbe Fläche selbst als gefüllte Form.

### Spielfeld

Holz, Zone und Linien bleiben, wie sie sind (`--floor`, `--paint`, `--wood`, `--ln`):

| Token | Hell | Dunkel |
|---|---|---|
| Parkett | #e3c49b | #6a543e |
| Zone | #2f6b7d | #2a5563 |
| Ball | #f26a21 | #f26a21 |

### Status

`fehler` #b3261e, `erfolg` #1e7d3a, `warnung` #9a6200 (hell; dunkel heller, wie bisher in `--bad`, `--ok`, `--warn`). Warnung ist Bernstein und bleibt vom Akzent getrennt.

## Typography

Die Schriften sind lokal eingebunden (offline, keine fremden Adressen, siehe Content-Security-Policy). Es bleibt bei **Barlow** und **Barlow Condensed**, nur die Aufgaben werden klarer verteilt.

| Rolle | Token | Einsatz |
|---|---|---|
| Ansichtstitel | `titel` | Name der Einheit, des Spielzugs, der Ansicht |
| Abschnitt | `abschnitt` | Seitenleiste, Dialoge, in Satzschrift: „Legende“, „Aufstellung“ |
| Zahlen | `zahl`, `zahl-timer` | Schrittnummer, Spielernummer, Dauer, Timer; immer tabellarisch |
| Fließtext, Felder | `text` | Beschreibungen, Eingaben |
| Knöpfe | `knopf` | alle Schaltflächen |
| Nebentext | `hinweis` | Hilfen, Beispiel-Kennzeichnung, `--mute` |

### Grundsätze

- **Abschnittstitel in der Seitenleiste werden von GROSSBUCHSTABEN mit Sperrung auf Satzschrift umgestellt.** Die Großschreibung sagt dort nichts, das Gewicht 600 genügt.
- Der **Timer** ist die größte Schrift der App und aus fünf Metern lesbar.
- Zeilenlänge unter 70 Zeichen. Alle Größen skalieren mit `--fsc` („Ansicht anpassen“).
- Schriftersatz: Fehlt Barlow, greift `system-ui`; die Zahlen verlieren dann nur ihre Schmalheit.

## Layout

### Abstände und Raster

Achtpunkt-Raster mit Viertelschritt (`s1` 4px bis `s6` 32px). Die Dichte (kompakt `32px`, Standard `36px`, groß `44px`) bleibt in „Ansicht anpassen“ wählbar. Berührungsflächen sind nie unter `44px`.

### Taktiktafel

```
┌ Courtplan  Taktiktafel Bibliothek Training ─────── Status ⛶ ⚙ ┐
│ ┌──┐        [Halb|Ganz] ↶ ↷ 🗑 Speichern             ┌────────┐ │
│ │▶ │   ┌────────────────────────────┐                │Legende │ │
│ │① │   │                            │                │Aufstel.│ │
│ │… │   │        Spielfeld           │                │Hilfsl. │ │
│ └──┘   │                            │                └────────┘ │
│        └────────────────────────────┘                           │
│   [1][2][3][+]    ◀ Schritt 1 von 3 ▶   [▶ Abspielen]            │
└──────────────────────────────────────────────────────────────┘
```

Das Feld bekommt allen freien Platz. Seitenleiste und Werkzeugleiste ziehen sich zusammen, bevor das Feld schrumpft.

### Bibliothek

Raster aus Karten, die das Spielfeld zeigen (Vorschau des ersten Schritts füllt die Karte, darunter Name, Kategorie, Schrittzahl in Zahlenschrift). Oben Suche und eine waagerecht scrollbare Filterreihe. Beispiele sind durch einen Nebentext „Beispiel“ erkennbar, nicht durch Farbe.

### Training

Eine Einheit ist eine **Zeitleiste**: Blöcke untereinander, ihre Höhe folgt der Dauer. Jeder Block zeigt Titel, Dauer und das Vorschaubild der Übung. Die Gesamtdauer steht oben. Reihenfolge ändern per Ziehen am Griff (`44px`).

**Durchführung:** Vollbild, dunkel. Name der Übung, in der Mitte der Timer, darunter Pause und Weiter in `56px`-Knöpfen. Fortschritt als gelber Balken am unteren Rand. Das Vorschaubild steht daneben (quer) oder darüber (hoch).

### Video

Dunkle Bühne unabhängig vom Farbschema, damit Videofarben nicht verfälscht werden. Gleiche Zeichenwerkzeuge und Symbole wie in der Tafel. Marken auf der Zeitleiste sind kleine gelbe Striche.

## Elevation & Depth

- **Linien statt Schatten.** Karten tragen eine `1px`-Linie (`--rule`), keinen Schatten.
- Schatten (`--sh`) nur für Schwebendes: Menüs, Dialoge, die Werkzeugleiste am Handy.
- Keine Verläufe, keine Glaseffekte.

## Shapes

| Token | Wert | Einsatz |
|---|---|---|
| `feld` | 6px | Felder, Knöpfe, Vorschaubilder der Schritte |
| `karte` | 10px | Karten, Leisten, Seitenleisten-Blöcke |
| `blatt` | 14px | Dialoge, Schrittleiste, Blatt am Handy |
| `rund` | 9999px | Filterknöpfe, Status-Punkt |

Eine Stufe pro Rang statt ein Radius für alles.

**Gelbe Kante:** Genau ein Zeichen der Marke: die `3px`-Unterkante unter dem aktiven Reiter der Hauptnavigation, wie ein Stück Hallenband.

## Components

Es gilt: **Hover ist nur Zugabe.** Jede Komponente ist im Ruhezustand und gedrückt vollständig verständlich, weil Tablets und Handys keinen Hover haben. Der Hover am Rechner färbt nur die Fläche leicht (`--pan`).

### Buttons

- **`knopf-haupt`:** Fläche `hallenband`, Schrift `tafelschwarz`, Radius `feld`, Höhe `--ctl`. Pro Ansicht genau einer (Abspielen, Speichern, Starten).
- **`knopf-zweit`:** Fläche `mappe`, Rand `--rule2`, Schrift `--ink`.
- **`knopf-text`:** ohne Rand und Fläche, für „Abbrechen“.
- **`knopf-symbol`:** quadratisch (`--ctl`), Symbol `20px`, `aria-label` immer gesetzt.
- **`knopf-gefahr`:** Schrift `fehler`, Hover mit 10 % Tönung; Löschen bestätigt immer.

### Werkzeugleiste

Zwei Gruppen mit einer Trennlinie: *Figuren* (Auswahl, Spieler, Verteidiger, Ball, Hütchen, Text) und *Linien* (Lauf, Dribbling, Pass, Block u. a.). Das gewählte Werkzeug hat gelbe Fläche, schwarzes Symbol und `2px`-Rahmen in `--ink`. Mit „Beschriftungen“ (`data-labels`) steht der Name neben dem Symbol. Am Handy liegt sie als untere Leiste über dem Sicherheitsrand (`--safe-b`) mit den häufigsten Werkzeugen und „Mehr“.

### Schrittleiste (Filmstreifen)

Vorschaubilder mit Schrittnummer in Zahlenschrift. Der **aktive Schritt** hat einen `2px`-Rahmen in `--ink` und einen gelben Nummernreiter oben links. „+ Schritt“ ist eine gestrichelte Fläche. Daneben: zurück, „Schritt 1 von 3“, weiter, Abspielen.

### Reiter (Hauptnavigation)

Text in `abschnitt`-Stärke, aktiver Reiter mit `--ink`-Schrift und gelber `3px`-Unterkante, inaktive in `--mute`.

### Karten und Listen

Karte `mappe` mit `1px`-Linie, Radius `karte`, Innenabstand `s4`. Beispiele tragen „Beispiel“ als Nebentext.

### Felder und Auswahl

Höhe `--ctl`, Rand `--line`, Radius `feld`; Fokus mit doppeltem Ring. Auf Touch-Geräten `1rem`, damit das Handy nicht heranzoomt.

### Filterknöpfe

Rund, `bankgrau`; gewählt: gelbe Fläche, schwarze Schrift, `1px`-Rand in `--ink`.

### Dialoge

Mittig am Rechner, als Blatt von unten am Handy. Titel in Satzschrift, Hauptknopf unten rechts, „Abbrechen“ als Textknopf daneben. Eine Sache pro Dialog; „Ansicht anpassen“ ist in Gruppen gegliedert.

### Fokus

`2px` Ring in `hallenband` mit `2px` Abstand, innen ein `1px`-Ring in `--ink`, damit er auf Gelb, Hell, Dunkel und Holz sichtbar bleibt.

## Texte

- Satzschrift, aktive Verben, ein Name je Aktion durch den ganzen Ablauf: *Speichern* im Knopf, „Gespeichert“ in der Meldung.
- Knöpfe sagen, was passiert: „Zur Bibliothek hinzufügen“, nicht „OK“.
- Fehler sagen, was schiefging und was zu tun ist („Datei konnte nicht gelesen werden. Wähle eine Courtplan-Datei (.json).“). Keine Entschuldigung.
- Leere Bereiche laden zum Handeln ein: „Noch nichts gespeichert. Zeichne einen Spielzug und speichere ihn.“ / *Zur Taktiktafel*.
- Neutrale Anrede mit Doppelpunkt, wie im Rest der App („Trainer:innen“).

## Bewegung

- **Auf Eingabe antworten, sonst ruhig.** Wählen, Ziehen, Einrasten und Dialoge dürfen sich bewegen (`.15s`, `--dur`).
- **Ein inszenierter Moment:** Beim Abspielen laufen Figuren und Ball über das Feld. Das ist die einzige große Animation, und sie ist der Zweck der App.
- Kein Einblenden von Abschnitten beim Laden, keine Hover-Bewegung auf Karten.
- `prefers-reduced-motion` schaltet Übergänge ab; Abspielen springt dann von Schritt zu Schritt.

## Do's and Don'ts

### Do

- Das Spielfeld groß und warm lassen, den Rand neutral.
- Gelb nur für „auswählen und handeln“, immer mit schwarzer Schrift.
- Zahlen in Barlow Condensed, tabellarisch.
- Linien für Struktur, Schatten nur für Schwebendes.
- Jede Auswahl mit zwei Zeichen markieren (Fläche und Rahmen).

### Don't

- Kein Orange in der Bedienung; es gehört dem Ball.
- Kein Gelb als Textfarbe auf Hell (dort `hallenband-tinte`) und keine weiße Schrift auf Gelb.
- Keine Abschnittstitel in GROSSBUCHSTABEN, keine Eyebrow-Zeilen über Überschriften.
- Kein Hover als einziges Zeichen für etwas.
- Keine neuen Fremdadressen, keine Inline-Ereignisse (Content-Security-Policy).
- Kein Farbverlauf, kein Schatten auf Karten.

## Responsive Behavior

### Breakpoints

Wie bisher: bis `720px` Breite oder bei grobem Zeiger (`pointer:coarse`) gilt das Handy-Layout (`--ctl-c`, `44px`).

### Touch Targets

Mindestens `44px`; bei Dichte „groß“ `56px`. Griffe zum Ziehen sind `44px`.

### Umbruch

- Seitenleiste wandert unter das Feld, dann in den Einstellungs-Dialog.
- Werkzeugleiste wird zur unteren Leiste.
- Schrittleiste scrollt waagerecht.
- Bibliothek: Raster von vier Spalten auf eine.

### Bilder

Spielfeld-Vorschauen behalten das Seitenverhältnis des Feldes und werden nie beschnitten.

## Was sich gegenüber heute ändert

| Bereich | Heute | Neu | Warum |
|---|---|---|---|
| Akzent | Orange, nahe am Ball | Hallenband-Gelb mit schwarzer Schrift | Bedienung und Ball nicht verwechseln, Kontrast in der Halle |
| Aktiver Reiter | orange Unterkante | gelbe `3px`-Kante | ein Wiedererkennungsmerkmal |
| Auswahl | nur Farbe | Farbe plus `--ink`-Rahmen | Gelb allein hat auf Hell zu wenig Kontrast |
| Abschnittstitel | GROSSBUCHSTABEN, gesperrt | Satzschrift, Gewicht 600 | lesbarer, ruhiger |
| Zahlen | gemischt | Barlow Condensed, tabellarisch | Anzeigetafel-Gefühl, Timer lesbar |
| Karten | Linie plus Schatten | nur Linie | Feld im Mittelpunkt |
| Radien | 6 / 10 | 6 / 10 / 14 | klare Rangfolge |
| Bibliothek | Liste | Raster mit Spielfeld-Vorschau | das Feld ist das Bild der App |
| Training | Liste | Zeitleiste nach Dauer, großer Timer | Übersicht, Lesbarkeit aus Distanz |

Selbstprüfung: Cremefarbener Grund mit Serif und Terrakotta, Schwarz mit Neongrün oder Zeitungsoptik hätten zu jeder App gepasst. Hallenband-Gelb und Trikotzahlen stammen aus dem Basketball selbst.

## Iteration Guide

Reihenfolge, jeweils mit `sh build.sh` und den Prüfprogrammen aus der README (`geraete-test.js`, `hud-ueberarbeitung-test.js`, `onboarding-test.js`):

1. **Tokens** in `src/head.html`: `--acc-l`, `--acc-d`, `--acct-l`, `--acct-d` ändern, `--acc-ink` und `--r3:14px` ergänzen, Fokusring auf zwei Farben.
2. **Schrift:** Abschnittstitel (`text-transform`, `letter-spacing`) zurücknehmen, `.num` auf Barlow Condensed.
3. **Navigation und Werkzeugleiste:** Reiterkante und gewähltes Werkzeug.
4. **Schrittleiste:** Filmstreifen-Form, aktiver Rahmen.
5. **Bibliothek:** Kartenraster mit Vorschau, Filterreihe.
6. **Training:** Zeitleiste und Durchführung.
7. **Video und Dialoge.**
8. Alle Stellen suchen, die `--acc` als Schriftfarbe auf Hell nutzen, und auf `--acc-ink` umstellen.

Randbedingungen, die bleiben: eine Datei für die Claude-Version, Content-Security-Policy mit Prüfsumme, Schriften lokal, alles offline, Daten nur auf dem Gerät.

## Known Gaps

- **Keine Referenz-Screenshots gesehen.** Mobbin war nicht nutzbar; die Richtung beruht auf Katalogtexten und Produktwissen, nicht auf Bildern ähnlicher Apps.
- **getdesign.md-MCP nicht verbunden.** Es wurden nur frei sichtbare Katalogseiten gelesen, keine Suche und kein Token-Export.
- **Die Katalogeinträge beschreiben Marketing-Seiten**, keine Werkzeug-Oberflächen. Für Tafel, Timer und Video-Zeichnung gibt es dort keine Vorlage; diese Teile sind eigene Entscheidungen.
- **Gelbe Flächen auf dem Holzfeld** (z. B. Markierungen im Video oder auf der Tafel) sind nicht geprüft; Parkett und Gelb liegen im Kontrast nah beieinander.
- **Umgesetzt** sind Tokens, Akzent „Hallenband“ (neuer Standard unter „Ansicht anpassen“ → Akzent; wer „Orange“ gespeichert hat, behält es), Reiterkante, Werkzeug- und Schrittleiste, Abschnittstitel in Satzschrift, Zahlenschrift und Radius `blatt`. Außerdem: Bibliothek ohne Hover-Schatten, Training mit Dauerleiste und Zahlenschrift, Dialoge mit Radius `blatt`. **Noch offen:** Trainingsblöcke mit Höhe nach Dauer, Video-Ansicht.
