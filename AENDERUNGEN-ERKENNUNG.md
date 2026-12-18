# Änderungen: Feldlinien in jeder Szene erkennen

Umsetzung von `PROMPT-ERKENNUNG.md`. Bauen mit `./build.sh`; das erzeugt `index.html` aus `src/`. Die Erkennung läuft weiter ganz im Browser, das Video bleibt auf dem Gerät.

## Was neu ist

- **Jede Szene, jede Kamera.** „Feld erkennen“ analysiert jetzt alle Szenen auf der Zeitleiste (je 1 s davor und danach), nicht nur ein Bild.
  - Die App findet die Schnitte selbst, auch zwischen zwei ähnlichen Ansichten derselben Halle.
  - Jede Einstellung bekommt ein Ankerbild, danach wird die Kamera verfolgt: vorwärts, und danach rückwärts für die Bilder vor dem ersten sicheren Anker.
  - Schwenk, Zoom und eine Kamera in der Hand werden mitverfolgt.
- **Kameraplätze.** Die App merkt sich, wo eine Kamera steht (z. B. Tribüne Mitte, hinter dem Korb).
  - Kommt die Kamera nach einem Schnitt wieder, wird der Platz wiedererkannt. Gesucht werden dann nur Drehung und Zoom, das ist schneller und sicherer als die volle Suche.
  - Bewegt sich die Kamera doch (Handkamera, Kamerafahrt), schaltet die App für den Rest der Einstellung auf freie Kamera um.
- **Linien aus Linien.** Linien, die nicht zu sehen sind, werden errechnet.
  - Die Seitenlinien folgen aus dem Winkel der Zonenkanten und ihren Schnittpunkten mit der Freiwurflinie: Parallele Linien laufen auf einen gemeinsamen Fluchtpunkt zu, und das Doppelverhältnis legt fest, wo auf der Querlinie die Seitenlinie liegt.
  - Ebenso für Grundlinie, Mittellinie, Freiwurflinie, Zonenkanten und die geraden Stücke der Dreierlinie.
  - Jede errechnete Linie hat eine **Unsicherheit** in Pixeln. Sie wird zweimal geprüft: einmal aus dem Kameramodell und einmal aus den Regeln ohne Kamera. Weichen beide voneinander ab, wird die Unsicherheit größer.
- **Verdickte und unscharfe Linien.**
  - Eine Linie wird als Streifen mit zwei Kanten gemessen. Ihre Mitte zählt, nicht ein verschobener Rand.
  - Die erwartete Breite kommt aus der Kamera, die Unschärfe wird aus den gemessenen Breiten geschätzt.
  - **Neu in dieser Runde:** Sehr unscharfe Bilder werden erkannt. Schwache Linien werden dann über mehrere Profile entlang der Linie gemittelt (die Linie addiert sich, die Holzmaserung nicht), und das Suchfenster bleibt breit genug.
- **Echte Aufnahmen (neu in dieser Runde).** An NBA-Fernsehbildern gemessen (Test 10). Die Linien werden jetzt über ihre ganze Länge geprüft, sodass Schrift, Logos und Spieler auf der Linie weniger stören. Die Kante einer bemalten Zone hilft beim Messen, und bei einem schnellen Schwenk misst die App mit halbem Zeitschritt nach. Das Feld ganz ohne Hilfe zu finden klappt bei Fernsehbildern noch nicht.
- **Farben (Pipette).**
  - Ohne Pipette lernt die App die Linienfarbe aus dem ersten Durchgang, sodass dunkle Linien anderer Sportarten nicht stören.
  - Mit Pipette folgen deine Farben dem Licht (Belichtung, wärmeres Licht), jetzt auch in der Szenen-Analyse.
  - Ein langsamer Lichtwechsel zählt nicht mehr als Schnitt.

## So benutzt du es

1. Video wählen, Szenen zeichnen (oder erst später).
2. **„Feld erkennen“** antippen. Ein Fortschrittsfenster zeigt den Stand; „Abbrechen“ behält, was bis dahin erkannt ist.
   - Beim ersten Kameraplatz mit ganzem Feld fragt die App einmal, ob der Korb richtig liegt. Bei weiteren Plätzen kommt ein Hinweis; falsch? Dort „Anderer Korb“ antippen. Das dreht nur diesen Kameraplatz.
