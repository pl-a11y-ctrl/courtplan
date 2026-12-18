# Änderungen: Video-Analyse („Telestrator“)

Umsetzung von `PROMPT-VIDEO.md`. Bauen mit `./build.sh`; das erzeugt `index.html` aus `src/`.

## Was neu ist

Courtplan hat einen neuen Bereich **Video** (oben in der Leiste, Adresse `#video`). Dort zeichnest du Pfeile und Marker in ein Spiel- oder Trainingsvideo. Sie erscheinen **auf dem Hallenboden**, perspektivisch richtig, als wären sie auf das Parkett gemalt.

## So benutzt du es

1. **Video wählen:** „Video wählen“ antippen oder die Datei in das Feld ziehen. Das Video bleibt auf deinem Gerät und wird nicht hochgeladen.
2. **Feld erkennen:** Die App sucht die Feldlinien und gleicht sie mit der Taktiktafel ab.
   - Ist sie sicher, erscheinen kurz hellblaue Linien auf den Feldlinien. Fertig.
   - Ist sie unsicher, fragt sie: „Passt das?“ Du antwortest mit „Passt“, „Anpassen“ oder „Verwerfen“.
   - Ist sie sehr unsicher, zeigt sie ihren Vorschlag trotzdem. „Verwerfen“ startet dann gleich das Einmessen von Hand.
   - Findet sie nichts, startet das Einmessen von Hand.
   - **Mit deinen Farben (Pipette):** Erkennt die App das Feld schlecht, unter „Feld“ auf „Farben wählen“ tippen, dann auf den Hallenboden und auf eine Feldlinie. Die Erkennung sucht dann gezielt nach diesen Farben, siehe Nachtrag „Pipette“ weiter unten.
3. **Von Hand einmessen:** 4 Punkte im Video antippen, zum Beispiel Ecken der Zone oder Schnittpunkte von Linien, möglichst weit auseinander.
   - Für jeden Punkt wählst du im Plan oder in der Liste, welcher Feldpunkt es ist. Der Plan zeigt das ganze Feld, auch die andere Hälfte. Punkte dort (Mittellinie, anderer Korb) machen die Einmessung deutlich genauer.
   - Danach rasten die Linien auf den Feldlinien im Bild ein. Ein feines 1-m-Gitter zeigt, wie der Boden liegt.
   - Jeder Griff lässt sich ziehen; eine Lupe hilft beim genauen Setzen.
   - Passt ein Punkt nicht zu den anderen (ab 5 Punkten), wird er rot und in der Leiste mit Namen genannt.
   - Sind links und rechts vertauscht, merkt die App das und ordnet die Punkte gespiegelt zu.
   - Mit „Anpassen“ korrigierst du später jede Erkennung.
4. **Zeichnen:** Es gibt dieselben Werkzeuge wie auf der Taktiktafel (Angreifer:in, Verteidiger:in, Trainer:in, Laufweg, Dribbling, Pass, Block, Übergabe, Wurf, Verteidigungsschritt, Freihand) und dieselben Tastenkürzel. Dazu kommen:
   - **Zone** (`Z`): eine halbdurchsichtige Fläche auf dem Boden.
   - **Szene verschieben** (`M`): Die ganze Szene wird auf dem Boden verschoben.
   - Pfeile docken wie auf der Tafel an Markern an.
   - Tippst du auf die Füße einer Spielerin, sitzt der Ring auf dem Boden unter ihr.
5. **Szenen auf der Zeitleiste:** Was du zeichnest, gehört zu einer Szene am Abspielkopf.
   - Szenen sind Blöcke auf der Zeitleiste. Du kannst sie verschieben und an den Rändern länger oder kürzer ziehen.
   - Mit `I` und `O` setzt du Anfang und Ende (wenn kein Pfeil ausgewählt ist).
   - **Zeit pro Pfeil:** Ein ausgewählter Pfeil hat im Auswahlfeld den Block „Zeit im Video“. Video an die richtige Stelle bringen (Komma/Punkt: Bild für Bild), dann „Beginn hier“ und „Ende hier“. Dazwischen wächst der Pfeil mit dem Video mit, er folgt also der Spielerin. „Automatisch“ stellt wieder die Reihenfolge nach Nummer ein.
   - **Live timen:** Pfeil auswählen, Video abspielen (gern mit 0,5×), beim Loslaufen `I` drücken, beim Ankommen `O`.
   - **Balken unter der Zeitleiste:** Für die gewählte Szene zeigt je ein Balken, wann sich ein Pfeil aufzeichnet. Gestrichelt heißt automatisch, ausgefüllt heißt eigene Zeit. Den Balken verschieben oder an den Enden ziehen; das Video zeigt dabei das Bild an dieser Stelle. Antippen wählt den Pfeil und springt zu seinem Beginn.
   - Angehalten zeigt ein Pfeil mit eigener Zeit, wie weit er schon ist: der fertige Teil kräftig, der Rest blass.
   - **Zoom:** Mit `−` / `+` neben „Szene“ (oder Strg + Mausrad) wird die Zeitleiste breiter, bis etwa 500 Pixel pro Sekunde. Der Abspielkopf bleibt im Blick.
   - Wird eine Szene verschoben, wandern die Pfeilzeiten mit. Reicht ein Pfeil über das Szenenende, wird die Szene verlängert.
   - **Standbild:** „Hier anhalten“ hält das Video am Szenenanfang an. Die Pfeile zeichnen sich dann in ihrer Reihenfolge auf, danach läuft das Video weiter.
   - Pro Szene kannst du außerdem die Dauer des Aufzeichnens einstellen und die Szene drehen.
