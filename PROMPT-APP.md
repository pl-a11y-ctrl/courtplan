# Prompt: Courtplan als eigenständige App für PC, Tablet und Handy

> Diesen Prompt kannst du 1:1 an eine KI (oder ein Entwicklerteam) geben. Er bezieht sich auf den Code im Ordner `courtplan/`.

---

**Rolle:** Du bist Frontend-Entwickler:in mit Erfahrung in installierbaren Web-Apps (Startbildschirm, offline) und in Layouts für Touch-Geräte. Du arbeitest gründlich und prüfst jede Bildschirmgröße, bevor du etwas fertig nennst.

**Ziel:**
1. Courtplan läuft als **eigenständige App** auf PC (Windows, macOS), Tablet (iPad, Android) und Handy (iPhone, Android):
   - einmal über den Browser installieren;
   - danach ein eigenes Symbol auf dem Startbildschirm, dem Desktop oder im Startmenü;
   - Start im eigenen Fenster ohne Browserleisten;
   - läuft **vollständig offline**.
2. Spielzüge, Trainingspläne und Video-Zeichnungen wandern **per Datei** zwischen Geräten. Es gibt kein Konto und keinen Server.
3. Die Anzeige ist auf jedem Gerät und in jeder Ausrichtung **fehlerfrei**:
   - nichts ist abgeschnitten, überdeckt oder verrutscht;
   - nichts liegt unter Kamera-Aussparung oder Home-Leiste;
   - alles lässt sich mit Finger, Stift, Maus und Tastatur bedienen.

**Was gleich bleibt:**
- Die **Funktionen der App bleiben unverändert.** Neu sind nur Installieren, Export/Import und das Herunterladen ohne Claude.
- Die Gestaltung (Farben, Schriften, Bausteine, HUD-Einstellungen) bleibt. Angepasst wird nur die Anordnung, wo sie auf einem Gerät nicht passt.
- **In Claude läuft Courtplan weiter wie heute**, mit Speicher im Claude-Konto.

**Sprache der Oberfläche:** Deutsch, Du-Form, sachlich. Personen geschlechtergerecht mit Doppelpunkt („Angreifer:in“), wie bisher.

## 1. Ist-Zustand (bitte zuerst lesen)

**Aufbau**
- Der Code liegt in `src/`. `./build.sh` baut daraus **eine** Datei `index.html` (rund 500 KB):
  - zuerst `head.html` und `body.html`;
  - dann `a1 a2 a9 a3 a4 a5 v1 v2 v3 v4 v5 a8 a7 a6`, alle in einem `<script>{ … }</script>`.
- Funktionen sind global, `const`-Werte (zum Beispiel `HUD`, `SAMPLES`) nicht.
- Bereiche: `#tafel`, `#bibliothek`, `#training`, `#video`, umgeschaltet über die Adresse (`hashchange`).

**Wo die App heute Claude braucht**
- **Konto-Speicher:** `connect()` in `src/a3.js`
  - wartet bis zu 3 Sekunden auf `window.claude.use` und holt sich dann `db` und `user`;
  - Sammlungen `items`, `plans`, `videos` und `prefs` (HUD) unter `data/users/<id>/lists/`;
  - ohne Claude setzt die App den Status `local`.
- **Geräte-Speicher:**
  - Die ganze Bibliothek `S` liegt als **ein** JSON in `localStorage` unter `courtplan.data.v1` (`saveLocal`).
  - Dazu kommen `courtplan.board` (Entwurf), `courtplan.hud` (Ansicht) und `courtplan.curPlan`.
  - **`ls.set` verschluckt Fehler.** Ist der Speicher voll (je nach Browser etwa 5 MB), geht das Speichern still verloren.
- **Statusanzeige** `#status`, Texte in `STXT`:
  - `local` heißt „Nur in diesem Browser gespeichert“;
  - vorher steht bis zu 3 Sekunden „Verbinde…“.
- **Herunterladen:**
  - `vDlInit()` in `src/v3.js` holt `claude.use('downloads')`.
  - `vPng()` und der Video-Export speichern mit `VS.dl.save({filename,data})`.
  - Ohne Claude sind `#vx-png` und `#vx-vid` versteckt. Statt ihrer steht ein Hinweis, man solle Courtplan in claude.ai öffnen.
