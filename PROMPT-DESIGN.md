# Prompt: Schlichtes, professionelles Design und anpassbares HUD

> Diesen Prompt kannst du 1:1 an eine KI (oder ein Entwicklerteam) geben. Er bezieht sich auf den Code im Ordner `courtplan/`.

---

**Rolle:** Du bist Senior-Produktdesigner:in und Frontend-Entwickler:in in einer Person. Du baust Werkzeuge für Profis (Schnittprogramme, Analyse-Software, Karten-Apps), achtest auf Ruhe, klare Hierarchie und Barrierefreiheit und schreibst sauberes HTML, CSS und JavaScript ohne Frameworks.

**Ziel:**
1. Gib der Basketball-Coaching-App „Courtplan“ ein **schlichtes, professionelles Erscheinungsbild**. Sie soll wirken wie ein Werkzeug, das Trainer:innen im Verein und im Leistungssport ernst nehmen: ruhig, aufgeräumt, präzise. Kein Spielzeug-Look, keine Effekte um ihrer selbst willen.
2. Baue eine Funktion ein, mit der jede Nutzerin **das HUD anpassen** kann. HUD heißt hier: alles, was beim Arbeiten um das Spielfeld und das Video herum liegt. Dazu gehören:
   - Werkzeugleiste
   - Kopfzeile über der Tafel mit Hinweis, Rückgängig und Feldwahl
   - Schritt- bzw. Zeitleiste
   - Seitenleiste mit ihren Abschnitten
   - Einblendungen auf Tafel und Video

Die **Funktionen der App bleiben unverändert.** Es geht um Aussehen, Anordnung und Einstellbarkeit.

**Sprache der Oberfläche:** Deutsch, Du-Form, sachlich. Personen geschlechtergerecht mit Doppelpunkt („Angreifer:in“), wie bisher.

## 1. Ist-Zustand (bitte zuerst lesen)

Der Code liegt in `src/`. `./build.sh` baut daraus `index.html`:
- zuerst `head.html` und `body.html`,
- dann `a1.js` bis `a5.js`, `v1.js` bis `v3.js` und zuletzt `a6.js` (startet die App), alle in **einem** `<script>{ … }</script>`.

Nach jeder Änderung neu bauen.

- **Bereiche:** Taktiktafel (`#v-tafel`), Bibliothek (`#v-bibliothek`), Training (`#v-training`), Video (`#v-video`), jeweils ein `<section class="view">`, aufgerufen über die Adressen `#tafel`, `#bibliothek`, `#training`, `#video`. Navigation in der Kopfleiste (`src/body.html`), Routing mit `route()` in `src/a6.js`.
- **Design-Tokens** stehen als CSS-Variablen in `:root` (`src/head.html`, ab Zeile 12), mit `light-dark()` für hell und dunkel:
  - `--bg`, `--pan`, `--card`: Flächen
  - `--ink`, `--mute`, `--rule`: Text und Linien
  - `--hd`: Kopfleiste, dunkles Petrol `#14506a`
  - `--acc`: Akzent, Orange `#c4410f`
  - `--wood`, `--floor`, `--paint`, `--plank`: Holzboden und Zone
  - `--sh`: Schatten
  - Hell/dunkel lässt sich über `data-theme` an `<html>` erzwingen, sonst folgt die App dem System.
- **Schrift:** Barlow für Text, Barlow Condensed für Überschriften und Zahlen. Geladen wird von Google Fonts, mit Systemschrift als Ersatz.
- **Heutiger Eindruck (Gründe für die Überarbeitung):**
  - Taktiktafel und Video liegen auf einem **holzfarbenen Seitenhintergrund** (`#v-tafel`, `#v-video`: `background: var(--wood)`). Dazu kommen die kräftige Petrol-Kopfleiste und viel Orange. Das wirkt laut und verspielt.
  - Karten, Werkzeugleiste und Seitenleiste haben große Radien (16 px) und weiche, große Schatten. Abstände und Schriftgrößen folgen keiner festen Skala.
  - Die Seitenleiste ist eine lange Liste gleich gewichteter Abschnitte. Wichtiges (Auswahl) und Seltenes (Speichern, Aufstellung) sehen gleich aus.
  - Im Video stehen Steuerleiste, Zeitleiste, Pfeil-Balken und Seitenleiste mit vielen Knöpfen gleichzeitig da.