6. **Darstellung:** Strichstärke S, M oder L (12, 20 oder 32 cm auf dem Boden; die Pfeile sind dezenter als vorher, mit leichterem Rand und etwas durchscheinend). Die Farben sind wie im Fernsehen: Angriff gelb, Verteidigung rot. Jede Linie kann im Auswahlfeld eine andere Farbe bekommen („Farbe im Video“).
7. **Mini-Tafel:** Rechts zeigt eine kleine Tafel die Zeichnungen von oben. Ein helles Viereck zeigt, was die Kamera sieht. In der Mini-Tafel kannst du auch zeichnen; das erscheint sofort im Video.
8. **Ganzes Feld:** Bei „Ganzes Feld“ fragt die App, auf welchem Korb das Video liegt. Mit „Anderer Korb“ wechselst du die Seite; die Zeichnungen bleiben dabei an ihrer Stelle auf dem Boden.
9. **Weitwinkel:** Für Handy-Weitwinkel (0,5×) oder Actioncams den Haken setzen. Dann rechnet die App die Verzerrung mit ein.
10. **Bewegte Kamera:** Schwenkt oder zoomt die Kamera, wählst du „Kamera verfolgen“.
    - Das Video läuft einmal stumm und schnell durch. Ein Balken zeigt den Fortschritt, mit Esc brichst du ab.
    - Danach bleiben die Zeichnungen auf dem Boden, auch wenn die Kamera sich bewegt.
    - Schnitte im Video werden erkannt und als weiße Striche auf der Zeitleiste markiert.
    - Stellen, an denen das Feld nicht erkannt wurde, sind rot schraffiert. Dort sind die Zeichnungen ausgeblendet. Ein Tipp auf die Stelle springt dorthin, damit du neu erkennen oder anpassen kannst.
11. **Spielzug aus der Bibliothek:** Unter „Spielzug und Tafel“ wählst du einen Spielzug und einen Schritt und legst ihn mit „Ins Video legen“ als neue Szene ab. Danach kannst du ihn mit „Szene verschieben“ an die richtige Stelle schieben.
12. **Ins Taktikboard übernehmen:** Die Szenen werden ein neuer Entwurf auf der Taktiktafel, mit denselben Linien.
13. **Speichern:** Zeichnungen und Einmessung werden mit deinem Konto gespeichert, das Video selbst nicht.
    - Unter „Gespeicherte Videos“ findest du sie wieder. Wähle dann dieselbe Datei noch einmal.
    - Bei einer anderen Datei warnt die App. Du kannst sie trotzdem verwenden oder als neues Video anlegen.
14. **Exportieren** (nur in claude.ai, wo Downloads erlaubt sind):
    - „Standbild speichern“ speichert ein PNG in Videogröße mit den Zeichnungen.
    - „Video speichern“ nimmt den Abschnitt mit allen Szenen in Echtzeit auf, mit Standbildern und Ton. Je nach Browser entsteht eine MP4- oder WebM-Datei. Abschnitte über 3 Minuten fragen vorher nach.
    - Wo Downloads nicht gehen, sind die Knöpfe ausgeblendet und ein Satz erklärt, warum.

**Tastatur im Video:**
- Leertaste: Abspielen und Pause.
- `,` und `.`: ein Bild zurück oder vor.
- Pfeiltasten: ein Bild zurück oder vor, mit Umschalt eine Sekunde.
- `I` und `O`: Anfang und Ende der Szene setzen.
- Entf ohne Auswahl: Szene löschen.
- Esc: abbrechen.
- Rückgängig und Wiederholen wie auf der Tafel.

