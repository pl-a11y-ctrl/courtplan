# Eigenständige App (PC, Tablet, Handy) – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Courtplan läuft zusätzlich als installierbare, offline-fähige Web-App auf PC, Tablet und Handy, mit Datei-Austausch und fehlerfreier Anzeige auf jeder Größe; die Claude-Version bleibt wie sie ist.

**Architecture:** Ein Quellcode, zwei Ausgaben: `build.sh` baut `index.html` (Claude, `APP_MODE='claude'`) und `dist/` (App, `APP_MODE='app'`, lokale Schriften, Manifest, Service Worker, Symbole). Die Anordnung hängt an einem Attribut `data-lay` an `<html>`, das eine Funktion aus Breite und Höhe setzt. Daten liegen in IndexedDB mit `localStorage` als Rückfall; Export/Import als `.courtplan.json`.

**Tech Stack:** Plain HTML/CSS/JS ohne Framework (wie bisher), Playwright (Chromium) für Tests, `@fontsource/barlow` und `@fontsource/barlow-condensed` (npm) für die Schriften, GitHub Pages.

**Spec:** `PROMPT-APP.md` (von der Person freigegeben: „Prompt umsetzen“).

## Global Constraints

- Claude-Ausgabe `index.html` bleibt **eine** Datei; Verhalten in Claude unverändert; alle 22 bisherigen Prüfprogramme bleiben grün (`tests/hud-ueberarbeitung-test.js`, `tests/symbole-test.js`, `tests/actions-test.js` und die 19 im Scratchpad-Ordner `t/`, gebaut mit `mkt.py`/`mkt-hud.py`).
- Ein Schalter `APP_MODE` (`'app'|'claude'`), gesetzt von `build.sh`; kein zweiter Code-Zweig.
- `dist/` enthält nur App-Dateien (HTML, Manifest, `sw.js`, `icons/`, `fonts/` mit Lizenz). Nie Tests, Bilder, Videos, Scratchpad-Material.
- Oberfläche Deutsch, Du-Form, Doppelpunkt-Gendern. Bestehende IDs, Klassen, `data-`-Attribute bleiben.
- Anordnung nur nach Breite, Höhe, Zeigerart; kein User-Agent für das Layout (für die iOS-Installationsanleitung erlaubt).
- Touch-Bedienelemente ≥ 44 × 44 px bei `pointer:coarse`.
- Ränder: CSS-Variablen `--safe-t|r|b|l` = `env(safe-area-inset-*, 0px)`; Testwerte Notch: oben 47, unten 34, quer links/rechts 47.
- Lagen (erste passende gilt): `phone-l` Höhe ≤ 500 · `phone` Breite ≤ 720 · `tab` 721–1179 · `pc` ≥ 1180.
- Exportdatei: `{app:'courtplan',format:1,exported:<ISO>,items,plans,videos}`, Name `courtplan-JJJJ-MM-TT.courtplan.json` bzw. `<Titel>.courtplan.json`; Import höchstens 20 MB; Beispiele (`sample`) nie im Export.
- Kein Git im Projekt bis Aufgabe 7; Ledger statt Commits (wie in den vorigen Plänen).

## Review Focus

1. Importdatei mit `format` > 1 oder mit Beispiel-Einträgen (`sample:true`, z. B. aus einer alten Claude-Version) → klare Meldung bzw. Beispiele still verworfen, nichts überschrieben. Test in Aufgabe 5.
2. Import ersetzt einen Eintrag, der gerade auf der Tafel offen ist (`B.editId`) → Entwurf auf der Tafel bleibt, kein Fehler. Test in Aufgabe 5.
3. Kein IndexedDB (privater Modus) → alles läuft wie heute über `localStorage`, keine Seitenfehler. Test in Aufgabe 4.
4. Drehen mit offenem Speichern-Blatt bzw. offenem Seitenleisten-Blatt → bleibt bedienbar, Titel-Eingabe sichtbar. Test in Aufgabe 3.
5. Neue App-Version, während ein Entwurf ungespeichert ist → „Neu laden“ verliert ihn nicht. Test in Aufgabe 6.

---

### Aufgabe 1: Geräte-Prüfung und Vorher-Bilder

**Dateien:** Neu `tests/geraete-test.js`; Bilder `screenshots/app/vorher-*.png`.