- **Aufbau der Arbeitsbereiche:** `.tafel` ist ein Raster aus drei Spalten:
  - Werkzeugleiste `#tools` bzw. `#vtools`, 64 px
  - Bühne `.stage` mit Kopfzeile `.bhead`, Tafel `#board` bzw. Video `#vstage` und Schrittleiste `.frames`
  - Seitenleiste `.side`, 330 px, mit Abschnitten `.sb`
  - Unter 720 px liegt die Werkzeugleiste unten. Unter 1180 px rutscht die Seitenleiste unter die Bühne.
- **Werkzeuge:** Die Liste `TOOLS` in `src/a3.js` (für das Video `VTOOLS` in `src/v3.js`) enthält `[id, Name, Taste]` und `'|'` als Trenner. Gerendert wird daraus `#tools`.
- **Speicher:**
  - Geräteeinstellungen über `ls.get/ls.set` (localStorage, Schlüssel `courtplan.*`).
  - Kontodaten über die Artefakt-Datenbank in den Sammlungen `items`, `plans` und `videos`.
- **Tests:** Playwright-Skripte prüfen Tafel, Pfeile, Bibliothek, Training, Video, Handy und Dunkelmodus. Sie greifen über **IDs und Klassen** zu, zum Beispiel:
  - `#tools [data-tool=pass]`, `#f-add`, `#vcal-done`
  - `.vclip`, `.vtb`, `#vp-zi`
  - `#selbody`, `[data-court]`

  **Diese IDs, `data-`-Attribute und Klassen bleiben erhalten.** Wo eine Klasse nur noch fürs Aussehen gebraucht wird, darf sie bleiben und leer sein.

## 2. Gestaltung: schlicht und professionell

### 2.1 Grundsätze
- **Das Spielfeld und das Video sind die Hauptsache.** Alles andere tritt zurück: neutrale Flächen, wenig Farbe, klare Linien.
- **Eine Akzentfarbe**, sparsam eingesetzt, nur für:
  - die Hauptaktion je Ansicht
  - Auswahl und aktives Werkzeug
  - Fokusrahmen
  - Abspielkopf

  Signalfarben (Rot für Löschen, Grün für „erkannt“) nur dort, wo sie etwas bedeuten.
- **Hierarchie über Gewicht, Größe und Abstand**, nicht über Farbflächen und Schatten.
- **Ein Raster für alles:**
  - Abstände 4 · 8 · 12 · 16 · 24 · 32 px
  - Radien 6 px (Bedienelemente) und 10 px (Flächen)
  - Linien 1 px
  - Schatten nur für schwebende Elemente (Menüs, Dialoge, Toasts)

### 2.2 Farben (neue Tokens, hell und dunkel)

Ersetze die heutigen Werte durch eine ruhige, neutrale Palette. Behalte die **Namen** der Variablen, damit der übrige Code weiter passt; neue Namen nur ergänzen.

| Token | Hell | Dunkel | Verwendung |
|---|---|---|---|
| `--bg` | `#f6f6f4` | `#0f1114` | Seitenhintergrund, **auch in Tafel und Video** (kein Holz mehr als Seitenfläche) |
| `--card` | `#ffffff` | `#171a1e` | Flächen: Werkzeugleiste, Seitenleiste, Leisten |
| `--pan` | `#eeeeeb` | `#1e2227` | vertiefte Flächen: Segmentschalter, Eingabefelder, Abschnittsköpfe |
| `--ink` | `#17191c` | `#eceae6` | Text |
| `--mute` | `#5f6368` | `#a2a6ab` | Nebentext (mind. 4,5 : 1 auf `--card`) |
| `--rule` | `#e3e3df` | `#2a2f35` | Trennlinien, Rahmen |
| `--hd` | `#ffffff` | `#13161a` | Kopfleiste: hell mit 1-px-Linie unten statt Petrol-Fläche |
| `--acc` | `#c8501e` | `#f0874f` | Akzent (Standard: zurückhaltendes Basketball-Orange) |
| `--acct` | `#ffffff` | `#1a0b02` | Text auf Akzent |