**Handy:**
- Die Zeitleiste scrollt waagerecht.
- Alle Griffe sind mindestens 44 px groß.
- Bei 390 px Breite scrollt die Seite nicht seitwärts.

## Wie die Erkennung arbeitet (kurz)

1. **Linienpunkte finden:** Gesucht werden Bildpunkte, die sich von beiden Seiten abheben, während die beiden Seiten gleich aussehen. Das sind dünne Linien in jeder Farbe; Kanten und Lichtflecken fallen weg.
2. **Fremdlinien trennen:** Die Linien werden nach Farbe gruppiert. So lassen sich Linien anderer Sportarten (Handball, Volleyball) abtrennen.
3. **Lage bestimmen:** Gerade Linien und Bögen werden gesucht. Aus Paaren von Linien, die zum Feldmodell passen, entstehen Vorschläge für die Lage des Felds.
   - Ein Vorschlag zählt nur, wenn eine echte Kamera über dem Boden so ein Bild machen kann. Gespiegelte oder unmögliche Lösungen fallen weg.
4. **Feinabgleich:** Die Linien des Modells werden auf die Linienmitten im Bild gezogen.
5. **Sicherheit bewerten:** Die Sicherheit setzt sich aus drei Fragen zusammen:
   - Wie viel vom Modell liegt auf Linien?
   - Wie viele Linien im Bild erklärt das Modell?
   - Wie eindeutig ist die beste Lösung gegenüber der zweitbesten?
6. **Bewegte Kamera:**
   - Etwa alle 0,2 s Video wird das Feld vom vorigen Bild aus nachgezogen. Das Modell dafür ist eine Kamera, die sich dreht und zoomt, aber an ihrem Platz bleibt. Das sind 4 Zahlen statt 8, deshalb kann das Feld nicht entlang seiner eigenen Linien wegrutschen.
   - Die Bewegung wird aus den letzten beiden Bildern vorhergesagt.
   - Ein Farbsprung zwischen zwei Bildern ist ein Schnitt; danach wird neu erkannt.
   - Am Ende wird geglättet. Weil der Durchlauf nachträglich ist, schaut die Glättung in beide Richtungen und läuft der Kamera nicht hinterher.

Alles läuft auf dem Gerät, in einem Hintergrund-Thread (Web Worker).

## Testbericht

Getestet wurde mit Playwright und Chromium in der Testumgebung, auf dem Desktop (1400 × 950) und auf dem Handy (390 × 844, Touch). Die Testbilder und Testvideos kommen aus einem eigenen Generator. Er zeichnet eine Halle mit bekannter Kamera:
- Holzboden mit Maserung, farbige Zone.
- Spielerinnen, die Linien verdecken.
- Fremdlinien in 3 Farben.
- Licht, Spiegelungen, Unschärfe, Rauschen, JPEG.
- Zufällige Kameras von 1 bis 12 m Höhe, Hoch- und Querformat.