**Schnittstellen:**
- Erzeugt: `node tests/geraete-test.js [--file PATH] [--quick] [--shots DIR] [--only NAME]`. Standard-`--file` ist `dist/index.html`, wenn vorhanden, sonst `index.html`. Ende `ALL DEVICE CHECKS PASSED` oder Exit 1 mit Zeilen `FAIL <gerät> <lage> <thema> <ansicht>: <prüfung> (<details>)`.
- Erzeugt: Liste `DEVICES` (Name, Breite, Höhe, `touch`, `notch`) genau nach Spec 6; `--quick` = iPhone SE, iPhone 15, iPad mini, iPad Air, 1366×768, 1920×1080. Browser-Zoom 200 % am PC läuft als zusätzliches Gerät „PC-Zoom-200“ mit Viewport 960×540 (1920×1080 bei 200 %).

- [ ] **Schritt 1:** Test schreiben. Je Gerät × hochkant/quer (PC nur quer) × hell/dunkel × Voreinstellung (`Standard` für alle; `Spielfeldrand` für Handy und Tablet): eigener Browser-Kontext mit `viewport`, `hasTouch`, `isMobile` (Touch-Geräte), `colorScheme`; `localStorage` leer bzw. HUD per Preset-Knopf. Notch-Geräte: `--safe-t:47px;--safe-b:34px` (quer `--safe-l/r:47px`, `--safe-t:0`) an `<html>` setzen **und** die Prüfzonen entsprechend abziehen.
- [ ] **Schritt 2:** Ansichten je Kombination: Tafel leer; Tafel mit ausgewählter Linie; Speichern-Fenster offen; Menü „Weitere“ (wenn da); „Ansicht anpassen“ offen; Bibliothek; Training; Video mit `tests/video/`-Testvideo, falls ohne Netz erzeugbar (sonst ein im Test erzeugtes `MediaRecorder`-Video wie `t/vid-*.js`).
- [ ] **Schritt 3:** Prüfungen (Spec 6, 1–6): kein waagrechtes Scrollen; jedes sichtbare Bedienelement (`button, input, select, textarea, [role=button], [tabindex]:not([tabindex="-1"])`, sichtbar, nicht `disabled` im versteckten Bereich) liegt ganz im Bild minus Ränder, `elementFromPoint(Mitte)` trifft es oder ein Kind, bei `touch` ≥ 44×44 (Toleranz 0,5 px); Tafel/Video ganz sichtbar, auf Handy und Tablet Feld + Werkzeugleiste + `#f-play` ohne Scrollen; Text läuft nicht über (`scrollWidth > clientWidth + 1` bei Elementen mit eigenem Text, ausgenommen `overflow:auto|scroll`); keine `pageerror`. Drehtest: hochkant → quer → hochkant mit gewähltem Werkzeug `pass` und Schritt 2 → Zustand gleich, Prüfungen gelten.
- [ ] **Schritt 4:** `./build.sh && node tests/geraete-test.js --file index.html > $W/geraete-vorher.log` laufen lassen.
  Expected: FAIL (heute u. a. Notch-Zonen, Handy quer, Tablet). Fehlerliste zusammengefasst (Anzahl je Prüfung und Lage) im Ledger festhalten.
- [ ] **Schritt 5:** `--shots screenshots/app` mit Präfix `vorher-` für iPhone 15 hochkant/quer, iPad Air hochkant/quer, 1366×768 (hell).
- [ ] **Schritt 6:** Ledger: `Task 1: complete …` mit Fehlerzahl als Ausgangslage.

### Aufgabe 2: Zwei Ausgaben und lokale Schriften

**Dateien:** Ändern `build.sh`, `src/head.html`, `src/a1.js`; neu `src/app/` (Vorlagen für App-Kopfteile), `dist/fonts/` (aus npm); Test `tests/app-build-test.js` (neu).

**Schnittstellen:**
- Erzeugt: global `APP_MODE` (`'app'|'claude'`), erste Zeile im Skript-Block.
- Erzeugt: `build.sh` schreibt `index.html` (wie heute + `const APP_MODE='claude'`) und `dist/index.html` (`APP_MODE='app'`, ohne Google-Fonts-`<link>`, mit `<link rel="stylesheet" href="fonts/fonts.css">`, ohne `<claude-*>`-Elemente).
- Erzeugt: `dist/fonts/fonts.css` + `woff2` (Barlow 400/500/600/700, Barlow Condensed 600/700; `latin`, `latin-ext`) + `OFL.txt`.

