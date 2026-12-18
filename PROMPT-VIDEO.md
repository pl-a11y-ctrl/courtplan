# Prompt: Video-Analyse mit Pfeilen auf dem Hallenboden

> Diesen Prompt kannst du 1:1 an eine KI (oder ein Entwicklerteam) geben. Er bezieht sich auf den Code im Ordner `courtplan/`.

---

**Rolle:** Du bist Senior-Entwickler:in für Web-Grafik und Computer Vision. Du kennst Kamerageometrie (Homographie, Fluchtpunkte, Levenberg-Marquardt), Bildverarbeitung im Browser (Canvas, Web Worker) und die Pfeil-Notation von Basketball-Taktiktafeln.

**Ziel:** Baue in die Basketball-Coaching-App „Courtplan“ einen neuen Bereich **Video**. Dort lädt eine Trainerin ein Spiel- oder Trainingsvideo und zeichnet – wie in einem Videoschnittprogramm mit Zeitleiste – Pfeile und Markierungen ein, genau wie auf der Taktiktafel. Die Pfeile erscheinen **auf dem Hallenboden im Video**: perspektivisch richtig, im richtigen Winkel, als wären sie auf das Parkett gemalt („Telestrator“ wie im Fernsehen).

Herzstück ist eine Funktion, die **die Feldlinien im Video automatisch erkennt**, sie **mit dem Feld der Taktiktafel abgleicht** und daraus die Abbildung Tafel → Videobild berechnet. Damit gilt: Ein Pfeil, der auf der Tafel von der Freiwurflinie zur Ecke geht, liegt im Video genau zwischen denselben Linien auf dem Boden – und umgekehrt.

**Sprache der Oberfläche:** Deutsch.

## 1. Ist-Zustand (bitte zuerst lesen)

Code in `src/`; gebaut wird `index.html` mit `./build.sh` (Reihenfolge `head.html`, `body.html`, dann `a1.js` … `a6.js` in einem `<script>{ … }</script>`).

- **Bereiche:** Routing über den Hash: `#tafel`, `#bibliothek`, `#training` (`route()` in `src/a6.js`, Navigation in `src/body.html`). Neu kommt `#video` dazu.
- **Koordinaten der Tafel:** 1 Einheit = 10 cm.
  - Halbfeld 150 × 140, Grundlinie bei y = 0, Korb bei (75 / 15,75).
  - Ganzes Feld 280 × 150, Körbe bei (15,75 / 75) und (264,25 / 75).
- **Feldlinien** stehen heute nur als SVG-Text in `MARKS` (`src/a1.js`), gezeichnet von `courtMarkup(c)`. Maße (FIBA, im Halbfeld):

  | Linie | Lage in Einheiten |
  |---|---|
  | Grundlinie | y = 0, x 0–150 |
  | Seitenlinien | x = 0 und x = 150 |
  | Mittellinie | y = 140 |
  | Zone | Rechteck x 50,5–99,5, y 0–58 (4,90 × 5,80 m) |
  | Freiwurflinie | y = 58, x 50,5–99,5 |
  | Freiwurfkreis | Mitte (75 / 58), r = 18 |
  | Dreierlinie | Geraden x = 9 und x = 141 von y = 0 bis 29,9; Bogen um (75 / 15,75), r = 67,5 |
  | No-Charge-Halbkreis | r = 12,5 um den Korb |
  | Mittelkreis | Mitte (75 / 140), r = 18 |

  Brett und Ring hängen in der Luft. Sie liegen nicht auf dem Boden und dürfen **nicht** als Bodenlinien in die Berechnung eingehen.
- **Linien und Figuren** (siehe `AENDERUNGEN-SYMBOLE.md`):
  - Linie `{id, k, pts, from?, to?, order, curved?, c}`, mit `k` = `move` | `dribble` | `pass` | `screen` | `handoff` | `shot` | `slide` | `free`.
  - Figur `{id, t, n, x, y, holder?}`.
  - Die Geometrie liefern `lineGeom`, `zigBody`, `head`, `ticks` und `screenAngle`. Gezeichnet wird mit `lineMarkup` als SVG.
  - Zeichnen von Punkt zu Punkt: gerade als Standard, im Bogen gezogen ein assistierter leichter Bogen (`bowOf`, `bowPts`, höchstens 20 % der Länge). Danach Feinanpassung am „+“ und an den Griffen (`handleMarkup`, `src/a3.js`).
- **Speicher:** Bibliothekseinträge liegen in der Datenbank der Seite (Capability `db`, siehe `src/a3.js`), sonst im Browser. Erklärte Capabilities heute: `{db:{}, ui:{claims:"all"}, user:{}}`.
- **Die App läuft als Artefakt-Seite.** Daraus folgen feste Grenzen:
  - Videos kommen nur über eine Dateiauswahl oder per Drag-and-drop. Abgespielt werden sie über eine `blob:`-URL. Kamera und Bildschirmaufnahme sind gesperrt.
  - Web Worker sind erlaubt, wenn sie aus `blob:`-URLs oder eigenen Dateien kommen.
  - `fetch` zu fremden Servern ist gesperrt. Skripte dürfen nur von den erlaubten CDNs kommen (z. B. cdnjs, jsdelivr).
  - Downloads gehen nur über die Capability `downloads` (`await claude.use("downloads")` → `save({filename, data})`, kann `null` sein).
  - Dateien hochladen geht nur über `assets` (höchstens 32 MiB pro Datei, nur für Editor:innen).
  - `alert`, `confirm` und `prompt` sind gesperrt; Dialoge baut die Seite selbst.