| Test | Ergebnis |
|---|---|
| 1. H aus 4 Punkten und aus 4 Geraden, Rückweg `toCourt(toImage(p))` | bestanden: Fehler ≤ 1·10⁻¹³, auch mit Weitwinkel-Verzerrung |
| 2. Gespiegelte Lösung wird verworfen | bestanden |
| 3. Polygon hinter der Kamera wird an `w = ε` abgeschnitten | bestanden, kein Spiegelbild |
| 4. 200 künstliche Bilder: mittlerer Fehler < 0,5 % der Bildbreite | **nicht erreicht: 109 von 200 (54,5 %)**, Ziel 90 % |
| 5. „Sicher“ bei falscher Lösung | bestanden: 1 von 200 (0,5 %), Ziel ≤ 2 % |
| 6. Bilder ohne Feld (30 Stück) | bestanden: nie „sicher“; höchste Sicherheit 0,65. In 3 Fällen fragt die App „Passt das?“, und man kann ablehnen |
| 7. Weitwinkel (k1 = −0,25), 30 Bilder | **nicht erreicht: 18 von 30 (60 %)**; 1-mal „sicher“ und falsch |
| 8. Video mit Schwenk und Zoom (4 s, 100 Bilder) | bestanden: Pfeil in jedem Bild höchstens 4,0–4,1 px neben der Soll-Lage bei 1280 px; Median 3,0 px. In einem von drei Läufen lagen 2 von 100 Bildern bei 4,1 px |
| 9. Schnitt im Video | bestanden: auf das Bild genau erkannt (3,00 s), danach neu erkannt; Fehler danach ≤ 1,6 px |
| 10. Laden, Erkennen, Pfeil von Marker 1 | bestanden: Marker 0,03 Einheiten genau; Pfeil dockt an |
| 11. Pass in der Mini-Tafel | bestanden: erscheint im Video, hinten schmaler (22,7 px statt 28,6 px) |
| 12. Von Hand einmessen, Griff schnappt ein | bestanden: 4 Punkte 2,2 px genau (vorher 2,0 px). Ein 23 px daneben gezogener Griff wird jetzt nicht mehr ganz zurückgezogen (vorher 0,9 px), weil gesetzte Punkte jetzt mitzählen; siehe „Nachbesserung“ |
| 12b. Einmessen von Hand, Nachbesserung (eigener Test) | bestanden: vertauschtes Links/Rechts selbst erkannt; 5. Punkt per Griff; falscher 6. Punkt rot und genannt; „Letzten Punkt weg“; 4 eng beieinander liegende, ungenau getippte Punkte: Ø 6,4 px statt 30,2 px (größter Fehler 25 px statt 137 px) |
| 13. Standbild: anhalten, aufzeichnen, weiterspielen | bestanden |
| 14. Spielzug ins Video, verschieben, ins Taktikboard | bestanden: dieselben Linien |
| 15. Neu laden, Zeichnungen und Einmessung da; falsche Datei warnt | bestanden |
| 16. Ohne Downloads keine Knöpfe und keine Fehler | bestanden |
| Export mit Downloads | bestanden: PNG 1280 × 720 mit Zeichnungen; Video 5,1 s, abspielbar, Pfeile sichtbar; „Abgelehnt“ ohne Fehler |
| Ganzes Feld, anderer Korb | bestanden: Marker bleibt auf derselben Bodenstelle (< 0,5 px) |
| Pfeil-Timing (eigener Test) | bestanden: „Beginn hier“, Taste O, Szene verlängert sich; angehalten blass/teilweise/voll; beim Abspielen wächst der Pfeil von 1,5 s bis 2,5 s; Balkenende ziehen (Video folgt), Balken verschieben, Rückgängig; Szene verschieben nimmt die Zeiten mit; Zoom; live mit I/O bei 0,5× (Abweichung < 0,15 s); „Automatisch“; nach Neuladen noch da |
| Alte Tests (Tafel, Bibliothek, Pfeile, Dunkel, Handy) | alle bestanden |

**Trefferquote nach Linienfarbe** (Test 4):

| Linienfarbe | Treffer |
|---|---|
| weiß | 56 von 87 |
| cremeweiß | 17 von 29 |
| schwarz | 17 von 32 |
| gelb | 16 von 26 |
| rot | 3 von 26 |

**Nach Bildgröße:** 640 px: 85 von 149; 360 px: 24 von 51.

Die Erkennung wurde an den Bildern 1–30 abgestimmt; dort trifft sie 23 von 30. Auf den übrigen Bildern ist die Quote deutlich niedriger.

**Zeiten in der Testumgebung** (Cloud-Container, kein echter Laptop, mehrere Läufe parallel):

| Messung | Zeit |
|---|---|
| Erkennung, Median | 0,9 s |
| Erkennung, 90 % der Bilder | unter 2,0 s |
| Erkennung, langsamstes Bild | 3,3 s |
| Erkennung, Weitwinkel, Median | 1,8 s |
| Erkennung im Test-Video | 1,3 s |
| Nachziehen eines Bilds (640 px) | 0,1–0,15 s |
| Analyse-Durchlauf | **0,9–1,6× Echtzeit**, Ziel 2× nicht erreicht |

Beim Analyse-Durchlauf läuft das Video so schnell, wie der Rechner mitkommt (1× bis 4×), damit es etwa alle 0,2 s ein Schlüsselbild gibt. Ein normaler Laptop ist vermutlich schneller als diese Testumgebung. Auf einem echten Handy wurde nicht gemessen.

**Bildschirmfotos** in `screenshots/`:
- `video-desktop.png`: Desktop, hell.
- `video-dark.png`: Desktop, dunkel.
- `video-phone.png`: Handy, 390 px.

## Bekannte Grenzen