- [ ] **Schritt 1:** Test schreiben `tests/app-build-test.js`: `dist/index.html` existiert; enthält `APP_MODE='app'`, kein `fonts.googleapis`, kein `<claude-`; `index.html` enthält `APP_MODE='claude'` und sonst denselben Skript-Inhalt (Skripte beider Dateien gleich bis auf die `APP_MODE`-Zeile); `dist/` enthält nur erlaubte Dateien (Whitelist der Endungen/Ordner); in Playwright mit **gesperrtem Netz** (`context.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.abort())`) lädt `dist/index.html`, `document.fonts.check('600 16px "Barlow Condensed"')` und `'400 16px Barlow'` sind `true`, keine Seitenfehler.
- [ ] **Schritt 2:** Ausführen. Expected: FAIL („dist/index.html fehlt“).
- [ ] **Schritt 3:** Schriften: `npm pack @fontsource/barlow @fontsource/barlow-condensed` im Scratchpad, nötige `woff2` und Lizenz nach `src/app/fonts/` kopieren; `fonts.css` mit `@font-face` (`font-display:swap`, `unicode-range` aus dem Paket). `build.sh`: zweiter Lauf mit `sed`/Ersetzung der Marker `<!--FONTS-->` und `<!--CLAUDE-UI-->` in `head.html`/`body.html` (Marker in den Quellen setzen), kopiert `src/app/fonts` → `dist/fonts`.
- [ ] **Schritt 4:** Test grün; alle 22 Prüfprogramme gegen `index.html` grün.
- [ ] **Schritt 5:** Ledger.

### Aufgabe 3: Anordnung, Ränder, Eingabe

**Dateien:** Ändern `src/head.html`, `src/body.html`, `src/a7.js` (`hudFit`, `hudOverflow`), `src/a3.js` (Tooltips/Pen falls dort), `src/a6.js` (Zeiger auf der Tafel), `src/v3.js` (Zeiger im Video, `resize`); Test `tests/geraete-test.js` (aus Aufgabe 1), neu `tests/app-eingabe-test.js`.

**Schnittstellen:**
- Erzeugt: `layOf(w:number,h:number):'phone-l'|'phone'|'tab'|'pc'` (global, `src/a7.js`); `hudFit` setzt `document.documentElement.dataset.lay`. `hudOverflow` gilt, wenn `HUD`-Leiste unten liegt (alle Lagen) und vertikal in `phone-l`.
- Erzeugt: Knopf `#b-side` (Text „Seitenleiste“ bzw. „Auswahl“ bei Auswahl) in `.bhead` der Tafel und `#vb-side` im Video, nur sichtbar bei `data-lay=tab`; Seitenleiste bekommt `data-sheet` (`open`|leer); Funktionen `sideSheet(open:boolean, sec?:string):void`.
- Erzeugt: CSS-Variablen `--safe-t|r|b|l`; `viewport-fit=cover` im Viewport-`meta`.

- [ ] **Schritt 1:** `tests/app-eingabe-test.js` schreiben:
  - `layOf(390,844)==='phone'`, `layOf(844,390)==='phone-l'`, `layOf(820,1180)==='tab'`, `layOf(1180,820)==='pc'`, `layOf(1133,744)==='tab'`.
  - `getComputedStyle(html).overscrollBehaviorY==='none'`, Viewport-`meta` enthält `viewport-fit=cover`.
  - 820×1180 (Touch): `.side` nicht sichtbar, `#b-side` sichtbar; Tippen → Blatt offen, `#legbody` sichtbar; Linie auf der Tafel antippen → `#b-side` Text „Auswahl“; Tippen öffnet bei `#selbox`; Esc schließt; Feld bleibt bedienbar (Tippen auf die Tafel bei offenem Blatt wählt eine Figur).
  - 844×390 (Touch): `#tools` steht links (`getBoundingClientRect().left < 10`, Höhe > Breite), Feld-Höhe ≥ 300.
  - Langes Drücken: `contextmenu` auf `#board` und `#vstage` ist `defaultPrevented`; `-webkit-touch-callout:none` und `user-select:none` an Tafel, Video und Leisten.
  - Stift: `pointerdown` mit `pointerType:'pen'` lange halten auf `#tools [data-tool=pass]` → `#tip` sichtbar; Linie mit Stift zeichnen und gleichzeitig `pointerdown` Touch auf die Tafel → genau eine neue Linie.
  - Review Focus 4: 390×844 Speichern-Fenster offen, Fokus im Titel, auf 844×390 drehen → Fenster offen, `#f-title` ganz im sichtbaren Bereich (`visualViewport`); 820×1180 Seitenleisten-Blatt offen, drehen auf 1180×820 → kein Blatt mehr, Seitenleiste rechts sichtbar, keine Fehler.
