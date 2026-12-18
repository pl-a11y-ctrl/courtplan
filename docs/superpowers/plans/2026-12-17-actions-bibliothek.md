# Actions in der Bibliothek – Umsetzungsplan

> **Für ausführende Agenten:** Pflicht-Skill: superpowers:subagent-driven-development oder superpowers:executing-plans, Aufgabe für Aufgabe. Schritte mit Kästchen (`- [ ]`) zum Abhaken.

**Ziel:** 37 Angriffs-Actions als feste Beispiele in der Bibliothek, mit eigenem Typ „Action“, eigenen Kategorien und Filter.

**Aufbau:** Die Actions stehen in einer neuen Quelldatei `src/a9.js` und werden an `SAMPLES` angehängt. Damit gelten Suche, Abspielen, „Zum Plan“, „Auf der Tafel öffnen“ und das Video-Werkzeug sofort. Ein Helfer `act()` erzeugt jeden folgenden Schritt mit der vorhandenen Ablauf-Logik (`nextFrame`), sodass Positionen und Ballbesitz von selbst stimmen.

**Technik:** Reines JavaScript ohne Bibliotheken, `./build.sh` baut `index.html`; Tests mit Node und Playwright.

**Entwurf:** `ENTWURF-ACTIONS.md` (freigegeben am 17.12.2026).

**Kein Git:** Das Projekt liegt nicht unter Git. Statt „Commit“ endet jede Aufgabe mit `./build.sh` und den Tests.

## Feste Vorgaben

- Kategorien genau: `Pick & Roll`, `Blöcke ohne Ball`, `Übergaben`, `Schnitte`, `Post`.
- Titel: englischer Name, Halbgeviertstrich mit Leerzeichen, deutsche Erklärung (`Pin-Down – Block zum Ball runter`).
- Nur Angriff; Verteidiger (X) nur, wo die Action ohne sie nicht verständlich ist.
- Keine neuen Linienarten: `move`, `dribble`, `pass`, `screen`, `handoff`, `shot`.
- Halbfeld: x 0 bis 150, y 0 bis 140, Korb (75, 15.75), Freiwurflinie y 58, Zone x 50.5 bis 99.5, Dreier r 67.5, Ecken x 9 / 141.
- Alle Texte selbst geschrieben, auf Deutsch, „du“-Ton wie die bisherigen Beispiele; 3 bis 4 Coaching-Punkte.
- Die 20 bisherigen Beispiele bleiben unverändert.

## Worauf beim Prüfen achten

1. Eine gespeicherte Kopie einer Action bleibt beim Wiederöffnen eine Action mit ihrer Kategorie (nicht „Aufwärmen“). Test in Aufgabe 1.
2. Kategorie-Filter steht auf „Wurf“, dann Filter „Actions“: Die Kategorie springt auf „Alle Kategorien“ statt einer leeren Liste. Test in Aufgabe 1.
3. Handy mit 390 px: Die Typ-Knöpfe mit „Actions“ passen ohne waagrechtes Scrollen. Test in Aufgabe 1.
4. Action in einen Trainingsplan übernehmen: Der Block zeigt ihre Kategorie. Test in Aufgabe 1.
5. Ein alter Entwurf mit Typ „Übung“ lädt weiter mit Übungs-Kategorien. Test in Aufgabe 1.

---

### Aufgabe 1: Typ „Action“ in Modell, Formular, Bibliothek und Plan

**Dateien:**
- Ändern: `src/a1.js` (Konstanten), `src/a3.js` (Zeilen 67, 239, 244), `src/a4.js` (Filter), `src/a5.js` (Zeile 65), `src/a6.js` (Zeilen 63, 69, 85, 91, 92), `src/body.html` (Zeilen 55, 75)
- Test: `tests/actions-test.js` (neu)

**Schnittstellen:**
- Liefert in `a1.js`: `const ACATS=['Pick & Roll','Blöcke ohne Ball','Übergaben','Schnitte','Post']`; `KIND.action='Action'`; `function normKind(k)` gibt `'drill'|'play'|'action'` zurück (Unbekanntes → `'play'`); `function catsFor(kind)` gibt `ACATS` für `'action'`, sonst `CATS`.
- Liefert in `a3.js`: `function fillCats()` füllt `#f-cat` mit `catsFor(B.meta.kind)`; wird in `fillForm()` vor dem Setzen der Werte aufgerufen.
- Liefert in `a4.js`: `function fillLibCats()` füllt `#lf-cat`: bei `all` `CATS` ohne „Pause“ plus `ACATS`, bei `action` nur `ACATS`, sonst `CATS` ohne „Pause“; passt `LF.cat` nicht mehr, wird es `''`.