3. **Statusstreifen unter jeder Szene:**
   - grün durchgezogen: sicher, die Linien im Bild sind gemessen;
   - grün gestrichelt: hergeleitet, Linien außerhalb oder verdeckt sind errechnet (Unsicherheit über 1 px);
   - orange schraffiert: unsicher, bitte prüfen;
   - rot gepunktet: nicht erkannt, dort sind die Zeichnungen ausgeblendet.
   - Der Tooltip und der Bildschirmleser nennen den Grund.
4. **„Anpassen“** zeigt gemessene Linien durchgezogen und errechnete gestrichelt, mit einem hellen Band für ihre Unsicherheit. Korrigierst du dort, setzt die App einen Hand-Schlüssel und verfolgt von ihm aus vor und zurück neu, bis zum nächsten Schnitt, Hand-Schlüssel oder einem sicheren Bild, das übereinstimmt. Der Hand-Schlüssel bleibt.
5. **Neue Szene gezeichnet?** Die App analysiert sie nach 1,5 s im Hintergrund („Neue Szene wird analysiert…“), ohne dich zu stören.
6. Unter „Feld“ gibt es außerdem:
   - **„Nur dieses Bild“**: das alte Verhalten, ein Bild erkennen;
   - **„Ganzes Video“**: alle Einstellungen des ganzen Videos.

![Fortschritt](screenshots/erk-fortschritt.png)
![Statusstreifen unter den Szenen](screenshots/erk-status.png)
![Seitenlinie unter der Bank: errechnet und gestrichelt](screenshots/erk-hergeleitet.png)
![Anpassen in der Zonen-Einstellung](screenshots/erk-anpassen.png)
![Handy, 390 px](screenshots/erk-handy.png)

## Messungen

Alle Werte stammen aus künstlichen Hallenbildern (`tests/synth.js`), mit 640 px Breite. Fehler sind in % der Bildbreite angegeben (0,1 % ≈ 0,6 px). Gemessen werden **alle** Modelllinien, auch unsichtbare, bis eine halbe Bildbreite über den Rand hinaus.

Die Spalten bedeuten:
- **alt** ist die bisherige Erkennung (`calibrate` als Suche, `refine` zum Verfolgen);
- **neu** ist `anchor` bzw. `track`;
- „richtig“ heißt mittlerer Fehler unter 0,5 %;
- „sicher & falsch“ heißt Sicherheit ab 0,5, aber trotzdem falsch.

### Test 2: nur die Zone sichtbar (40 Bilder)

| | richtig | sicher & falsch | Fehler Median | Seitenlinien Median / 90 % |
|---|---|---|---|---|
| alt: Suche | 36 | 1 | 0,103 % | 0,597 % / 15,2 % |
| **neu: Anker** | **38** | 2 | 0,112 % | **0,145 % / 0,568 %** |
| alt: Verfolgen | 40 | 0 | 0,101 % | 0,453 % / 1,001 % |
| **neu: Verfolgen** | **40** | 0 | 0,112 % | **0,152 % / 0,378 %** |

Ziel (Median unter 1 %, 90 % unter 2,5 %) erreicht. Die Unsicherheit stimmt in 95 % der Fälle (echter Fehler quer zur Linie höchstens 2σ; vor der Runde mit echten Aufnahmen 98 %).

Alle Zahlen in Test 2 bis 5 sind mit der Fassung nach dem Test an echten Aufnahmen gemessen (Test 10).

### Test 3: Seitenlinien auf 60 % ihrer Länge verdeckt (40 Bilder)

| | richtig | sicher & falsch | Seitenlinien Median / 90 % |
|---|---|---|---|
| alt: Suche | 27 | 2 | 0,606 % / 168 % |
| neu: Anker | 27 | 2 | 0,154 % / 132 % |
| alt: Verfolgen | 38 | 2 | 0,455 % / 1,10 % |
| **neu: Verfolgen** | **40** | **0** | **0,171 % / 1,70 %** |

Die Unsicherheit stimmt in 90 %. Beim Verfolgen liegen Median und 90-%-Marke jetzt unter dem Ziel (vorher 39 richtig und 2,95 %). Beim Anker ohne Vorwissen kommen die großen Werte von falschen Ankern (siehe Grenzen).

### Normale Bilder (40 Bilder)