**Das Spielfeld:**
- Es behält Holzboden und Zone. Holz und Zone werden etwas entsättigt, damit Pfeile und Figuren besser hervortreten.
- Dazu kommt ein zweiter Stil **„Flach“** (helles, neutrales Grau-Beige mit weißen Linien), wählbar im HUD (siehe 3.3).
- Figuren- und Pfeilfarben bleiben (Angriff, Verteidigung, Ball), damit gespeicherte Spielzüge gleich aussehen.

### 2.3 Schrift
- Barlow bleibt für den Text, Barlow Condensed nur noch für Zahlen auf Figuren und für die Seitenüberschrift.
- **Skala:** 12 · 14 · 16 · 20 · 24 px.
  - Abschnittstitel in der Seitenleiste: 13 px, Großbuchstaben mit etwas Sperrung, Farbe `--mute`. Wie in Profi-Software, statt großer Condensed-Überschriften.
- Zeiten, Zähler und Maße mit `font-variant-numeric: tabular-nums`.

### 2.4 Bausteine (einheitlich überall)
- **Knöpfe:**
  - Hauptknopf: gefüllt mit Akzent.
  - Zweitknopf: Rahmen `--rule`, Fläche `--card`.
  - Leiser Knopf: ohne Rahmen.
  - Gefahr: roter Text, beim Darüberfahren rote Fläche zu 10 %.
  - Höhe 36 px am Desktop, **mindestens 44 px bei Touch** (`@media (pointer: coarse)`).
- **Werkzeugleiste:**
  - Symbole auf einem 24-px-Raster mit 1,75 px Strich, alle im gleichen Stil.
  - Aktives Werkzeug: Akzent-Fläche zu 12 % plus Akzent-Symbol, kein gefülltes Dunkelblau.
  - Tooltip mit Name und Taste.
- **Segmentschalter, Eingaben, Auswahllisten:** gleiche Höhe, gleiche Radien, sichtbarer Fokus (2 px Akzent, 2 px Abstand).
- **Seitenleiste:**
  - Abschnitte lassen sich auf- und zuklappen (`<details>`).
  - Der Abschnitt „Auswahl“ steht immer oben und ist hervorgehoben, sobald etwas ausgewählt ist.
- **Leisten (Schritte, Video-Steuerung, Zeitleiste):** ohne eigene Karten-Schatten, mit 1-px-Linie abgesetzt.
- **Toasts:** dunkel, unten mittig, 14 px, höchstens zwei Zeilen.
- **Leere Zustände** (Bibliothek, Training, Video): eine schlichte Zeichnung in Linienstärke der Symbole, ein Satz, ein Knopf.

### 2.5 Bewegung
- Übergänge 120–180 ms, `ease-out`, nur für Zustandswechsel (Auf-/Zuklappen, Auswahl).
- Keine Federn, kein Hüpfen. Bei `prefers-reduced-motion: reduce` keine Übergänge.

### 2.6 Bereiche im Einzelnen
- **Kopfleiste:**
  - Links ein kleines, ruhiges Logo und der Name „Courtplan“.
  - Daneben die Bereiche als Textreiter mit Unterstrich in Akzentfarbe für den aktiven Bereich.
  - Rechts Status, Teilen und das neue Symbol **„Ansicht anpassen“** (siehe 3).
  - Höhe 56 px.
- **Taktiktafel:**
  - Das Feld bekommt so viel Platz wie möglich.
  - Die Kopfzeile über dem Feld ist eine schmale Leiste: Hinweis links in `--mute`, rechts Feldwahl, Rückgängig, Wiederholen, Löschen.
  - Die Schrittleiste zeigt kleine Vorschaubilder auf neutralem Grund.
- **Bibliothek:**
  - Raster aus ruhigen Karten mit Diagramm-Vorschau, Titel, Kategorie als kleines Etikett und Datum.
  - Filter als eine Zeile über dem Raster.
- **Training:**
  - Liste der Pläne links, Editor rechts.
  - Blöcke als Zeilen mit Dauer in Tabellenziffern und dezenten Trennlinien statt Karten.
- **Video:**
  - Video groß; Steuerleiste und Zeitleiste direkt darunter als eine zusammenhängende Fläche.
  - Seitenleiste mit zugeklappten Abschnitten, „Feld“ und die aktuelle „Szene“ offen.

## 3. HUD anpassen

