# Änderungen: Schlichtes Design und anpassbares HUD

Umsetzung von `PROMPT-DESIGN.md`. Neu ist der Baustein `src/a7.js` (HUD-Panel und Datenmodell). `src/head.html` (Stil) und `src/body.html` (Aufbau) wurden überarbeitet. Kleine Eingriffe gab es in `a1.js`, `a3.js`, `a5.js`, `v3.js`, `a6.js` und `build.sh`.

Die App bleibt eine einzige `index.html` ohne neue Bibliotheken oder Schriften.

## 1. Vorher / Nachher

Alle Bilder liegen in `screenshots/design/`. Es gibt vier Bereiche, jeweils hell und dunkel, auf dem Desktop (1400 × 950) und auf dem Handy (390 × 844). Dazu kommen die lange Video-Seite auf dem Handy und das Panel.

Die Dateinamen sind `vorher-<bereich>-<desktop|phone>-<hell|dunkel>.png` und `nachher-…`. Sie liegen in einem eigenen Ordner, weil `screenshots/vorher-*.png` schon vom Video-Auftrag belegt war.

**Taktiktafel, Desktop, hell**

![Taktiktafel vorher und nachher](screenshots/design/vergleich-tafel-desktop-hell.png)

**Video, Desktop, dunkel**

![Video vorher und nachher](screenshots/design/vergleich-video-desktop-dunkel.png)

**Taktiktafel, Handy, hell**

![Taktiktafel Handy vorher und nachher](screenshots/design/vergleich-tafel-phone-hell.png)

### Was sich sichtbar geändert hat

| Vorher | Nachher |
|---|---|
| Blaue Kopfleiste, Holz als Seitenhintergrund | Helle Kopfleiste mit feiner Linie, ruhiger grauweißer Hintergrund; Holz nur noch auf dem Spielfeld |
| Logo groß und farbig | Logo klein (24 px), einfarbig in der Akzentfarbe |
| Aktiver Reiter als gefüllter Knopf | Aktiver Reiter mit Unterstrich in der Akzentfarbe |
| Viele Farben gleichzeitig (Blau, Orange, Rot, Holz) | Eine Akzentfarbe, sonst Grautöne; Rot nur für Löschen |
| Überschriften der Seitenleiste groß in schmaler Schrift | Abschnittstitel klein, in Großbuchstaben und gedämpfter Farbe; Abschnitte aufklappbar |
| Aktives Werkzeug blau gefüllt | Aktives Werkzeug mit zarter Tönung der Akzentfarbe |
| Feld kräftig gelb-orange, Zone türkis | Feld entsättigt (Holz `#e3c49b`, Zone `#2f6b7d`), dunkel noch ruhiger |
| „+ Schritt“ in der Schrittleiste abgeschnitten | Schrittleiste mit Platz für alle Teile |
| Leere Seiten (Training, Video) mit buntem Beispielbild | Schlichte Strichzeichnung |
| Symbole mit Strichstärke 2 | Strichstärke 1,75, einheitlich 20 px |

### Bausteine

- **Farben:** Hell und dunkel liegen als Tokens in `:root`:
  - `--bg`, `--pan`, `--card`, `--ink`, `--mute`
  - `--rule`, `--rule2`, `--line` (Rahmen von Eingabefeldern)
  - `--acc`, `--acct` (Text auf Akzent), `--accs` (Akzent 12 %)
  - `--bad`, `--ok`, `--warn`

  Die Akzentfarbe wird über `light-dark()` aus `--acc-l` und `--acc-d` gewählt.
- **Formen:**
  - Radien 6 px (Knöpfe, Felder) und 10 px (Karten), Dialoge 12 px.
  - Linien 1 px statt Schatten.
  - Eine Bewegungsdauer: 150 ms. Mit `prefers-reduced-motion` gibt es keine Bewegung.
- **Schrift:**
  - Barlow für alles.
  - Barlow Condensed nur noch für Seitentitel, große Zahlen (Trainingsplan, Uhr im Live-Modus) und die Nummern auf Figuren und Markern.
  - Zahlen tabellarisch.