- [ ] **Schritt 2:** Ausführen. Expected: FAIL (`layOf` fehlt).
- [ ] **Schritt 3:** Umsetzen: `layOf` + `data-lay`; CSS je Lage (Spec 5.1, Tabelle), bestehende `max-width:720px`/`1180px`-Regeln auf `[data-lay=…]` umstellen, wo sie Anordnung betreffen; Ränder (Spec 5.2) an Kopfzeile, Werkzeugleisten, Blättern, `#toast`, `#tip`, Fokus-Leiste, `#tmore`; `overscroll-behavior:none` an `html, body`; `hyphens:auto`; Dialoge als Blatt bei `phone|phone-l`, Höhe nach `visualViewport`; Stift (`pointerType==='pen'`: Namensschild wie Touch, zweiter Touch-Kontakt während Stift aktiv wird auf `#board`/`#vstage` ignoriert); bei Lage- oder Ausrichtungswechsel `tmClose()`, `tipHide()`, Blatt zu wenn nicht mehr `tab`.
- [ ] **Schritt 4:** `node tests/app-eingabe-test.js` grün; `node tests/geraete-test.js --file index.html` grün (voll); alle 22 bisherigen Prüfprogramme grün (eine bewusste Änderung einer alten Erwartung braucht eine Ruling-Zeile).
- [ ] **Schritt 5:** Ledger.

### Aufgabe 4: Speicher auf dem Gerät

**Dateien:** Ändern `src/a1.js` (`ls.set` gibt `boolean` zurück), `src/a3.js` (Speicher, Status); Test neu `tests/app-daten-test.js`.

**Schnittstellen:**
- Erzeugt (in `src/a3.js`): `idb` mit `open():Promise<boolean>`, `all():Promise<{items,plans,videos}|null>`, `put(col,obj):Promise<boolean>`, `del(col,id):Promise<boolean>`, `replace(data):Promise<boolean>`, `meta(k[,v])`; Datenbank `courtplan` Version 1, Speicher `items`, `plans`, `videos` (Schlüssel `id`), `meta`.
- Erzeugt: `saveLocal()` schreibt nach IndexedDB, wenn offen, sonst `localStorage`; gibt bei Fehler eine Meldung (`toast('Speichern auf diesem Gerät fehlgeschlagen – bitte exportieren')`).
- Erzeugt: Status `device` mit Text „Auf diesem Gerät gespeichert“ (in `STXT`); in `APP_MODE==='app'` sofort, ohne „Verbinde…“.

- [ ] **Schritt 1:** Test schreiben (gegen `dist/index.html` über `file:`):
  - Umzug: `courtplan.data.v1` mit 3 Einträgen, 1 Plan, 1 Video setzen, laden → Bibliothek zeigt 3 eigene; IndexedDB `items` hat 3; `meta.migrated===true`; `courtplan.data.v1` noch da.
  - Groß: 60 Einträge à ~100 KB (über 5 MB) anlegen über die Oberfläche bzw. `put` → neu laden → alle 60 da.
  - Voll: `IDBObjectStore.prototype.put` so ersetzen, dass es `QuotaExceededError` wirft → Speichern auf der Tafel → `#toast` enthält „fehlgeschlagen“.
  - Review Focus 3: `delete window.indexedDB` per `addInitScript` → Speichern und Neuladen gehen über `localStorage`, keine Seitenfehler.
  - App-Status: `#status` Text „Auf diesem Gerät gespeichert“ nach < 500 ms; im Claude-Build ohne `window.claude` weiter „Nur in diesem Browser gespeichert“ (unverändert).
  - `navigator.storage.persist` wird nach dem ersten Speichern aufgerufen (Spion per `addInitScript`).
