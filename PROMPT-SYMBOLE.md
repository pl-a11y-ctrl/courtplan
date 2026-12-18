# Prompt: Logik der Symbole und Pfeile in Courtplan verbessern

> Diesen Prompt kannst du 1:1 an eine KI (oder ein Entwicklerteam) geben. Er bezieht sich auf den Code im Ordner `courtplan/`.

---

**Rolle:** Du bist Senior-Frontend-Entwickler:in mit Erfahrung in SVG-Zeichenwerkzeugen und kennst die übliche Notation in Basketball-Diagrammen.

**Ziel:** Überarbeite in der Basketball-Coaching-App „Courtplan“, wie Pfeile und Figuren auf der Taktiktafel gezeichnet, verbunden, bearbeitet und animiert werden. Pfeile sollen sich wie in einem professionellen Playbook-Werkzeug verhalten: Sie hängen fest an Spieler:innen, sehen in jeder Größe sauber aus, lassen sich nachträglich formen und laufen in der Animation in einer sinnvollen Reihenfolge ab.

**Sprache der Oberfläche:** Deutsch.

## 1. Ist-Zustand (bitte zuerst lesen)

Code: `src/a1.js` (Geometrie, Zeichnen, Animation), `src/a3.js` (Tafel, Eingabe, Schritte). Gebaut wird `index.html` mit:

```bash
cd courtplan && { cat src/head.html src/body.html; echo '<script>{'; cat src/a1.js src/a2.js src/a3.js src/a4.js src/a5.js src/a6.js; echo '}</script>'; echo '</body>'; echo '</html>'; } > index.html
```

- **Koordinaten:** 1 Einheit = 10 cm. Halbfeld 150 × 140 (Korb oben bei 75/15,75), ganzes Feld 280 × 150.
- **Figuren** (`tokenMarkup`): Angreifer `o` (schwarz, Nummer), Verteidiger `d` (rot, „X1“), Trainer:in `c`, Ball `b`, Hütchen `k`. Radius 4,3. Der Ball ist eine eigene Figur und liegt nur durch Nähe neben dem Ballbesitzer (Versatz +3,6 / −3,6).
- **Linien** `{id, k, c, pts}`, mit `k` = `move` | `dribble` | `pass` | `screen` | `free` und `c` = `o` | `d` (Farbe):
  - **Laufweg:** Freihand-Punkte, vereinfacht mit `rdp` (ε 1,1), geglättet mit Catmull-Rom (`dense`), Pfeilspitze 3,3.
  - **Dribbling:** Zickzack (`zig`) mit festen Werten (Amplitude 1,3, Schritt 1,7). Unter 5 Einheiten Länge wird es zur geraden Linie.
  - **Pass:** wird immer gerade, auch wenn ein Bogen gezeichnet wurde. Gestrichelt. Das Ende rastet auf eine Figur im Umkreis von 7 ein und endet 5,6 vor ihrer Mitte.
  - **Block:** immer gerade, mit Querbalken (Breite 6) senkrecht zur Linie.
  - **Freihand:** blau, ohne Pfeilspitze.
- **Anfang:** rastet auf die nächste Figur im Umkreis von 6 ein und beginnt in ihrer **Mitte** (von der Figur verdeckt). Die Linie speichert **nicht**, zu welcher Figur sie gehört.
- **Neuer Schritt** (`nextFrame`): Wer läuft und wohin der Ball geht, wird nur über **Nähe** erraten (Radien 5,5 / 7,5 / 9).
- **Animation** (`tween`, `animate`): Alle Bewegungen eines Schritts laufen **gleichzeitig** in 1,4 s. Figuren folgen einem Weg nur, wenn Anfang und Ende in der Nähe liegen.
- **Bearbeiten:** Eine Linie lässt sich nur als Ganzes verschieben, löschen oder in eine andere Art umwandeln. Einzelne Punkte haben keine Griffe.

## 2. Probleme, die gelöst werden sollen