| | richtig | sicher & falsch | Seitenlinien Median / 90 % |
|---|---|---|---|
| alt: Suche | 25 | 2 | 0,868 % / 100 % |
| neu: Anker | 25 | 5 | 0,151 % / 78 % |
| alt: Verfolgen | 37 | 3 | 0,394 % / 0,96 % |
| **neu: Verfolgen** | **40** | **0** | **0,169 % / 1,61 %** |

Die Unsicherheit stimmt in 89 %.

### Test 4: jede Linie einzeln weg (je 20 Bilder; übermalt mit Bodenfarbe)

Fehler der fehlenden, also errechneten Linie, gemessen quer zur Linie:

| fehlende Linie | richtig alt / neu | alt Median / 90 % | **neu Median / 90 %** | innerhalb 2σ |
|---|---|---|---|---|
| Seitenlinie links | 19 / 20 | 0,161 / 1,011 % | **0,116 / 0,351 %** | 11 von 13 |
| Seitenlinie rechts | 19 / 20 | 0,179 / 0,517 % | **0,103 / 0,168 %** | 8 von 8 |
| Grundlinie | 20 / 20 | 0,323 / 0,776 % | **0,116** / 1,203 % | 6 von 8 |
| Mittellinie | 19 / 20 | 0,221 / 0,995 % | **0,116 / 0,365 %** | 4 von 4 |
| Freiwurflinie | 19 / 20 | 0,143 / 0,433 % | **0,108 / 0,205 %** | 7 von 7 |
| Zonenkante links | 19 / 20 | 0,136 / 0,531 % | **0,088 / 0,199 %** | 8 von 8 |
| Zonenkante rechts | 19 / 20 | 0,118 / 0,507 % | **0,086 / 0,142 %** | 7 von 7 |
| Dreierlinie (Bogen) | 20 / 20 | 0,287 / 0,764 % | **0,129 / 0,463 %** | 6 von 7 |
| Freiwurfkreis | 19 / 19 | 0,126 / 0,794 % | 0,141 / 0,335 % | 3 von 5 |

Keine Linie liegt über 2 % im Median (Ziel), die schlechteste bei 0,141 %. Bei der Grundlinie ist die 90-%-Marke seit der Runde mit echten Aufnahmen größer (1,20 statt 0,47 %). „Innerhalb 2σ“ zählt nur Bilder, in denen die Linie im Ausschnitt fehlte.

### Test 5: verdickte und unscharfe Linien (je 12 Bilder, Verfolgen)

| Variante | alt richtig / Median | vor den echten Aufnahmen | **jetzt** |
|---|---|---|---|
| Linienbreite × 1 | 12 / 0,129 % | 12 / 0,116 % | **12 / 0,117 %** |
| Linienbreite × 2 | 12 / 0,114 % | 12 / 0,116 % | 11 / 0,118 % |
| Linienbreite × 4 | 11 / 0,144 % | 12 / 0,117 % | 11 / 0,121 % |
| Linienbreite × 8 | 8 / 0,372 % | 9 / 0,383 % | 7 / 0,405 % |
| Unschärfe σ 2 px | 9 / 0,222 % | 11 / 0,124 % | **12 / 0,126 %** |
| Unschärfe σ 4 px | 6 / 0,825 % | 8 / 0,209 % | **10 / 0,187 %** |
| Unschärfe σ 6 px | 1 / 4,09 % | 5 / – | 4 / – |
| Bewegung 10 px | 10 / 0,322 % | 11 / 0,205 % | **12 / 0,151 %** |
| Bewegung 25 px, schräg | 1 / 1,03 % | 7 / 0,394 % | 4 / 0,959 % |
| Überstrahlung | 12 / 0,153 % | 12 / 0,117 % | **12 / 0,119 %** |
| Doppellinie, gleiche Farbe | 9 / 0,199 % | 10 / 0,240 % | 8 / 0,306 % |
| Doppellinie, andere Farbe | 12 / 0,110 % | 12 / 0,118 % | **12 / 0,115 %** |
| JPEG Qualität 0,3 | 12 / 0,106 % | 12 / 0,115 % | **12 / 0,117 %** |