## 2. Was gebaut werden soll – Überblick

Ein neuer Bereich **Video** (`#video`) mit einem Ablauf in fünf Schritten. Er soll für eine Trainerin ohne Technikwissen funktionieren.

1. **Video laden:** Datei wählen oder hineinziehen. Das Video bleibt auf dem Gerät.
2. **Feld erkennen:** Ein Tipp auf „Feld erkennen“ legt das Tafel-Feld als dünne Linien über das Video. Die App fragt: „Passt das?“ – Antworten: Passt / Anpassen / Anderer Korb.
3. **Zeichnen:** Video anhalten, Werkzeug wählen und direkt ins Video zeichnen, mit denselben Werkzeugen, Pfeilarten und Regeln wie auf der Tafel. Daneben zeigt eine Mini-Tafel dasselbe von oben.
4. **Zeitleiste:** Jede Zeichnung hat Ein- und Ausblendzeit. Optional gibt es ein Standbild: Das Video hält an, die Pfeile zeichnen sich auf, dann läuft das Video weiter.
5. **Ansehen und Weitergeben:** Abspielen mit Einblendungen, Standbild als PNG und das Video mit Einblendungen als Datei speichern (wenn `downloads` verfügbar ist).

## 3. Soll-Verhalten

### 3.1 Video laden und abspielen

- Unterstützte Formate sind die, die der Browser abspielt (MP4/H.264, WebM). Bei einem Fehler erscheint ein klarer Hinweis („Dieses Format kann der Browser nicht abspielen. Bitte als MP4 speichern.“).
- Hochkant- und Querformat werden unterstützt. Die Einblendungen liegen exakt über dem sichtbaren Bild, auch bei `object-fit: contain`. Die Fläche des Videos im Element wird dazu aus `videoWidth`/`videoHeight` berechnet.
- **Steuerung:**
  - Leertaste: Abspielen und Anhalten.
  - `,` und `.`: ein Bild zurück bzw. vor. Die Bildrate wird über `requestVideoFrameCallback` ermittelt; ohne diese Funktion gilt 1/30 s.
  - Umschalt + Pfeiltaste: ±1 s.
  - Geschwindigkeit 0,25× bis 2×.
  - Ein Abschnitt kann in Schleife laufen.
- Die Einblendungen laufen bildgenau mit (`requestVideoFrameCallback`, sonst `requestAnimationFrame` mit `currentTime`).

### 3.2 Zeichnen wie auf der Taktiktafel

- **Werkzeuge:**
  - Alle Pfeilarten der Tafel (Laufweg, Dribbling, Pass, Block, Übergabe, Wurf, Verteidigungsschritt, Freihand).
  - Dazu **Spielermarker**: ein Ring auf dem Boden unter den Füßen, mit Nummer bzw. „X1“.
  - Eine **Zone**: eine farbige Fläche auf dem Boden, z. B. ein Raum, der attackiert werden soll.
- **Alles wird in Tafel-Koordinaten gespeichert.** Wird ins Video gezeichnet, geht jeder Zeigerpunkt durch die Umkehrabbildung `toCourt(H, [u, v])` auf den Boden. Wer in der Mini-Tafel zeichnet, nutzt direkt Tafel-Koordinaten. Beide Ansichten zeigen immer dieselben Objekte.
- **Gleiche Regeln wie auf der Tafel**, ohne doppelten Code:
  - Andocken an Spielermarker (`from`/`to`).
  - Gerade als Standard, assistierter leichter Bogen.
  - „+“ zum Biegen, Griffe, Doppeltipp entfernt einen Punkt.
  - Reihenfolge (`order`) und Rückgängig/Wiederholen.
  - Die Fang- und Andock-Radien sind in Tafel-Einheiten festgelegt. Damit sie im Video gleich gut treffen, wird mindestens der Wert aus 22 Bildschirmpixeln genommen: lokaler Maßstab = Länge des Bildes von 1 Einheit an dieser Stelle.
- **Markieren außerhalb des erkannten Felds** (über dem Horizont, auf der Tribüne) ist nicht möglich. Der Zeiger zeigt dort „nicht erlaubt“.
- Spielermarker setzt man per Tipp auf die **Füße** der Spielerin, nicht auf den Körper.
  - Ein Marker kann Schlüsselbilder haben: an mehreren Zeitpunkten neu setzen, dazwischen wird linear interpoliert.
  - Automatisches Verfolgen von Spieler:innen ist **nicht** Teil dieses Auftrags.