- **Weitere Claude-Teile:**
  - `<claude-people>`, `<claude-comment>` und `<claude-share>` in der Kopfzeile (`body.html`) bleiben ohne Claude leer.
  - `window.claude.hot` in `start()` (`src/a6.js`) ist optional.
- **Videos:** Die Videodatei wird bei jedem Öffnen neu gewählt und nie hochgeladen. Gespeichert werden nur die Zeichnungen und Angaben (Sammlung `videos`). Das bleibt so.

**Anzeige**
- **Viewport:** `<meta name="viewport" content="width=device-width,initial-scale=1">`, ohne `viewport-fit=cover`. Ränder für Notch und Home-Leiste (`safe-area-inset`) gibt es nirgends.
- **Schriften:** Barlow und Barlow Condensed kommen von Google Fonts. Offline nimmt der Browser eine breitere Ersatzschrift, und Leisten und Knöpfe verschieben sich.
- **Umbruchpunkte** in `src/head.html`:
  - `max-width:720px` (Handy): Werkzeugleiste immer unten, Überlauf ins Menü „⋯ Weitere“ (`hudOverflow` in `src/a7.js`).
  - `max-width:1180px`: Die Seitenleiste rutscht unter die Bühne.
  - `pointer:coarse`: größere Bedienelemente (`--ctl-c`).
  - Höhen mit `dvh`.
- **HUD-Einstellungen** in `src/a7.js`, Objekt `HUD`:
  - Werkzeugleiste: Lage links, rechts oder unten (auf dem Handy immer unten); Größe 40, 48 oder 56 px; Namen und Tasten zeigen.
  - Seitenleiste: rechts, links oder ausgeblendet; Breite 280, 330 oder 400 px.
  - Dichte, Schriftgröße 90 bis 130 %, Kontrast, Fokus-Modus und Voreinstellungen.
- **Eingabe:**
  - `touch-action:none` liegt auf Tafel und Video. Für Seitenzug und Ziehen-zum-Neuladen gibt es kein `overscroll-behavior`. Android kann darum in der installierten App beim Ziehen nach unten **die Seite neu laden**.
  - Stifte (`pointerType 'pen'`) werden nirgends eigens behandelt.
- **Tests:**
  - Playwright-Skripte in `tests/` (`hud-ueberarbeitung-test.js`, `symbole-test.js`, `actions-test.js`) und weitere 19 im Testordner der Entwicklung.
  - Geprüfte Größen: 1366×860, 1400×900, 390×844, 375, 360 und 320 px Breite.
  - **Nie geprüft:** Tablets, Handys quer, App-Modus ohne Browserleisten, Notch.

## 2. App-Form: installierbare Web-App

**Grundentscheidungen**
- Courtplan wird eine **Progressive Web App**: Manifest, Service Worker, Symbole.
- Keine Pakete für App Store oder Play Store, kein Electron. Eine Store-App bräuchte einen Mac, ein Apple-Entwicklerkonto und Apples Prüfung.

**Zwei Ausgaben aus demselben Quellcode.** `build.sh` erzeugt:
- `index.html` für Claude, unverändert wie heute (eine Datei, Schriften von Google Fonts);
- `dist/` für die eigenständige App:
  - `index.html`
  - `manifest.webmanifest`
  - `sw.js`
  - `icons/`
  - `fonts/` mit Lizenz
- Der Unterschied steckt in **einem** Schalter beim Bauen (zum Beispiel `const APP_MODE='app'|'claude'`). Kein zweiter Code-Zweig.
- `dist/` enthält **nur** App-Dateien. Keine Tests, Bilder, Testvideos oder Entwurfsdokumente.

**Manifest**
- `name` „Courtplan“, `short_name` „Courtplan“, `lang` `de`.
- `start_url` `./#tafel`, `scope` `./`, `display` `standalone`, `orientation` `any`.
- `theme_color` und `background_color` passend zur Kopfleiste und zum Hintergrund (Tokens aus `head.html`).
- Im HTML stehen zwei `<meta name="theme-color">` mit `media="(prefers-color-scheme: …)"`, eins für hell, eins für dunkel.

**Symbole**
- Aus dem Logo der Kopfzeile (`.brand svg`: Ball auf Petrol oder Orange):
  - 192 und 512 px;
  - 512 px „maskable“ mit Sicherheitsrand;
  - 180 px `apple-touch-icon`;
  - Favicon.
