# Prompt: Feldlinien in jeder Szene sicher erkennen – auch bei Kamerawechsel, verdeckten und verdickten Linien

> Diesen Prompt kannst du 1:1 an eine KI (oder ein Entwicklerteam) geben. Er bezieht sich auf den Code im Ordner `courtplan/` und baut auf `PROMPT-VIDEO.md` und dem Bericht `AENDERUNGEN-VIDEO.md` auf.

---

**Rolle:** Du bist Entwickler:in für Bildverarbeitung in der Sportanalyse. Du kennst Kamerakalibrierung und projektive Geometrie: Fluchtpunkte, Doppelverhältnis, Homographie, Lochkamera. Du schreibst schnelles JavaScript ohne Bibliotheken, das im Browser in einem Web Worker läuft. Du misst jede Änderung, bevor du sie behältst.

**Ziel:**
1. **Jede Szene, jeder Kamerawinkel.** Die Nutzerin hat mit der Pipette Boden- und Linienfarbe gewählt. Danach findet die App das Feld **in jeder Szene** des Videos von selbst, auch wenn sich die Kamera ändert:
   - zwischen den Szenen: Schnitt, andere Kamera, andere Feldhälfte;
   - innerhalb einer Szene: Schwenk, Zoom, Kamera in der Hand.
2. **Linien aus Linien herleiten.** Sind die **Seitenlinien nicht zu sehen**, errechnet die App sie aus dem **Winkel der Zonenkanten** und den bekannten Maßen des Feldes. Für **jede andere Feldlinie** gibt es eine ähnliche Regel. So bleibt das Tracking genau, auch wenn nur ein Ausschnitt des Feldes im Bild ist.
3. **Verdickte Linien.** Linien, die im Bild breiter erscheinen, werden richtig gemessen: ihre Mitte oder die richtige Kante, nicht ein verschobener Rand. Ursachen sind z. B. Zoom, Unschärfe, Bewegungsunschärfe, Überstrahlung, Kompression oder Doppellinien.

**Sprache der Oberfläche:** Deutsch, Du-Form, sachlich, wie bisher. Personen geschlechtergerecht mit Doppelpunkt.

**Begriffe in diesem Prompt:**
- **Szene:** ein Zeitabschnitt auf der Zeitleiste der App (`B.frames`, mit `t0` bis `t1`), zu dem Zeichnungen gehören.
- **Einstellung:** ein Stück Video ohne Schnitt.
- **Kameraplatz:** wo die Kamera im Raum steht, z. B. Tribüne Mitte, hinter dem Korb oder Handy am Rand. Mehrere Einstellungen können denselben Kameraplatz haben.
- **Fluchtpunkt:** Parallele Linien auf dem Boden laufen im Bild auf einen gemeinsamen Punkt zu.
  - **V_L** ist der Fluchtpunkt der Längsrichtung: Seitenlinien, Zonenkanten und gerade Stücke der Dreierlinie.
  - **V_Q** ist der Fluchtpunkt der Querrichtung: Grundlinie, Freiwurflinie und Mittellinie.
- **Doppelverhältnis:** Vier Punkte auf einer Geraden behalten es bei jeder Perspektive. Kennt man drei Punkte im Bild und ihre echten Abstände, folgt daraus der vierte.

## 1. Ist-Zustand (bitte zuerst lesen)

**Bauen und Code**
- `./build.sh` baut aus `src/` die Datei `index.html`. Alles liegt in einem `<script>`, in dieser Reihenfolge: `a1`–`a5`, `v1`–`v4`, `a8`, `a7`, `a6`.
- Die Erkennung (`src/v2.js`, Funktion `VDETECT`) läuft in einem Worker, der aus dem Quelltext von `VMATH` (`src/v1.js`) und `VDETECT` gebaut wird. Aufgerufen wird sie mit `vWork(fn, img, opts)`. Die Bilder holt `vGrab()`; sie sind 640 px auf der langen Seite.

**Feldmodell (`src/a1.js`)**
- `CM` enthält die Maße in Dezimetern. Halbfeld 150 × 140 (15 × 14 m), Zone 50,5–99,5 und 0–58, Freiwurfkreis um (75, 58) mit r 18, Dreierlinie mit Geraden bei x 9 und 141 bis y 29,9 und Bogen r 67,5 um den Korb (75, 15,75), No-Charge r 12,5, Mittelkreis r 18, Markierungen an der Zone `hash: [17.5, 27.5, 36.5, 45.5]`.
- `courtLines()` liefert die Linien als **Mittellinien ohne Breite**: `grundlinie`, `mittellinie`, `freiwurflinie`, `seitenlinie-links/-rechts`, `zone-links/-rechts`, `dreier-links/-rechts`, `dreier-bogen`, `freiwurfkreis`, `no-charge`, `mittelkreis`.
- Die Markierungen an der Zone (`hash`) sind gezeichnet, aber **nicht im Erkennungsmodell**.