### 3.3 Darstellung auf dem Boden – „im richtigen Winkel“

- **Zeichenfläche:** ein `<canvas>` exakt über dem Video, in Gerätepixeln (`devicePixelRatio`).
  - SVG-Transformationen reichen nicht, denn sie können nur affin abbilden, eine Perspektive ist projektiv.
  - Deshalb wird jeder Punkt einzeln projiziert: `[u, v, w] = H · [x, y, 1]`, dann durch `w` geteilt.
- **Geometrie zuerst in Tafel-Koordinaten**, dann projizieren:
  - Teile die Zeichenfunktionen in `src/a1.js` in zwei Stufen. Neu: `lineShapes(l, T, style)` liefert Polygone und Polylinien in Tafel-Einheiten. `lineMarkup` (SVG) und der neue Video-Renderer nutzen beide diese Funktion.
  - Linienkörper werden als **Bänder (Polygone) auf dem Boden** gebaut, nicht als Striche mit fester Pixelbreite. So werden sie nach hinten automatisch schmaler.
  - Pfeilspitzen sind Dreiecke auf dem Boden.
  - Pass-Striche und Dribbel-Zickzack werden in Tafel-Einheiten berechnet. Weiter hinten sind sie also kürzer und enger, wie gemalte Linien.
- **Sichtbarkeit:**
  - Strichstärke auf dem Boden wählbar: S = 15 cm, M = 25 cm (Standard), L = 40 cm.
  - Mindestbreite im Bild 2 px.
  - Jede Form bekommt einen dunklen, halbtransparenten Rand und einen weichen Schatten, damit sie auf hellem Holz, bemalter Zone und dunklem Boden lesbar bleibt.
  - Farben mit hohem Kontrast zu Holz: Weiß, Gelb `#ffd400`, Rot, Blau, Schwarz. Angriff ist standardmäßig Gelb, Verteidigung Rot.
- **Beschriftungen** (Nummern, Reihenfolge-Zahlen) liegen **nicht** flach auf dem Boden. Sie stehen aufrecht am projizierten Punkt und werden mit dem lokalen Maßstab skaliert (Grenzen 11–28 px).
- **Spielermarker** sind Ellipsen: der projizierte Kreis mit r = 6 (60 cm) um den Fußpunkt.
- **Wurf-Pfeil:** endet am Bodenpunkt unter dem Ring (75 / 15,75). Eine Flugkurve in die Luft gehört nicht zu diesem Auftrag.
- **Abschneiden:**
  - Punkte mit `w ≤ ε` liegen hinter der Kamera oder am Horizont. Dort werden Polygone **vor** der Division an der Ebene `w = ε` abgeschnitten, sonst entstehen Spiegelungen quer durchs Bild.
  - Danach wird am Bildrand und am Rand des erkannten Felds abgeschnitten.
- **Animation „Pfeil zeichnet sich auf“:** Länge 600 ms (einstellbar 0–2 s), auf `prefers-reduced-motion` sofort ganz sichtbar. Der Fortschritt wird entlang der Länge **auf dem Boden** gemessen, nicht in Pixeln.
- **Leistung:** 20 Pfeile in ≤ 4 ms pro Bild. Die Geometrie in Tafel-Einheiten wird zwischengespeichert, solange sich die Linie nicht ändert; pro Bild wird nur projiziert.

### 3.4 Zeitleiste wie beim Videoschnitt

- Unter dem Video liegt eine Zeitleiste mit Vorschaubildern. Sie werden im Hintergrund etwa alle 2 s erzeugt und zwischengespeichert. Darauf sitzen der Abspielkopf und eine Spur pro Gruppe (gleiche `order`).
- **Neue Zeichnungen:** Eine neue Zeichnung beginnt beim Abspielkopf und dauert standardmäßig 4 s. Anfang und Ende lassen sich ziehen und rasten am Abspielkopf und an anderen Kanten ein.
- **Standbild:**
  - Pro Zeitpunkt ein Schalter „Hier anhalten“ mit einer Dauer von 1–10 s.
  - Beim Abspielen hält das Video dort an, die Pfeile dieses Zeitpunkts zeichnen sich in ihrer Reihenfolge auf, dann läuft das Video weiter.
  - Reihenfolge und Zeiten wie in der Tafel-Animation (`simulate`): gleiche `order` gleichzeitig, Pass nach dem Laufweg der Empfängerin.
- **Tastatur:** `I`/`O` setzen Anfang/Ende der ausgewählten Zeichnung auf den Abspielkopf. `Entf` löscht. Strg+Z/Strg+Umschalt+Z machen rückgängig bzw. wiederholen.
- **Handy:** Die Zeitleiste lässt sich waagerecht scrollen. Griffe mindestens 44 px. Keine waagerechte Scrollleiste der ganzen Seite bei 390 px Breite.

### 3.5 Abgleich mit der Taktiktafel