- **Keine echten Hallenaufnahmen getestet.** Alle Zahlen stammen aus künstlichen Bildern. Auf einem echten Video hat die automatische Erkennung nach Rückmeldung gar nicht funktioniert; die Ursache ist ohne echte Bilder nicht zu finden. Bitte 1–3 Standbilder aus dem eigenen Video schicken; dann wird nachgemessen und nachgebessert.
- **Einmessen von Hand mit nur 4 Punkten nahe beieinander:** Auch mit Kameramodell und Einrasten bleibt der Fehler am anderen Ende des Bildes manchmal groß (siehe Nachbesserung, 90-%-Wert). Abhilfe: weitere Punkte weit weg setzen.
- **Erkennung unter dem Ziel:** gut bei weißen Linien und klarer Sicht, schwach bei roten Linien auf Holz und bei kleinen Bildern (360 px). In diesen Fällen fragt die App meist nach oder startet das Einmessen von Hand.
- Sehr niedrige Kamera (Kamerahöhe nahe dem Boden) oder fast keine sichtbaren Linien: Die Erkennung scheitert, Einmessen von Hand geht.
- **Bewegte Kamera:**
  - Das Modell ist eine Kamera, die sich dreht und zoomt (Stativ, Tribüne, Fernsehen).
  - Eine Kamera, die mitläuft (Handy in der Hand beim Gehen), wird nur näherungsweise verfolgt.
  - Sehr schnelle Schwenks über Stellen ohne Linien können verloren gehen. Diese Stellen werden rot markiert.
- Spielerinnen verdecken die Zeichnungen nicht; die Pfeile liegen immer obenauf.
- Das Video selbst wird nicht gespeichert, nur Zeichnungen und Einmessung. Zum Weiterarbeiten braucht man dieselbe Datei.
- Video-Export läuft in Echtzeit und braucht einen Browser mit `MediaRecorder`. Getestet wurde nur in Chromium.

## Abweichungen vom Auftrag

- **Darstellung über dem Video als SVG statt Canvas.** Die Formen werden in Tafel-Einheiten gebaut, am Horizont (`w = ε`) abgeschnitten und dann Punkt für Punkt projiziert. So sind Auswahl und Griffe einfacher. Der Export malt dieselben Formen in ein Canvas.
- **Szenen, Pfeile mit eigener Zeit:** Zeichnungen gehören zu Szenen (Zeitabschnitten). Pfeile können seit Dezember 2026 eine eigene Start- und Endzeit bekommen; Marker nicht, und es gibt keine Bewegungs-Schlüsselbilder für Marker. Die Reihenfolge innerhalb einer Szene folgt der Nummer wie auf der Tafel.
- **Bewegte Kamera ohne optischen Fluss:**
  - Statt Lucas-Kanade-Fluss wird das Feld direkt an den Linien nachgezogen, mit dem Kameramodell aus 4 Zahlen.
  - Statt des 1-Euro-Filters glättet eine Parabel über die Nachbarn in beide Richtungen. Der 1-Euro-Filter lief bei einem gleichmäßigen Schwenk hinterher.
  - Der Durchlauf geht über das ganze Video bzw. den Bereich mit Szenen.
- **Optionale KI-Hilfe (4.6) nicht gebaut.**
- **Ziele aus Test 4 und 7 und das Tempo-Ziel (2× Echtzeit) nicht erreicht**, siehe Testbericht.

## Nachbesserung: Einmessen von Hand (Dezember 2026)

**Rückmeldung:** Das Einmessen von Hand war manchmal völlig durcheinander; vermutet wurde, dass der Winkel des Bodens nicht richtig erkannt wird.

**Ursache (bestätigt):** Aus genau 4 Punkten wurde eine freie Abbildung mit 8 Freiheitsgraden gerechnet. Die geht immer exakt durch die 4 Punkte, auch wenn sie ein paar Pixel daneben getippt sind. Ein paar Pixel Tippfehler kippen dann die Bodenebene: Nahe den Punkten stimmt es, weiter weg liegen die Linien völlig falsch. Stehen die Punkte eng beieinander (z. B. nur die Zone), wird es besonders schlimm. Das anschließende Einrasten sprang nur ein, wenn es ohnehin schon fast stimmte.

**Was sich geändert hat:**

1. **Echte Kamera statt freier Abbildung.** Die App rechnet eine Lochkamera mit Brennweite, Position und Drehung (7 Freiheitsgrade, Bildmitte als optische Achse, quadratische Pixel, Kamera etwa waagerecht). So eine Kamera kann den Boden nicht beliebig kippen. Gelöst wird mit Levenberg-Marquardt.
2. **Einrasten an den Linien, zweistufig.**
   - Zuerst probiert die App die getippten Punkte im Rahmen der Tippgenauigkeit leicht verschoben (400 Versuche). Sie nimmt die Lage, bei der die meisten Feldlinien auf Linien im Bild fallen.
   - Dann passt sie die Kamera an alle Linienpunkte an; die getippten Punkte zählen mit.
   - Sind die Linien klar gefunden, entscheiden zum Schluss die Linien, und die Punkte halten nur noch.
   - Das Ergebnis gilt nur, wenn die Linien sicher gefunden sind und kein Punkt mehr als etwa eine Fingerkuppe (30 Bildschirmpixel) wandern muss. Sonst bleibt die Kameralösung, und die Leiste rät zu weiteren Punkten.