- Klar erkennbar auf hellem und dunklem Startbildschirm.

**iOS und iPadOS**
- `apple-mobile-web-app-capable`, `apple-mobile-web-app-title` „Courtplan“.
- Die Statusleiste passt in hell und dunkel zur Kopfleiste.
- Kein Inhalt liegt unter der Statusleiste (siehe 5.2).

**Service Worker (`sw.js`)**
- Speichert beim Installieren alle App-Dateien vor: HTML, Schriften, Symbole, Manifest.
- Eigene Dateien kommen zuerst aus dem Speicher. **Videodateien** (lokal gewählte `blob:`) und fremde Adressen fasst er nicht an.
- Der Cache-Name trägt die Version aus dem Build. Alte Caches löscht er beim Aktivieren.
- **Updates:**
  - Ist eine neue Version geladen, zeigt die App eine Meldung „Neue Version bereit“ mit Knopf „Neu laden“.
  - Sie lädt nie von selbst mitten in der Arbeit neu.
  - Ein offener Entwurf ist vor dem Neuladen gespeichert.
- Registrieren nur in `dist/`, nur über `https` oder `localhost` und nicht in einem `iframe`. In Claude nie.

**Installieren-Hilfe**
- Neuer Eintrag in der Kopfzeile, im Menü der Einstellungen: „App installieren“.
- **Chrome, Edge, Android:** Der Knopf nutzt `beforeinstallprompt`.
- **iPhone und iPad (Safari):** Eine kurze Anleitung mit Bild: Teilen → „Zum Home-Bildschirm“.
- Läuft die App schon installiert (`display-mode: standalone`), ist der Eintrag weg.

**Ort im Internet**
- GitHub Pages aus einem Repository, das die Person anlegt.
- Auf dem kostenlosen GitHub-Konto muss das Repository dafür **öffentlich** sein. Der Code ist dann für alle lesbar. Persönliche Daten liegen nie im Repository, nur auf den Geräten.
- Veröffentlicht wird automatisch der Inhalt von `dist/` (GitHub Action oder Zweig `gh-pages`).
- Die Adresse bekommt die Person am Ende genannt.

## 3. Daten: auf dem Gerät speichern, per Datei übertragen

**Speicher auf dem Gerät**
- **Bibliothek, Pläne, Video-Zeichnungen:** in **IndexedDB** (Datenbank `courtplan`, je ein Speicher für `items`, `plans`, `videos`) statt in einem großen `localStorage`-Eintrag.
- Kleine Geräteeinstellungen (`courtplan.hud`, `courtplan.board`, `courtplan.curPlan`) dürfen in `localStorage` bleiben.
- **Umzug:**
  - Beim ersten Start mit IndexedDB übernimmt die App einmalig den Inhalt von `courtplan.data.v1`.
  - Der alte Eintrag bleibt als Sicherung stehen, bis die Übernahme geprüft ist (gleiche Anzahl, gleiche Ids).
- Gibt es kein IndexedDB (privater Modus mancher Browser), läuft alles wie heute über `localStorage`.
- Nach dem ersten Speichern fragt die App einmal `navigator.storage.persist()` an. So löscht das Gerät die Daten nicht beim Aufräumen.
- **Fehler sind sichtbar.** Scheitert ein Speichern (Speicher voll, gesperrt), erscheint eine Meldung: „Speichern auf diesem Gerät fehlgeschlagen – bitte exportieren“, mit Knopf „Exportieren“. Nichts geht still verloren. `ls.set` meldet Fehler zurück.
- **In Claude** bleibt der Konto-Speicher führend wie heute. Der Geräte-Speicher darunter nutzt dieselbe neue Schicht.

**Statusanzeige in der App (ohne Claude)**
- Sofort „Auf diesem Gerät gespeichert“, ohne „Verbinde…“-Phase.
- Antippen öffnet ein kleines Fenster mit:
  - belegtem Speicher;
  - Datum des letzten Exports;
  - den Knöpfen „Exportieren“ und „Importieren“.