- **Ein Feld für beides:**
  - Lege die Feldlinien **einmal** als Daten an, als `COURT_MODEL` mit Strecken und Bögen in Tafel-Einheiten für FIBA.
  - Daraus wird `MARKS` erzeugt und auch das Modell für die Erkennung im Video. So passen Tafel und Video garantiert zusammen.
- **Mini-Tafel:**
  - Neben dem Video (auf dem Handy darunter, einklappbar) liegt die Tafel von oben mit denselben Zeichnungen zur aktuellen Zeit.
  - Der **Sichtbereich der Kamera** erscheint als helles Viereck auf der Tafel: die Bildränder, mit `toCourt` auf den Boden abgebildet und am Horizont abgeschnitten.
- **Spielzug ins Video legen:**
  - Aus der Bibliothek einen Eintrag und einen Schritt wählen. Seine Linien (und auf Wunsch die Figuren als Spielermarker) kommen an den Abspielkopf.
  - Die ganze Gruppe lässt sich danach auf dem Boden verschieben und drehen, um sie an die echten Positionen anzupassen. Die Feinarbeit erfolgt wie gewohnt an den Griffen.
- **Ins Taktikboard übernehmen:**
  - Aus den Zeichnungen und Spielermarkern eines Zeitpunkts (oder aus allen Standbildern) wird ein neuer Tafel-Entwurf. Jedes Standbild wird ein Schritt.
  - Spielermarker werden Figuren an ihrer Bodenposition.
- **Halb- und ganzes Feld:**
  - Das Video kann mit dem Halbfeld- oder dem ganzen Feldmodell kalibriert werden.
  - Beim ganzen Feld wird festgehalten, welcher Korb im Video „vorne“ ist, damit die Übernahme ins Halbfeld der Tafel den richtigen Korb oben zeigt.

## 4. Kernfunktion: Feldlinien erkennen, abgleichen, Abbildung berechnen

### 4.1 Aufgabe

Gesucht ist die Homographie **H** (3 × 3) vom Hallenboden in Tafel-Einheiten in das Videobild in **normierten Bildkoordinaten** (u, v ∈ 0…1 bezogen auf `videoWidth`/`videoHeight`). Dadurch ist H unabhängig von Anzeigegröße und Analyseauflösung. Bei Weitwinkel kommt ein radialer Verzeichnungsfaktor `k1` dazu.

```js
// Kern: erkennt die Feldlinien in einem Videobild und gleicht sie mit dem Tafel-Feld ab
calibrateCourt(image /* ImageBitmap | ImageData */, {
  court: 'half' | 'full', standard: 'fiba',
  hint: { H, lineColor, side },        // optional: vorherige Lösung, angetippte Linienfarbe, gewählter Korb
  lens: 'normal' | 'wide', budgetMs: 1500
}) → Promise<{
  ok, H, Hinv, k1, conf /* 0…1 */, rms /* mittlerer Restfehler in px */,
  matched /* z. B. ['grundlinie', 'zone-links', 'freiwurflinie', 'dreier-bogen'] */,
  side, reason /* wenn !ok: 'zu-wenig-linien' | 'mehrdeutig' | 'unplausibel' */,
  debug  /* nur im Testmodus: Maske, Linien, beste 5 Hypothesen */
}>

refineCalibration(image, H0, opts) → gleiche Antwort   // schnell, mit gutem Startwert
solveFromPoints([{ court: [x, y], img: [u, v] }, …]) → H  // manuell, mindestens 4 Paare
toImage(H, [x, y]) → [u, v] | null                      // null hinter der Kamera
toCourt(H, [u, v]) → [x, y] | null                      // null über dem Horizont
```

### 4.2 Ablauf der Erkennung

Alle Schritte laufen in einem **Web Worker**. Er wird aus einer `blob:`-URL erzeugt, denn die App ist eine einzige Datei. Die Oberfläche bleibt bedienbar und zeigt den Fortschritt.

1. **Bild holen:** Aktuelles Videobild per `createImageBitmap(video)` holen, auf höchstens 960 px Breite verkleinern und in den Worker übertragen.
2. **Linienpixel finden** (Maske):
   - Ein Pixel gilt als Linie, wenn es heller **oder** farblich deutlich anders ist als seine Nachbarn im Abstand ±w quer zur Linie, mit w = 2–10 px je nach Auflösung. Das ist ein Kamm- oder Rippenfilter in waagerechter und senkrechter Richtung.
   - Große helle Flächen werden verworfen (beide Seiten ebenfalls hell). Damit fallen Lichtspiegelungen auf glänzendem Boden und Fenster weg.
   - Zusätzlich Kanten (Sobel), damit Ränder **bemalter Flächen** (farbige Zone, Mittelkreis) zählen.
3. **Farben trennen:**
   - Mehrzweckhallen haben Linien für Handball, Volleyball und Badminton in anderen Farben.
   - Die Linienpixel werden nach Farbe gruppiert (k-means in Lab, k ≤ 4). Für jede Farbgruppe wird getrennt gesucht; gewählt wird die Gruppe, die am besten zum Basketballmodell passt.
   - Optional tippt die Trainerin einmal auf eine Basketballlinie (Pipette, `hint.lineColor`).