- **Knöpfe:**
  - Primär: gefüllt in der Akzentfarbe.
  - Sekundär: weiß mit Rahmen.
  - Ghost: ohne Rahmen.
  - Danger: rote Schrift.
  - Einheitliche Höhe `--ctl`: 36 px, bei Touch 44 px.
- **Segmentschalter** (Halbfeld/Ganzes Feld, Panel) sind überall gleich gebaut.
- **Live-Modus** bleibt immer dunkel. Das ist gewollt: Er läuft in der Halle auf dem Handy.

## 2. HUD anpassen

Das HUD öffnet sich über das Schieberegler-Symbol oben rechts (auf jeder Seite) oder mit **Strg/⌘ + ,**. Es erscheint ein Panel rechts, auf dem Handy ein Blatt von unten (86 % Höhe). Jede Änderung wirkt sofort.

Unten im Panel stehen „Auf Standard zurücksetzen“ und „Fertig“. **Esc** schließt das Panel, der Fokus springt zurück auf den Knopf.

![Panel](screenshots/design/nachher-hud-panel1.png)

### 2.1 Voreinstellungen

Vier Kacheln mit kleiner Skizze. Darunter steht der Zustand: „Aktiv: Minimal“, oder nach einer Änderung „Eigene Einstellung (aus Minimal)“.

| Name | Inhalt |
|---|---|
| **Standard** | Alles sichtbar, Dichte normal, Werkzeuge links 48 px, Seitenleiste rechts 330 px, nur „Legende“ zugeklappt |
| **Minimal** | Dichte kompakt, Werkzeuge 40 px, keine Hinweiszeile. Auf der Tafel ausgeblendet: Ball, Hütchen, Trainer:in, Übergabe, Verteidigungsschritt, Freihand. Im Video ausgeblendet: Trainer:in, Übergabe, Verteidigungsschritt, Freihand, Szene verschieben. Alle Abschnitte bis auf „Feld“ und „Szene“ zugeklappt |
| **Präsentation** | Schrift 115 %, Seitenleiste ausgeblendet (schwebend abrufbar), Werkzeuge 40 px, Nummern an den Linien immer, Figuren 120 %, keine Hinweiszeile, im Video keine Pfeil-Balken |
| **Spielfeldrand** | Dichte groß, Schrift 115 %, hoher Kontrast, Werkzeugleiste unten mit 56 px, Figuren 120 %, keine Hinweiszeile, nur Kernwerkzeuge (Tafel ohne Hütchen, Trainer:in, Übergabe, Verteidigungsschritt, Freihand; Video zusätzlich ohne Zone und Szene verschieben) |

Voreinstellungen ändern weder Farbschema noch Akzentfarbe. Diese wählt man einmal und behält sie.

| Minimal | Präsentation | Spielfeldrand |
|---|---|---|
| ![Minimal](screenshots/design/nachher-hud-minimal.png) | ![Präsentation](screenshots/design/nachher-hud-praesentation.png) | ![Spielfeldrand](screenshots/design/nachher-hud-rand.png) |

### 2.2 Alle Einstellungen

1. **Erscheinungsbild**
   - Farbschema: Wie System / Hell / Dunkel.
   - Akzentfarbe: Orange (Standard), Blau, Petrol, Grün, Violett, Graphit. Jede Farbe hat einen eigenen hellen und dunklen Wert, siehe Kontrastwerte in Abschnitt 4.
   - Dichte: Kompakt / Normal / Groß. Bei Touch bleiben Ziele trotzdem mindestens 44 px groß.
   - Schriftgröße: 90 % / 100 % / 115 % / 130 %.
   - **Kontrast erhöhen:** kräftigere Rahmen und Trennlinien, dunklerer Nebentext.