### 3.1 Einstieg
- Symbol **„Ansicht anpassen“** (Schieberegler-Symbol) in der Kopfleiste, auf jeder Seite.
- Es öffnet ein **Seitenpanel** rechts, auf dem Handy ein Blatt von unten. Jede Änderung ist **sofort** im Hintergrund zu sehen (Live-Vorschau). Es gibt kein „Übernehmen“.
- Unten im Panel: „Auf Standard zurücksetzen“ (mit Rückfrage) und „Fertig“.
- Taste `,` mit Strg/⌘ öffnet das Panel.

### 3.2 Voreinstellungen (oben im Panel)

Vier Kacheln mit kleiner Skizze:

| Name | Gedacht für | Inhalt |
|---|---|---|
| **Standard** | Alltag | Alles wie im neuen Design |
| **Minimal** | Erfahrene | Nur Kernwerkzeuge, keine Hinweiszeile, Abschnitte zugeklappt, kompakte Dichte |
| **Präsentation** | Bildschirm in der Kabine, Beamer | Große Schrift, Seitenleiste aus, Werkzeugleiste klein, Schrittleiste groß, Nummern an den Linien immer sichtbar |
| **Spielfeldrand** | Handy/Tablet in der Halle | Große Bedienelemente (56 px), wenige Werkzeuge, hoher Kontrast, Werkzeugleiste unten |

Ändert man danach etwas, steht dort „Eigene Einstellung (aus Minimal)“. Die Voreinstellung lässt sich jederzeit neu wählen.

### 3.3 Einstellungen (Gruppen im Panel)

1. **Erscheinungsbild**
   - Hell / Dunkel / Wie System
   - Akzentfarbe aus 6 geprüften Farben: Orange (Standard), Blau, Petrol, Grün, Violett, Graphit. Jede hält in hell und dunkel mindestens 4,5 : 1 für Text auf Akzent und 3 : 1 gegen den Hintergrund.
   - Dichte: Kompakt / Normal / Groß. Steuert Abstände und Höhe der Bedienelemente; bei Touch nie unter 44 px.
   - Schriftgröße: 90 % / 100 % / 115 % / 130 %
2. **Werkzeugleiste**
   - Lage: Links / Rechts / Unten (auf dem Handy immer unten).
   - Größe: Klein (40 px) / Normal (48 px) / Groß (56 px).
   - Beschriftung: Nur Symbole / Symbol und Name.
   - Tastenkürzel an den Symbolen zeigen: an/aus.
   - **Welche Werkzeuge und in welcher Reihenfolge:**
     - Liste aller Werkzeuge mit Schalter (sichtbar ja/nein) und Griff zum Verschieben.
     - Verschieben geht per Ziehen **und** mit Knöpfen „nach oben / nach unten“, also auch mit Tastatur.
     - Trennlinien lassen sich einfügen und entfernen.
     - Getrennt für **Taktiktafel** und **Video** (zwei Reiter im Panel).
   - „Auswählen“ lässt sich nicht ausblenden.
   - Ausgeblendete Werkzeuge bleiben über ihr Tastenkürzel und über einen Knopf „Weitere“ (⋯) am Ende der Leiste erreichbar.
3. **Seitenleiste**
   - Lage: Rechts / Links / Ausgeblendet. Ausgeblendet heißt: ein Knopf öffnet sie als schwebendes Panel.
   - Breite: Schmal (280 px) / Normal (330 px) / Breit (400 px).
   - Abschnitte je Bereich mit Schalter (zeigen ja/nein), Reihenfolge (wie oben) und „anfangs zugeklappt“.
   - „Auswahl“ bleibt immer oben und erscheint, sobald etwas ausgewählt ist.
4. **Spielfeld**
   - Feldstil: Holz / Flach
   - Nummern der Reihenfolge an den Linien: Automatisch (wie heute) / Immer / Nie
   - Figurengröße: 90 % / 100 % / 120 %
   - Hinweiszeile über dem Feld: an/aus
   - Legende: in der Seitenleiste / ausgeblendet
5. **Schritte** (Taktiktafel)
   - Schrittleiste: Vorschaubilder / Nur Nummern (kompakt) / Ausgeblendet. Bei „Ausgeblendet“ bleiben ◀ ▶ und Abspielen sichtbar.
   - Abspieltempo der Animation: 0,75× / 1× / 1,5×