- [ ] **Schritt 1: UI-Test schreiben** in `tests/actions-test.js`, Teil `ui()`: Playwright öffnet `file://…/index.html`, leert `localStorage`. Prüfungen (jede mit `ok(bedingung, text)`, am Ende `ALL ACTION CHECKS PASSED` oder Exit 1):
  - `#lf-kind [data-k="action"]` hat den Text „Actions“.
  - Tafel: `#f-kind` auf `action` stellen → `#f-cat`-Optionen sind genau `ACATS`; Titel „Test-Action“, speichern; in der Bibliothek Filter „Actions“ → Karte „Test-Action“ mit „Action · Pick & Roll“.
  - Karte öffnen, „Auf der Tafel bearbeiten“ → `#f-kind` ist `action`, `#f-cat` ist `Pick & Roll`.
  - `#lf-cat` auf „Wurf“, dann Filter „Actions“ → `#lf-cat` ist `''`.
  - „Zum Plan“ mit der Test-Action → der neue Block zeigt „Pick & Roll“ im Kategorie-Feld.
  - Entwurf mit `meta.kind:'drill', meta.cat:'Dribbling'` in den Speicher legen, neu laden → `#f-kind` `drill`, `#f-cat` `Dribbling`, Optionen = `CATS`.
  - Fenster 390 × 844, Bibliothek: `document.documentElement.scrollWidth <= 390`.
- [ ] **Schritt 2: Test laufen lassen, er muss scheitern:** `./build.sh && node tests/actions-test.js` → `FAIL` beim Knopf „Actions“.
- [ ] **Schritt 3: Umsetzen.**
  - `body.html`: `<option value="action">Action</option>` in `#f-kind`; `<button data-k="action" aria-pressed="false">Actions</button>` in `#lf-kind`.
  - `a3.js`: `kind:normKind(it.kind)` und `cat:catsFor(kind).includes(it.cat)?it.cat:catsFor(kind)[0]` in `boardFromItem`; `kind:normKind(m.kind)` in `saveItem`.
  - `a6.js`: `#f-cat` über `fillCats()`; im `input`-Handler bei `f-kind` `fillCats()` und unpassende Kategorie auf die erste passende setzen; `#lf-cat` über `fillLibCats()`, auch nach jedem Klick auf `#lf-kind` und beim Zurücksetzen.
  - `a5.js`: Kategorie-Auswahl der Blöcke aus `[...CATS,...ACATS]`.
- [ ] **Schritt 4: Test muss bestehen:** `./build.sh && node tests/actions-test.js` → `ALL ACTION CHECKS PASSED`.

### Aufgabe 2: Datei `src/a9.js`, Datenprüfung, Bilderbogen und die 10 Pick-&-Roll-Actions

**Dateien:**
- Neu: `src/a9.js`, `tests/actions-sheet.js`
- Ändern: `build.sh` (`src/a9.js` direkt nach `src/a2.js`), `tests/actions-test.js` (Teil `data()`)

**Schnittstellen:**
- Nutzt aus `a2.js`: `O(n,x,y)`, `X(n,x,y)`, `BL(x,y,holder)`, `Ln(k,pts,c,{from,to,order})`, `F(tokens,lines)`; aus `a1.js`: `nextFrame(f)`.
- Liefert: `function act(tokens,...steps)` → `{court:'half',frames}`; `frames[0]=F(tokens,steps[0])`, `frames[i+1]=F(nextFrame(frames[i]).tokens,steps[i+1])`. `const ACTIONS=[…]` mit `{id:'a-…',kind:'action',title,cat,level,players,minutes:5,desc,points,diagram}`; am Dateiende `SAMPLES.push(...ACTIONS.map(a=>({...a,sample:true})))`.
- `tests/actions-sheet.js <ausgabeordner>`: öffnet jede Action im Bibliotheks-Dialog, nimmt jeden Schritt einzeln auf und legt je Gruppe ein Bild `<gruppe>.png` mit allen Schritten nebeneinander ab.

