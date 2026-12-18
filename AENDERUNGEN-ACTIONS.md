# Änderungen: Bibliothek mit Actions

Stand 17.12.2026. Umgesetzt nach `ENTWURF-ACTIONS.md` und dem Plan `docs/superpowers/plans/2026-12-17-actions-bibliothek.md`.

## Was neu ist

- **Neue Art „Action“** neben Übung und Spielzug. Eine Action ist ein Baustein, aus dem Spielzüge entstehen: ein Block, eine Übergabe, ein Schnitt. Nur Angriff.
- **Fünf Kategorien für Actions:** Pick & Roll, Blöcke ohne Ball, Übergaben, Schnitte, Post.
- **37 feste Actions als Beispiele** in der Bibliothek (`src/a9.js`). Jede hat:
  - einen Titel „Englisch – Deutsch“ (z. B. „Pin-Down – Block zum Ball runter“), damit man sie unter beiden Namen findet,
  - eine kurze Beschreibung und 3–4 Coaching-Punkte,
  - eine Altersstufe und die Spielerzahl,
  - 2–4 Schritte zum Abspielen. Ball, Pässe und Laufwege passen von Schritt zu Schritt.
- **Bibliothek:** neuer Filter „Actions“. Die Kategorie-Auswahl zeigt dann nur die fünf Action-Kategorien. Eine Kategorie, die nicht mehr passt (z. B. „Wurf“), wird zurückgesetzt.
- **Taktiktafel:** Beim Speichern lässt sich „Action“ als Art wählen, die Kategorien wechseln mit. Eine gespeicherte Action bleibt beim erneuten Öffnen eine Action.
- **Training:** Eine Action lässt sich wie jede Übung in einen Plan übernehmen („Neuen Trainingsplan damit anlegen“). Der Block behält seine Kategorie.
- Die 14 bisherigen Beispiele und alle eigenen Einträge bleiben unverändert. Ältere gespeicherte Entwürfe laden wie vorher.

## Die 37 Actions

| Action | Ab | Spieler:innen | Schritte |
|---|---|---|---|
| **Pick & Roll (10)** | | | |
| Pick & Roll Mitte – Ballblock oben | U14 | 2 | 3 |
| Side Pick & Roll – Ballblock am Flügel | U14 | 3 | 3 |
| Pick & Pop – Block und an die Dreierlinie | U14 | 2 | 3 |
| Slip – Block andeuten und früh abrollen | U16 | 2 gegen 2 | 2 |
| Short Roll – Abrollen zur Freiwurflinie | U16 | 3 gegen 2 | 3 |
| Re-Screen – zweiter Block nach Richtungswechsel | U16 | 2 | 4 |
| Drag Screen – Block im Übergang | U16 | 2 | 3 |
| Step-up Screen – Block von unten hoch | U16 | 2 | 3 |
| Spain Pick & Roll – Rückblock gegen die Blockverteidigerin | U18 | 3 gegen 2 | 3 |
| Doppelblock – zwei Ballblöcke nebeneinander | U18 | 3 | 3 |
| **Blöcke ohne Ball (12)** | | | |
| Pin-Down – Block zum Ball runter | U12 | 3 | 3 |
| Flare – Block weg vom Ball | U14 | 3 | 3 |
| Back Screen – Block im Rücken | U14 | 3 | 3 |
| Cross Screen – Block quer durch die Zone | U14 | 3 | 3 |
| UCLA – Rückblock am Ellbogen nach dem Pass | U14 | 3 | 2 |
| Flex – Schnitt an der Grundlinie, dann Block zum Ball | U14 | 4 | 3 |
| Stagger – zwei Blöcke hintereinander | U16 | 4 | 3 |
| Elevator – Schützin durch die Tür | U18 | 4 | 3 |
| Ghost Screen – Block nur andeuten | U16 | 2 gegen 2 | 3 |
| Zipper – Schnitt vom Block zur Spitze | U12 | 3 | 2 |
| Hammer – Block an der Grundlinie für die Ecke | U18 | 3 | 2 |
| Floppy – Wahl zwischen zwei Seiten | U16 | 5 | 3 |
| **Übergaben (4)** | | | |
| Hand-off – Ball aus dem Dribbling übergeben | U14 | 2 | 3 |
| Keep – Übergabe antäuschen und selbst gehen | U16 | 2 gegen 1 | 2 |
| Chicago – Pin-Down in den Hand-off | U16 | 3 | 3 |
| Reject mit Backdoor – Übergabe ablehnen | U16 | 2 gegen 1 | 2 |
| **Schnitte (8)** | | | |
| Give & Go – Pass und Schnitt zum Korb | U10 | 2 | 2 |
| Backdoor – Schnitt hinter der Verteidigung | U12 | 2 gegen 1 | 2 |
| Basket Cut – Durchschneiden und auffüllen | U10 | 3 | 3 |
| Curl – um den Block eindrehen | U14 | 3 gegen 1 | 2 |
| Fade – vom Block weg in die Ecke | U14 | 3 gegen 1 | 3 |
| Shallow Cut – Platz machen für das Dribbling | U12 | 2 | 2 |
| Iverson Cut – Lauf über beide Ellbogen | U14 | 4 | 2 |
| Dive – Abrollen zum Korb beim Drive | U14 | 2 | 2 |
| **Post (3)** | | | |
| Post Entry – Anspiel an den Block | U14 | 2 | 3 |
| Hi-Lo – vom hohen in den tiefen Post | U14 | 3 | 2 |
| Post-Split – Schnitte um den Post | U16 | 3 | 4 |