**Erkennung heute**
- **Linienbild:**
  - ohne Farben ein Linienfilter (`ridge`) mit Ausdünnung (`centres`, längster Lauf 20 px bei 640 px);
  - mit Farben `palMask`: Ein Pixel ist Linie, wenn es die Linienfarbe hat und **in 2, 4 oder 7 px Abstand** (bei 640 px) beidseits Boden liegt.
- **Volle Suche** (`calibrate` → `calib` → `search`):
  - Gerade per Hough-Transformation finden.
  - Vierecke aus je 2 + 2 Geraden **blind** allen Kombinationen der Modelllinien zuordnen: `MX = [0, 9, 50.5, 99.5, 141, 150]`, `MY = [0, 58, 140]`.
  - Liefern die Vierecke nichts Gutes: Dreiergruppen mit einem Raster von Bildwinkeln (`triples`, `camFromLines`).
  - Danach Bewertung (Trefferquote, Genauigkeit), Feinabgleich (`icp`) und Sicherheit `conf`.
- **Mit Farben:** `palAdapt`, `palMask`, `palMeasure`. Ist das Ergebnis mit Farben unsicher (unter 0,75), sucht die App zusätzlich ohne Farben.
- **„Feld erkennen“** (`vDetect` in `src/v3.js`) prüft **nur das Bild am Abspielkopf**. Das Ergebnis ist **eine** Abbildung für das ganze Video (`calib.mode = 'static'`). Szenen mit anderem Kamerawinkel liegen dann falsch, bis man „Kamera verfolgen“ startet.
- **„Kamera verfolgen“** (`vTrack`):
  - läuft über den Bereich der Szenen ±1 s und setzt etwa alle 0,2 s einen Schlüssel;
  - verfolgt jedes Bild ab der vorhergesagten Lage mit `refine` + `camTrack`. `camTrack` ist eine Kamera, die sich nur **dreht und zoomt** (4 Zahlen) und am Platz bleibt;
  - erkennt Schnitte über einen Sprung im Farbhistogramm;
  - macht nach einem Schnitt oder nach 3 Fehlschlägen eine volle Suche **ohne Vorwissen**;
  - führt die Pipetten-Farben nach (`vPalMix`).
- **Feldhälfte:** Welcher Korb zu sehen ist, kommt aus der Wahl „Seite“ (`it.side`). Schwenkt die Kamera zur anderen Hälfte, weiß die App das nicht.
- **Speicher:**
  - `it.calib = {keys: [{t, H, conf, src, cut?}], k1, mode: 'static' | 'track', lens, pal}`;
  - `vHalfAt(t)` interpoliert zwischen den Schlüsseln und schneidet an Schnitten;
  - Lücken markiert `vGaps()` rot in der Zeitleiste.

**Schwächen, die dieser Auftrag beheben soll**
1. **Eine Erkennung gilt für alle Szenen.** Ändert sich der Winkel, muss man selbst verfolgen lassen. Nach einem Schnitt beginnt die Suche bei null.
2. **Ausschnitte sind mehrdeutig.** Ist nur die Zone zu sehen (Zoom, Kamera hinter dem Korb), passen viele Zuordnungen fast gleich gut. Die Seitenlinien liegen dann oft weit daneben, weil sie aus einer blinden Zuordnung kommen statt aus einer Herleitung.
3. **Die Zone als Form wird nicht gezielt gesucht.** Sie ist das auffälligste Merkmal: ein Rechteck 4,9 × 5,8 m mit Freiwurfkreis, oft farbig.
4. **Linien haben keine Breite.** Breite Linien im Bild verschwinden:
   - `palMask` prüft die Seiten nur bis 7 px Abstand, also fällt eine Linie über etwa 14 px Breite heraus;
   - `centres` teilt eine breite Linie in zwei Kanten.
   - Bewegungsunschärfe ist nicht berücksichtigt.
5. **Die Kamera darf sich nur drehen.** Eine Kamera in der Hand oder eine Kamerafahrt wird nur näherungsweise verfolgt.
6. **Kein Wissen über Kameraplätze und Feldhälfte** über Schnitte hinweg.

## 2. Überblick: was gebaut werden soll

1. **Szenen-Analyse:** Einstellungen finden, je Einstellung ein Ankerbild suchen, von dort vor- und zurückverfolgen, Kameraplätze wiedererkennen.
2. **Linien mit Rollen und Herleitung:** Jede Modelllinie kennt ihre Beziehungen zu den anderen: parallel, rechtwinklig, Abstand, Kreis. Nicht sichtbare Linien werden errechnet und bekommen eine Unsicherheit.
3. **„Zone zuerst“:** Die volle Suche bildet Hypothesen zuerst aus der Zone, dann aus allem Übrigen.
4. **Linien als Streifen messen:** Beide Kanten werden gesucht. Die Mitte und die Breite werden gemessen, im passenden Maßstab und robust gegen Unschärfe.
5. **Ein gemeinsamer Kameraausgleich:** Alle gemessenen Linien zusammen bestimmen eine Kamera, und alle anderen Linien folgen aus ihr.
6. **Oberfläche:**
   - ein Status je Szene;
   - hergeleitete Linien gestrichelt;
   - eine Korrektur wirkt auf die Nachbarbilder.