- [ ] **Schritt 1: Datentest schreiben**, Teil `data()` in `tests/actions-test.js`: lädt `a1.js`, `a2.js`, `a9.js` mit `new Function` (wie `engine-test.js`) und prüft:
  - Ids eindeutig und mit `a-` beginnend; je Kategorie die erwartete Zahl (hier „Pick & Roll“ = 10; die übrigen Zahlen kommen in Aufgabe 3 und 4 dazu, die Gesamtzahl 37 in Aufgabe 4);
  - je Action: `kind:'action'`, Kategorie aus `ACATS`, Stufe aus `LEVELS`, Titel mit ` – `, Beschreibung nicht leer, 3 bis 4 Punkte, 2 bis 4 Schritte, Halbfeld;
  - jede Linie hat `from` auf eine Figur im Schritt, `pass` und `handoff` haben `to` auf eine Figur;
  - die erste Ball-Linie eines Schritts startet bei der Ballbesitzerin; nach dem Schritt (`nextFrame`) hat die Empfängerin der letzten Ball-Linie den Ball;
  - `nextFrame(frames[i])` ergibt genau `frames[i+1].tokens` (Abweichung höchstens 0,3);
  - alle Figuren in jedem Schritt und im Endzustand liegen in x −4 bis 154, y −4 bis 144;
  - die 20 alten Beispiele sind mit gleichen Ids und gleicher Reihenfolge vorhanden.
- [ ] **Schritt 2: Test muss scheitern:** `node tests/actions-test.js` → `FAIL` bei „Pick & Roll: 10“ (Datei fehlt).
- [ ] **Schritt 3: Umsetzen:** `a9.js` mit `act()` und den 10 Pick-&-Roll-Actions aus der Tabelle unten; `build.sh` ergänzen; `tests/actions-sheet.js` schreiben.
- [ ] **Schritt 4: Tests müssen bestehen:** `./build.sh && node tests/actions-test.js` → `ALL ACTION CHECKS PASSED`.
- [ ] **Schritt 5: Bilder prüfen:** `node tests/actions-sheet.js <scratchpad>/actions` und `pick-roll.png` ansehen: Block im richtigen Winkel, Laufwege wie beschrieben, nichts überdeckt Wichtiges, Ball bei der richtigen Spielerin. Fehler im Diagramm beheben und Schritt 4 und 5 wiederholen.

### Aufgabe 3: Die 12 Blöcke ohne Ball

**Dateien:** Ändern `src/a9.js`, `tests/actions-test.js` (Zahl für „Blöcke ohne Ball“).
**Schnittstellen:** nutzt `act()` aus Aufgabe 2.

- [ ] **Schritt 1:** Datentest erwartet 12 in „Blöcke ohne Ball“. **Schritt 2:** Test scheitert mit `FAIL` bei dieser Zahl.
- [ ] **Schritt 3:** Die 12 Actions aus der Tabelle eintragen.
- [ ] **Schritt 4:** `./build.sh && node tests/actions-test.js` → `ALL ACTION CHECKS PASSED`.
- [ ] **Schritt 5:** Bilderbogen `bloecke-ohne-ball.png` prüfen wie in Aufgabe 2.

### Aufgabe 4: Übergaben, Schnitte, Post (4 + 8 + 3)

**Dateien:** Ändern `src/a9.js`, `tests/actions-test.js` (Zahlen, danach die Gesamtzahl 37).
**Schnittstellen:** nutzt `act()` aus Aufgabe 2.

- [ ] **Schritt 1:** Datentest erwartet 4 / 8 / 3 und insgesamt 37. **Schritt 2:** Test scheitert bei diesen Zahlen.
- [ ] **Schritt 3:** Die 15 Actions aus der Tabelle eintragen.
- [ ] **Schritt 4:** `./build.sh && node tests/actions-test.js` → `ALL ACTION CHECKS PASSED`.
- [ ] **Schritt 5:** Bilderbögen `uebergaben.png`, `schnitte.png`, `post.png` prüfen.
- [ ] **Schritt 6:** Suche im UI-Test ergänzen: `#lf-q` „Pin-Down“ und „Block zum Ball“ finden je `a-pindown`; Filter „Actions“ zeigt 37 Beispiele plus eigene Actions.

### Aufgabe 5: Gesamtprüfung, Bericht, App aktualisieren