1. Pfeile sind nicht mit Figuren verbunden. Wird eine Spielerin verschoben, bleibt ihr Pfeil liegen.
2. Stehen zwei Figuren näher als etwa 6 Einheiten zusammen, wird die falsche als Startpunkt erkannt, und `nextFrame` bewegt die falsche Person.
3. Der Ballbesitz wird nur über Nähe erraten. Das führt zu Fehlern beim Dribbling nach einem Pass, bei zwei Bällen oder bei engen Aufstellungen.
4. Laufweg-, Dribbel- und Blocklinien enden nicht sauber an Figuren. Pfeilspitzen verschwinden unter der Zielfigur oder enden mitten im Raum.
5. Alle Aktionen laufen gleichzeitig ab. Pass und Schnitt, oder Block und Dribbling, sehen in der Animation falsch aus.
6. Ein gekrümmt gezeichneter Pass wird ungefragt gerade.
7. Kurze Dribblings verlieren ihr Zickzack. Bei langen Linien wirkt das Zickzack unruhig.
8. Linien lassen sich nach dem Zeichnen nicht mehr formen.
9. Es fehlen gängige Symbole: Übergabe (Hand-off), Wurf, Verteidigungsschritt (Slide), Ballbesitz-Markierung.
10. Pfeilspitzen und Strichstärken sind in den kleinen Vorschaubildern (Karten, Schritt-Leiste) zu klein.

## 3. Soll-Verhalten

### 3.1 Grundregeln für alle Pfeile

- **Andocken am Anfang:** Beginnt eine Linie über oder nahe einer Figur, wird sie mit ihr verknüpft (`from` = Figuren-ID). Es zählt die Figur **unter dem Zeiger**, erst danach die nächstgelegene im Umkreis von 6. Die Linie beginnt sichtbar am **Rand** der Figur (Radius + 0,8 Abstand), nicht in der Mitte.
- **Andocken am Ende:** Endet die Linie auf oder nahe einer Figur, wird `to` gesetzt. Pfeilspitze oder Blockbalken sitzen dann 0,8 vor dem Rand der Zielfigur.
- **Rückmeldung beim Zeichnen:** Während des Ziehens wird die Figur, an der die Linie andocken würde, mit einem Ring hervorgehoben.
- **Figur verschieben:** Wird eine Figur bewegt, wandert der Anfang verknüpfter Linien mit. Linien, die auf ihr enden, ziehen ihren Endpunkt mit. Zwischenpunkte verschieben sich anteilig, damit die Kurve ihre Form behält.
- **Figur löschen:** Verknüpfte Linien bleiben stehen, verlieren aber `from` bzw. `to`. Es gibt einen Hinweis mit „Rückgängig“.
- **Pfeilspitze:** gefülltes Dreieck, Länge 3,0, Breite 2,6. Die Richtung kommt aus dem letzten Abschnitt der Kurve, gemessen ab 3 Einheiten vor der Spitze (nicht aus einem einzelnen Punkt).

### 3.2 Pfeilarten

| Art | Darstellung | Logik |
|---|---|---|
| **Laufweg** | durchgezogen, geglättete Kurve, Pfeilspitze | bewegt `from` im nächsten Schritt ans Ende |
| **Dribbling** | Zickzack mit gleichmäßiger Wellenlänge, gerades Endstück vor der Spitze (2,5 Einheiten, höchstens ein Drittel der Linie) | bewegt `from` und den Ball, den `from` besitzt |
| **Pass** | gestrichelt, standardmäßig gerade. Ein deutlich gekrümmt gezeichneter Pass bleibt als Bogen erhalten (Schalter „gerade / Bogen“ in der Auswahl) | Ball wechselt von `from` zu `to`. Ohne `to` landet der Ball am Endpunkt |
| **Block** | durchgezogen, Querbalken (Länge 6) am Ende. Der Anlauf darf gekrümmt sein | Der Balken steht senkrecht zum letzten Abschnitt. Liegt am Ende eine Verteidigerin im Umkreis von 6, richtet sich der Balken zu ihr aus |
| **Übergabe (Hand-off)** – neu | kurze Linie mit Markierung am Ende. Die Notation vorher festlegen, z. B. zwei parallele Querstriche, und in der Legende zeigen | Ball wechselt von `from` zu `to`, beide stehen danach nebeneinander |
| **Wurf** – neu | eigene Linienart zum Korb. Notation festlegen und in der Legende zeigen | Das Ende rastet auf den nächsten Korb ein. Der Ball fliegt in der Animation zum Korb |
| **Verteidigungsschritt** – neu | Linie mit eigener, in der Legende erklärter Markierung (z. B. kurze Querstriche entlang des Wegs) | bewegt die Verteidigerin wie ein Laufweg |
| **Freihand** | blau, ohne Spitze | keine Spiellogik |

