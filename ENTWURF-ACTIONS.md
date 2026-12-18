# Entwurf: Actions in der Bibliothek

Stand 17.12.2026. Kurzer Entwurf, freigegeben („Entwurf passt“). Umgesetzt: siehe `AENDERUNGEN-ACTIONS.md`.

## Wozu

Die Bibliothek bekommt eine möglichst vollständige Sammlung von Angriffs-Actions. Das sind die Bausteine, aus denen Spielzüge bestehen.
- Zum Nachschlagen und zum Zeigen im Training.
- Als Startpunkt: Action auf die Tafel holen und zu einem eigenen Spielzug ausbauen.

## Ziele

- Etwa 37 Angriffs-Actions, jede so aufgebaut wie die vorhandenen Beispiele:
  - ein Diagramm mit 2 bis 4 Schritten auf dem Halbfeld, mit Verteidigung, wo sie zum Verstehen nötig ist;
  - eine kurze Beschreibung und 3 bis 4 Coaching-Punkte;
  - die Altersstufe, ab der die Action sinnvoll ist.
- Name: der übliche englische Name plus deutsche Erklärung, z. B. „Pin-Down – Block zum Ball runter“. Die Suche findet beide.
- In der Bibliothek ein dritter Filter **„Actions“** neben „Übungen“ und „Spielzüge“.

## Nicht dabei

- Verteidigung von Actions (Drop, Hedge, Switch …): bewusst weggelassen, auf Wunsch.
- Neue Zeichen: Laufweg, Dribbling, Pass, Block, Übergabe und Wurf reichen.
- Ein eigener Baukasten, der Actions in einen laufenden Spielzug einfügt.

## Was es nicht werden darf

- **Falsche Diagramme.** Ein Block im falschen Winkel oder der Ball bei der falschen Spielerin lehrt etwas Falsches. Eine falsche Action ist schlimmer als keine. Jedes Diagramm wird deshalb als Bild geprüft.
- **Übernommene Inhalte.** Alle Texte und Zeichnungen sind selbst geschrieben, nichts aus anderen Apps oder Büchern.

## Rahmen

- Läuft wie bisher ganz im Browser, ohne Netz.
- Die Actions kann man nicht verändern. „Auf der Tafel öffnen“ und Speichern legt eine eigene Kopie an.
- Bestehende Tests bleiben grün, die 14 bisherigen Beispiele bleiben unverändert (im ersten Entwurf stand hier 20: Dabei waren 6 Blöcke der Trainingsplan-Vorlage mitgezählt).

## Wege, die ich erwogen habe

1. **Als feste Beispiele im Code der App, wie die 14 vorhandenen (gewählt).** Suche, Abspielen, „Zum Plan“, „Auf der Tafel öffnen“ und das Video-Werkzeug funktionieren damit sofort.
2. **In dein Konto gespeichert.** Passt nicht: Sie würden bei „Nur meine“ auftauchen, für jede Person einzeln angelegt und wären bei Verbesserungen nicht mehr aktuell.
3. **Ein eigener Bereich neben der Bibliothek.** Passt nicht: Suche, Abspielen und Tafel müssten doppelt gebaut werden, ohne Gewinn.

## Entscheidungen (meine, bitte prüfen)

- Neuer Typ **„Action“** neben „Übung“ und „Spielzug“. Auch im Speichern-Formular wählbar, damit eine eigene Kopie eine Action bleibt.
- Eigene Kategorien für Actions: Pick & Roll, Blöcke ohne Ball, Übergaben, Schnitte, Post. Die Kategorie-Auswahl zeigt die Kategorien, die zum Typ passen.
- Die Actions stehen in einer eigenen Quelldatei, damit die Liste der bisherigen Beispiele übersichtlich bleibt.
- In der Bibliothek stehen die Actions nach den bisherigen Beispielen, nach Gruppe sortiert.

## Die Actions

| Gruppe | Actions |
|---|---|
| Pick & Roll | Pick & Roll Mitte, Pick & Roll seitlich, Pick & Pop, Slip, Short Roll, Re-Screen, Drag, Step-up, Spain, Doppelblock |
| Blöcke ohne Ball | Pin-Down, Flare, Back Screen, Cross Screen, UCLA, Flex, Stagger, Elevator, Ghost, Zipper, Hammer, Floppy |
| Übergaben | Hand-off, Keep, Chicago, Reject mit Backdoor |
| Schnitte | Give & Go, Backdoor, Basket Cut, Curl, Fade, Shallow, Iverson, Dive |
| Post | Ball in den Post, Hi-Lo, Post-Split |

## Prüfung

- Ein Test prüft jedes Diagramm: Spielerinnen, auf die sich Linien beziehen, gibt es; der Ball liegt nach jedem Pass bei der Empfängerin; alles liegt im Feld.
- Jede Action wird als Bild gerendert und von Auge geprüft.
- Filter „Actions“, Suche nach englischem und deutschem Namen, Kopie auf der Tafel bleibt eine Action.
- Alle bisherigen Oberflächentests laufen wieder.

## Dem Bauenden überlassen

Genaue Laufwege und Positionen je Action, Wortlaut der Texte, Altersstufen im Einzelnen.