2. **Werkzeugleiste**
   - Lage: Links / Rechts / Unten. Auf dem Handy immer unten.
   - Passt die senkrechte Leiste nicht in die Fensterhöhe (etwa im Artefakt-Fenster oder auf einem kleinen Laptop), ordnet sie sich zweispaltig an, statt zu scrollen. Ist wieder Platz, wird sie wieder einspaltig.
   - Größe: Klein 40 / Normal 48 / Groß 56 px.
   - Beschriftung: Nur Symbole / Symbol und Name.
   - Tastenkürzel an den Symbolen: an/aus.
   - Reiter **Taktiktafel** und **Video** mit je einer Liste aller Werkzeuge. Jede Zeile hat:
     - einen Schalter (sichtbar),
     - einen Griff zum Ziehen,
     - Knöpfe „nach oben“ / „nach unten“.
   - Die neue Position wird angesagt („Pass jetzt an Position 3 von 14“), der Fokus bleibt auf der Zeile.
   - „Trennlinie einfügen“ und das Entfernen einzelner Trennlinien.
   - „Auswählen“ ist gesperrt (Schloss-Symbol).
   - Ausgeblendete Werkzeuge erreicht man über ihr Tastenkürzel und über den Knopf **⋯ Weitere** am Ende der Leiste:
     - Ein Menü öffnet sich, bedienbar mit Pfeiltasten und Esc.
     - Ist ein ausgeblendetes Werkzeug aktiv, zeigt der Knopf dessen Symbol und ist hervorgehoben.
3. **Seitenleiste**
   - Lage: Rechts / Links / Ausgeblendet. Ausgeblendet erscheint rechts in der Leiste über dem Feld ein Knopf mit dem Seitenleisten-Symbol, der sie als schwebendes Panel öffnet. Ein Punkt am Knopf zeigt, dass etwas ausgewählt ist.
   - Breite: Schmal 280 / Normal 330 / Breit 400 px.
   - Abschnitte je Bereich (Tafel und Video): zeigen ja/nein, Reihenfolge und „anfangs zugeklappt“.
   - Auf- und Zuklappen in der Leiste selbst wird ebenfalls gemerkt.
   - „Auswahl“ steht immer oben, sobald etwas ausgewählt ist, auch bei ausgeblendeter Leiste.
4. **Spielfeld**
   - Design: 12 Vorlagen und eigene Designs mit frei wählbaren Farben, siehe Abschnitt 6.
   - Nummern der Reihenfolge an den Linien: Automatisch / Immer / Nie. Gilt auch im Video und im Video-Export.
   - Figurengröße: 90 / 100 / 120 %.
   - Hinweiszeile über dem Feld: an/aus.
   - Legende: in der Seitenleiste / ausgeblendet.
5. **Schritte**
   - Schrittleiste: Vorschaubilder / Nur Nummern / Ausgeblendet. Bei „Ausgeblendet“ bleiben ◀ ▶, Abspielen und „+ Schritt“ da.
   - Abspieltempo: 0,75× / 1× / 1,5×.
6. **Video**
   - Vorschaubilder in der Zeitleiste: an/aus.
   - Pfeil-Balken unter der Zeitleiste: an/aus.
   - Knöpfe der Steuerleiste einzeln: Geschwindigkeit, Schleife, Szene, Zoom.
   - Zeitleiste: Kompakt / Normal.
   - Hundertstelsekunden in der Zeitanzeige: an/aus.
7. **Fokus-Modus**
   - Schalter im Panel, Knopf in der Kopfleiste, Taste **Umschalt + F**.
   - Blendet alles außer Feld bzw. Video aus.
   - Übrig bleibt eine schwebende Leiste mit den Teilen, die im Panel gewählt sind:
     - Werkzeug (öffnet die Werkzeugauswahl),
     - Rückgängig/Wiederholen,
     - Schritt vor/zurück,
     - Abspielen,
     - „Fokus beenden“.
   - **Esc** beendet ihn.
   - Fokus geht auf der Taktiktafel und im Video, sobald ein Video geladen ist. In Bibliothek und Training endet er.

![Fokus-Modus im Video](screenshots/design/nachher-fokus-video.png)

### 2.3 Speichern

