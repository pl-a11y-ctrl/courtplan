# HUD-Überarbeitung – Umsetzungsplan

> **Für ausführende Agenten:** Pflicht-Skill: superpowers:subagent-driven-development oder superpowers:executing-plans. Schritte sind Kästchen (`- [ ]`).

**Ziel:** Die Oberfläche um das Spielfeld wird ruhiger und lässt dem Feld mehr Platz: Speichern im eigenen Fenster, erkennbare Werkzeuge mit Namen, Hinweis nur beim Wechsel, schlankere Leisten, Handy ohne abgeschnittene Werkzeugleiste, kürzeres „Ansicht anpassen“.

**Aufbau:** Umbau auf dem bestehenden HUD-Modell (`src/a7.js`, Version 1). Das Speicherformular zieht mit denselben Ids in einen `<dialog>`. Werkzeugsymbole für Linien entstehen aus `lineMarkup` wie in der Legende. Der Hinweis wird ein Overlay über dem Feld.

**Technik:** Eine Datei `index.html` aus `src/` (`./build.sh`), reines JavaScript/CSS, Tests mit Playwright (`node`).

**Entwurf:** `docs/superpowers/specs/2026-12-17-hud-ueberarbeitung-design.md`

## Feste Vorgaben

- Eine Datei `index.html`, keine neuen Bibliotheken oder Schriften.
- Gespeicherte HUD-Einstellungen (Version 1, `localStorage` `courtplan.hud`) laden weiter; der Abschnitt `speichern` fällt still weg.
- Jede heutige Funktion bleibt erreichbar.
- Touch-Ziele mindestens 44 px; Bedienung per Tastatur und Esc bleibt.
- Alle bisherigen Tests bleiben grün. Sucht ein Test an einer Stelle, die bewusst umzieht, wird der Test nachgezogen, nicht die Funktion.
- Texte deutsch, Anrede „du“.
- Kein Git im Projekt: keine Commits. Ausgangsstand vor Aufgabe 1 nach `scratchpad/sdd/2026-12-17-hud-ueberarbeitung/src-base` kopieren.
- Hinweisdauer `HINT_MS = 4000`. Speichern-Fenster öffnet auch mit Strg/⌘ + S (nur auf der Taktiktafel).
- Handy-Bruchstelle bleibt `max-width:720px`.

## Worauf beim Prüfen achten

1. Ein Entwurf mit schon eingegebenem Titel (aus `courtplan.board`) zeigt Titel und Angaben im neuen Speichern-Fenster.
2. „Weitere Einstellungen“ bleibt offen, wenn man darin etwas umschaltet (das Panel wird bei jeder Änderung neu gezeichnet).
3. Im Fokus-Modus erscheint beim Werkzeugwechsel kein Hinweis.
4. Strg/⌘ + S im Video-Bereich öffnet nicht das Tafel-Fenster.
5. Nach langem Drücken auf ein Werkzeug (Touch) verschwindet der Name beim Loslassen und bleibt nicht hängen.

Jeder Punkt hat seine Prüfung in der zuständigen Aufgabe.

Neue Testdatei für alle Aufgaben: `tests/hud-ueberarbeitung-test.js`, Rahmen wie `tests/actions-test.js` (`ok(cond,msg)`, Playwright gegen `file://…/index.html`, Ende `ALL HUD CHECKS PASSED` oder Exit 1). Jede Aufgabe ergänzt eine eigene `async function` darin.

---

### Aufgabe 1: Speichern-Fenster statt Abschnitt in der Seitenleiste

**Dateien:** Ändern `src/body.html`, `src/head.html`, `src/a3.js`, `src/a6.js`, `src/a7.js`; Test `tests/hud-ueberarbeitung-test.js` (neu), nachziehen `tests/actions-test.js`, `scratchpad/t/ui-test.js`, `scratchpad/t/bend-test.js`, `scratchpad/t/hud-test.js`.

**Schnittstellen:**
- Erzeugt: Knopf `#b-save` (Text „Speichern“) in `.bhead .row`; `<dialog id="savedlg">` mit allen bisherigen Feldern und Ids (`ed-info`, `f-title`, `f-kind`, `f-cat`, `f-level`, `f-players`, `f-min`, `f-desc`, `f-points`, `f-save`, `f-copy`, `f-new`); darin `<details id="save-more">` „Weitere Angaben“ um Ab/Spieler:innen/Minuten, Beschreibung, Coaching-Punkte; Knopf `#save-x` (Schließen).
- Erzeugt: `openSave():void`, `closeSave(back:boolean):void` in `src/a3.js`; `saveItem(copy):boolean` (true nach erfolgreichem Speichern).
- `HSECS.tafel` wird `[['legend','Legende'],['aufstellung','Aufstellung']]`; Voreinstellung Minimal schließt `['legend','aufstellung']`.