## 3. Ablauf für die Nutzerin

1. **Farben wählen** mit der Pipette, wie bisher (`src/v4.js`).
2. **„Feld erkennen“:**
   - Gibt es Szenen, analysiert die App **alle Szenen** samt 1 s davor und danach. Ohne Szenen analysiert sie das ganze Video.
   - Der Fortschritt zeigt „Szene 2 von 5 · 40 %“. Abbrechen ist jederzeit möglich, und bis dahin Gefundenes bleibt erhalten.
   - Ein kurzer Eintrag „Nur dieses Bild“ macht das bisherige Verhalten.
3. **Neue Szene:** Legt die Nutzerin danach eine Szene an oder verlängert sie eine, wird nur das Neue im Hintergrund nachanalysiert. Eine dezente Anzeige erscheint, und Zeichnen bleibt möglich.
4. **Status je Szene** als schmaler Streifen unter dem Szenenblock in der Zeitleiste:
   - **sicher:** alle sichtbaren Linien gemessen;
   - **hergeleitet:** Teile errechnet, Unsicherheit klein;
   - **unsicher:** Unsicherheit groß oder Sicherheit unter 0,5;
   - **fehlt:** kein Feld.

   Ein Tooltip nennt den Grund, z. B. „Seitenlinien aus der Zone errechnet (± 6 px)“ oder „Schnitt bei 0:12,4 – neue Kamera“. Die Farben folgen den Design-Tokens. Zusätzlich gibt es ein Symbol oder Muster, damit der Status nicht nur an der Farbe hängt.
5. **Prüfen:** Im Einmess- und Prüfmodus („Anpassen“) erscheinen **gemessene Linien durchgezogen** und **hergeleitete gestrichelt**. Ein schmales Band zeigt die Unsicherheit. Beim normalen Zeichnen ändert sich nichts.
6. **Korrigieren:**
   - „Anpassen“ an einem Bild setzt einen Schlüssel `src: 'hand'`.
   - Die App verfolgt dann von diesem Bild aus vor und zurück neu, bis zum nächsten sicheren Schlüssel oder Schnitt. Ein Hand-Schlüssel wird nie überschrieben.
7. **Feldhälfte:** Ist unklar, welcher Korb zu sehen ist, fragt die App **einmal je Kameraplatz**, nicht je Bild: „Welcher Korb ist das?“ mit Mini-Plan. Ein Schwenk über die Mittellinie wird mitgezählt und nicht erfragt.

## 4. Szenen-Analyse (Kern 1)

### 4.1 Einstellungen finden
- **Schnitte** über das ganze zu analysierende Stück finden, aus zwei Hinweisen:
  - Sprung im Farbhistogramm, wie heute;
  - Sprung der Linienlage: Die vorhergesagten Linien passen plötzlich gar nicht mehr.
- **Weiche Blenden** (Überblendung über 0,3–1 s) als eigenen Fall erkennen. Dort keine Schlüssel setzen.
- **Ergebnis:** eine Liste von Einstellungen `[t0, t1]`.

### 4.2 Ankerbild je Einstellung
- In jeder Einstellung bis zu 5 Kandidatenbilder bewerten: möglichst viel sichtbare Linienlänge, scharf (geringe Bewegung), Zone im Bild. Nimm das beste als Anker.
- Am Anker die volle Suche ausführen, **zuerst mit Vorwissen**:
  1. bekannte Kameraplätze (4.4);
  2. „Zone zuerst“ (5.5);
  3. die bisherige blinde Suche als letzter Weg.
- Ist der Anker unsicher, das nächstbeste Kandidatenbild versuchen.

### 4.3 Vor- und zurückverfolgen
- Vom Anker aus vorwärts bis zum Ende der Einstellung verfolgen und rückwärts bis zum Anfang. Rückwärts geht über Suchen (Seeking) im Video.
- Je Bild alle Linien vorhersagen und **jede Linie in einem Korridor um ihre Vorhersage messen** (5.7). Es wird nicht neu blind zugeordnet.
- Kommen zwei Ankerketten aufeinander zu, an der Naht prüfen, ob sie übereinstimmen. Weichen sie mehr als 1 % der Bildbreite ab, gilt die Kette mit der höheren Sicherheit, und der Rest wird von dort neu verfolgt.