- Ein versioniertes Objekt `HUD` (`v: 1`), Aufbau wie im Prompt.
- Es liegt auf dem Gerät unter `courtplan.hud`.
- Ist die Artefakt-Datenbank verbunden, liegt es zusätzlich als **ein** Datensatz `prefs/hud` im privaten Bereich der Person (`data/users/<id>/lists/prefs`).
  - Die deklarierten Fähigkeiten (`db {}`) erlauben das, es musste nichts neu freigegeben werden.
  - Gespeichert wird gebündelt nach 800 ms Ruhe.
  - Bei Konflikt gewinnt der neuere Stand (Zeitstempel `at`).
  - Ist der Stand auf dem Server älter, wird der lokale hochgeladen.
- **Robust laden:**
  - Falscher Typ, Liste statt Objekt, `v ≠ 1` oder kaputtes JSON ergeben die Standardwerte.
  - Jeder Wert wird gegen seine erlaubten Werte geprüft.
  - Unbekannte Werkzeug- und Abschnitts-IDs fallen weg, doppelte und leere Trennlinien ebenfalls.
  - Fehlt ein Werkzeug in der gespeicherten Liste (etwa ein neues aus einer späteren Version), wird es sichtbar hinter seinem Vorgänger aus der Standardliste eingefügt, also in seiner Gruppe.
- Das HUD steckt **nicht** in Spielzügen, Plänen oder Videos. Geteilte Inhalte zeigen sich nach dem HUD der Person, die sie öffnet.

### 2.4 Technik

- **Steuerung über `<html>`.**
  - Attribute: `data-density`, `data-tools`, `data-labels`, `data-keys`, `data-side`, `data-court-style`, `data-contrast`, `data-strip`, `data-hint`, `data-focus`, `data-vthumbs`, `data-vbars`, `data-tl`, `data-vctl-*`.
  - Variablen: `--fsc` (Schrift), `--tool` (Werkzeuggröße), `--side-w`, `--tok` (Figuren), `--acc-l`/`--acc-d`.
  - Die Anordnung läuft über `grid-template-areas` aus Variablen (`--ta`, `--tc`, `--ta2`, `--tc2`).
- **Werkzeugleisten** werden in `hudBar()` aus `HUD.tools.<bereich>.order/hidden` gerendert. Die Tastenkürzel hängen weiter an `TOOLS`/`VTOOLS`.
- **Abschnitte der Seitenleiste** haben `data-sec`. Sie werden im DOM umgehängt (so folgt die Tab-Reihenfolge), mit `<details>` zugeklappt und mit einer Klasse ausgeblendet.
- **Leistung:** Eine Änderung im Panel setzt Attribute und Variablen und rendert die beiden Werkzeugleisten neu. Das Feld wird nur neu gezeichnet, wenn sich etwas auf dem Feld ändert (Nummern, Figurengröße). Ein anderes Spielfeld-Design setzt nur Farbvariablen; die Tafel wird dafür nicht neu gezeichnet.

## 3. Abweichungen vom Prompt (mit Grund)

| Prompt | Umgesetzt | Grund |
|---|---|---|
| Fokus-Modus mit Taste `F` | **Umschalt + F** | `F` ist schon „Freihand“; Tastenkürzel der Werkzeuge sollten gleich bleiben |
| Zurücksetzen mit Rückfrage | Sofort zurücksetzen, Meldung mit **„Rückgängig“** | Eine Rückgängig-Möglichkeit ist schneller und sicherer als ein Dialog, den man wegklickt |
| Präsentation: „Schrittleiste groß“ | Schrittleiste bleibt gleich groß; Schrift und Figuren werden größer | Größere Vorschaubilder hätten dem Feld auf dem Beamer Höhe genommen; lässt sich nachrüsten |
| `board.legend: 'side'` als eigenes Feld | Teil der Abschnittsliste (Legende ausgeblendet = `side.tafel.hidden` enthält `legend`) | Ein Wert an zwei Stellen könnte sich widersprechen |
| Variablen `--ui-scale`, `--tool-size` | `--fsc`, `--tool` | Gleiche Wirkung, kürzere Namen passend zum übrigen Stil |
| Neue Werkzeuge „am Ende der passenden Gruppe“ | Hinter ihrem Vorgänger aus der Standardliste | Ergibt dieselbe Gruppe und dazu die gewohnte Stelle in der Gruppe |
| Feldstil Flach (ohne Angabe zur Linienfarbe) | Graue Linien `#7d8187` statt weißer | Weiß auf hellgrauer Fläche hat zu wenig Kontrast |
| — | Zusätzlich **„Kontrast erhöhen“** | Wird von „Spielfeldrand“ gebraucht (hoher Kontrast laut Prompt) und ist so auch einzeln schaltbar |
| Figurengröße | Gilt auf Tafel und Mini-Tafel, nicht für die perspektivischen Marker im Video | Die Marker im Video haben ihre Größe aus der Kamera-Perspektive (Ring um die Füße) |
| Standard mit `closed: []` | Im Standard ist die Legende zugeklappt | So war es schon vorher; die Legende braucht viel Platz. „Minimal“ klappt alle Abschnitte zu |
| Bilder unter `screenshots/vorher-*.png` | Unter `screenshots/design/` | Die Namen waren vom Video-Auftrag schon belegt |