- [ ] **Schritt 1:** Ausgangsstand sichern (`src` nach `src-base`) und Vorher-Bilder: Tafel 1400×900 und 390×844, je hell, nach `screenshots/hud2/vorher-*.png`.
- [ ] **Schritt 2: Test schreiben** `async function saveDlg(br)` (1366×860, `localStorage` leer):
  - `#side-tafel [data-sec=speichern]` hat 0 Treffer; `#side-tafel>[data-sec]` in Reihenfolge `legend,aufstellung`.
  - `#b-save` sichtbar in `.bhead`; Klick → `#savedlg` hat `open`, Fokus auf `#f-title`; `#save-more` zu, `#f-desc` darin.
  - Esc → Fenster zu, Fokus auf `#b-save`.
  - Strg+S (Control+s) auf der Tafel → Fenster offen; Esc.
  - Leerer Titel, `#f-save` → Fenster bleibt offen, Fokus `#f-title`.
  - Titel „HUD-Test“, `#f-save` → Fenster zu; in `#bibliothek` gibt es eine Karte „HUD-Test“.
  - Alte Einstellung: `courtplan.hud` mit `side.tafel.order=['speichern','legend','aufstellung']` (sonst `hudDefault`-Form, `v:1`) setzen, neu laden → keine Seitenfehler, Abschnitte `legend,aufstellung`.
  - Entwurf: `courtplan.board` mit `meta.title='Mein Entwurf'` setzen, neu laden, `#b-save` → `#f-title` hat „Mein Entwurf“ (Prüfpunkt 1).
  - `#video`: Strg+S → `#savedlg` nicht offen (Prüfpunkt 4).
  - 390×844: `#b-save` → Fenster-Unterkante = 844 (±1), Breite ≤ 390.
- [ ] **Schritt 3:** `./build.sh && node tests/hud-ueberarbeitung-test.js` → FAIL bei `#b-save`.
- [ ] **Schritt 4:** Umsetzen. Das Eingabe-Ereignis für `FMAP`-Felder hört auf `#savedlg` (statt nur `.side`). `#f-save`/`#f-copy` schließen das Fenster nur, wenn `saveItem` true liefert. `#f-new` schließt erst, dann `newBoard()`. Handy: Fenster als Blatt von unten (max. 86 dvh).
- [ ] **Schritt 5:** Alte Tests nachziehen: Wo `#f-new`, `#f-title` usw. benutzt werden, vorher `#b-save` klicken; in `hud-test.js` den Abschnitt `speichern` durch `aufstellung` ersetzen.
- [ ] **Schritt 6:** `./build.sh && node tests/hud-ueberarbeitung-test.js && node tests/actions-test.js`, dazu im Scratchpad `python3 mkt.py` und `ui-test`, `bend-test`, `hud-test` → alle PASSED.

### Aufgabe 2: Werkzeugsymbole aus den echten Linien, Name beim Zeigen

**Dateien:** Ändern `src/a1.js`, `src/a7.js`, `src/body.html`, `src/head.html`; Test ergänzen.

**Schnittstellen:**
- Erzeugt: `const LEX` (die Beispielpunkte, heute lokal `ex` in `legendHTML`) und `toolIcon(id:string,size:number):string` in `src/a1.js`. Für die acht Linienarten aus `LK` ein `<svg class="ti" viewBox="0 0 34 14">` mit `lineMarkup` in Knopffarbe (`currentColor`), sonst `ic(id,size)`. `legendHTML` nutzt `LEX`.
- Erzeugt: `<div id="tip" role="tooltip" hidden>`; `tipShow(btn:HTMLElement):void`, `tipHide():void` in `src/a7.js`. Text „Name · Taste“ (z. B. „Laufweg · L“). Zeigen nach 300 ms Mauszeiger, nach 500 ms Drücken bei Touch; weg bei Verlassen, Loslassen, Scrollen, Klick.
- `hudBar` und `tmOpen` nutzen `toolIcon`; das `title`-Attribut der Werkzeugknöpfe entfällt (kein doppelter Tooltip), `aria-keyshortcuts` bleibt.

