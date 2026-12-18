# Änderungen: Überarbeitetes HUD

Stand 17.12.2026. Umgesetzt nach dem Entwurf `docs/superpowers/specs/2026-12-17-hud-ueberarbeitung-design.md` und dem Plan `docs/superpowers/plans/2026-12-17-hud-ueberarbeitung.md`.

Ziel: Die Oberfläche rund ums Spielfeld wird ruhiger und lässt dem Feld mehr Platz. Alles bleibt erreichbar, alte Einstellungen laden weiter.

## Was neu ist

### Speichern im eigenen Fenster
- Der Abschnitt „In der Bibliothek speichern“ ist aus der Seitenleiste verschwunden. Dort stehen nur noch Legende und Aufstellung, also das, was man beim Zeichnen braucht.
- Neuer Knopf **Speichern** über dem Feld. Auf dem Handy ist er nur ein Symbol. **Strg+S** (Mac: ⌘+S) öffnet das Fenster ebenfalls.
- Im Fenster stehen Titel, Typ und Kategorie. Alter, Spieler:innen, Minuten, Beschreibung und Coaching-Punkte sind unter **„Weitere Angaben“** eingeklappt.
- Leerer Titel: Das Fenster bleibt offen. Nach dem Speichern schließt es sich, der Eintrag steht in der Bibliothek.
- Auf dem Handy kommt das Fenster als Blatt von unten.
- Strg+S im Video-Bereich öffnet dieses Fenster nicht. Dort bleibt der Abschnitt „Speichern“ mit Bild- und Video-Export.

### Werkzeugsymbole aus den echten Linien
- Die sieben Linien-Werkzeuge zeigen jetzt die Linie, die sie zeichnen: Laufweg, Dribbling, Pass, Block, Übergabe, Wurf und Freihand. Dieselben Bilder erscheinen im Menü „Weitere“, in der Fokus-Leiste und in der Werkzeugliste von „Ansicht anpassen“.
- **Namensschild:** Zeigt man mit der Maus kurz auf ein Werkzeug, erscheint „Name · Taste“, z. B. „Block · S“. Auf dem Handy erscheint es, wenn man den Finger etwa eine halbe Sekunde auf dem Knopf hält. Auch mit der Tastatur (Tab) erscheint es. Es verschwindet beim Verlassen, Loslassen, Klicken und Scrollen.

### Neue Zeichen für Übergabe und Wurf, Verteidigungsschritt entfernt
Diese Änderungen kamen während und nach der Umsetzung als Wunsch dazu.
- **Übergabe:** kein Pfeil mehr. Ein eigenes Zeichen: Die Linie wird in der Mitte von zwei Querstrichen gekreuzt. So zeichnen viele Coaching-Bücher die Übergabe.
- **Verteidigungsschritt:** ganz entfernt. Es gibt kein Werkzeug, keine Taste G und keinen Legenden-Eintrag mehr. Alte gespeicherte Diagramme mit einem Verteidigungsschritt laden weiter. Die Linie erscheint dann als normaler Laufweg der Verteidigerin, und die Figur geht im nächsten Schritt wie bisher mit. Die zwei Beispiele, die einen Verteidigungsschritt hatten, zeigen dort jetzt einen Laufweg.
- **Wurf:** deutlicher als Doppelpfeil. Die beiden Linien liegen weiter auseinander, die Spitze ist größer und breiter.
- Das gilt überall gleich: auf der Tafel, auf dem Hallenboden im Video, in der Legende, in den Vorschaubildern und bei den Werkzeugsymbolen. Am Computer stehen jetzt 13 Werkzeuge in der Leiste.