6. **Video**
   - Vorschaubilder in der Zeitleiste: an/aus
   - Pfeil-Balken unter der Zeitleiste: an/aus
   - Knöpfe der Steuerleiste einzeln zeigen/verbergen: Geschwindigkeit, Schleife, Szene, Zoom
   - Zeitleiste: Kompakt / Normal
   - Zeitanzeige mit Hundertstelsekunden: an/aus
7. **Fokus-Modus**
   - Ein Schalter und die Taste `F` blenden alles außer Feld bzw. Video aus, bis auf eine kleine schwebende Leiste mit Werkzeug, Rückgängig, Schritt bzw. Abspielen und „Fokus beenden“.
   - `Esc` beendet ihn.
   - Im Panel einstellbar: welche Elemente die schwebende Leiste hat.

### 3.4 Speichern und Daten
- **Ein Objekt** `HUD`, versioniert. Beispiel:
  ```js
  { v: 1, preset: 'standard'|'minimal'|'praesentation'|'rand'|'eigen', base: 'standard',
    theme: 'system'|'light'|'dark', accent: 'orange', density: 'normal', font: 100,
    tools: { tafel: { order: ['sel','o','d','b','k','c','|','move',…], hidden: [] },
             video: { order: […], hidden: [] }, pos: 'left', size: 48, labels: false, keys: false },
    side: { pos: 'right', width: 330,
            tafel: { order: ['selbox','legend','aufstellung','speichern'], hidden: [], closed: [] },
            video: { order: […], hidden: [], closed: [] } },
    board: { court: 'wood'|'flat', numbers: 'auto'|'always'|'never', tokenScale: 1, hint: true, legend: 'side' },
    steps: { strip: 'thumbs'|'numbers'|'hidden', speed: 1 },
    video: { thumbs: true, bars: true, ctl: { rate: true, loop: true, scene: true, zoom: true }, tl: 'normal', hundredths: true },
    focus: { bar: ['tool','undo','step','play'] } }
  ```
- **Gespeichert wird auf dem Gerät** unter `courtplan.hud` (localStorage, `ls.set`).
- **Wenn die Artefakt-Datenbank verfügbar ist**, zusätzlich als **ein** Datensatz in einer neuen Sammlung `prefs` (nur für die eigene Person lesbar). So folgt die Ansicht der Person auf andere Geräte.
  - Vorher prüfen, ob die neue Sammlung in den deklarierten Fähigkeiten des Artefakts erlaubt ist; sonst nur auf dem Gerät speichern und das im Bericht nennen.
  - Bei Konflikt gewinnt der neuere Stand.
- **Robust laden:**
  - Unbekannte Felder ignorieren, fehlende mit Standard füllen.
  - Unbekannte Werkzeug- oder Abschnitts-IDs verwerfen; neue Werkzeuge, die es in der Liste noch nicht gibt, am Ende der passenden Gruppe sichtbar anhängen.
  - Ungültige Werte (z. B. Schrift 500 %) auf Standard setzen.
- Das HUD-Objekt kommt **nicht** in Spielzüge, Pläne oder Videos. Geteilte Inhalte sehen bei anderen so aus, wie *deren* HUD es vorgibt.

### 3.5 Umsetzung (Vorgaben)
- **Steuerung über Attribute und Variablen an `<html>`**, nicht über viele Einzelklassen:
  - z. B. `data-density`, `data-tools`, `data-side`, `data-court-style`, `data-focus`
  - dazu `--ui-scale`, `--tool-size`, `--side-w`, `--acc`
- **Werkzeugleisten** werden aus `HUD.tools.*.order/hidden` gerendert (heute aus `TOOLS`/`VTOOLS`). Die Tastenkürzel hängen weiter an `TOOLS`, nicht an der sichtbaren Leiste.
- **Abschnitte der Seitenleiste** bekommen eine stabile `data-sec`-Kennung. Reihenfolge über CSS `order` oder Umhängen im DOM. Ausblenden über `hidden`; Zuklappen über `<details open>`.
- **Die Tastatur-Reihenfolge folgt der sichtbaren Reihenfolge.** Beim Verschieben im Panel wird die neue Position angesagt (`aria-live`).
- **Keine neuen Bibliotheken.** Die Datei bleibt ein einziges `index.html`.
- **Aufteilung:** Das Panel und die Logik in eine neue Datei `src/a7.js` (in `build.sh` vor `a6.js` einhängen), die CSS dazu in `head.html`.
- **Leistung:** Eine Änderung im Panel setzt nur Attribute bzw. Variablen und rendert höchstens die betroffene Leiste neu, nie das ganze Spielfeld.