### 4.4 Kameraplätze merken
- Nach jedem sicheren Treffer die Kamera als echte Lochkamera zerlegen: Ort (x, y, z in m), Drehung, Brennweite, `k1`.
- Liegen zwei Einstellungen am selben Ort (Abstand unter 0,5 m, Höhe unter 0,3 m), sind sie ein **Kameraplatz**. Dazu gehören die Spannweite der Brennweite, `k1`, die Feldhälfte und die Farben dieses Platzes.
- **Neue Einstellung:** Zuerst jeden bekannten Kameraplatz versuchen. Unbekannt sind dann nur Schwenk, Neigung und Zoom, also 3 Zahlen, Rollen ≈ 0. Das ist auch mit **zwei kurzen Linienstücken** eindeutig. Erst wenn kein Platz passt, folgt die volle Suche.
- Typische Plätze, die gut funktionieren müssen:
  - Tribüne Mitte (Fernsehbild);
  - erhöht hinter dem Korb;
  - Handy am Spielfeldrand in Hüfthöhe;
  - Ecke der Halle.

### 4.5 Kameramodell wählen
- **Ein Platz, nur Drehen und Zoomen:** wie `camTrack` (4 Zahlen). Das ist der Normalfall für Stativ, Tribüne und Fernsehen.
- **Kamera bewegt sich** (Hand, Fahrt): volle Lochkamera mit Ort, Drehung und Brennweite (`fitCam` in `src/v1.js`). Der Ort wird über die Zeit geglättet.
- **Auswahl:** das einfachere Modell, solange es die Linien genauso gut erklärt (Restfehler + Strafterm je zusätzlicher Zahl). Bei Wechsel einen Hinweis in die Statistik schreiben.

### 4.6 Feldhälfte und Korb
- Innerhalb einer Einstellung wird die Hälfte **mitgeführt**. Kommen Mittellinie oder Mittelkreis ins Bild und wandert die Zone aus dem Bild, wechselt die Hälfte erst, wenn die andere Zone sicher erkannt ist.
- Nach einem Schnitt: Hälfte vom Kameraplatz übernehmen. Schaut die Kamera vom selben Platz auf die andere Hälfte, ist sie nur gedreht; das ist erlaubt und kein neuer Platz.
- Bleibt es offen: eine Frage je Kameraplatz (Abschnitt 3, Punkt 7).

### 4.7 Glätten und Ausreißer
- Glätten wie heute (Parabel über die Nachbarn), aber **nie über Schnitte**.
- Ein Schlüssel, der von beiden Nachbarn abweicht und unsicher ist, wird durch die Interpolation ersetzt und als „hergeleitet“ markiert.

## 5. Linien aus Linien herleiten (Kern 2)

### 5.1 Grundgedanke
Das Feld ist genau bekannt (FIBA-Maße in `CM`). Zwischen den Linien gelten feste Beziehungen: parallel, rechtwinklig, bekannte Abstände, Kreise mit bekanntem Mittelpunkt und Radius. Im Bild gilt:
- Parallele Bodenlinien laufen durch **einen Fluchtpunkt**.
- Die Lage von Punkten auf einer Geraden folgt dem **Doppelverhältnis**.
- Ein Kreis auf dem Boden wird zur **Ellipse**, deren Form Neigung und Maßstab verrät.

Daraus lässt sich jede nicht sichtbare Linie aus sichtbaren errechnen: weil sie außerhalb des Bildes liegt, verdeckt ist (Spieler, Bank, Werbebande) oder abgenutzt ist.

### 5.2 Pflichtregel: Seitenlinien aus der Zonenkante
Sind die Seitenlinien nicht zu sehen, werden sie so errechnet:
1. **Richtung:** Die beiden Zonenkanten (`zone-links`, `zone-rechts`) sind auf dem Boden parallel zu den Seitenlinien. Ihr Winkel im Bild ergibt den Fluchtpunkt **V_L** (Schnitt der beiden Kanten). Jede Seitenlinie läuft durch V_L.
   - Ist nur **eine** Zonenkante zu sehen, liegt V_L auf ihrer Verlängerung. Wo genau, folgt aus dem Horizont des Kameraplatzes oder aus den geraden Stücken der Dreierlinie.
2. **Lage:** Auf einer Querlinie (Freiwurflinie oder Grundlinie, auch verlängert) liegen die Zonenecken bei x = 5,05 m und 9,95 m. Der Fluchtpunkt **V_Q** dieser Querlinie entspricht x = ∞. Damit ist die Abbildung „x auf dem Boden → Punkt im Bild“ entlang dieser Linie festgelegt (Doppelverhältnis aus 3 Punkten). Die Seitenlinie kreuzt die Querlinie bei x = 0 bzw. x = 15 m.
3. **Seitenlinie** = Gerade durch diesen Kreuzungspunkt und V_L. Gibt es zwei Querlinien, entsteht sie zweimal; der Unterschied ist ein Maß für die Unsicherheit.
4. **V_Q fehlt oder ist unsicher** (Querlinien im Bild fast parallel, typisch bei Sicht von der Seite):
   - V_Q aus der Brennweite bestimmen: Für die Bildmitte c gilt (V_L − c) · (V_Q − c) = −f². V_Q liegt außerdem auf dem Horizont durch V_L.
   - f kommt vom Kameraplatz oder aus der Ellipse des Freiwurfkreises.