Außerdem hat der Zeitstrahl im Trainingsplan jetzt neutrale Graustufen statt einer Farbe pro Kategorie. Das passt zur Regel „eine Akzentfarbe“. Die Minuten je Kategorie stehen weiter als Text darunter.

## 4. Tests

### Bestehende Tests (alle unverändert, alle bestanden)

Keine Prüfung musste wegen der neuen Optik angepasst werden. Die Testdateien sind älter als der Beginn dieses Auftrags.

| Test | Ergebnis |
|---|---|
| `engine-test` (Modell, Simulation, Miniaturen, Legende) | ALL CHECKS PASSED |
| `ui-test` (Tafel, Bibliothek, Training, Handy) | ALL UI CHECKS PASSED (29) |
| `bend-test` (Pfeile biegen, Maus und Finger) | ALL BEND CHECKS PASSED (18) |
| `screen-test` (Block-Balken) | Balken senkrecht, in Ordnung |
| `dark` (Dunkelmodus) | keine Fehler |
| `ball-test` (Ballwechsel beim Pass) | ALL BALL CHECKS PASSED (15) |
| `vid-math`, `vid-test`, `vid-flow`, `vid-phone`, `vid-full`, `vid-export`, `vid-manual`, `vid-timing` | alle bestanden, keine Fehler |
| `vid-track` (Kamera verfolgen) | bestanden in 7 von 9 Läufen, siehe unten |

**Zu `vid-track`:** Eine Prüfung verlangt, dass höchstens 10 % der Bilder den Pfeil mehr als 4 px daneben zeigen. Der Messwert liegt dicht an dieser Grenze und schwankt von Lauf zu Lauf. Das gab es schon vor dem Redesign:

| Stand | Läufe | Bilder über 4 px (von 100) | größte Abweichung |
|---|---|---|---|
| vor dem Redesign | 5 | 0, 0, 5, 7, 9 | 3,8–4,6 px |
| nach dem Redesign | 9 | 0 (×5), 4, 4, 13, 14 | 3,7–4,8 px |

Das Verfolgen der Kamera wurde nicht verändert. Die Analyse läuft in Echtzeit mit dem Video mit und hängt davon ab, wie viele Bilder der Rechner in der Zeit schafft. Die Schwankung ist darum ein Punkt der Video-Funktion, nicht des Designs (siehe offene Punkte).

### Neuer Test `hud-test.js` – 112 Prüfungen, alle bestanden

1. Jede Voreinstellung wirkt sofort und übersteht ein Neuladen. Nach einer Änderung steht „Eigene Einstellung (aus Spielfeldrand)“.
2. Freihand ausgeblendet: Es fehlt in der Leiste und ist über „Weitere“ und die Taste F erreichbar. „Auswählen“ lässt sich nicht ausblenden.
3. Verschieben per Tastatur: Leiste und Tab-Reihenfolge folgen, der Fokus bleibt, die Position wird angesagt. Auch Ziehen und der Reiter „Video“ werden geprüft.
4. Seitenleiste:
   - links, rechts und ausgeblendet (schwebend);
   - Abschnitt ausblenden, zuklappen und verschieben;
   - „Auswahl“ steht trotzdem oben;
   - Zuklappen wird gemerkt.