## 4. Barrierefreiheit und Qualität (Pflicht)
- Kontrast: Text mind. 4,5 : 1, Bedienelemente und Fokusrahmen mind. 3 : 1, in hell und dunkel und für **jede** Akzentfarbe.
- Touch-Ziele mind. 44 × 44 px bei `pointer: coarse`, unabhängig von „Kompakt“.
- Alles im Panel per Tastatur bedienbar. Schalter sind echte `<input type="checkbox" role="switch">` oder `<button aria-pressed>`, Auswahlen echte Radiogruppen.
- Kein waagerechtes Scrollen der Seite bei 360 px Breite (die Zeitleiste darf in sich scrollen).
- Dunkelmodus gleichwertig, keine Elemente, die nur hell geprüft wurden.

## 5. Vorgehen
1. **Bestand aufnehmen:** Screenshots aller vier Bereiche in hell und dunkel, Desktop (1400 × 950) und Handy (390 × 844). Ablegen unter `screenshots/vorher-*.png`.
2. **Tokens und Bausteine** umstellen (Abschnitt 2), dann Bereich für Bereich angleichen.
3. **HUD-Panel und Datenmodell** bauen (Abschnitt 3), zuerst Werkzeugleiste und Seitenleiste, dann Spielfeld, Schritte, Video, Fokus-Modus, Voreinstellungen.
4. **Testen** (Abschnitt 6), Screenshots `screenshots/nachher-*.png` in denselben Größen.
5. **Bericht** `AENDERUNGEN-DESIGN.md` schreiben: Vorher/Nachher, alle Einstellungen, Abweichungen von diesem Prompt mit Grund, offene Punkte.

## 6. Abnahme
- Alle bestehenden Playwright-Tests laufen unverändert durch:
  - Tafel, Pfeile, Bibliothek, Training, Dunkelmodus
  - Video (Erkennung, Einmessen, Timing, Export, Handy)
  - Ballwechsel beim Pass

  Muss ein Test wegen geänderter Optik angepasst werden, dann nur der Teil, der Pixel oder Farben misst. Das wird im Bericht begründet.
- **Neuer Test `hud-test.js`**, prüft mindestens:
  1. Jede Voreinstellung wirkt sofort und übersteht ein Neuladen.
  2. Werkzeug ausblenden: Es fehlt in der Leiste, ist über „Weitere“ und über sein Tastenkürzel erreichbar; „Auswählen“ lässt sich nicht ausblenden.
  3. Reihenfolge per Tastatur ändern: Leiste und Tab-Reihenfolge folgen.
  4. Seitenleiste links, rechts und ausgeblendet; Abschnitt ausblenden und zuklappen; „Auswahl“ erscheint bei Auswahl trotzdem oben.
  5. Feldstil „Flach“ und Nummern „Immer/Nie“ ändern die Tafel, nicht die gespeicherten Spielzüge.
  6. Fokus-Modus mit `F` an, mit `Esc` aus; die schwebende Leiste funktioniert.
  7. Kaputtes oder veraltetes `courtplan.hud` (falscher Typ, unbekannte IDs, `v: 0`) führt zu Standardwerten ohne Fehler.
  8. Zurücksetzen stellt den Standard her.
  9. Kontrastprüfung aller Akzentfarben in hell und dunkel (berechnet, nicht geschätzt).
  10. Handy: Panel als Blatt von unten, Ziele ≥ 44 px, kein waagerechtes Scrollen.
- Keine Fehler in der Konsole.
- Der Gesamteindruck: Ein Screenshot der Taktiktafel im Standard soll neben einer professionellen Analyse-Software nicht verspielt wirken. Lege dazu die Vorher/Nachher-Bilder im Bericht nebeneinander.

## 7. Nicht Teil dieses Auftrags
- Neue Funktionen auf Tafel, in Bibliothek, Training oder Video.
- Änderungen am Datenformat von Spielzügen, Plänen und Videos.
- Neue Schriftarten oder externe Bibliotheken.
- Ein eigener Logo-Entwurf (das bestehende Logo nur ruhiger einsetzen: kleiner, einfarbig auf heller Kopfleiste).