**Exportieren**
- **Orte:** Knopf in der Bibliothek, oben rechts, und im Status-Fenster.
- **Alles:** Spielzüge, Übungen und Actions der Bibliothek, Trainingspläne und Video-Zeichnungen in **einer** Datei. Die Beispiele der App gehören nicht dazu.
- **Einzeln:** Im Menü jeder Karte (Bibliothek, Training) steht „Als Datei teilen“ für genau diesen Eintrag. Ein Plan nimmt die Übungen mit, die er benutzt.
- **Datei:**
  - Name `courtplan-JJJJ-MM-TT.courtplan.json`, bei Einzelexport `<Titel>.courtplan.json`.
  - Inhalt: JSON mit Kopf `{app:'courtplan', format:1, exported:<ISO-Zeit>}` und den Listen `items`, `plans`, `videos`.
  - **Videodateien sind nie enthalten.** Nur Zeichnungen, Szenen, Feld-Einstellung, Name und Länge des Videos. Auf dem anderen Gerät wählt man die Datei wie heute neu aus.
- **Speichern der Datei:**
  - Auf Handy und Tablet über das **Teilen-Menü** (`navigator.share` mit Datei), wenn möglich. Sonst als Download.
  - In Claude über die Downloads von Claude.
- **Umzug aus Claude:** Wer heute in Claude arbeitet, exportiert dort und importiert in der App. Export und Import müssen darum auch im Claude-Build gehen.

**Importieren**
- Wege:
  - Knopf „Importieren“ (Dateiauswahl);
  - Datei auf die Bibliothek ziehen (PC);
  - in Chrome und Edge am PC Öffnen der Datei mit der App (`file_handlers` im Manifest), wenn einfach machbar.
- **Prüfen:**
  - Jede Liste läuft durch die vorhandenen Prüfungen (`validBoard`, `normKind` und so weiter).
  - Unbekannte Felder fallen weg, kaputte Einträge werden übersprungen und gezählt.
  - Höchstens 20 MB.
  - Eine falsche oder kaputte Datei ergibt eine verständliche Meldung, keinen Absturz.
- **Vorschau vor dem Übernehmen:**
  - Zum Beispiel „12 neu · 3 schon da (2 davon in der Datei neuer)“.
  - Knöpfe: „Übernehmen“ (Standard: Neue Einträge kommen dazu. Bei gleicher Id gewinnt der neuere Stand laut `updated`, sonst bleibt der vorhandene), „Alles als Kopie hinzufügen“ und „Abbrechen“.
- Nach dem Import kommt eine Meldung mit „Rückgängig“, das den Stand vorher vollständig wiederherstellt.

## 4. Bilder und Videos herunterladen ohne Claude

- `VS.dl` bekommt in der App eine eigene Umsetzung mit derselben Form `save({filename,data})`:
  - auf Handy und Tablet das Teilen-Menü mit Datei, wenn `navigator.canShare({files})` es erlaubt;
  - sonst ein Download über einen Link mit `download`.
- `vExpUI()` zeigt die Knöpfe dann überall. Der Hinweis „Öffne Courtplan in claude.ai“ erscheint in der App nie.
- In Claude bleibt alles wie heute.

## 5. Anzeige auf allen Geräten (Kern des Auftrags)

### 5.1 Anordnung nach Platz, nicht nach Gerätename

Die Anordnung richtet sich nach **verfügbarer Breite, Höhe und Zeigerart**, nie nach dem Gerätenamen (kein User-Agent).

Die Regeln gelten für Tafel **und** Video. Sie werden von oben nach unten geprüft; die erste, die passt, gilt.

| Lage | Erkennung (Richtwert) | Anordnung |
|---|---|---|
| Handy quer | Höhe ≤ 500 | Werkzeugleiste **seitlich** (links, oder rechts, wenn so eingestellt), schmal, Überlauf in „⋯ Weitere“; Kopfzeile und Schrittleiste kompakt; Feld bzw. Video nutzt die volle Höhe; Seitenleiste unter der Bühne wie heute; zeichnen ohne Scrollen |
| Handy hochkant | Breite ≤ 720 | Wie heute: Werkzeugleiste unten mit „⋯ Weitere“, Schrittleiste in einer Zeile, Seitenleiste unter der Bühne |
| Tablet, kleines Fenster | Breite 721–1179 | Werkzeugleiste **unten**, wenn höher als breit, sonst seitlich wie eingestellt; Überlauf in „⋯ Weitere“ wie auf dem Handy; Seitenleiste als **Blatt von rechts** statt unter der Bühne (siehe unten) |
| PC, Tablet quer groß | Breite ≥ 1180 | Wie heute: Werkzeugleiste und Seitenleiste wie eingestellt; reicht der Platz nicht für das Feld, wird die Seitenleiste 280 px schmal; auf sehr großen Bildschirmen (2560 und mehr) bleibt das Feld zentriert und wächst nicht ins Unendliche |