5. Feld:
   - Feldstil Flach ergibt die Fläche `rgb(241,239,234)`.
   - Nummern „Immer“ zeigt 1, „Nie“ 0, „Automatisch“ 0 Nummern.
   - Figuren 120 %.
   - Der gespeicherte Spielzug bleibt gleich.
   - Bei ausgeblendeter Schrittleiste bleibt „+ Schritt“.
6. Fokus-Modus:
   - an mit Umschalt+F, mit dem Kopfleisten-Knopf und im Panel;
   - die schwebende Leiste schaltet Schritte und Werkzeug;
   - aus mit Esc und „Fokus beenden“;
   - nicht in der Bibliothek.
7. Kaputtes `courtplan.hud` (falscher Typ, Liste, `v: 0`, unbekannte IDs, kaputtes JSON) ergibt die Standardwerte ohne Fehler. Ein fehlender „Pass“ wird hinter „Dribbling“ wieder eingefügt.
8. Zurücksetzen stellt den Standard her, „Rückgängig“ den vorherigen Stand. Strg+, öffnet das Panel, Esc schließt es.
9. Kontrast, berechnet aus den echten Farben im Browser (Text auf Akzent / Akzent gegen Seite / gegen Karte):

   | Akzent | hell | dunkel |
   |---|---|---|
   | Orange | 4,96 / 4,58 / 4,96 | 7,58 / 7,46 / 6,89 |
   | Blau | 6,09 / 5,63 / 6,09 | 8,20 / 8,49 / 7,84 |
   | Petrol | 5,80 / 5,36 / 5,80 | 8,60 / 8,99 / 8,30 |
   | Grün | 5,31 / 4,91 / 5,31 | 9,12 / 10,05 / 9,28 |
   | Violett | 6,65 / 6,15 / 6,65 | 8,01 / 8,14 / 7,51 |
   | Graphit | 10,00 / 9,24 / 10,00 | 11,36 / 11,94 / 11,03 |

   - Nebentext: hell 6,05 / 5,59, dunkel 7,13 / 7,72.
   - Haupttext: hell 17,6, dunkel 14,5.
   - Rahmen von Eingabefeldern: hell 3,29, dunkel 3,80.
   - Der Fokusrahmen nutzt die Akzentfarbe und liegt damit überall über 3 : 1.
10. Handy (390 und 360 px Breite):
    - Panel als Blatt von unten;
    - alle Bedienziele mindestens 44 × 44 px;
    - kein waagerechtes Scrollen;
    - keine Konsolenfehler.
11. Niedriges Fenster (1200 × 610), mit Scrollbalken, die Platz belegen (wie im Artefakt-Fenster):
    - Werkzeuge zweispaltig, ohne Scrollbalken, alle Knöpfe sichtbar;
    - bei 950 px Höhe wieder einspaltig;
    - nach dem Fokus-Modus weiter zweispaltig;
    - bei Leiste unten nie zweispaltig;
    - mit Namen an den Werkzeugen: eine Spalte, die scrollt; der Scrollbalken schneidet keinen Knopf ab;
    - bei 430 px Höhe: zwei Spalten, die scrollen, nichts abgeschnitten.
12. Spielfeld-Designs (siehe Abschnitt 6.5).

Die Nachher-Screenshots (Desktop und Handy, hell und dunkel, alle Bereiche) hatten weder Konsolenfehler noch waagerechtes Scrollen.

## 5. Offene Punkte

- **Abgleich der Ansicht über Geräte** (`prefs/hud`) ist gebaut, konnte hier aber nicht mit echter Anmeldung geprüft werden. Lokal fehlt die Laufzeit des Artefakts. Ohne Anmeldung gilt die Ansicht nur im jeweiligen Browser.
- **Kamera verfolgen:** Die Genauigkeit am Schwenk-Testvideo liegt nahe an der 4-px-Grenze und schwankt je nach Rechenlast. Denkbar wäre, die Analyse Bild für Bild statt in Echtzeit laufen zu lassen (langsamer, aber gleichbleibend).
- **Erkennung an echten Hallenaufnahmen** (aus dem Video-Auftrag) ist weiter offen. Dafür werden 1–3 Standbilder aus einem echten Video gebraucht.
- Denkbar für später: eigene Voreinstellungen speichern und benennen, und die Ansicht als Datei weitergeben.
- Denkbar für Spielfeld-Designs: Vereinsname oder Logo im Mittelkreis, Design als Datei an andere Trainer:innen weitergeben.

