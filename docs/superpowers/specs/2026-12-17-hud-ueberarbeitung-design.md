# HUD-Überarbeitung – Entwurf

Stand 17.12.2026. Freigegeben im Gespräch („ja“ auf den vorgeschlagenen Entwurf).

## Wozu

Die Oberfläche rund um das Spielfeld (Werkzeugleiste, Seitenleiste, Schrittleiste, Kopfleiste, „Ansicht anpassen“) soll ruhiger werden und dem Feld mehr Platz lassen. Heute ist die rechte Seite beim Zeichnen fast nur das Speicherformular. Die 14 Werkzeuge sind ohne Namen schwer zu unterscheiden, und über dem Feld steht immer eine zweizeilige Hinweiszeile. Auf dem Handy liegt die Werkzeugleiste mitten auf einer langen Seite und ist abgeschnitten. „Ansicht anpassen“ hat sehr viele Schalter auf einmal.

## Ziele

1. **Mehr Platz fürs Feld (Taktiktafel)**
   - Die Seitenleiste zeigt nur, was man beim Zeichnen braucht: Auswahl, Aufstellung, Legende.
   - Speichern wird ein Knopf **„Speichern“** in der Leiste über dem Feld.
   - Er öffnet ein kurzes Fenster mit Titel, Typ und Kategorie. Altersstufe, Spieler:innen, Minuten, Beschreibung und Coaching-Punkte sind aufklappbar.
   - „Neue Tafel“ und „Als Kopie speichern“ bleiben erreichbar.
2. **Werkzeuge erkennbar**
   - Jedes Linien-Werkzeug zeigt im Symbol genau die Linie, die es auf dem Feld zeichnet: Laufen, Dribbeln, Pass, Block, Übergabe, Wurf, Verteidigungsschritt, Freihand.
   - Beim Darüberfahren und bei langem Drücken erscheint der Name mit Taste.
3. **Hinweis nur beim Wechsel:** Beim Werkzeugwechsel erscheint der Hinweis als Einblendung oben am Feld, ohne eigene Zeile, und verschwindet nach einigen Sekunden. Längere Hinweise dürfen zwei Zeilen haben (Nachtrag nach Blick in den Code: Die Hinweise sind zu lang für eine Zeile, Kürzen würde Bedienhinweise kosten). Der Schalter „Hinweiszeile an/aus“ bleibt und schaltet diesen kurzen Hinweis.
4. **Schrittleiste schlanker:** „Schritt löschen“ wird ein kleines Symbol mit Beschriftung im Tooltip statt roter Schrift. Das Rückgängig-Angebot nach dem Löschen bleibt.
5. **Handy**
   - Die Werkzeugleiste ist fest am unteren Rand und beim Zeichnen immer sichtbar. (Nachtrag: Das ist sie schon heute; mein Bildschirmfoto der ganzen Seite hatte sie in die Mitte gesetzt.) Neu: Nichts wird abgeschnitten; was nicht in die Zeile passt, kommt unter „⋯ Weitere“.
   - Das Feld ist so groß wie möglich.
   - Darüber liegt eine schmale Schrittleiste.
   - Speichern öffnet sich als Blatt von unten.
   - Die Seite muss zum Zeichnen nicht mehr gescrollt werden.
6. **„Ansicht anpassen“ kürzer**
   - Oben stehen die vier Voreinstellungen.
   - Darunter die häufigsten Schalter: Farbschema, Akzentfarbe, Dichte, Schriftgröße, Lage der Werkzeugleiste, Seitenleiste.
   - Alles Übrige liegt unter „Weitere Einstellungen“ (aufklappbar).
   - Der orange Rahmen um die Überschrift beim Öffnen verschwindet.
7. **Video-Bereich nach denselben Regeln:** Werkzeugsymbole und Namen, Hinweis beim Wechsel, Werkzeugleiste auf dem Handy fest unten, schlankere Leisten.

## Nicht-Ziele

- Keine neuen Werkzeuge, keine neuen Funktionen auf der Tafel.
- Keine Änderung an Bibliothek und Training außer der gemeinsamen Kopfleiste.
- Keine neue Farbwelt: Farben, Akzentfarben und Spielfeld-Designs bleiben.

## Darf nicht passieren

- **Gespeicherte Einstellungen gehen verloren.** Eine gespeicherte HUD-Einstellung lädt weiter. Der weggefallene Seitenabschnitt „In der Bibliothek speichern“ fällt still weg.
- **Etwas ist nicht mehr erreichbar.** Jede heutige Funktion muss weiter erreichbar sein.
- **Bisherige Tests werden rot.** Wenn ein Test nur an einer Stelle sucht, die bewusst umzieht (z. B. das Speicherformular), wird der Test nachgezogen, nicht die Funktion.
- **Touch-Ziele werden kleiner als 44 px.**
- **Die Tastatur funktioniert nicht mehr.** Bedienung per Tastatur und Esc bleibt.

## Ansätze

- **A – Umbau auf dem bestehenden Einstellungsmodell (gewählt).**
  - Aufbau, Symbole, Hinweis, Speichern-Fenster, Handy-Anordnung und das gekürzte Panel ändern sich.
  - Das Modell in `src/a7.js` bleibt Version 1. Unbekannte Abschnitte werden dort schon heute aussortiert, gespeicherte Einstellungen laden also weiter.
- **B – Nur eine neue Voreinstellung „Zeichnen“.** Das wäre billiger, ändert aber den Alltag (Standard) nicht. Die Handy-Probleme und das lange Speicherformular bleiben.
- **C – Neues Layout mit neuem Einstellungsmodell.** Damit gingen gespeicherte Einstellungen verloren, und es wäre viel Risiko für die 19 bestehenden Tests, ohne sichtbaren Mehrwert gegenüber A.

## Meine Entscheidungen

Diese Punkte waren nicht ausdrücklich besprochen. Ich habe sie so festgelegt:

- **Speichern im Video-Bereich:** Der Abschnitt „Speichern“ (Bild- und Video-Export) bleibt in der Seitenleiste. Er ist kein Bibliotheks-Formular. „Dieselben Regeln“ heißt im Video: Symbole, Namen, Hinweis, Handy-Leiste, schlankere Leisten.
- **Hinweisdauer:** etwa 4 Sekunden, beim nächsten Wechsel sofort ersetzt.
- **Speichern-Fenster:** Strg/⌘ + S öffnet es.

## Für die Umsetzung offen

- Genaue Gestaltung der Symbole.
- Bruchstellen für die Handy-Anordnung (heute 760 px).
- Reihenfolge innerhalb von „Weitere Einstellungen“.
- Ob die Voreinstellungs-Skizzen angepasst werden.