**Seitenleiste als Blatt (Breite 721–1179)**
- Ein Knopf „Seitenleiste“ in der Kopfzeile über dem Feld öffnet sie als Blatt von rechts (etwa 320 px breit). Es schließt mit ×, Esc oder Wischen nach rechts.
- Das Blatt deckt das Feld nicht ganz zu und sperrt es nicht. Man kann weiterzeichnen.
- **Ist etwas ausgewählt**, zeigt der Knopf „Auswahl“. Ein Tippen öffnet das Blatt direkt beim Abschnitt „Auswahl“. Das Blatt öffnet nicht von selbst.
- Liegt das Ausgewählte unter dem Blatt, rückt das Feld so weit, dass es sichtbar bleibt, oder das Blatt öffnet links.
- Die Überlauf-Logik `hudOverflow` gilt für jede Werkzeugleiste, die unten liegt, nicht nur bis 720 px.

**Grenzen der HUD-Einstellungen**
- Lässt eine HUD-Einstellung sich auf einer Lage nicht umsetzen (zum Beispiel Werkzeugleiste unten auf einem Handy quer), gilt die Regel der Lage.
- Die **gespeicherte Einstellung bleibt unverändert**, wie heute bei `hudOverflow`. In „Ansicht anpassen“ steht dazu ein kurzer Satz („auf dem Handy immer unten“, wie heute).

**Die vorhandenen Fenster folgen denselben Regeln:**
- Speichern-Fenster;
- Menü „Weitere“;
- „Ansicht anpassen“;
- Kalibrier-Fenster des Videos;
- Bestätigungen.

Auf schmalen Geräten erscheinen sie als Blatt von unten, sonst als Fenster.

### 5.2 Ränder: Notch, Kamera-Loch, Home-Leiste
- Viewport mit `viewport-fit=cover`.
- CSS-Variablen `--safe-t`, `--safe-r`, `--safe-b`, `--safe-l` aus `env(safe-area-inset-*)`, Standard 0. Sie gelten für:
  - Kopfzeile (oben);
  - Werkzeugleiste und Blätter (unten);
  - seitliche Leisten im Querformat (links und rechts);
  - Meldungen (`#toast`) und das Namensschild (`#tip`);
  - Fokus-Leiste und Menü „Weitere“.
- Kein Knopf und kein Text liegt in einem dieser Ränder. Die Hintergrundfarbe der Kopfleiste und Leisten darf bis an den Rand reichen.
- Die Variablen lassen sich in Tests überschreiben, um eine Notch nachzustellen (siehe 6).

### 5.3 Höhe, Bildschirmtastatur, Drehen
- **Höhen:** Keine Sprünge, wenn Browserleisten ein- oder ausfahren. Im App-Modus gibt es keine. `dvh` und `svh` sinnvoll einsetzen.
- **Bildschirmtastatur:** Ein Feld mit Fokus (Titel im Speichern-Fenster, Beschreibung, Notizen) bleibt **sichtbar über der Tastatur**. Blätter scrollen innen; die Höhe folgt `visualViewport`.
- **Drehen:** Werkzeug, Schritt, offener Eintrag und Video-Zeit bleiben erhalten. Offene Menüs und Namensschilder schließen. Fenster und Blätter passen sich an. Feld und Video-Ebene passen sich neu ein.
- **Ziehen nach unten** auf Tafel, Video und Leisten lädt die Seite **nicht** neu, und die Seite federt nicht (`overscroll-behavior: none` an `html` und `body`).

### 5.4 Schrift und Größen
- **Schriften in der App:**
  - Barlow 400, 500, 600 und 700, Barlow Condensed 600 und 700, je `latin` und `latin-ext`, als `woff2` in `dist/fonts/`.
  - Mit Lizenz (SIL OFL). Quelle: das npm-Paket `@fontsource`.
  - Offline sieht die App gleich aus wie online.
- **Die Anordnung hält auch bei extremen Einstellungen:**
  - Schriftgröße 130 % mit Dichte „groß“ und Werkzeugen 56 px mit Namen (Voreinstellung „Spielfeldrand“);
  - Browser-Zoom 200 % am PC;
  - Windows-Skalierung 125 und 150 % (zum Beispiel 1536×864 statt 1920×1080).