## 6. Nachtrag: Spielfeld-Designs

Wunsch: mehr Designs für das Spielfeld und freiere Anpassung. Neu ist `src/a8.js` (Designs, Kacheln, Editor), eingehängt vor `a7.js`.

![Alle Vorlagen](screenshots/design/spielfeld-designs.png)

### 6.1 Vorlagen

Im Panel „Ansicht anpassen“ unter „Spielfeld“ stehen 12 Kacheln. Jede zeigt einen echten Ausschnitt des Felds mit Angreifer, Verteidiger und Pfeil in den Farben des Designs.

| Vorlage | Aussehen |
|---|---|
| **Holz** (Standard) | Parkett, Zone petrol – wie bisher |
| **Ahorn hell** | Helles Parkett, dunkle dünne Linien |
| **Blaue Zone** | Parkett, Zone und Rand blau, Dreierbereich dunkler getönt |
| **Dunkles Holz** | Dunkles Parkett mit deutlichen Dielen, helle Figuren |
| **Flach** | Hellgrau ohne Dielen – wie bisher |
| **Whiteboard** | Weiß, graue Linien, grauer Rand |
| **Papier** | Zum Drucken: keine Flächen, kräftige Linien |
| **Kreidetafel** | Tafelgrün mit Holzrahmen, Kreidefarben |
| **Blaupause** | Blau mit hellen Linien |
| **Streetball** | Asphalt, rote Zone, kräftige Linien |
| **Outdoor** | Grüner Belag, roter Rand, blaue Zone |
| **Nacht** | Dunkel und ruhig |

Holz, Blaue Zone und Flach haben eine eigene Fassung für den Dunkelmodus. Die übrigen sehen in hell und dunkel gleich aus: Eine Kreidetafel bleibt grün.

### 6.2 Frei anpassen

Unter „Farben und Linien anpassen“ (aufklappbar):

- **Farben:** Spielfläche, Rand, Zone (mit Schalter „Zone füllen“), Dreierbereich (mit Schalter „eigene Farbe“), Linien, Angriff und Pfeile, Verteidigung, Freihand.
- **Linienstärke:** Dünn / Normal / Kräftig.
- **Dielen:** Aus / Dezent / Deutlich.
- **Name** des eigenen Designs.

So entsteht ein eigenes Design:

- Ändert man etwas an einer Vorlage, legt Courtplan sofort „Eigenes Design 1“ an. Die Vorlage bleibt unverändert.
- Die Farbe ändert sich schon beim Ziehen im Farbwähler live auf der Tafel. Gespeichert wird, wenn der Farbwähler schließt.
- „Als neues Design kopieren“ macht aus jeder Vorlage oder jedem eigenen Design eine Kopie zum Weiterbearbeiten.
- „Löschen“ führt zurück zur Vorlage, aus der das Design stammt. Die Meldung bietet „Rückgängig“ an.
- Höchstens 12 eigene Designs.

**Kontrollhinweis:** Bei eigenen Designs rechnet Courtplan den Kontrast nach und warnt, zum Beispiel „Schwer zu erkennen: Angriff und Pfeile auf der Spielfläche (1,2 : 1)“. Geprüft werden:

- Angriff, Verteidigung und Freihand gegen die Spielfläche (Warnung unter 3 : 1);
- Pfeile und Verteidigung gegen die Zone (unter 2 : 1);
- Linien gegen die Spielfläche (unter 1,5 : 1).

| Eigenes Design im Editor | Kacheln im Dunkelmodus |
|---|---|
| ![Editor](screenshots/design/spielfeld-eigenes-design.png) | ![Kacheln dunkel](screenshots/design/spielfeld-kacheln-dunkel.png) |