Ziel war höchstens 0,2 % unabhängig von der Breite. Erreicht bei Breite × 1 bis × 4, Unschärfe bis σ 4, Bewegung 10 px, Überstrahlung, Doppellinien in anderer Farbe und starker Kompression. Nicht erreicht bei 40 cm breiten Linien (× 8), sehr starker Unschärfe und starker Bewegungsunschärfe, siehe Grenzen.

Die Linienprüfung für echte Aufnahmen (Test 10) kostet hier unterm Strich 6 von 156 Bildern, vor allem bei 25 px Bewegung (7 → 4) und bei gleichfarbigen Doppellinien (10 → 8). Dafür sind σ 2, σ 4 und 10 px Bewegung besser. Eine Fassung, die hier 2 Bilder weniger verliert, war auf den echten Bildern schlechter (13 statt 16 von 24) und hatte bei den verdeckten Bildern ein Bild sicher und falsch.

### Test 1 und 6: Szenenfolge mit Kamerawechsel und Handkamera (Video, 7 s)

Testvideo mit vier Einstellungen und Schnitten bei 2,0 / 3,6 / 5,6 s:
1. Platz 1 mit Schwenk;
2. Platz 2, nur die Zone;
3. wieder Platz 1, anderer Winkel und Zoom;
4. Handkamera mit Wackeln.

- Schnitte gefunden: 2,0 / 3,6 / 5,6 s (alle, keine falschen). Plätze: k1, k2, **k1 wiedererkannt**, k3.
- Fehler je Einstellung (Median / 90 %): 0,24 / 0,27 %, 0,17 / 0,17 %, 0,16 / 0,17 %, 0,17 / 0,48 %. Kein Bild ohne Ergebnis.
- Hand-Schlüssel: Das Umfeld wird neu verfolgt, Fehler 7,8 % vorher (absichtlich verstellt), 0,22 % nachher.
- Eine neu gezeichnete Szene wird im Hintergrund analysiert, Median 0,16 %.
- Dauer: 8,8 s für 7 s Video (vor der Runde mit echten Aufnahmen 8,2 s).

### Test 7: Lichtwechsel

`vid-pal` besteht: Belichtung runter und wärmeres Licht, 0 von 100 Bildern mit dem Pfeil über 4 px daneben. Die Bodenfarbe folgt von (193,147,98) auf (121,73,36).

Dabei sind zwei Fehler aufgefallen und behoben:
- Der Lichtwechsel wurde als Schnitt gezählt. Histogramm und Vorschaubild werden jetzt auf ihre mittlere Helligkeit abgeglichen.
- Die Farben folgten in der Szenen-Analyse nicht mehr dem Licht. Das neue Verfolgen gibt die angepassten Farben jetzt zurück.

### Test 8: keine Verschlechterung

- Die 160 Einzelbilder: **ohne Farben 96, mit Farben 112 richtig**. Das sind genau die Ziele (96 / 112), auch nach der Runde mit echten Aufnahmen.
- Alle Playwright-Tests sind grün:

  | Bereich | Tests |
  |---|---|
  | Taktiktafel | `ui-test`, `engine-test`, `bend-test`, `ball-test`, `hud-test`, `screen-test`, `dark` |
  | Video | `vid-test`, `vid-flow`, `vid-full`, `vid-manual` (Einmessen von Hand unverändert), `vid-phone`, `vid-timing`, `vid-math`, `vid-pal`, `vid-export`, `vid-scenes`, `vid-erk-phone` |

  - `vid-export` hatte einen unzuverlässigen Test: Er wartete nur 0,8 s auf ein abgelehntes Speichern, Chromium kodiert das PNG aber manchmal erst nach 1 s. Die Wartezeit ist jetzt 2,5 s. An der App selbst lag es nicht.
- `vid-track` dreimal hintereinander bestanden, jedes Mal mit Pfeil Median 3,1 px / max 4,2 px und Gitter Median 4,1 px / max 5,5 px (vorher 3,0 / – und 4,1 / 12,8 px).

### Test 9: Oberfläche

Geprüft und bestanden:
- Statusstreifen mit Tooltip.
- Gestrichelte Herleitung beim Anpassen (Bild oben).
- Korrektur wirkt vor und zurück, der Hand-Schlüssel bleibt.
- Abbrechen behält das Erkannte.
- Handy mit 390 px: alle Feld-Knöpfe erreichbar und 44 px hoch (`vid-erk-phone`).