- [ ] **Schritt 2:** Ausführen. Expected: FAIL.
- [ ] **Schritt 3:** Umsetzen. Start: `S` wie heute aus `localStorage` (schnelles erstes Bild), dann `idb.open()`; mit `meta.migrated` → `S` aus IndexedDB, `refresh('items'|'plans'|'videos')`; ohne → `replace(S)`, prüfen (Anzahl und Ids), `meta('migrated',true)`. `commitDoc` ruft `idb.put/del` für das eine Dokument statt alles zu schreiben. In Claude bleibt der Konto-Weg darüber unverändert.
- [ ] **Schritt 4:** Test grün; 22 alte Prüfprogramme grün.
- [ ] **Schritt 5:** Ledger.

### Aufgabe 5: Export, Import, Herunterladen ohne Claude

**Dateien:** Ändern `src/body.html` (Knöpfe, Fenster `#iodlg`), `src/a3.js` (Export/Import), `src/a4.js` (Bibliothek, „Als Datei teilen“ im Eintrag), `src/a5.js` (Plan), `src/v3.js` (`vDlInit`, `vExpUI`, Video-Liste), `src/head.html`; Test `tests/app-daten-test.js` erweitern.

**Schnittstellen:**
- Erzeugt: `expData(sel?:{items?:string[],plans?:string[],videos?:string[]}):object` (Format aus Global Constraints; ein Plan nimmt seine Übungen mit), `expSave(obj, name):Promise<void>` (Teilen-Menü, sonst Download, in Claude über `claude.use('downloads')`), `impParse(text):{ok:boolean,msg?:string,data?:object,skipped:number}`, `impPlan(data):{neu,gleich,neuer,aelter}`, `impApply(data, mode:'merge'|'copy'):void` (mit Rückgängig).
- Erzeugt: Knöpfe `#lib-exp` („Exportieren“), `#lib-imp` („Importieren“) in `.lhead`; Klick auf `#status` öffnet `#iodlg` (Speicherbelegung, letzter Export, beide Knöpfe); `#m-share` („Als Datei teilen“) im Eintrags-Fenster, `#p-share` im Plan, Teilen in der Video-Liste.
- Erzeugt: `VS.dl` ohne Claude = `{save({filename,data})}` mit `expSave`-Weg; `vExpUI` zeigt die Knöpfe; Hinweis auf claude.ai nur im Claude-Build ohne Downloads.
- Ändert: Meldung „Speichern … fehlgeschlagen“ bekommt Knopf „Exportieren“.

- [ ] **Schritt 1:** Tests ergänzen: Export (Download abfangen, JSON prüfen, keine `sample`, Dateiname); Rundreise (Export → `localStorage.clear()` + IndexedDB löschen → Import → gleiche Ids und Titel); Vorschau zählt „neu / schon da / neuer“; Standard-Übernehmen: Neuere gewinnt; „Rückgängig“ stellt alles wieder her; kaputte Datei, falsches `app`, `format:2` → Meldung, nichts geändert (Review Focus 1); Beispiel-Einträge in der Datei werden verworfen; Eintrag auf der Tafel offen und per Import ersetzt → Tafel-Entwurf unverändert, keine Fehler (Review Focus 2); Datei > 20 MB → Meldung; Datei auf `#lib-grid` ziehen (`DataTransfer` mit Datei) → Import-Vorschau erscheint; Standbild im Video der App → Download kommt an; Teilen-Menü: mit gestubbtem `navigator.share`/`canShare` wird `share` mit einer Datei aufgerufen.
- [ ] **Schritt 2:** Ausführen. Expected: FAIL.
- [ ] **Schritt 3:** Umsetzen; Import prüft jede Liste mit den vorhandenen Prüfungen (`normKind`, `normDiagram`/`validBoard`, Plan- und Video-Prüfung wie beim Laden aus dem Konto); Video-Einträge ohne Datei, wie heute.
- [ ] **Schritt 4:** Test grün; Geräte-Prüfung (`--quick`) grün mit offenem `#iodlg` als zusätzlicher Ansicht; 22 alte grün.
- [ ] **Schritt 5:** Ledger.

### Aufgabe 6: App-Hülle (Manifest, Symbole, Service Worker, Installieren, Updates, Zurück-Taste)