- Das **Zickzack** passt sich der Länge an. Die Wellenlänge liegt zwischen 1,6 und 2,2 Einheiten, damit eine ganze Zahl Wellen hineinpasst. Bei Linien unter 8 Einheiten darf sie bis 1,0 und die Ausschlagweite bis 0,8 sinken. So hat schon die kürzeste erlaubte Linie (4 Einheiten) mindestens zwei Wellen.
- **Farben:** Angriff schwarz, Verteidigung rot, Trainer:in schwarz, Freihand blau. Die Farbe kommt aus `from`, nicht aus einem gespeicherten Feld. Ohne `from` gilt die frei wählbare Farbe der Linie.

### 3.3 Ballbesitz

- Der Ballbesitz wird gespeichert, nicht mehr geraten: Die Ballfigur bekommt `holder` (Figuren-ID oder `null`).
- Ein Ball mit `holder` wird immer neben dieser Figur gezeichnet und wandert mit ihr.
- Ballbesitz setzen: Ball auf eine Figur ziehen. Lösen: Ball wegziehen.
- In der Auswahl einer Figur gibt es den Schalter „Hat den Ball“.

### 3.4 Reihenfolge und Animation

- Jede Linie bekommt `order` (1, 2, 3 …). Neue Linien erhalten automatisch die nächste Nummer, außer sie beginnen bei einer Figur, deren letzte Aktion noch nicht abgeschlossen ist.
- Beim Bearbeiten erscheinen kleine Nummern an den Linien. In der Auswahl lässt sich die Nummer ändern, gleiche Nummern laufen gleichzeitig ab.
- Die Animation spielt die Gruppen nacheinander ab. Pro Gruppe etwa 0,9 s, Pässe schneller (0,5 s). Danach folgt eine Pause von 0,3 s.
- Bei reduzierter Bewegung springt die Darstellung gruppenweise, ohne Zwischenbewegung.
- `nextFrame` und `tween` arbeiten nur noch mit `from`, `to`, `holder` und `order`. Die Nähe-Radien bleiben nur als Ersatz für alte Daten ohne diese Felder.

### 3.5 Bearbeiten von Linien

- Eine ausgewählte Linie zeigt Griffe: Anfang, Ende und jeden gespeicherten Zwischenpunkt (Griffgröße am Handy mindestens 44 px).
- Doppelklick bzw. Doppeltipp auf die Linie fügt einen Knickpunkt ein, Doppelklick auf einen Griff entfernt ihn.
- Wird der Anfang oder das Ende auf eine Figur gezogen, dockt die Linie dort an.
- Aktionen in der Auswahl: Linienart ändern (die Form bleibt erhalten), „Richtung umkehren“, „Pass gerade / Bogen“, Reihenfolge, Löschen.
- Jede Änderung ist mit Rückgängig / Wiederholen umkehrbar. Ziehen zählt erst beim Loslassen als ein Schritt.

### 3.6 Darstellung und Lesbarkeit

- Strichstärke 0,7 auf der Tafel. In Vorschaubildern unter 260 px Breite (Bibliothekskarten, Schritt-Leiste): Strich, Spitze und Zahlen um den Faktor 1,6 vergrößern, gesteuert über eine CSS-Klasse am `<svg>`, nicht über andere Daten.
- Kreuzen sich zwei Linien, bekommt die später gezeichnete eine schmale Lücke in Bodenfarbe (optional, falls der Aufwand im Rahmen bleibt).
- In der Seitenleiste gibt es eine **Legende**, die jede Linienart und jedes Symbol als kleines SVG mit Namen zeigt. Sie lässt sich ein- und ausklappen.