### Test 10: echte Aufnahmen (NBA-Fernsehbilder)

**Material.** Ein Highlight-Video einer NBA-Fernsehübertragung, 854 × 480 Pixel, 30 Bilder pro Sekunde, knapp 10 Minuten. Das Video selbst liegt nicht im Projekt.
- 8 Einzelbilder aus verschiedenen Spielszenen mit verschiedenen Kameras.
- Ein Kameraschwenk von 7 s, 71 Bilder (10 pro Sekunde).

**Wahrheit.** In jedem Bild wurden die Feldlinien von Hand gesetzt und ein NBA-Feld daran ausgeglichen (Restfehler 0,9 bis 3 px). Jede Wahrheit wurde als Bild über das Foto gelegt und geprüft.
- Fernsehbilder sind oft digital vergrößerte Ausschnitte. Eine echte Kamera erklärt die Wahrheit deshalb nicht ganz.
- Wie gut die beste Kamera passt, steht als **Kamera-Grenze** in den Tabellen: Median 0,38 %, höchstens 1,0 %. Gemessen wird deshalb auch gegen diese Kamera-Wahrheit.

**NBA statt FIBA.** Die App kennt nur das FIBA-Feld. Ein NBA-Feld ist anders: Dreierlinie 7,24 statt 6,75 m, Feld 28,65 statt 28 m lang und 15,24 statt 15 m breit. Für die Messung gab es deshalb ein NBA-Feld nur im Test, nicht in der App.

#### Feld ohne Vorwissen finden (Anker)

| | FIBA-Feld | NBA-Feld |
|---|---|---|
| alt: Suche | 0 von 8 | 0 von 8 |
| neu: Anker | 0 von 8 | 0 von 8 |
| neu: Anker mit Pipette | 0 von 8 | 0 von 8 |

Das Feld wird in keinem Fernsehbild von selbst gefunden. Der neue Anker merkt das wenigstens: Er war in keinem Bild sicher und falsch, die alte Suche in einem.

Ursache: Zuschauer, Werbebanden und Einblendungen ergeben ein Vielfaches an hellen, linienartigen Pixeln wie die Feldlinien. Lagen, die das Feld in die Tribüne legen, erklären mehr davon und gewinnen.

#### Verfolgen von einem nahen Start

Start ist die Kamera-Wahrheit, um etwa 1 % verschoben (wie nach einem Schnitt oder einem schnellen Schwenk), je Bild 3 Starts, also 24 Versuche.

| | richtig (zur Kamera-Wahrheit) | sicher & falsch | Fehler Median |
|---|---|---|---|
| NBA-Feld, vorher | 11 von 24 | 13 | 0,56 % |
| **NBA-Feld, jetzt** | **16 von 24** | **8** | **0,42 %** |
| NBA-Feld, jetzt, mit Pipette | 4 von 24 | 18 | 1,10 % |
| FIBA-Feld, jetzt | 1 von 24 | 23 | 1,52 % |

- Gegen die von Hand gesetzte Wahrheit ohne Kamera-Grenze: vorher 6, jetzt 11 von 24 richtig, Median 0,61 → 0,52 %.
- Mit dem FIBA-Feld passt es auf einem NBA-Feld nicht: Dreierlinie und Feldmaße liegen daneben, die Erkennung zieht das Feld schief.
- Die Pipette kennt nur eine Linienfarbe. Auf diesem Feld gibt es weiße, dunkelbraune und beige Linien, mit einer Farbe gehen die anderen verloren.

#### Kameraschwenk (7 s)

Verfolgt wie in der App, in Schritten von 0,2 s, über 6 s des Schwenks (Bild 10 bis 71), einmal vorwärts und einmal rückwärts. Start ist jeweils die Wahrheit des ersten Bildes.

| | vorwärts | rückwärts |
|---|---|---|
| vorher | alle 61 Bilder verloren | 6 verloren, Ende 9,5 % daneben |
| **jetzt** | **1 verloren, Ende 0,57 %** | **1 verloren, Ende 0,73 %** |

Bei anderen Schrittweiten ist der schnellste Teil des Schwenks rückwärts noch wackelig: Mit 0,1 s und 0,3 s endet er bei 5 bis 13 % Fehler, mit 0,4 s bei 0,69 %. Vorwärts endet er bei allen vier Schrittweiten unter 0,6 %.