- **Lange deutsche Wörter** laufen nicht aus Knöpfen und Karten: `hyphens:auto` bei `lang="de"`, Kürzen mit „…“ nur bei Titeln, dazu der volle Titel im `title`.

### 5.5 Eingabe: Finger, Stift, Maus, Tastatur
- **Hover:** Nichts geht nur mit der Maus. Was beim Darüberzeigen erscheint, gibt es auch durch langes Drücken oder Fokus. Das Namensschild kann das schon.
- **Größe:** Bedienelemente sind auf Touch-Geräten mindestens 44 × 44 px groß (wie heute bei `pointer:coarse`).
- **Stift:** Er zeichnet genau wie die Maus und zeigt das Namensschild bei langem Druck wie der Finger. Während ein Stift zeichnet, startet ein zweiter Kontakt (Handballen) keine neue Linie.
- **Tastatur und Trackpad am Tablet** (iPad mit Tastatur, Surface): Tasten-Kürzel wirken, das Namensschild erscheint beim Zeigen mit dem Trackpad.
- **Zurück-Taste und -Geste unter Android** im App-Modus: Sie schließt zuerst das offene Blatt, Fenster oder Menü und wechselt erst danach den Bereich. Sie verlässt die App nicht, solange noch etwas offen ist.
- **Langes Drücken** auf Feld, Video und Leisten öffnet kein Markier- oder Kontextmenü.

### 5.6 Claude-Teile in der App
- `<claude-*>`-Elemente gibt es in `dist/` nicht.
- Kein Text verweist auf claude.ai.
- Keine Wartezeit auf `window.claude`.

## 6. Prüfung (Pflicht)

**Testfirst:** Zuerst die Geräte-Prüfung schreiben und auf dem heutigen Stand laufen lassen. Sie soll dort scheitern, wo heute etwas falsch ist. Diese Fehler sind die Arbeitsliste. Dazu kommen Vorher-Bilder.

**Geräte** (CSS-Größe, Touch ja/nein), jeweils **hochkant und quer**:

| Gruppe | Geräte |
|---|---|
| Handy | iPhone SE 375×667, iPhone 15 393×852 (Notch), iPhone 15 Pro Max 430×932 (Notch), Pixel 7 412×915, kleines Android 360×800 |
| Tablet | iPad mini 744×1133, iPad Air 820×1180, iPad Pro 12,9″ 1024×1366, Android-Tablet 800×1280 |
| PC | 1280×720, 1366×768, 1536×864, 1440×900, 1920×1080, 2560×1440 (nur quer) |

**Kombinationen**
- Jedes Gerät hell und dunkel.
- Dazu Voreinstellung „Standard“ und „Spielfeldrand“, Werkzeugleiste links und rechts, Seitenleiste ausgeblendet.
- Wo die Gesamtzahl zu groß wird, alle Geräte mit „Standard“ und alle Handys und Tablets mit „Spielfeldrand“.
- Geräte mit Notch laufen mit gesetzten `--safe-*`: oben 47, unten 34, im Querformat links und rechts 47.

**Ansichten**
- Tafel: ohne und mit Auswahl, Speichern-Fenster, „Weitere“, „Ansicht anpassen“, Fokus-Modus.
- Bibliothek: Export-Fenster, Import-Vorschau.
- Training.
- Video mit Testvideo, Kalibrieren und Zeitleiste.

**Automatische Prüfungen je Kombination**
1. Kein waagrechtes Scrollen der Seite (`scrollWidth ≤ innerWidth`).
2. Jedes sichtbare Bedienelement (Knöpfe, Eingaben, Auswahl, Werkzeuge, `[role=button]`, `[tabindex]`) liegt:
   - ganz im Bild und außerhalb der `--safe-*`-Ränder;
   - nicht verdeckt: `elementFromPoint` in seiner Mitte trifft es selbst;
   - auf Touch-Geräten mindestens 44 × 44 px groß.
3. Feld oder Video ist ganz sichtbar. Auf Handy und Tablet sind Feld, Werkzeugleiste und „Abspielen“ ohne Scrollen zu sehen.
4. Kein Text läuft aus seinem Kasten (`scrollWidth > clientWidth` außerhalb gewollter Scroll-Bereiche).
5. Keine Seitenfehler.
6. **Drehtest:** hochkant → quer → hochkant. Der Zustand bleibt, und 1 bis 5 gelten danach.