- [ ] **Schritt 1: Test** `async function toolIcons(br)`:
  - Die acht Knöpfe `#tools [data-tool=move|dribble|pass|screen|handoff|shot|slide|free]` haben je ein `svg.ti`; ihre `innerHTML` sind paarweise verschieden.
  - Maus über `[data-tool=move]`, 400 ms → `#tip` sichtbar, Text enthält „Laufweg“ und „L“; Maus weg → `#tip` versteckt.
  - Touch: `pointerdown` mit `pointerType:'touch'` auf `[data-tool=pass]`, 600 ms → `#tip` zeigt „Pass“; `pointerup` → `#tip` versteckt (Prüfpunkt 5).
  - Legende (`#legbody`) zeigt weiter 8 Linien.
- [ ] **Schritt 2:** Test laufen lassen → FAIL bei `svg.ti`.
- [ ] **Schritt 3:** Umsetzen. Größe: Liniensymbol mindestens 28 px breit bei Werkzeuggröße 48.
- [ ] **Schritt 4:** Neuer Test, `actions-test`, `ui-test`, `hud-test`, `dark` → PASSED.

### Aufgabe 3: Hinweis nur beim Wechsel, Schrittleiste schlanker

**Dateien:** Ändern `src/a3.js`, `src/v3.js` (nur falls `#vhint` dort gesetzt wird), `src/body.html`, `src/head.html`; Test ergänzen; ggf. `hud-test.js` nachziehen.

**Schnittstellen:**
- Erzeugt: `const HINT_MS=4000`; `hintFlash(el:HTMLElement,html:string):void` in `src/a3.js`. `setTool` ruft sie nur, wenn sich das Werkzeug wirklich ändert, `HUD.board.hint` an ist und kein Fokus-Modus läuft.
- `#hint`/`#vhint` werden ein Overlay am oberen Rand des Feldes: keine eigene Zeile in `.bhead`, längere Texte dürfen zwei Zeilen haben. Zeiger darüber hält den Hinweis offen.
- `#f-del` wird `btn icon ghost` mit Mülleimer, `aria-label="Schritt löschen"`, Name über `#tip` (Aufgabe 2).

- [ ] **Schritt 1: Test** `async function hint(br)`:
  - Nach dem Laden ist `#hint` nicht sichtbar.
  - Lage von `#board` (y) merken; Taste `p` → `#hint` sichtbar, Text beginnt mit „Pass:“; `#board`-y unverändert.
  - Nach 4500 ms → `#hint` nicht sichtbar.
  - Fokus-Modus (Umschalt+F), Taste `l` → `#hint` nicht sichtbar (Prüfpunkt 3); Esc.
  - `courtplan.hud` mit `board.hint:false` → nach Taste `p` kein Hinweis.
  - `#f-del`: Text leer, `aria-label` „Schritt löschen“, Breite ≤ 48; Klick löscht einen Schritt, Rückgängig-Hinweis erscheint.
- [ ] **Schritt 2:** Test → FAIL (Hinweis nach dem Laden sichtbar).
- [ ] **Schritt 3:** Umsetzen, auch für `#vhint` mit `VHINT`.
- [ ] **Schritt 4:** Neuer Test, `ui-test`, `hud-test`, `vid-flow`, `vid-test` → PASSED.

### Aufgabe 4: Handy – Werkzeugleiste ohne Abschneiden, Zeichnen ohne Scrollen

**Dateien:** Ändern `src/a7.js` (`hudBar`, `hudFit`), `src/head.html`; Test ergänzen; `scratchpad/t/vid-phone.js` ergänzen.

**Schnittstellen:**
- Bis 720 px Breite zeigt die feste Leiste unten nur so viele Werkzeuge, wie in eine Zeile passen. Der Rest kommt, in Reihenfolge, in „⋯ Weitere“ (`tmOpen`). Die HUD-Einstellung „ausgeblendet“ bleibt davon getrennt: Das Überlaufen ändert `HUD` nicht.
- Schrittleiste bis 720 px: Vorschaubilder und Steuerung so schmal, dass Feld, Schrittleiste und Werkzeugleiste in 390×844 ohne Scrollen sichtbar sind. Die Maße wählt die Umsetzung.