3. **Punkte aus beiden Hälften** (34 statt 19 Punkte); der Plan zeigt das ganze Feld.
4. **Mehr als 4 Punkte:** im Griff-Modus Griffe ziehen oder ins Bild tippen. Ab 5 Punkten wird ein unpassender Punkt rot und mit Namen genannt.
5. **Links und rechts vertauscht** wird erkannt und gespiegelt.
6. **1-m-Bodengitter** beim Einmessen.
7. **Automatische Erkennung:** Ein unsicherer Vorschlag (Sicherheit 30–50 %) wird jetzt zum Prüfen gezeigt statt verworfen. Oft stimmt er fast, und ein paar Griffe sind schneller als 4 Punkte. Eine alte Linienfarbe aus einem früheren Versuch wird nicht mehr weiterverwendet.

**Messung** (30 künstliche Bilder; 21 davon mit 4 brauchbaren Punkten, zuerst Zonenecken; Tippfehler 4 px bei 1280 px Breite):

| Verfahren | typischer Fehler (Median) | größter Fehler im Bild: Median / 90 % | Bilder mit größtem Fehler < 10 px |
|---|---|---|---|
| 4-Punkte-Abbildung, exakt | 15,2 px | 119 / 514 px | 0 von 21 |
| bisher (4 Punkte + Einrasten) | 13,9 px | 77 / 514 px | 2 von 21 |
| nur Kameramodell | 7,1 px | 47 / 359 px | 1 von 21 |
| **neu (Kamera + zweistufiges Einrasten)** | **1,9 px** | **11 / 47 px** | **10 von 21** |

Eine einzelne Messung dauert im Worker etwa 0,1–0,2 s.

## Nachtrag: Pipette für Boden- und Linienfarbe (Dezember 2026)

**Wunsch:** Bei der automatischen Erkennung soll man mit einer Pipette im Video die Farbe des Hallenbodens und die der Linien markieren. Die Farben sollen dann im Verlauf des Videos sinnvoll nachgeführt werden.

### So geht es

1. Video an eine Stelle bringen, an der viel vom Feld zu sehen ist, und unter „Feld“ auf **„Farben wählen“** (Pipetten-Symbol) tippen. Das Video hält an.
2. **Schritt 1 von 2:** auf eine freie Stelle des Hallenbodens tippen, ohne Linien und Spieler. Eine Lupe zeigt vergrößert, was unter dem Finger liegt, und unten das Feld mit der Farbe, die genommen wird.
3. **Schritt 2 von 2:** genau auf eine Feldlinie tippen, am besten dort, wo sie breit zu sehen ist. Die App nimmt nicht stur das eine Pixel, sondern sucht im kleinen Kreis die Pixel, die sich am deutlichsten vom Boden abheben. Ein Tipp knapp neben die Linie reicht also meist.
4. **Vorschau:** Alles, was die Erkennung mit diesen Farben als Feldlinie sieht, wird **pink** markiert.
   - Fehlen Linien, den Regler **Toleranz** erhöhen (60–180 %) oder mit **„Weitere Bodenfarbe“** z. B. die farbige Zone antippen (bis zu 3 Bodenfarben).
   - Ist zu viel pink (Holzmaserung, Linien anderer Sportarten), die Toleranz senken.
   - Eine Farbe in der Leiste antippen wählt sie neu.
5. **„Feld erkennen“** startet die Erkennung mit deinen Farben. Die Meldung endet dann mit „– mit deinen Farben“.

Die Farben werden mit dem Video gespeichert und in der Seitenleiste als kleine Felder gezeigt (Boden als Quadrat, Linie als Balken). „Farben ändern“ öffnet die Pipette wieder, das × entfernt die Farben (mit „Rückgängig“). `Esc` oder „Abbrechen“ lässt alles beim Alten.

![Schritt 1: Boden antippen](screenshots/video-pipette-1-boden.png)
![Schritt 2: Linie antippen](screenshots/video-pipette-2-linie.png)
![Vorschau in Pink](screenshots/video-pipette-3-vorschau.png)
![Erkannt mit den gewählten Farben](screenshots/video-pipette-4-erkannt.png)

### Wie die Farben benutzt werden