5. **Genauer machen,** sobald etwas davon sichtbar ist:
   - die geraden Stücke der Dreierlinie, nur 0,9 m von der Seitenlinie entfernt;
   - die Ecken der Dreierlinie an der Grundlinie;
   - die Markierungen an der Zone (Maßstab in Längsrichtung).
6. **Fehler wächst nach außen:** Von der Zonenkante bis zur Seitenlinie sind es 5,05 m, mehr als die Zonenbreite. Deshalb:
   - die Unsicherheit ausrechnen und mitgeben (5.6);
   - alle Quellen nach ihrer Unsicherheit gewichtet zusammenführen;
   - den Kameraausgleich (5.4) mit den Nebenbedingungen stützen: Bildmitte als Hauptpunkt, quadratische Pixel, Kamera etwa waagerecht.

### 5.3 Herleitung für alle Linien
Für **jede** Modelllinie gibt es mindestens zwei unabhängige Wege. Alle Maße in m, x quer (0 bis 15), y längs ab Grundlinie.

| Linie | Richtung (Fluchtpunkt) | Lage hergeleitet aus |
|---|---|---|
| Seitenlinie links/rechts | V_L | Zonenkanten +/− 5,05 m (5.2); Dreier-Gerade + 0,9 m; Ecke Grundlinie/Dreierlinie; Mittelkreis-Durchmesser auf der Mittellinie als Maßstab |
| Zonenkante links/rechts | V_L | andere Zonenkante ± 4,9 m; Freiwurfkreis (Mittelpunkt Mitte der Freiwurflinie, r 1,8 m, berührt die Kanten nicht, Abstand 0,65 m); Seitenlinie ± 5,05 m; Markierungen an der Zone |
| Dreier-Gerade links/rechts | V_L | Seitenlinie ∓ 0,9 m; Enden bei y = 2,99 m, wo der Bogen beginnt |
| Grundlinie | V_Q | Enden der Zonenkanten; Freiwurflinie − 5,8 m (Doppelverhältnis entlang der Zonenkante, gestützt durch die Markierungen bei 1,75 / 2,75 / 3,65 / 4,55 m); No-Charge-Halbkreis (Mitte 1,575 m vor der Grundlinie) |
| Freiwurflinie | V_Q | Grundlinie + 5,8 m; Mittelpunkt des Freiwurfkreises; obere Enden der Zonenkanten |
| Mittellinie | V_Q | Grundlinie + 14 m (nur mit gesicherter Kamera, weite Herleitung); Mittelkreis-Mittelpunkt |
| Dreierbogen | Kreis r 6,75 m um den Korb | Korb = Mitte zwischen den Zonenkanten, 1,575 m vor der Grundlinie; Anschluss an die Dreier-Geraden bei y = 2,99 m |
| Freiwurfkreis | Kreis r 1,8 m | Mitte der Freiwurflinie; Schnittpunkte mit der Freiwurflinie bei x = 5,7 und 9,3 m |
| No-Charge-Halbkreis | Kreis r 1,25 m | um den Korb, siehe Dreierbogen |
| Mittelkreis | Kreis r 1,8 m | Mitte der Mittellinie (x = 7,5 m) |
| Markierungen an der Zone | quer zur Zonenkante | auf der Zonenkante bei y aus `CM.hash`; **neu ins Erkennungsmodell aufnehmen** |

Dazu:
- **Ellipsen auswerten:** Eine gefundene Kreis-Ellipse (Freiwurfkreis, Mittelkreis) ergibt Mittelpunkt und Maßstab in beiden Richtungen und dazu die Neigung des Bodens.
- **Werte aus `CM` nehmen,** nicht neu eintippen. Prüfe jedes Maß gegen das FIBA-Regelwerk und lege offen, welche **Kante** ein Maß meint (siehe 6.5).
- **Optional:** Korb und Brett (über dem Boden) nur zur Prüfung der Kamerahöhe, nicht im Bodenmodell.

### 5.4 Ein gemeinsamer Kameraausgleich
- Die Regeln aus 5.2 und 5.3 liefern **Startwerte, Prüfungen und Ersatz**. Das **Endergebnis** ist **eine Kamera** (Brennweite, Drehung, Ort, `k1`), die alle gemessenen Linien gemeinsam erklärt.
- Daraus folgen alle Linien, auch die nicht sichtbaren. Weil alles aus derselben Kamera kommt, passen sie zueinander.
- **Jede gemessene Linie trägt bei:**
  - mit ihrer **Richtung** (Fluchtpunkt), auch wenn nur ein kurzes Stück sichtbar ist;
  - mit ihrer **Lage**, wenn sie lang genug ist.
- **Gewichte:** Länge, Schärfe, Breite passend zur Erwartung, Sicherheit der Rolle.
- **Robust rechnen** (z. B. Huber oder Tukey). Ausreißer werden als „passt nicht“ markiert, nicht still verworfen.
- **Prüfung:** Widerspricht eine Herleitung der Messung derselben Linie um mehr als ihre Unsicherheit, stimmt eine Rolle nicht. Dann die zweitbeste Zuordnung versuchen.