#### Was dafür geändert wurde

- **Linienprüfung über die ganze Linie.** Die Messpunkte einer Linie werden gemeinsam geprüft: Es zählt der Verlauf, auf den sich die meisten Messstellen einigen. Schrift, Logos, Farbkanten und Spieler entlang der Linie fallen dabei heraus. Auf den Fernsehbildern war vorher oft die Hälfte der Messpunkte solche Störungen.
- **Kante der bemalten Zone.** Die Grenze zwischen bemalter Zone und Boden zählt als Messung, wenn die Linie selbst schlecht zu sehen ist. Nur für Zonenkanten und Freiwurflinie: An den Seitenlinien bilden Banden und Bänke dieselbe Kante.
  - Nach dem Kameraausgleich wird geprüft, ob eine solche Kante zum Rest passt; sonst fällt sie heraus.
- **Halber Schritt nach einem Verlust.** Geht das Feld bei einem schnellen Schwenk verloren, misst die App vom letzten guten Bild aus noch einmal mit dem halben Zeitschritt, bevor sie neu sucht.
- **Anker misst schlicht.** Die Suche ohne Vorwissen nutzt die neue Prüfung nicht: Sie ließ auch falsche Kandidaten stimmig aussehen, und ein sicherer falscher Anker ist schlimmer als keiner.

#### Was nicht gelöst ist

- **Fernsehbilder werden ohne Hilfe nicht erkannt.** Weg heute: Nach „Feld erkennen“ ohne Ergebnis fragt die App nach 4 Punkten von Hand. Nach „Fertig“ verfolgt sie die Einstellung von diesem Bild aus vor und zurück, bis zum nächsten Schnitt. Im Test mit künstlichem Video geprüft (`vid-scenes`), mit dem NBA-Video nur im Messaufbau, nicht durch Klicken in der App.
- **Kein NBA-Feld in der App.** NBA-Aufnahmen brauchen eine Feldwahl NBA, sonst bleibt das Ergebnis schief.
- **Versuch, nicht eingebaut: Suche vom bekannten Kameraplatz mit Störfilter.** Ein Filter, der dichte Flächen (Zuschauer) und kurze Stücke aus dem Linienbild nimmt, macht das Linienbild sauber. Von einem bekannten Kameraplatz aus wurden damit 4 bis 5 von 7 Bildern auf etwa 1,2 % genau gefunden, einige aber sicher und falsch (3,5 bis 5 %). Für die App reicht das noch nicht.
- **Eine Linienfarbe pro Pipette** schadet auf Feldern mit mehreren Linienfarben.
- **Vergrößerte Fernsehausschnitte** kann kein Kameramodell ganz erklären, Grenze im Median 0,38 %.

## Grenzen und Abweichungen vom Auftrag

- **Echte Fernsehbilder** (Test 10): ohne Hilfe kein Feld gefunden, kein NBA-Feld in der App, Verfolgen bei sehr schnellen Schwenks noch wackelig.
- **Sicher, aber falsch beim Anker ohne Vorwissen.** Ist unter den Kandidaten keiner richtig, kann der beste trotzdem sicher wirken: 5 von 40 bei normalen Bildern, 2 von 40 bei verdeckten, 2 von 40 bei der Zone.
  - In der Szenen-Analyse wird das abgeschwächt: Der Kameraplatz wird wiedererkannt, verfolgte Bilder müssen zueinander passen, und der Statusstreifen zeigt „unsicher“.
  - Ganz ausgeschlossen ist es nicht. „Anpassen“ korrigiert es in Sekunden.