4. **Geraden finden:**
   - Hough-Transformation auf der Maske: θ in 0,5°-Schritten, ρ 1 px, Unterdrückung benachbarter Maxima.
   - Jede Gerade wird mit kleinsten Quadraten auf ihre Pixel nachgezogen. Fast gleiche Geraden werden zusammengelegt.
   - Die etwa 30 Geraden mit der längsten Stützstrecke bleiben übrig.
5. **Zwei Richtungen finden** (Fluchtpunkte):
   - Bodenlinien laufen in zwei Scharen: längs (Seitenlinien, Zonenseiten, gerade Dreierteile) und quer (Grundlinie, Freiwurflinie, Mittellinie).
   - Per RANSAC über Geradenpaare den ersten Fluchtpunkt bestimmen, aus dem Rest den zweiten.
   - Plausibilität: Aus beiden Fluchtpunkten folgt die Brennweite `f² = −(v1 − c) · (v2 − c)` (c = Bildmitte). Sie muss für ein Sichtfeld zwischen 30° und 120° stimmen. Fluchtpunkte im Unendlichen sind erlaubt.
6. **Hypothesen bilden und bewerten:**
   - Je 2 Bildgeraden pro Schar werden 2 Modelllinien derselben Schar zugeordnet (längs: x = 0, 9, 50,5, 99,5, 141, 150; quer: y = 0, 58, 140). Daraus folgt H aus 4 Geraden-Entsprechungen: Geraden-DLT, `l_bild ~ H⁻ᵀ · l_modell`, mit Hartley-Normierung.
   - **Sofort verwerfen**, wenn eine der folgenden Bedingungen gilt:
     - Das projizierte Feld ist nicht konvex oder gespiegelt. Der Händigkeitstest: Die Determinante der Jacobi-Matrix von H an einem sichtbaren Punkt muss dasselbe Vorzeichen haben wie bei einer Kamera über dem Boden. Damit ist die Links-rechts-Spiegelung des symmetrischen Felds ausgeschlossen.
     - Die Kamera liegt unter dem Boden oder höher als 30 m (Zerlegung von H mit dem geschätzten f).
     - Weniger als 15 % des Modells liegen im Bild.
   - **Bewerten:**
     - Abstandstransformation der Maske (Chamfer 3-4, zwei Durchläufe).
     - Das Modell wird an etwa 300 Stellen abgetastet (alle Strecken **und Bögen**, alle 1–2 Einheiten) und projiziert.
     - Punktzahl = Σ max(0, 1 − d/δ) mit δ = 3 px über die sichtbaren Stellen, geteilt durch deren Anzahl.
     - Modellteile ohne Linienpixel werden nur leicht bestraft, weil Spieler:innen Linien verdecken.
   - Anzahl: etwa 30 000 Hypothesen. Erst grob mit 60 Stellen bewerten, die besten 50 dann fein.
7. **Verfeinern:**
   - Levenberg-Marquardt über die 8 Freiheitsgrade von H (bei `lens: 'wide'` zusätzlich `k1`).
   - Minimiert wird die Summe der begrenzten (Huber-)Abstände aller sichtbaren Modellstellen zur nächsten Linie. Den Gradienten liefert die Abstandstransformation.
   - Die **Bögen** (Dreier-Bogen, Freiwurf- und Mittelkreis) sind hier besonders wichtig: Sie legen Lage und Maßstab dort fest, wo nur wenige Geraden sichtbar sind.
8. **Sicherheit bewerten:**
   - `conf` ergibt sich aus Punktzahl, Restfehler `rms`, Zahl der getroffenen Modellteile (mindestens 2 je Schar oder 1 Schar + 1 Bogen) und dem Abstand zur zweitbesten, deutlich anderen Hypothese.
   - Stufen: **sicher** ab 0,8 (direkt übernehmen und kurz zeigen), **unsicher** 0,5–0,8 (zeigen und „Passt das?“ fragen), **nicht erkannt** unter 0,5 (direkt die manuelle Kalibrierung öffnen).
   - Eine falsche Überlagerung ohne Rückfrage ist schlimmer als keine.

**Keine großen Bibliotheken für den Kern.** OpenCV.js (etwa 8 MB) ist zwar über jsdelivr ladbar, aber auf Handys zu langsam und zu groß. Linearalgebra selbst schreiben:
- 3 × 3-Operationen.
- Lösen kleiner Gleichungssysteme mit Pivotsuche.
- Kleinste Quadrate über die Normalgleichungen oder Jacobi-SVD für 9 × 9.
- Levenberg-Marquardt mit numerischem oder analytischem Jacobi.

### 4.3 Mehrdeutigkeiten