### 5.5 „Zone zuerst“ in der vollen Suche
Die volle Suche bildet Hypothesen zuerst aus der Zone:
- zwei Geraden mit gemeinsamem Fluchtpunkt und eine bis zwei Querlinien dazu;
- Seitenverhältnis 4,9 : 5,8, passend zur Perspektive;
- Freiwurfkreis-Ellipse mittig auf der Freiwurflinie;
- falls die Zone farbig ist, die Zonenfarbe aus der Pipette (zusätzliche Bodenfarbe) als starkes Merkmal.

Danach folgen:
1. Dreier-Gerade und Seitenlinie als Paar dicht nebeneinander (0,9 m);
2. Grundlinie mit den Ecken;
3. die bisherige blinde Zuordnung als letzter Weg.

Jede Hypothese wird mit allen Linien bewertet, wie heute (`recall`, `precision`).

### 5.6 Unsicherheit je Linie
- Aus dem Kameraausgleich die Kovarianz der Kamerazahlen bestimmen und auf jede Linie umrechnen: Wie weit kann sie am Bildrand danebenliegen, in px (1 σ)?
- Gespeichert wird je Schlüssel, welche Linien **gemessen** sind und welche **hergeleitet** (mit ± px).
- Ein Schlüssel gilt als „unsicher“, wenn eine im Bild liegende Linie mehr als **1 % der Bildbreite** unsicher ist.
- **Die Angabe muss stimmen:** Im Test liegt der echte Fehler in mindestens 90 % der Fälle innerhalb von 2 σ.

### 5.7 Verfolgen mit Rollen
- Im neuen Bild alle Linien aus der Kamera des letzten Bildes vorhersagen. Die Bewegung wird fortgeschrieben, wie heute `ahead()`.
- **Jede Linie einzeln** in einem Korridor um ihre Vorhersage messen: Breite = Unsicherheit + erwartete Bewegung, Messung wie in Abschnitt 6.
- **Fehlende Linien** (verdeckt, aus dem Bild) werden nicht gemessen; sie folgen aus den übrigen.
- **Rollen bleiben von Bild zu Bild erhalten.** Neu zugeordnet wird nur nach einem Schnitt oder wenn die Messung der Vorhersage klar widerspricht.
- **Neue Linien,** die ins Bild kommen (z. B. die Seitenlinie bei einem Schwenk), werden an ihrer hergeleiteten Lage gesucht und ab dann gemessen.

## 6. Verdickte Linien (Kern 3)

### 6.1 Ursachen (alle abdecken)
- **Nähe und Zoom:** Eine 5-cm-Linie ist nah an der Kamera 20–60 px breit.
- **Unschärfe:** Fokus, kleine Auflösung, hochskaliert.
- **Bewegungsunschärfe** bei Schwenks.
- **Überstrahlung:** helle Linie auf glänzendem Boden, Weiß läuft aus.
- **Videokompression:** verwaschene Ränder, Blockkanten.
- **Doppellinien:** Linie einer anderen Sportart direkt daneben, gleiche oder andere Farbe.
- **Breiter gemalte Linien** in manchen Hallen.

### 6.2 Linie als Streifen messen
- Entlang der Normalen der vorhergesagten Linie Profile abtasten, alle paar Pixel entlang der Linie.
- Im Profil die **steigende und die fallende Kante** suchen:
  - Kantenpaar mit entgegengesetztem Vorzeichen;
  - gemessen im Farbabstand zu Boden und Linie aus der Pipette, mit dem helligkeitstoleranten Abstand `gd`.
- **Mitte** = Mitte zwischen den Kanten, **Breite** = Abstand, beides **subpixelgenau** (Parabel durch das Maximum).
- **Bei starker Unschärfe** das Profil als Rechteck der Breite b, gefaltet mit einer Gaußglocke σ, anpassen. So bleibt die Mitte genau, auch wenn die Kanten weich sind.

### 6.3 Erwartete Breite
- Aus der Kamera die Breite der Linie an dieser Stelle und in dieser Richtung ausrechnen (5 cm projiziert) und eine Unschärfe dazurechnen. Die Unschärfe wird aus den Nachbarlinien des Bildes geschätzt.
- **Erlaubt:** von 0,5 × erwartet bis erwartet + 4 σ + 6 px.
- **Breiter:**
  - Erst auf eine **Doppellinie** prüfen (zwei Plateaus) und die richtige wählen, nach Farbe und Lage.
  - Sonst als „verwaschen“ mit kleinerem Gewicht zählen.

### 6.4 Maßstab des Linienfilters anpassen
- `palMask` und `ridge` prüfen die Seiten heute in 2 / 4 / 7 px (bei 640 px). Neu richten sie den Abstand **nach der erwarteten Breite** aus dem letzten Bild bzw. dem Kameraplatz.
- Ohne Vorwissen (volle Suche) eine Pyramide bis etwa 40 px Linienbreite bei 640 px nutzen.
- `centres` darf eine breite Linie **nicht in zwei Kanten zerlegen**: erst Streifen finden, dann ausdünnen.