- **Linienbild aus Farben:** Ein Pixel zählt als Linie, wenn es zur Linienfarbe passt und links und rechts davon (oder oben und unten) Boden liegt. Geprüft wird in drei Breiten, damit nahe und ferne Linien gefunden werden. Holzmaserung fällt heraus, weil sie nur heller oder dunkler als der Boden ist, aber nicht die Farbe der Linie hat. Grüne Badmintonlinien fallen heraus, wenn man eine weiße Linie gewählt hat.
- **Helligkeit zählt weniger als Farbton:** Der Vergleich erlaubt, dass eine Farbe heller oder dunkler ist (Faktor 0,55 bis 1,8). Schatten und Lichtflecken auf dem Boden stören so wenig.
- **Anpassung an jedes Bild:** Vor der Suche misst die App, wie der Boden in genau diesem Bild aussieht (Median der bodenähnlichen Pixel). Die Linienfarbe wird im selben Verhältnis mitverschoben, die Toleranz an die Streuung des Bodens angepasst.
- **Nachmessen nach einem sicheren Treffer:** Liegt das Feld sicher, kennt die App jede Stelle im Bild: wo Linie ist, wo Zone, wo Dreierbereich, wo außerhalb. Sie misst dort die echten Farben und merkt sie sich. Hat die Zone eine eigene Farbe, die man nicht gewählt hat, wird sie automatisch als weitere Bodenfarbe ergänzt (gestrichelt umrandet).
- **Nachführen beim Verfolgen:** Bei „Kamera verfolgen“ werden die Farben nach jedem sicheren Bild ein Stück (35 %) in Richtung der gemessenen Farben verschoben. So folgen sie dem Licht, wenn die Kamera in eine dunklere oder wärmer beleuchtete Ecke schwenkt oder die Belichtung nachregelt. Damit sie nicht wegdriften, dürfen sie sich je Farbkanal höchstens um den Faktor 2,8 von der gewählten Farbe entfernen. Nach einem Schnitt fängt die App wieder bei den gewählten Farben an. Im Fortschrittsfeld sieht man die aktuellen Farben.
- **Sicherheitsnetz:** Findet die Farbsuche zu wenig Linie oder ist das Ergebnis unsicher (unter 75 %), sucht die App zusätzlich wie bisher ohne Farben und nimmt das sicherere Ergebnis. Mit Farben wird es also nicht schlechter als ohne.

![Verfolgen mit nachgeführten Farben](screenshots/video-pipette-5-verfolgen.png)

### Testbericht

**Erkennung auf 160 künstlichen Bildern** (verschiedene Hallen, Böden, Linienfarben, Kamerawinkel, Licht; „richtig“ heißt Fehler unter 0,5 % der Bildbreite). Die Pipette wurde wie von Hand gesetzt: ein Tipp auf freien Boden, ein Tipp auf die breiteste sichtbare Linie.

| | ohne Farben | mit Pipette |
|---|---|---|
| richtig erkannt | 96 von 160 | **112 von 160** |
| vorher richtig, mit Farben falsch | – | **0** |
| „sicher“, aber falsch | 5 | 7 (davon 2 aus dem Sicherheitsnetz, also dasselbe falsche Ergebnis wie ohne Farben) |
| Zeit je Bild (Median, Worker) | 0,70 s | 0,47 s |

**Lichtwechsel beim Verfolgen** (100 Bilder, Schwenk, Belichtung sinkt auf 45 %, Licht wird wärmer):

| Variante | Verfolgen | volle Suche im letzten Bild |
|---|---|---|
| ohne Farben | hält | „sicher“ mit 70 %, aber falsch (bis 1395 px daneben) |
| gewählte Farben, fest | Sicherheit fällt zum Ende auf 50 % | unsicher, Rückfall auf das falsche Ergebnis |
| gewählte Farben, je Bild angepasst | hält | richtig (2,8 px), aber nur 15 % des Bodens erkannt |
| **nachgeführte Farben** | **hält, Sicherheit 100 %** | **richtig (1,4 px), 96 % des Bodens erkannt** |

Die nachgeführte Bodenfarbe ging dabei von RGB 216/166/110 auf 121/74/36, die Linienfarbe von 255/254/246 auf 161/124/88.

**Bedienung** (Test `t/vid-pal.js` im Browser, alle Prüfungen bestanden, keine Fehler in der Konsole):

- Szene, die ohne Farben scheitert (Sicherheit 31 %, im Mittel 113 px daneben): mit Pipette sicher (100 %), im Mittel 1,1 px, höchstens 3,9 px daneben.
- Pinke Vorschau erscheint und wird erklärt; Toleranz ändert sie; weitere Bodenfarbe, Neuwählen per Farbfeld, Speichern, Wiederöffnen, `Esc`, Entfernen mit „Rückgängig“; kaputte gespeicherte Farben werden beim Laden verworfen.
- Handy (390 px): Bild und Leiste im Blick, Tippen wählt die Farbe, die Leiste passt in die Breite, alle Knöpfe mindestens 44 px.
- Verfolgen eines Videos mit Lichtwechsel: 0 von 100 Bildern schlecht, Farben im Fortschrittsfeld, Boden am Ende dunkler und wärmer, Meldung „Deine Farben wurden dem Licht nachgeführt.“