„2 gegen 1“ heißt: zwei Angreiferinnen und eine Verteidigerin. Die Verteidigerin ist nur dabei, wenn ihr Verhalten die Entscheidung auslöst (z. B. bei Keep, Curl, Fade).

## Wie die Bilder entstehen

Jede Action ist in `src/a9.js` als Folge von Schritten geschrieben. Die Hilfsfunktion `act()` rechnet jeden neuen Schritt mit derselben Logik weiter, mit der die App abspielt (`nextFrame`):

- Spielerinnen stehen im nächsten Schritt dort, wo ihr Laufweg endet.
- Der Ball wechselt nach einem Pass oder einer Übergabe zur Empfängerin.
- Linien beginnen immer an der Spielerin, Pässe enden immer an der Empfängerin.

So können Bild und Abspielen nicht auseinanderlaufen.

## Tests

- **Neu: `tests/actions-test.js`**
  - **Daten:** 37 Actions, Zahl je Kategorie, eindeutige Ids und Titel, Titel „Englisch – Deutsch“, Beschreibung, 3–4 Punkte, Altersstufe.
  - **Abläufe:** Jede Linie gehört zu einer vorhandenen Spielerin. Der Ball kommt immer von der, die ihn gerade hat. Alles bleibt im Feld. Jeder Schritt folgt genau aus dem vorigen.
  - **Oberfläche:** Filter „Actions“, Art und Kategorie im Formular, Speichern und erneutes Öffnen, Kategorie-Filter wird zurückgesetzt, Trainingsplan, alter Entwurf, Suche nach „Pin-Down“ und „Block zum Ball“, Handy 390 px ohne seitliches Scrollen.
  - Ergebnis: `ALL ACTION CHECKS PASSED`.
- **Neu: `tests/actions-sheet.js`** legt Bilderbögen aller Schritte je Kategorie an. Alle fünf Bögen wurden angesehen. Folgende Bilder wurden nachgebessert:
  - Slip, Spain und Stagger,
  - Keep und Reject: Die Verteidigerin stand zu dicht.
  - Basket Cut: Der Rückpass hat jetzt einen eigenen Schritt.
  - Fade: Der Pass in die Ecke lief durch die Verteidigerin.
- **Alle bisherigen Tests grün:**
  - Tafel: `engine-test`, `ui-test`, `bend-test`, `screen-test`, `dark`, `ball-test`, `hud-test`
  - Video: `vid-math`, `vid-test`, `vid-flow`, `vid-phone`, `vid-full`, `vid-export`, `vid-track`, `vid-manual`, `vid-timing`, `vid-pal`, `vid-scenes`, `vid-erk-phone`
  - `node --check` auf das Skript in `index.html`: ohne Fehler.
- **Bild:** `screenshots/actions-bibliothek.png` (Bibliothek mit Filter „Actions“).

## Grenzen

- **Nur Angriff.** Verteidigungs-Actions (z. B. Hedge, Switch, Ice) gibt es noch nicht.
- **Keine neuen Symbole.** Blöcke, Übergaben und Pässe nutzen die vorhandenen Linien. Ein Bodenpass sieht aus wie ein normaler Pass.
- **Kein Baukasten.** Eine Action lässt sich nicht per Knopf in einen bestehenden Spielzug einfügen. Man öffnet sie auf der Tafel, passt sie an und speichert sie als eigenen Spielzug.
- **Eine Lösung pro Action.** Die Bilder zeigen jeweils eine Lösung (z. B. beim Pick & Roll den Pass zur Rollenden). Andere Lösungen stehen in Beschreibung und Coaching-Punkten.
- **Altersstufen sind Richtwerte.**
- **Eigene Inhalte.** Alle Texte und Bilder sind selbst geschrieben, nicht aus anderen Apps oder Büchern übernommen.