- [ ] **Schritt 1: Test** `async function phone(br)` (390×844, Touch):
  - `#tools`: `scrollWidth ≤ clientWidth + 1`; `#tools .more` vorhanden; das Menü listet `free`.
  - Ohne Scrollen: `#board` ganz im Bild, `#f-play` ganz sichtbar und oberhalb der Oberkante von `#tools`.
  - Breite 1366: alle 14 Werkzeuge in der Leiste, kein `.more`.
  - `HUD` unverändert: `courtplan.hud` nach dem Laden hat `tools.tafel.hidden` leer.
- [ ] **Schritt 2:** Test → FAIL (`scrollWidth`).
- [ ] **Schritt 3:** Umsetzen.
- [ ] **Schritt 4:** In `vid-phone.js` nach dem Laden des Videos dieselbe Breitenprüfung für `#vtools`.
- [ ] **Schritt 5:** Neuer Test, `vid-phone`, `vid-erk-phone`, `hud-test`, `actions-test` (Handy 390) → PASSED.

### Aufgabe 5: „Ansicht anpassen“ kürzer

**Dateien:** Ändern `src/a7.js` (`hudPanel`), `src/head.html`; Test ergänzen; `hud-test.js` nachziehen.

**Schnittstellen:**
- Oben bleiben: Voreinstellung; Farbschema, Akzentfarbe, Dichte, Schriftgröße; Lage der Werkzeugleiste; Lage der Seitenleiste.
- Alles Übrige in `<details id="hud-more"><summary>Weitere Einstellungen</summary>`. Der Zustand offen/zu wird in einer Variablen gehalten und beim Neuzeichnen übernommen (nicht in `HUD`).
- `#hud-h` bekommt beim Öffnen weiter den Fokus, aber ohne sichtbaren Rahmen.

- [ ] **Schritt 1: Test** `async function panel(br)`:
  - Strg+, → `#hud` offen, aktives Element `#hud-h`, dessen `outlineStyle` ist `none`.
  - `#hud-more` zu; `[data-k=density]` außerhalb sichtbar; `[data-k=contrast]` in `#hud-more`.
  - `#hud-more` öffnen, Kontrast umschalten → `#hud-more` weiter offen (Prüfpunkt 2), `html` hat das Kontrast-Merkmal.
  - Voreinstellung „Minimal“ wählen → Zustand „Aktiv: Minimal“.
- [ ] **Schritt 2:** Test → FAIL (`#hud-more` fehlt).
- [ ] **Schritt 3:** Umsetzen.
- [ ] **Schritt 4:** `hud-test.js`: vor Klicks auf Schalter in „Weitere Einstellungen“ `#hud-more` öffnen.
- [ ] **Schritt 5:** Neuer Test, `hud-test`, `dark` → PASSED.

### Aufgabe 6: Gesamtprüfung, Bericht, App aktualisieren

**Dateien:** Neu `AENDERUNGEN-HUD.md`, `screenshots/hud2/nachher-*.png`; Ändern `PLAN.md`.

- [ ] **Schritt 1:** Alle Tests nacheinander: `tests/hud-ueberarbeitung-test.js`, `tests/actions-test.js` und die 19 im Scratchpad (`engine-test`, `ui-test`, `bend-test`, `screen-test`, `dark`, `ball-test`, `hud-test`, `vid-math`, `vid-test`, `vid-flow`, `vid-phone`, `vid-full`, `vid-export`, `vid-track`, `vid-manual`, `vid-timing`, `vid-pal`, `vid-scenes`, `vid-erk-phone`) → alle Exit 0, kein FAIL; `node --check` auf das Skript in `index.html`.
- [ ] **Schritt 2:** Nachher-Bilder wie die Vorher-Bilder, dazu: Speichern-Fenster (Desktop, Handy), Hinweis, Tooltip, Panel, je hell und dunkel für die Tafel. Mit dem Auge prüfen.
- [ ] **Schritt 3:** `AENDERUNGEN-HUD.md` (was neu ist, Vorher/Nachher, Tests, Grenzen); `PLAN.md` Phase 12.
- [ ] **Schritt 4:** Artefakt `1d130c10-0318-4940-abfc-2a7bc26adf95` mit `index.html` aktualisieren. Vorher `get_artifact` (erwartet `1797495212-018a`) und Live-Datei mit dem Stand vor Aufgabe 1 vergleichen.