### Hinweis nur beim Werkzeugwechsel
- Über dem Feld steht keine Hinweiszeile mehr. Das Feld rückt nach oben.
- Wählt man ein anderes Werkzeug, erscheint der Hinweis oben auf dem Feld und verschwindet nach etwa 4 Sekunden. Ruht die Maus auf ihm, bleibt er stehen.
- Die Einblendung fängt keinen Klick und keinen Finger ab: Man kann sofort am oberen Feldrand zeichnen, der Hinweis verschwindet dabei.
- Im Fokus-Modus erscheint kein Hinweis. Der Schalter „Hinweis beim Werkzeugwechsel“ in „Ansicht anpassen“ schaltet ihn ganz ab.
- Wechselt das Programm das Werkzeug selbst (Start, Wechsel zwischen Tafel und Video, nach dem Verschieben einer Linie in der Zeitleiste), erscheint kein Hinweis.
- Im Video-Bereich gilt dasselbe.

### Schlankere Schrittleiste
- „Schritt löschen“ ist ein Mülleimer-Symbol mit Namensschild. Rückgängig geht wie vorher über den Hinweis unten.
- Auf dem Handy passen Zurück, „1 von 3“, Weiter, Abspielen und Löschen in eine Zeile. Erst bei 320 px Breite bricht der Mülleimer um.

### Handy: Werkzeugleiste ohne Abschneiden
- Die Leiste unten zeigt nur so viele Werkzeuge, wie in eine Zeile passen. Der Rest steht im Menü **„⋯ Weitere“**.
- In der Leiste bleiben die Werkzeuge, die man zum Zeichnen am meisten braucht: Auswählen, Angriff, Verteidigung, Laufweg, Dribbling, Pass. Sie stehen in der gewohnten Anordnung. Ist der Platz größer, kommen Block, Ball, Wurf und so weiter dazu.
- Ein Werkzeug aus dem Menü erscheint auf dem „Weitere“-Knopf, solange es gewählt ist.
- Die Ansicht-Einstellungen bleiben dabei unverändert. Am Computer stehen weiter alle 13 Werkzeuge in der Leiste.
- In 390 × 844 sind Feld, Schrittleiste mit „Abspielen“ und Werkzeugleiste ohne Scrollen zu sehen. Das gilt auch für den Video-Bereich.

### „Ansicht anpassen“ kürzer
- Oben stehen nur noch: Voreinstellung, Erscheinungsbild (Farbschema, Akzentfarbe, Dichte, Schriftgröße) und die neue Gruppe **Anordnung** (Lage von Werkzeug- und Seitenleiste).
- Alles Übrige ist unter **„Weitere Einstellungen“** eingeklappt: Kontrast, Werkzeuge und Reihenfolge, Seitenleiste, Spielfeld, Schritte, Video und Fokus-Modus. Wer etwas darin ändert, sieht den Teil weiter aufgeklappt.
- Die Überschrift bekommt beim Öffnen weiter den Fokus, hat aber keinen orangen Rahmen mehr.

## Vorher und nachher

| | Vorher | Nachher |
|---|---|---|
| Tafel, Computer, hell | `screenshots/hud2/vorher-tafel-desktop-hell.png` | `screenshots/hud2/nachher-tafel-desktop-hell.png` |
| Tafel, Handy, hell | `screenshots/hud2/vorher-tafel-phone-hell.png` | `screenshots/hud2/nachher-tafel-phone-hell.png` |
| Tafel, dunkel | – | `screenshots/hud2/nachher-tafel-desktop-dunkel.png`, `…-phone-dunkel.png` |
| Speichern-Fenster | – | `screenshots/hud2/nachher-speichern-desktop.png`, `…-speichern-phone.png` |
| Hinweis, Namensschild | – | `screenshots/hud2/nachher-hinweis.png`, `…-namensschild.png` |
| Ansicht anpassen | – | `screenshots/hud2/nachher-panel-hell.png`, `…-panel-dunkel.png` |
| Handy, Menü „Weitere“ | – | `screenshots/hud2/nachher-phone-weitere.png` |
| Neue Linienzeichen | – | `screenshots/hud2/nachher-symbole.png` |

## Tests

Alle 22 Prüfprogramme laufen am Ende ohne Fehler durch. Dazu kommt die Syntaxprüfung des ganzen Skripts mit `node --check`.