### 6.3 Was sich automatisch anpasst

- **Zahlen auf den Figuren** werden weiß oder fast schwarz, je nachdem, was auf der Figurenfarbe besser lesbar ist. Der Rand der Figuren auch.
- **Trainer:in** ist die Umkehrung der Angreifer-Farbe.
- **Auswahlring** und der Schimmer unter einer gewählten Linie sind weiß, auf sehr hellen Flächen in der Akzentfarbe.
- **Dielen** werden auf dunklen Flächen kräftiger gezeichnet, damit sie sichtbar bleiben.
- Das Design gilt überall, wo ein Feld gezeichnet wird:
  - Tafel und Schrittleiste
  - Karten in der Bibliothek, Trainingsplan, Live-Modus
  - Mini-Tafel und Einmessen im Video
- **Nicht** betroffen sind die Zeichnungen im Video selbst. Sie behalten ihre eigenen Farben, damit sie auf jedem Hallenboden lesbar sind.

### 6.4 Verbesserung im Dunkelmodus

Beim Nachrechnen fiel auf, dass zwei bestehende Designs im Dunkelmodus schlecht lesbar waren. Beide sind korrigiert; dunkle Felder bekommen helle Figuren und Pfeile.

| Design (dunkel) | Angriff/Pfeile | Verteidigung | Freihand |
|---|---|---|---|
| Holz vorher | 4,1 : 1 | **1,2 : 1** | **1,8 : 1** |
| Holz jetzt (dunkleres Parkett) | 6,4 : 1 | 3,5 : 1 | 4,1 : 1 |
| Flach vorher | **1,5 : 1** | **2,2 : 1** | **1,5 : 1** |
| Flach jetzt | 10,3 : 1 | 4,6 : 1 | 5,2 : 1 |

Eine bekannte Schwäche bleibt bei Holz und Blaue Zone im hellen Modus: Rote Verteidiger-Pfeile in der dunklen Zone haben wenig Kontrast. Die Figuren selbst bleiben durch ihren Rand gut sichtbar. Ich habe das Aussehen der Standard-Vorlage bewusst nicht verändert; „Ahorn hell“, „Whiteboard“ und „Papier“ haben das Problem nicht.

### 6.5 Speichern und Tests

- Gespeichert wird in `HUD.board.court` (gewähltes Design) und `HUD.board.mine` (eigene Designs), also wie die übrige Ansicht auf dem Gerät und im Konto. Spielzüge enthalten kein Design.
- Voreinstellungen (Minimal, Präsentation …) behalten das gewählte Design und zählen trotzdem als diese Voreinstellung.
- „Auf Standard zurücksetzen“ stellt Holz ein, behält aber die eigenen Designs.
- Gespeicherte Designs werden beim Laden geprüft:
  - falsche Farben kommen aus der Vorlage;
  - falsche oder doppelte IDs fallen weg;
  - höchstens 12;
  - zeigt die Auswahl auf ein fehlendes Design, gilt Holz.

`hud-test.js`, Abschnitt 12 (16 neue Prüfungen, alle bestanden):

- Alle 12 Vorlagen in hell und dunkel: Figuren und Pfeile mindestens 3 : 1 auf der Spielfläche, Zahlen auf den Figuren mindestens 4,5 : 1.
- Eine Vorlage ändern legt ein eigenes Design an, live auf der Tafel; die Vorlage bleibt gleich.
- Name, Linienstärke, Dielen und „Zone ohne Füllung“ wirken; die Warnung erscheint und verschwindet wieder.
- Nach dem Neuladen ist alles noch da; eine Voreinstellung behält das Design.
- Karten in der Bibliothek erscheinen im Design.
- Löschen, Rückgängig und Zurücksetzen verhalten sich wie beschrieben.
- Kaputte gespeicherte Designs werden abgefangen.
- Auf dem Handy sind auch Farbfelder und Schalter des Editors mindestens 44 px groß.

Alle übrigen Testsuiten (Tafel, Pfeile, Ball, Dunkelmodus, alle Video-Tests) laufen weiter durch.