- **Sehr breite Linien (40 cm) und starke Unschärfe** erfüllen das Ziel von 0,2 % nicht. Bei σ 6 px wird nur in 4 von 12 Bildern das Feld gefunden, bei 25 px Bewegung in 4 von 12 (vor der Runde mit echten Aufnahmen 7). Bei Unschärfe σ 4 sind es 10 von 12 mit 0,19 % Fehler.
- **Regeln ohne Kamera nur für gerade Linien.** Bögen (Dreierlinie, Freiwurfkreis, Mittelkreis) und Markierungen folgen aus dem gemeinsamen Kameraausgleich. Ihre Unsicherheit kommt aus dessen Streuung.
- **„Zone zuerst“** ist als Prüfung der Kandidaten umgesetzt: Zählt, welcher Kandidat die meisten Linienpixel des ganzen Bildes erklärt. Eine eigene Suche, die mit der Zone beginnt, gibt es nicht. Die volle Suche zuerst war in den Messungen besser (Zone 38 statt 37, verdeckt 27 statt 26, normal 25 statt 23 richtig).
- **Frage nach dem Korb** nur beim ersten Kameraplatz. Bei weiteren Plätzen kommt ein Hinweis; „Anderer Korb“ dreht dann nur diesen Platz.
- **Gespeichert wird knapp.** Je Schlüssel nur die Zahl der gesehenen Linien (`sn`) und die größte Unsicherheit im Bild (`du`), keine Listen. Die Liste der Linien entsteht beim Anpassen neu.
- **Flächen in eigener Farbe** (z. B. eine bemalte Zone), die unterwegs gefunden werden, übernimmt nur noch die Einzelbild-Erkennung, nicht die Szenen-Analyse.
- **Testvideo mit 4 statt 5 Einstellungen**, ohne Schwenk zur anderen Hälfte. Die Handkamera wackelt, wandert aber nicht 1 m; eine Kamerafahrt fehlt. Beide Fälle laufen über die freie Kamera, sind aber nicht eigens gemessen.
- **Tempo:** etwa 1 bis 1,3 × Echtzeit. Ein Anker dauert 0,4 bis 1 s, selten mehrere Sekunden.
- **Bilder:** Für verdickte Linien gibt es kein Vorher/Nachher-Bild, die Tabelle von Test 5 ersetzt es.

## Technik (für Entwickler:innen)

- `src/v5.js` (neu):
  - **Worker-Teil `VFIELD`:**
    - Linienmodell mit Rollen (`model`);
    - Streifenmessung mit Kantenpaaren (`strips`, `clean`) und gemeinsamer Ausgleich (`solve`);
    - Unsicherheit (`sigmas`, dazu die Abweichung der gesehenen Linien) und Regeln über Fluchtpunkte und Doppelverhältnis (`rules`, `vp`, `map1`);
    - `track`, Kameraplätze (`place`) und `anchor`.
  - **Hauptteil:**
    - Szenen-Analyse (`vFieldRun`, `vFieldGo`, `vFieldAuto`, `vFieldFrom`);
    - Schnitte (`vHist`, `vThumb`, `vTD`, `vFD`);
    - Feldhälfte (`vFarHalf`);
    - Status (`vSceneStat`) und Prüfansicht (`vFieldLook`, `vCourtSvgFD`).
- `src/v3.js`:
  - Modus `scenes`, Knöpfe, Statusstreifen, Hand-Schlüssel;
  - Glätten mit Schutz vor echten Rucken;
  - „Anderer Korb“ je Kameraplatz.
- `src/v4.js`: `vPalMix` mit Mischanteil je Zeitabstand.
- `src/v2.js`: `calibrate` gibt auf Wunsch Kandidaten zurück.
- `src/body.html`, `src/head.html`: Knöpfe, Hintergrund-Status, Statusstreifen, gestrichelte Linien und Band.
- **Speicherformat (abwärtskompatibel):**
  - `calib.mode` kann `scenes` sein;
  - neu sind `calib.places` (Kameraplätze) und `calib.shots` (Einstellungen);
  - Schlüssel haben zusätzlich `src`, `pl`, `sn`, `du`, `cut`.
- **Tests:**
  - `tests/field-eval.js` mit `cases.js` und `metric.js` (Seiten-Build `tests/mkeval.py`);
  - Zusammenfassungen `summ.py`, `summ-drop.py`, `summ-thick.py`, `summ-anc.py`;
  - in `tests/real/`: `nba-eval.js` misst echte Bilder gegen eine Wahrheit (FIBA- und NBA-Feld, Kamera-Grenze), `nba-truth.js` schlägt Wahrheiten vor, die von Auge geprüft werden müssen;
  - in `tests/video/`: Videos erzeugen (`genshots.js`, `genocc.js`), Szenen-Test `vid-scenes.js`, Handy-Test `vid-erk-phone.js` und die Bild-Skripte `erk-shots.js`, `erk-occ.js`. Pfade oben in den Skripten anpassen.