### 6.5 Richtige Kante
- Nach FIBA sind die Linien 5 cm breit. Manche Maße meinen eine Kante, nicht die Mitte; zum Beispiel gehören Begrenzungslinien nicht zum Spielfeld.
- **Kläre für jede Linie,** auf welche Kante sich das Maß bezieht, mit Beleg aus dem Regelwerk. Lege das Modell so an, dass jede Linie **Mitte und Breite** kennt.
- Ist eine Linie im Bild mindestens 6 px breit, werden **beide Kanten** gegen beide Modellkanten gerechnet. Sonst zählt die Mitte.
- Die Zeichnungen der App bleiben, wo sie sind; nur die Messung wird genauer.

### 6.6 Bewegungsunschärfe
- Die Richtung der Unschärfe aus der Kamerabewegung zwischen zwei Schlüsseln ableiten (vorhergesagte Bildgeschwindigkeit).
- **Linien quer zur Bewegung** werden breit und blass: kleineres Gewicht.
- **Linien längs zur Bewegung** bleiben scharf: größeres Gewicht.
- Als Anker (4.2) scharfe Bilder bevorzugen.

### 6.7 Überstrahlung und Kompression
- Bei **Überstrahlung** (Plateau bei 255) wächst die Linie nach beiden Seiten gleich. Die Mitte bleibt richtig; die Breite wird nicht als Fehler gewertet.
- Kanten, die genau auf dem **8-px-Raster** der Kompression liegen und kaum Farbunterschied haben, zählen nicht als Linienkante.

## 7. Farben

- Die Pipette bleibt der Einstieg. Die Farben werden **je Kameraplatz** nachgeführt, weil das Licht je nach Platz und Hallenseite anders ist. Nach einem Schnitt startet die App mit den Farben dieses Platzes, nicht mit den zuletzt gesehenen.
- **Fremdlinien lernen:** Nach einem sicheren Treffer werden Pixel, die wie Linien aussehen, aber auf keiner Modelllinie liegen, nach Farbe gesammelt (z. B. grüne Badminton- oder weiße Volleyballlinien). Ihre Farbe senkt beim Messen das Gewicht, wenn sie sich von der Basketball-Linienfarbe unterscheidet.
- Die **Zonenfarbe** wird automatisch ergänzt, wie heute (`fa`), und für „Zone zuerst“ genutzt.

## 8. Daten und Speichern

- `calib.mode = 'scenes'` (neu). `'static'` und `'track'` lesen und zeigen wie bisher.
- **Schlüssel:**

  ```
  {t, H, conf, src: 'auto' | 'track' | 'scene' | 'hand', cut?, place?,
   seen: [Linien-IDs], der: {Linien-ID: ±px}, w?: mittlere Linienbreite px, blur?: px}
  ```
- **Neu:**
  - `calib.places = [{id, pos: [x, y, z], f: [min, max], k1, side, pal?}]`;
  - `calib.shots = [{t0, t1, place, anchor}]`.
- Zahlen runden: H auf 6 signifikante Stellen, Zeiten auf ms. Eine 10-Minuten-Analyse mit Schlüsseln alle 0,2 s muss in den Datensatz passen. Grenze prüfen und notfalls ausdünnen, wo die Bewegung gleichmäßig ist.
- **Alte Datensätze** laden unverändert. Kaputte neue Felder werden beim Laden verworfen, wie `vPalValid`.

## 9. Leistung

- Alles im Worker, Bildgröße 640 px wie bisher.
- **Ankersuche** höchstens 1 s je Einstellung, mit bekanntem Kameraplatz unter 0,2 s.
- **Verfolgen** mindestens 1× Echtzeit auf einem mittleren Laptop (heute etwa 1,2×). Die Streifenmessung (6.2) nur in den Korridoren machen, nicht im ganzen Bild.
- Abbrechen jederzeit; bis dahin Gefundenes bleibt.

## 10. Testfälle (alle müssen bestehen)

Den Generator für künstliche Hallenbilder und -videos erweitern und die Messskripte unter `tests/` ins Projekt legen. **Gemessen wird der Fehler aller Modelllinien**, auch der nicht sichtbaren: Sie werden bis 0,5 Bildbreiten über den Bildrand hinaus verlängert, Fehler in % der Bildbreite.

1. **Szenenfolge:** 5 Szenen, dazwischen ein Schwenk zur anderen Hälfte, ein Schnitt auf die Kamera hinter dem Korb, ein Zoom auf die Zone und ein Schnitt zurück auf den ersten Platz.
   - Ziel: alle Szenen mindestens „hergeleitet“, mittlerer Fehler unter 0,3 %, größter unter 1 %.
   - Der erste Platz wird wiedererkannt, ohne volle Suche.
2. **Nur die Zone sichtbar** (Seitenlinien außerhalb des Bildes):
   - Fehler der errechneten Seitenlinien: Median unter 1 %, 90 % unter 2,5 %.
   - Die Unsicherheitsangabe stimmt (5.6).