**Dateien:** Neu `AENDERUNGEN-ACTIONS.md`, `screenshots/actions-bibliothek.png`; Ändern `PLAN.md`.

- [ ] **Schritt 1:** Alle bisherigen Tests (`engine-test`, `ui-test`, `bend-test`, `screen-test`, `dark`, `ball-test`, `hud-test` und die 12 Video-Tests) nacheinander laufen lassen → alle `PASSED`; `node --check` auf das Skript in `index.html`.
- [ ] **Schritt 2:** Bildschirmfoto der Bibliothek mit Filter „Actions“ (1280 px, Gerätefaktor 2) nach `screenshots/actions-bibliothek.png`.
- [ ] **Schritt 3:** `AENDERUNGEN-ACTIONS.md`: was neu ist, die 37 Actions nach Gruppe, Testergebnisse, Grenzen. `PLAN.md` um den erledigten Punkt ergänzen.
- [ ] **Schritt 4:** Artefakt `1d130c10-0318-4940-abfc-2a7bc26adf95` mit `index.html` aktualisieren (vorher `get_artifact` für die aktuelle Version).

## Die Actions

Spieler:innen = Zahl der Angreifer:innen im Diagramm. Schritte grob; genaue Wege legt die Umsetzung fest.

| Id | Titel | Kategorie | ab | Sp. | Schritte |
|---|---|---|---|---|---|
| a-pnr-mitte | Pick & Roll Mitte – Ballblock oben | Pick & Roll | U14 | 2 | Block oben; Dribbling um den Block, Rollen; Pass, Korbleger |
| a-pnr-seite | Side Pick & Roll – Ballblock am Flügel | Pick & Roll | U14 | 3 | Block am Flügel; Dribbling zur Mitte, Rollen; Pass |
| a-pnp | Pick & Pop – Block und an die Dreierlinie | Pick & Roll | U14 | 2 | Block; Dribbling, Blockstellerin geht hinaus; Pass, Wurf |
| a-slip | Slip – Block andeuten und früh abrollen | Pick & Roll | U16 | 2 + 2 X | Anlauf zum Block, X helfen früh; Abrollen ohne Kontakt; Pass |
| a-shortroll | Short Roll – Abrollen zur Freiwurflinie | Pick & Roll | U16 | 4 + 2 X | Block, Doppeln; kurzer Pass in die Mitte; Pass in die Ecke |
| a-rescreen | Re-Screen – zweiter Block nach Richtungswechsel | Pick & Roll | U16 | 2 | Block; Dribbling weg vom Block, neuer Block; Dribbling, Rollen |
| a-drag | Drag Screen – Block im Übergang | Pick & Roll | U16 | 2 | Dribbling nach vorn, Nachläuferin blockt; Rollen; Pass |
| a-stepup | Step-up Screen – Block von unten hoch | Pick & Roll | U16 | 3 | Große kommt vom Block hoch; Dribbling zur Grundlinie, Rollen; Pass |
| a-spain | Spain Pick & Roll – Rückblock gegen den Blockverteidiger | Pick & Roll | U18 | 3 + 2 X | Ballblock; Rückblock gegen X5, Rollen, Pop; Pass |
| a-doppel | Doppelblock – zwei Ballblöcke nebeneinander | Pick & Roll | U18 | 3 | Zwei Blöcke; Dribbling, eine rollt, eine geht hinaus; Pass |
| a-pindown | Pin-Down – Block zum Ball runter | Blöcke ohne Ball | U12 | 3 | Block von oben nach unten; Herauslaufen an den Flügel; Pass, Wurf |
| a-flare | Flare – Block weg vom Ball | Blöcke ohne Ball | U14 | 3 | Block mit dem Rücken zum Ball; Ausweichen zum Flügel; Pass über die Zone |
| a-backscreen | Back Screen – Block im Rücken | Blöcke ohne Ball | U14 | 3 | Block hinter dem Verteidiger; Schnitt zum Korb; Lob-Pass |
| a-cross | Cross Screen – Block quer durch die Zone | Blöcke ohne Ball | U14 | 3 | Block von Block zu Block; Pfosten am Block; Pass |
| a-ucla | UCLA – Rückblock am Ellbogen nach dem Pass | Blöcke ohne Ball | U14 | 3 | Pass auf den Flügel; Schnitt über den Block am Ellbogen; Pass |
| a-flex | Flex – Schnitt an der Grundlinie, dann Block zum Ball | Blöcke ohne Ball | U14 | 4 | Grundlinienblock, Flex-Schnitt; Block für die Blockstellerin; Pass |
| a-stagger | Stagger – zwei Blöcke hintereinander | Blöcke ohne Ball | U16 | 4 | Zwei Blöcke versetzt; Lauf an beiden vorbei; Pass, Wurf |
| a-elevator | Elevator – Schützin durch die Tür | Blöcke ohne Ball | U18 | 4 | Zwei stehen nebeneinander; Lauf durch die Lücke, Tür geht zu; Pass, Wurf |
| a-ghost | Ghost Screen – Block nur andeuten | Blöcke ohne Ball | U16 | 2 | Anlauf zum Block; vor dem Kontakt hinaus an die Dreierlinie; Pass |
| a-zipper | Zipper – Schnitt vom Block zur Spitze | Blöcke ohne Ball | U12 | 3 | Block am Ellbogen; Schnitt hoch zur Spitze; Pass |
| a-hammer | Hammer – Block an der Grundlinie für die Ecke | Blöcke ohne Ball | U18 | 3 | Zug zur Grundlinie; Block für die Ecke auf der anderen Seite; Pass, Wurf |
| a-floppy | Floppy – Wahl zwischen zwei Seiten | Blöcke ohne Ball | U16 | 5 | Einzelblock links, Doppelblock rechts; Wahl einer Seite; Pass |
| a-handoff | Hand-off – Ball aus dem Dribbling übergeben | Übergaben | U14 | 2 | Dribbling zur Mitspielerin; Übergabe; Zug zum Korb |
| a-keep | Keep – Übergabe antäuschen und selbst gehen | Übergaben | U16 | 2 + 1 X | Dribbling zur Übergabe, X springt hinein; selbst zum Korb |
| a-chicago | Chicago – Pin-Down in den Hand-off | Übergaben | U16 | 3 | Pin-Down; Übergabe an der Dreierlinie; Zug oder Wurf |
| a-reject | Reject mit Backdoor – Übergabe ablehnen | Übergaben | U16 | 2 + 1 X | Dribbling zur Übergabe, X überspielt; Schnitt hinter X; Pass |
| a-giveandgo | Give & Go – Pass und Schnitt zum Korb | Schnitte | U10 | 2 | Pass auf den Flügel; Schnitt zum Korb; Rückpass, Korbleger |
| a-backdoor | Backdoor – Schnitt hinter der Verteidigung | Schnitte | U12 | 2 + 1 X | X überspielt; Antäuschen nach außen, Schnitt zum Korb; Bodenpass |
| a-basketcut | Basket Cut – Durchschneiden und auffüllen | Schnitte | U10 | 3 | Pass; Schnitt durch die Zone in die freie Ecke; Aufrücken |
| a-curl | Curl – um den Block eindrehen | Schnitte | U14 | 3 + 1 X | Block, X läuft hinterher; enges Eindrehen in die Zone; Pass |
| a-fade | Fade – vom Block weg in die Ecke | Schnitte | U14 | 3 + 1 X | Block, X geht unten durch; Ausweichen in die Ecke; Pass, Wurf |
| a-shallow | Shallow Cut – Platz machen für das Dribbling | Schnitte | U12 | 2 | Dribbling zum Flügel; Flügel schneidet flach nach oben; Pass |
| a-iverson | Iverson Cut – Lauf über beide Ellbogen | Schnitte | U14 | 4 | Lauf vom Flügel über beide Blöcke an den Ellbogen; Pass, Wurf |
| a-dive | Dive – Abrollen zum Korb beim Drive | Schnitte | U14 | 2 | Drive zur Mitte; Große vom hohen Post zum Korb; Ablage |
| a-postentry | Post Entry – Anspiel an den Block | Post | U14 | 2 | Pfosten versiegelt; Pass in den Post; Flügel stellt sich neu |
| a-hilo | Hi-Lo – vom hohen in den tiefen Post | Post | U14 | 3 | Pass an die Freiwurflinie; tiefer Post versiegelt; Pass nach unten |
| a-postsplit | Post-Split – Schnitte um den Post | Post | U16 | 3 | Pass in den Post; Passgeberin blockt für die Spitze; beide schneiden |