- **Links-rechts-Spiegelung:** durch den Händigkeitstest ausgeschlossen (siehe 4.2, Schritt 6).
- **Welcher Korb** (ganzes Feld, Drehung um 180°): Das ist echt mehrdeutig. Die App fragt einmal pro Video: „Korb links oder rechts?“, mit dem Bild und beiden Möglichkeiten als Vorschau. Die Antwort wird gespeichert, „Anderer Korb“ tauscht sie.
- **Nur die Zone ist sichtbar:**
  - Die Zone ist in sich symmetrisch. Ohne Grundlinie und Seitenlinie ist der Maßstab aus der Zonenbreite noch eindeutig, die Lage im Feld aber nicht immer.
  - Dann wird der Freiwurfkreis bzw. der No-Charge-Halbkreis zur Entscheidung herangezogen. Sonst ist das Ergebnis „unsicher“ mit Rückfrage.

### 4.4 Bewegte Kamera

- **Ruhende Kamera:** Liegt die mittlere Bildbewegung zwischen Bildern unter 0,5 px (Stativ), gilt eine Kalibrierung für den ganzen Abschnitt.
- **Schwenk oder Zoom:**
  - Im Worker läuft ein **Analyse-Durchlauf** über die Abschnitte mit Zeichnungen, mit Fortschrittsbalken und abbrechbar.
  - Von Bild zu Bild wird die Bewegung geschätzt, als Homographie G aus Lucas-Kanade-Fluss auf etwa 200 Gitterpunkten des Bodens mit RANSAC. Bewegte Spieler:innen fallen dabei als Ausreißer heraus.
  - Daraus folgt `H_t = G_t · H_{t−1}`.
  - Gegen Drift wird alle 10 Bilder (oder bei sinkender Punktzahl) mit `refineCalibration` vom vorhergesagten H aus nachgezogen. Das ist schnell, weil keine Suche nötig ist.
- **Glätten:** 1-Euro-Filter auf die projizierten Eckpunkte des sichtbaren Felds, nicht auf die Matrixeinträge.
- **Speichern:** Schlüsselbilder etwa alle 0,2 s. Dazwischen wird über die projizierten Eckpunkte interpoliert und H neu berechnet.
- **Schnitte** im Video werden über einen Sprung im Farbhistogramm erkannt; danach wird neu kalibriert.
- **Ausfall:** Wo die Kalibrierung fehlt oder unsicher ist, werden Einblendungen ausgeblendet und die Zeitleiste markiert die Stelle („Feld hier nicht erkannt – neu erkennen oder anpassen“).

### 4.5 Manuell kalibrieren und korrigieren

- Das Feldmodell liegt als dünne cyanfarbene Linien über dem Bild. An bekannten Punkten sitzen Griffe:
  - Ecken der Zone, Enden der Freiwurflinie.
  - Schnittpunkte von Grund- und Seitenlinie, Dreierlinie mit Grundlinie.
  - Schnittpunkte von Mittellinie und Mittelkreis.
- Ziehen an einem Griff löst H mit `solveFromPoints` sofort neu (bei mehr als 4 Punkten mit Ausgleich). Ab 2 Punkten läuft zusätzlich `refineCalibration`, sodass die Linien „einschnappen“.
- Beim Ziehen mit dem Finger zeigt eine **Lupe** (2,5-fach) den Bereich unter dem Finger.
- **Leere Kalibrierung:** Hat ein Video noch keine Kalibrierung, tippt die Trainerin 4 Punkte nacheinander an. Die App fragt jeweils, welcher Punkt das ist, mit einer kleinen Tafel und einem hervorgehobenen Punkt.
- Schalter „Weitwinkel (Handy 0,5×, Actioncam)“ für `lens: 'wide'`.

### 4.6 Optional: KI-Hilfe für schwierige Bilder

- Nur wenn alles andere scheitert und nur nach ausdrücklicher Zustimmung im Dialog. Hinweis im Dialog: Auf dem Bild können Minderjährige zu sehen sein.
- Ein verkleinertes Standbild geht über die Capability `sample` (mit `images: true`) an Claude, mit der Bitte um ungefähre Bildpositionen benannter Feldpunkte.
- Das Ergebnis ist **nur ein Startwert** für `refineCalibration`, nie das Endergebnis. Danach gilt die Sicherheitsbewertung aus 4.2 wie immer.

## 5. Datenmodell und Speicherung

```js
videoItem = {
  id, kind: 'video', title, createdAt, updatedAt,
  court: 'half' | 'full', standard: 'fiba', side: 'links' | 'rechts',
  media: { name, size, duration, lastModified, w, h,
           fp /* SHA-256 über die ersten und letzten 1 MB: erkennt die Datei beim erneuten Öffnen */,
           assetId? /* nur wenn ausdrücklich hochgeladen */ },
  calib: { mode: 'static' | 'track', lens: 'normal' | 'wide', k1,
           keys: [{ t, H: [9 Zahlen], conf, src: 'auto' | 'manual' | 'track' }] },
  marks: [{ id, t: 'o' | 'd' | 'c', n, keys: [{ t, x, y }] }],          // Spielermarker
  ann: [{ id, line /* Linienmodell der Tafel, Tafel-Einheiten */,
          t0, t1, reveal: 600, freeze: 0, style: { w: 'M', color } }],
  zones: [{ id, pts, t0, t1, color }],
  links: [{ itemId, frame, t }]                                            // Verweise auf Bibliotheksspielzüge
}
```