**Alte Tests** (Tafel, Pfeile, Ball, HUD, Video) laufen weiter durch. Ausnahme wie schon früher: `vid-track` schwankt je nach Rechnertempo (4 Läufe: 14, 0, 0, 16 Bilder über 4 px, Grenze 10). Dieser Test nutzt keine Farben; der Code dafür ist unverändert.

![Pipette auf dem Handy](screenshots/video-pipette-handy.png)

### Grenzen

- **Wieder nur künstliche Bilder.** An echten Hallenvideos ist auch die Pipette noch nicht geprüft. Standbilder aus einem echten Video helfen weiterhin am meisten.
- **Linien anderer Sportarten in derselben Farbe** (z. B. weiße Volleyball- und Basketballlinien) kann die Farbe nicht trennen. Dann entscheidet wie bisher die Form des Feldes.
- Eine Linie, die **auf beiden Seiten an eine nicht gewählte Fläche** grenzt (z. B. farbige Zone und farbiger Außenbereich), wird erst gefunden, wenn eine dieser Farben als weitere Bodenfarbe gewählt ist. Die Vorschau zeigt das: Die Linie ist dann nicht pink.
- **Starke Spiegelungen** (Fenster, Scheinwerfer auf Hochglanzparkett) können Linien vortäuschen oder überdecken.
- Die Farben gelten für das ganze Video. Wechselt die Halle oder die Kamera stark (anderer Clip), am besten neu wählen.

## Technisches

- `src/v1.js` (neu), Geometrie:
  - Homographie aus Punkten und Geraden.
  - `fitCam`: Lochkamera (Brennweite, Drehung, Position) an Punkte mit Gewichten, Levenberg-Marquardt, optional „waagerecht“.
  - Linsenverzerrung, Abschneiden an `w = ε`.
  - Kamera aus H, ganzes und halbes Feld.
- `src/v2.js` (neu), Erkennung:
  - Linienfilter, Farbgruppen, Geraden und Bögen.
  - Suche nach Vorschlägen, Feinabgleich.
  - Bewertung, Nachziehen mit Kameramodell.
  - `refine` mit `camera`: `pinSearch` (Punkte im Rahmen der Tippgenauigkeit verschieben), `icpCam` (Kamera an Linien und Punkte), `polish` (zum Schluss zählen die Linien).
  - Läuft im Worker; der Worker wird aus diesem Code als Blob gebaut.
  - Farben (Pipette): `palAdapt` (Farben an das Bild anpassen), `palMask` (Linienbild aus Farben), `palMeasure` (Farben nach sicherem Treffer messen, Zonenfarbe ergänzen), `palPick` (Farbe unter dem Finger), `palView` (pinke Vorschau). `calibrate` und `refine` nehmen `opts.pal`.
- Pfeil-Timing: Linie bekommt `vt: [Beginn, Ende]` in Videosekunden (`vHasT`, `vTimes`, `vReveal`, `vSetT`); Balken `#vtimes`, Zoom `VS.tlz`.
- `src/v3.js` (neu), Bereich Video:
  - Player, Zeichnen über die Tafel-Werkzeuge, Zeitleiste, Standbild.
  - Mini-Tafel, Einmessen von Hand.
  - Verfolgen, Bibliothek, Export, Speichern.
- Angepasst:
  - `a1.js`: Formen der Linien für das Video, 4 weitere Feldpunkte.
  - `a3.js`: Sammlung `videos`.
  - `a5.js`, `a6.js`: Navigation und Tasten.
  - `body.html`, `head.html`.
- Gespeichert wird in der neuen Sammlung `videos`:
  - Titel, Fingerabdruck der Datei, Größe und Dauer.
  - Spielfeld und Seite.
  - Einmessung mit Schlüsselbildern.
  - Szenen.
- Downloads über die Capability `downloads`. Ohne sie sind die Knöpfe ausgeblendet.
- `src/v4.js` (neu), Pipette: Leiste `#vcol`, Lupe, Vorschau, Farbfelder (`vColStart`, `vColPick`, `vColView`, `vColEnd`), Nachführen beim Verfolgen (`vPalMix`), Prüfen beim Laden (`vPalValid`).
- Gespeichert in der Einmessung: `calib.pal = { f: [[r,g,b], …] (1–3 Bodenfarben), l: [r,g,b] (Linie), t: 0,6–1,8 (Toleranz), fa: [[r,g,b], …] (automatisch ergänzte Bodenfarben) }`.