**App-Prüfungen**
- **Installierbar:** Chromium meldet über `Page.getInstallabilityErrors` keine Fehler.
- **Offline:**
  - Laden, dann `setOffline(true)` und neu laden.
  - Die App startet, die Schriften sind geladen (`document.fonts.check`), Tafel, Bibliothek und Training gehen.
  - Ein lokales Video lässt sich öffnen.
- **Update:** Eine neue Version zeigt „Neue Version bereit“ und verliert den Entwurf nicht.
- **Daten:**
  - Export → Speicher leeren → Import ergibt dieselbe Bibliothek.
  - Gleiche Id: Neuere gewinnt. „Rückgängig“ stellt wieder her.
  - Kaputte Datei → Meldung.
  - Bibliothek über 5 MB wird gespeichert.
  - Volles Speichern → sichtbare Meldung.
  - Umzug aus `courtplan.data.v1`.
- **Claude-Build:** Alle bisherigen 22 Prüfprogramme bleiben grün.

**Bilder für die Person**
- `screenshots/app/<geraet>-<hochkant|quer>-<hell|dunkel>.png` für Handy, Tablet und PC.
- Vorher- und Nachher-Bilder der Stellen, die heute falsch sind.

**Echte Geräte**
- Safari auf iPhone und iPad lässt sich hier nicht automatisch prüfen. Dafür bekommt die Person eine kurze Liste zum Abhaken:
  - installieren;
  - offline starten;
  - Notch;
  - drehen;
  - Export am PC und Import auf dem Handy;
  - Video öffnen.

## 7. Vorgehen
1. Code und diesen Prompt lesen, alle Prüfungen laufen lassen, Vorher-Bilder machen.
2. Geräte-Prüfung schreiben und ihren Fehlerstand festhalten.
3. Anordnung, Ränder, Schriften und Eingabe in Ordnung bringen (5), bis die Geräte-Prüfung grün ist.
4. Speicher-Schicht mit IndexedDB und Umzug, dann Export und Import (3), jeweils zuerst die Prüfung schreiben.
5. Herunterladen ohne Claude (4).
6. App-Hülle: Manifest, Symbole, Service Worker, Installieren-Hilfe, Updates, zweite Ausgabe `dist/` (2).
7. Veröffentlichen auf GitHub Pages. Das Repository legt die Person an; ohne Repository endet dieser Schritt mit einer fertigen `dist/` und einer Anleitung.
8. Bericht `AENDERUNGEN-APP.md` mit Vorher/Nachher, Installations-Anleitung pro Gerät und Testliste. Neue Phase in `PLAN.md`. Claude-Version aktualisieren.

## 8. Abnahme
- [ ] Auf iPhone, iPad, Android und PC installierbar; startet mit eigenem Symbol ohne Browserleisten.
- [ ] Läuft nach der Installation vollständig offline, mit den richtigen Schriften.
- [ ] Alle Kombinationen aus 6 bestehen die automatischen Prüfungen.
- [ ] Nichts liegt unter Notch, Kamera-Loch oder Home-Leiste.
- [ ] Drehen verliert nichts.
- [ ] Ziehen nach unten lädt nicht neu.
- [ ] Export/Import überträgt Bibliothek, Pläne und Video-Zeichnungen zwischen zwei Geräten, mit Vorschau und „Rückgängig“.
- [ ] Ein volles Speichern zeigt eine Meldung, statt still zu scheitern.
- [ ] Standbilder und Videos lassen sich in der App speichern beziehungsweise teilen.
- [ ] Updates kommen mit „Neue Version bereit“, ohne Datenverlust.
- [ ] Die Claude-Version funktioniert wie vorher; alle bisherigen Prüfungen sind grün.

## 9. Nicht Teil dieses Auftrags
- Automatischer Abgleich zwischen Geräten, Konten, eigener Server.
- Pakete für App Store, Play Store oder Microsoft Store; Electron oder Tauri.
- Videodateien in der App speichern oder mit exportieren.
- Neue Gestaltung (Farben, Schriften, Bausteine) oder neue Funktionen über Installieren, Export/Import und Herunterladen hinaus.
- HUD-Einstellungen zwischen Geräten übertragen: Jedes Gerät behält seine eigene Ansicht.