**Dateien:** Neu `src/app/manifest.webmanifest`, `src/app/sw.js`, `src/app/icons.js` (erzeugt PNGs aus dem Logo per Playwright), `src/app/head-app.html`; ändern `build.sh`, `src/a6.js` (Registrierung, Update-Meldung, Installieren-Eintrag), `src/a7.js` (Eintrag im Einstellungsmenü), `src/body.html`; Test neu `tests/app-pwa-test.js` (über `http://localhost`, kleiner Node-Server im Test).

**Schnittstellen:**
- Erzeugt: `dist/manifest.webmanifest`, `dist/sw.js` (Cache-Name `courtplan-<BUILD_ID>`, `BUILD_ID` = kurzer Hash der Dateien), `dist/icons/{icon-192,icon-512,maskable-512,apple-touch-180}.png`, `dist/favicon.png`.
- Erzeugt: `swInit()` (nur `APP_MODE==='app'`, `https:` oder `localhost`, nicht im `iframe`); Meldung „Neue Version bereit“ mit Knopf „Neu laden“ (speichert vorher den Entwurf); Eintrag „App installieren“ (`beforeinstallprompt`, iOS-Anleitung, versteckt bei `display-mode: standalone`).
- Erzeugt: Zurück-Taste: Öffnen eines Blatts/Fensters/Menüs legt einen `history`-Eintrag an (`#…` bleibt gleich, `state.layer`); `popstate` schließt zuerst die oberste Ebene.

- [ ] **Schritt 1:** Test schreiben: `Page.getInstallabilityErrors` leer (CDP); Manifest-Felder laut Spec; Symbole in allen Größen vorhanden und richtig groß; offline: laden, Service Worker bereit, `setOffline(true)`, neu laden → Tafel, Bibliothek, Training gehen, Schriften geladen; Update (Review Focus 5): Entwurf ändern, `dist` mit neuer `BUILD_ID` neu ausliefern, `registration.update()` → Meldung „Neue Version bereit“ → „Neu laden“ → Entwurf noch da; „App installieren“ sichtbar ohne `display-mode: standalone` und mit gefeuertem `beforeinstallprompt`; Zurück: Speichern-Fenster offen → `page.goBack()` → Fenster zu, Bereich gleich; im Claude-Build kein `navigator.serviceWorker.register`-Aufruf.
- [ ] **Schritt 2:** Ausführen. Expected: FAIL.
- [ ] **Schritt 3:** Umsetzen (Spec 2).
- [ ] **Schritt 4:** Test grün; `node tests/geraete-test.js` (voll, gegen `dist/` über `http://localhost`) grün; 22 alte grün.
- [ ] **Schritt 5:** Ledger.

### Aufgabe 7: Gesamtprüfung, Bericht, Veröffentlichen

**Dateien:** Neu `AENDERUNGEN-APP.md`, `INSTALLIEREN.md` (Anleitung je Gerät + Abhakliste für echte Geräte), `.github/workflows/pages.yml`, `.gitignore`; ändern `PLAN.md`; Bilder `screenshots/app/nachher-*.png`.

- [ ] **Schritt 1:** Alle Prüfungen: 22 alte, `app-build`, `app-eingabe`, `app-daten`, `app-pwa`, Geräte-Prüfung voll gegen `dist/` und `--quick` gegen `index.html`. Expected: alle grün.
- [ ] **Schritt 2:** Nachher-Bilder (gleiche Auswahl wie vorher, dazu dunkel, Tablet-Blatt, Handy quer, Export-Fenster), selbst ansehen.
- [ ] **Schritt 3:** Bericht, Anleitung, `PLAN.md` Phase 13.
- [ ] **Schritt 4:** Claude-Artefakt `1d130c10-0318-4940-abfc-2a7bc26adf95` mit `index.html` aktualisieren (vorher Live-Version prüfen).
- [ ] **Schritt 5 (Stopp: nach außen):** GitHub-Repository über `offer_new_repository` anbieten; die Person legt es an. Danach mit ihrem Okay: `git init`, `.gitignore` (u. a. `screenshots/`, `tests/real/`, Scratchpad-Pfade), Workflow für Pages aus `dist/`, Push. Adresse prüfen (Seite lädt, Manifest erreichbar). Ohne Repository endet die Aufgabe mit fertiger `dist/` und Anleitung.