3. **Seitenlinien verdeckt** (Bank, Werbebande, Spieler auf 60 % der Länge): wie Test 2.
4. **Jede Linie einzeln weg:** Für jede Modelllinie das Bild ohne sie erzeugen (mit Bodenfarbe übermalt) und herleiten.
   - Ergebnis als Tabelle je Linie im Bericht.
   - Keine Linie über 2 % im Median.
5. **Verdickte Linien:**
   - Linienbreite × 1, × 2, × 4, × 8;
   - Gauß-Unschärfe σ 0–6 px;
   - Bewegungsunschärfe 0–25 px;
   - Überstrahlung, Doppellinie (gleiche und andere Farbe), Kompression in niedriger Qualität.

   Ziel: Fehler der Linienmitte höchstens 1 px bzw. 0,2 % der Bildbreite, **unabhängig von der Breite**. Die Erkennung darf mit wachsender Breite nicht abreißen.
6. **Kamera in der Hand:** Ort wandert 1 m, dazu Wackeln. Und eine Kamerafahrt entlang der Seitenlinie.
   - Ziel wie Test 1; das Modell wechselt nachvollziehbar.
7. **Lichtwechsel:** Der bestehende Test (Belichtung auf 45 %, wärmeres Licht) besteht weiter.
8. **Keine Verschlechterung:**
   - Die 160 Einzelbilder: mit Farben mindestens 112, ohne mindestens 96 richtig. Kein Bild, das vorher stimmte, wird falsch.
   - Einmessen von Hand unverändert.
   - Alle bisherigen Playwright-Tests grün. `vid-track` schwankt bekanntermaßen je nach Rechnertempo: dreimal laufen lassen und berichten.
9. **Oberfläche:**
   - Statusstreifen je Szene mit Tooltip.
   - Hergeleitete Linien gestrichelt im Prüfmodus.
   - Korrektur wirkt vor und zurück, ein Hand-Schlüssel bleibt.
   - Abbrechen.
   - Frage nach dem Korb einmal je Platz.
   - Handy (390 px): alles erreichbar, Knöpfe mindestens 44 px.
10. **Echte Aufnahmen:** Sobald Standbilder oder Videos aus echten Hallen da sind, dieselben Messungen mit von Hand gesetzten Wahrheiten. Ergebnisse getrennt von den künstlichen berichten.

## 11. Vorgehen in Phasen

Nach jeder Phase messen und die Zahlen festhalten. Wird etwas schlechter, erst beheben, dann weiter.

1. **Messbasis:** Generator und Messskript erweitern (Tests 1–6), Ist-Zahlen festhalten.
2. **Linienmodell und Streifenmessung:** Rollen, Breiten, Markierungen der Zone; Kantenpaare, erwartete Breite, angepasster Maßstab (Abschnitt 6).
3. **Herleitung und Kameraausgleich:** Regeln aus 5.2 und 5.3, gemeinsamer Ausgleich, Unsicherheit (5.4, 5.6).
4. **„Zone zuerst“ und Kameraplätze** (5.5, 4.4, 4.5).
5. **Szenen-Analyse:** Einstellungen, Anker, vor und zurück, Naht, Glätten, Feldhälfte; Speichern (Abschnitt 4 und 8).
6. **Oberfläche** (Abschnitt 3).
7. **Abschluss:** alle Tests, Bericht, Bilder, Veröffentlichung.

## 12. Randbedingungen

- Alles läuft im Browser. Kein Server, keine nachgeladenen Bibliotheken; das Video bleibt auf dem Gerät.
- Bestehende IDs, Klassen, `data-`-Attribute und Speicherformate bleiben erhalten, Erweiterungen sind abwärtskompatibel.
- Die Oberfläche bleibt schlicht und folgt den Design-Tokens. Hell und dunkel, Tastatur, Bildschirmleser.
- Code-Kommentare kurz und auf Englisch, wie im übrigen Code.

## 13. Nicht Teil dieses Auftrags

- Spieler- und Ballverfolgung; Pfeile, die von Spielern verdeckt werden.
- KI-Hilfe für schwierige Bilder (4.6 in `PROMPT-VIDEO.md`).
- Feldmaße anderer Ligen (NBA, NCAA) und anderer Sportarten. Die Maße kommen aus `CM`, damit das später möglich ist.

## 14. Lieferung

- Code in `src/`, gebaut nach `index.html`; neue Tests unter `tests/`.
- Bericht `AENDERUNGEN-ERKENNUNG.md`:
  - was neu ist und wie man es benutzt;
  - Tabellen vorher/nachher für alle Tests, dazu die Tabelle je Linie aus Test 4;
  - Grenzen und Abweichungen vom Auftrag, ehrlich benannt.
- Bilder in `screenshots/`: Statusstreifen, gestrichelte Herleitung (Zoom auf die Zone mit errechneten Seitenlinien), verdickte Linie vorher/nachher, Handy.
- `PLAN.md` aktualisieren.