## 4. Datenmodell und Migration

```text
Token: { id, t: 'o'|'d'|'c'|'b'|'k', n, x, y, holder? }      // holder nur beim Ball
Linie: { id, k, pts, from?, to?, order?, curved?, c? }       // k um 'handoff' | 'shot' | 'slide' erweitert
```

- **Alte Daten müssen weiter laden** (Konto-Speicher, Browser-Speicher und die 14 Beispiele in `src/a2.js`). Fehlen `from`, `to`, `holder` oder `order`, werden sie **beim Laden im Speicher** aus den bisherigen Nähe-Regeln berechnet. Zurückgeschrieben wird erst, wenn die Person den Eintrag selbst speichert.
- IDs bleiben unverändert. Ein Diagramm darf als Dokument nicht größer als 240 KB werden.
- Die Beispiele in `src/a2.js` bekommen `from`, `to`, `holder` und `order` ausdrücklich gesetzt.

## 5. Randbedingungen

- Weiterhin eine einzelne HTML-Datei aus `src/`, ohne Bibliotheken, Vanilla-JS und SVG.
- Funktioniert mit Maus, Stift und Finger (`touch-action: none` auf der Tafel). Keine horizontale Scrollleiste ab 360 px.
- Flüssig mit 10 Figuren und 30 Linien, auch beim Ziehen am Handy (Zeichnen per `requestAnimationFrame` bündeln).
- Bestehende Bedienung bleibt: Werkzeuge, Tastenkürzel, Schritte, Aufstellungen, Speichern.
- Werte aus gespeicherten Daten werden nie als HTML eingesetzt (`esc()` beibehalten).

## 6. Testfälle (alle müssen bestehen)

1. Spielerin 2 steht 3 Einheiten neben Spielerin 3. Ein Laufweg, der über 3 beginnt, gehört zu 3.
2. Pass von 1 zu 5 zeichnen, dann 5 verschieben: Die Passspitze folgt 5 und sitzt vor ihrem Rand.
3. Horns-Beispiel, Schritt 2 → 3: Der Ball geht nur über `holder` mit 1 mit, nicht über Nähe.
4. Pass und Schnitt (5-Out): In der Animation fliegt erst der Pass (Gruppe 1), dann schneidet 1 (Gruppe 2).
5. Ein Dribbling von 4 Einheiten (kürzeste erlaubte Linie) zeigt mindestens zwei Zickzack-Wellen und eine sichtbare Spitze.
6. Ein Block endet nahe X2: Der Balken steht senkrecht zur Linie zwischen Block-Ende und X2.
7. Ein bogenförmig gezeichneter Pass bleibt ein Bogen. „Gerade“ in der Auswahl macht ihn gerade, Rückgängig macht das wieder rückgängig.
8. Einen Knickpunkt einfügen, verschieben und entfernen: Jeder Schritt ist einzeln rückgängig zu machen.
9. Ein vor der Änderung gespeicherter Spielzug (altes Format) lädt und sieht praktisch gleich aus.
10. In den Karten der Bibliothek sind Spitzen und Zahlen bei 240 px Kartenbreite klar erkennbar.
11. Am Handy (390 px) gelingt das Zeichnen, Andocken und Verschieben von Griffen mit dem Finger.
12. Keine Konsolenfehler, die Animation respektiert „Bewegung reduzieren“.

## 7. Lieferung

- Geänderte Dateien in `src/` und neu gebautes `index.html`.
- Aktualisierte Beispiele in `src/a2.js`.
- Kurze Änderungsliste: was neu ist, was sich in der Bedienung ändert.
- Vorher-/Nachher-Screenshots von Tafel, Bibliothekskarte und Animation (Desktop und 390 px).