**Neu in diesem Schritt**
- `tests/hud-ueberarbeitung-test.js` prüft:
  - das Speichern-Fenster (Knopf, Strg/⌘+S nur auf der Tafel, Handy-Blatt);
  - die Werkzeugsymbole und das Namensschild (Maus, Finger lange drücken, Tastatur);
  - den Hinweis beim Werkzeugwechsel (blendet aus, lässt Klicks durch, bleibt unter der ruhenden Maus);
  - die Handy-Leiste (nichts abgeschnitten, Zeichenwerkzeuge in der Leiste, Schrittleiste in einer Zeile);
  - das gekürzte „Ansicht anpassen“.
- `tests/symbole-test.js` prüft die Linienzeichen auf der Tafel, im Video, in den Werkzeugsymbolen und in der Legende:
  - Übergabe ohne Spitze, mit zwei Querstrichen;
  - kein Verteidigungsschritt mehr in Leisten, Legende, „Ansicht anpassen“ und auf Taste G; alte Verteidigungsschritt-Linien laden als Laufweg;
  - Wurf mit weiterem Linienabstand und größerer Spitze.
- Beide Prüfprogramme wurden zuerst so geschrieben, dass sie scheiterten, und erst danach wurde die App angepasst.

**Bestehende Prüfungen, alle bestanden:**
- Tafel: actions, engine, ui, bend, screen, dark, ball, hud.
- Video: vid-math, vid-test, vid-flow, vid-phone, vid-full, vid-export, vid-track, vid-manual, vid-timing, vid-pal, vid-scenes, vid-erk-phone.

**Angepasste Prüfungen**
- `hud-test` klappt „Weitere Einstellungen“ auf, bevor es die Schalter darin prüft.
- `vid-phone` prüft zusätzlich, dass die Video-Werkzeugleiste auf dem Handy nichts abschneidet.
- `vid-scenes` hatte einen Wettlauf im Prüfprogramm selbst. Beim zweiten Öffnen eines Videos auf derselben Seite wartete es nicht, bis die neue Datei wirklich geladen war, und prüfte manchmal noch die alte. Das ließ sich gezielt nachstellen: Mit künstlich verzögertem Laden scheiterte die alte Prüfung jedes Mal. Die Öffnungszeit der App ist vorher und nachher gleich. Die Prüfung wartet jetzt auf die neue Datei und besteht auch mit Verzögerung.

**Hinweis zu vid-scenes unter Last:** Unter voller Rechenlast greift die automatische Feld-Erkennung direkt an einem Kameraschnitt manchmal ein falsches Bild. Das kam beim neuen Stand in 1 von 7 Läufen vor, beim alten in 0 von 7. Ohne Last bestanden alle 6 Läufe. Die Analysezeiten sind gleich, und kein Code dieser Überarbeitung läuft während der Analyse. Das ist also eine schon bestehende Schwäche und kommt nicht vom neuen HUD.

**Selbst ausführen**
```bash
./build.sh
node tests/hud-ueberarbeitung-test.js
node tests/symbole-test.js
node tests/actions-test.js
```

## Grenzen

- Ändert jemand die Reihenfolge der Werkzeuge, wirkt das auf dem Handy nur auf die Anordnung in der Leiste. Welche Werkzeuge in die Leiste kommen, entscheidet die feste Rangfolge zum Zeichnen.
- Der Hinweis wird nicht gekürzt. Auf schmalen Handys kann er drei bis vier Zeilen haben und deckt dann 4 Sekunden lang mehr vom oberen Feldrand ab.
- Das neue Übergabe-Zeichen folgt einer gängigen Schreibweise, eine feste Norm gibt es nicht. Soll es anders aussehen, ändert man es an einer Stelle für Tafel und Video (`lineMarkup` und `lineShapes` in `src/a1.js`).
- Nicht geändert: Bibliothek und Training, außer der gemeinsamen Kopfleiste.