- **Das Video selbst bleibt auf dem Gerät**, weil Videos von Jugendteams heikel sind (Datenschutz, Einwilligung der Eltern). Gespeichert werden nur Metadaten, Kalibrierung und Zeichnungen, in `db` wie die Bibliothek, sonst im Browser.
- Beim erneuten Öffnen wählt man die Datei wieder aus. Passt `fp` nicht, gibt es eine Warnung mit „Trotzdem verwenden“.
- Optionaler Schalter „Video in Courtplan hochladen“ über `assets`: nur für Editor:innen, nur bis 32 MiB, mit deutlichem Datenschutzhinweis.
- Neue Capabilities (`downloads`, ggf. `assets`, `sample`) werden **vor** dem Veröffentlichen des Codes erklärt, der sie nutzt. Jede kann `null` sein; dann wird die zugehörige Schaltfläche ausgeblendet.
- Bestehende Bibliothekseinträge, Pläne und Tafel-Entwürfe bleiben unverändert ladbar.

## 6. Ausgabe

- **Standbild als PNG:** Videobild und Einblendungen in voller Videoauflösung, gespeichert über `downloads.save`.
- **Video mit Einblendungen:**
  - Video und Einblendungen werden in ein Canvas gezeichnet und mit `canvas.captureStream()` und `MediaRecorder` aufgenommen (WebM, MP4 wo möglich). Der Ton wird aus `video.captureStream()` übernommen.
  - Standbilder werden durch Festhalten des Bildes eingerechnet.
  - Die Aufnahme läuft in Echtzeit, mit Fortschritt und Abbrechen. Bei Abschnitten über 3 Minuten erscheint vorher ein Hinweis.
- Ist `downloads` nicht verfügbar, sind die Speichern-Schaltflächen ausgeblendet und ein Satz erklärt, warum.

## 7. Randbedingungen

- Vanilla JS und Canvas/SVG wie der Rest der App, keine Build-Werkzeuge außer `build.sh`.
- **Neue Dateien**, in `build.sh` eingetragen:
  - `src/v1.js`: Mathematik – Homographie, DLT für Punkte und Geraden, Normierung, Levenberg-Marquardt, Abschneiden an `w = ε`, Zerlegung.
  - `src/v2.js`: Bildverarbeitung – Maske, Farbgruppen, Hough, Fluchtpunkte, Hypothesen, Bewertung, Tracking. Lauffähig im Worker, ohne DOM.
  - `src/v3.js`: Oberfläche – Video, Zeitleiste, Overlay, Mini-Tafel, Kalibrier-Dialog.
- **Worker:** wird aus dem Quelltext der Funktionen in `v1.js`/`v2.js` als `blob:`-URL gebaut, damit die App eine Datei bleibt.
- **Zeitgrenzen:** Erkennung eines Bildes ≤ 1,5 s auf einem Mittelklasse-Laptop und ≤ 4 s auf einem Mittelklasse-Handy. Analyse-Durchlauf mindestens 2-fache Echtzeit bei 640 px (Laptop).
- **Speicher:** Vorschaubilder höchstens 60, als kleine JPEG-Blobs. Speicherfresser wie ImageBitmaps werden sofort mit `close()` freigegeben.
- **Barrierefreiheit:** Alle Funktionen sind auch per Tastatur erreichbar. Die Zeitleiste hat Rollen und Beschriftungen. Bei reduzierter Bewegung gibt es kein Aufzeichnen und kein Blinken.
- **Hell und dunkel:** Die Oberfläche folgt dem Thema. Die Einblendungen im Video sehen in beiden Themen gleich aus.
- Tafel, Bibliothek und Training dürfen sich nicht verändern. Die vorhandenen Tests (Engine, Oberfläche, Handy) müssen weiter bestehen.

## 8. Testfälle (alle müssen bestehen)

**Mathematik**
1. H aus 4 Punkt- und aus 4 Geradenpaaren; Rückweg `toCourt(toImage(p)) = p` mit Fehler < 1e-9.
2. Händigkeitstest: Eine gespiegelte Lösung wird verworfen.
3. Ein Polygon, das hinter die Kamera reicht, wird an `w = ε` sauber abgeschnitten, ohne Spiegelbild.

**Erkennung auf künstlichen Bildern**

Baue `makeSyntheticFrame(params)`: Es zeichnet das Feldmodell mit bekanntem H in ein Canvas. Dazu kommen:
- Holzmaserung und eine farbige Zone.
- 0–10 Spieler-Silhouetten, die Linien verdecken.
- Fremdlinien in 3 Farben (Handball-Kreis, Volleyball-Feld).
- Helligkeitsverlauf, Lichtspiegelungen, Unschärfe, Rauschen und JPEG-Kompression.

Die Kameras werden zufällig gezogen: Höhe 1–12 m, Abstand 2–25 m, Neigung 8–60°, Sichtfeld 40–110°, 25–100 % des Halbfelds sichtbar, Hoch- und Querformat.

4. Bei 200 solchen Bildern: In mindestens 90 % liegt der mittlere Fehler der 20 Modellpunkte unter 0,5 % der Bildbreite.
5. „Sicher“ (≥ 0,8) bei falscher Lösung in höchstens 2 % der Fälle.
6. Bilder ohne Feld (Tribüne, Hallenwand) ergeben „nicht erkannt“, nie „sicher“.
7. Weitwinkelbilder (k1 = −0,25) mit `lens: 'wide'`: Ziel aus Test 4 erreicht.

**Bewegte Kamera**
8. Ein künstliches Video (aus dem Generator per `MediaRecorder` erzeugt) mit Schwenk und Zoom: Ein Pfeil liegt in jedem Bild höchstens 4 px neben seiner Soll-Lage (1280 px Breite).
9. Ein Schnitt im Video wird erkannt und neu kalibriert.

**Oberfläche** (Playwright, Desktop und Handy 390 px mit Touch)
10. Video laden → „Feld erkennen“ → „Passt“ → Pfeil von Spielermarker 1 zur Ecke ziehen. Der Pfeil steht in der Mini-Tafel an der richtigen Stelle (± 3 Einheiten) und liegt im Video auf dem Boden.
11. In der Mini-Tafel einen Pass zeichnen: Er erscheint im Video, perspektivisch schmaler nach hinten.
12. Manuelle Kalibrierung mit 4 Punkten; danach einen Griff verschieben: Die Linien schnappen ein.
13. Standbild: Beim Abspielen hält das Video an, die Pfeile zeichnen sich in Reihenfolge auf, dann läuft es weiter.
14. Spielzug aus der Bibliothek ins Video legen, verschieben, „Ins Taktikboard übernehmen“: Der neue Entwurf hat dieselben Linien.
15. Speichern, Seite neu laden, Video neu wählen: Zeichnungen und Kalibrierung sind wieder da. Eine falsche Datei ergibt eine Warnung.
16. Ohne `downloads`: Die Speichern-Schaltflächen sind ausgeblendet, und es gibt keine Fehler in der Konsole.

**Echte Aufnahmen:** Bitte frage nach 5–10 Standbildern aus echten Hallen. Ziel: Pfeile liegen sichtbar auf den Linien, Abweichung höchstens 10 cm auf der vorderen Feldhälfte. Melde ehrlich, wo es scheitert.

## 9. Umsetzung in Phasen

Jede Phase endet mit bestandenen Tests, Bildschirmfotos und einer veröffentlichten Version.

1. **Grundgerüst:**
   - Bereich `#video`, Laden, Abspielen und Bild-für-Bild.
   - `COURT_MODEL` als gemeinsame Quelle; `lineShapes` aus `lineMarkup` herausgelöst.
   - Manuelle Kalibrierung, Projektion und Zeichnen auf dem angehaltenen Bild, Mini-Tafel.
   - Speichern der Metadaten.
2. **Automatische Erkennung** für ruhende Kamera, mit Sicherheitsstufen, Korrektur-Griffen und Lupe. Testsatz aus künstlichen Bildern.
3. **Zeitleiste:** Ein- und Ausblenden, Standbilder, Aufzeichnen, Spielermarker mit Schlüsselbildern.
4. **Bewegte Kamera:** Analyse-Durchlauf, Glätten, Schnitte, Ausfälle in der Zeitleiste.
5. **Abgleich und Ausgabe:** Spielzug ↔ Video, PNG und Video speichern.
6. **Optional:**
   - Verdeckung: Spieler:innen vor dem Pfeil, bei ruhender Kamera über ein Hintergrundbild aus dem Median vieler Bilder.
   - KI-Hilfe aus 4.6.
   - Weitere Feldnormen (NBA, NCAA).

## 10. Nicht Teil dieses Auftrags

- Automatisches Erkennen oder Verfolgen von Spieler:innen und Ball.
- Live-Kamera: Sie ist in der App-Umgebung gesperrt.
- Flugbahnen in der Luft (Wurfbogen) und 3D-Figuren.
- Ton- oder Sprachkommentare.
- Verarbeitung in der Cloud. Alles läuft auf dem Gerät, außer der optionalen KI-Hilfe mit Zustimmung.

## 11. Lieferung

- Lauffähiger Code in `src/`, gebaute `index.html` und die veröffentlichte App.
- `PLAN.md` um „Phase 8 – Video-Analyse“ ergänzt.
- `AENDERUNGEN-VIDEO.md`: was neu ist und wie man es benutzt, in einfacher Sprache.
- Ein Testbericht mit den Zahlen aus 8.4–8.9 (Trefferquote, Fehler, Zeiten auf Laptop und Handy), Bildschirmfotos von Desktop, Handy und dunklem Thema, und eine Liste der bekannten Grenzen (z. B. sehr niedrige Kamera, fast keine Linien sichtbar).
