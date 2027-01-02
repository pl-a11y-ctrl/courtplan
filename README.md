# Courtplan

Taktiktafel, Bibliothek, Trainingspläne, Spielsystem und Video-Zeichnungen für Basketball. Courtplan läuft im Browser und als installierbare App auf PC, Tablet und Handy, auch offline.

**App:** https://pl-a11y-ctrl.github.io/courtplan/

**Mac-App:** [Courtplan.dmg](https://github.com/pl-a11y-ctrl/courtplan/releases/latest/download/Courtplan.dmg) (Apple Silicon und Intel, ab macOS 13)

Installieren und Daten übertragen: [`INSTALLIEREN.md`](INSTALLIEREN.md)

## Bauen

```bash
sh build.sh
```

Das baut `index.html` (die Version für Claude, eine Datei) und den Ordner `dist/` (die App mit Manifest, Service Worker, Symbolen und eigenen Schriften). Bei jedem Push auf `main` baut GitHub die App neu und veröffentlicht `dist/` auf GitHub Pages (`.github/workflows/pages.yml`).

`build.sh` schreibt in `dist/index.html` eine Content-Security-Policy mit den SHA-256-Prüfsummen des Programms und der wenigen Zeilen davor (`src/early.js`) (dafür braucht es `openssl`). Der Browser führt dann nur diese Skripte aus, lädt nichts von anderen Adressen und schickt nichts dorthin. Die Claude-Version bekommt keine eigene Regel, weil Claude eine um das Artefakt legt. Was die App speichert und wer davon erfährt, steht im Datenschutzhinweis (in der App unter Speicher → Datenschutz und in [`INSTALLIEREN.md`](INSTALLIEREN.md#datenschutz)).

Beim allerersten Start zeigt die App eine kurze Einführung in vier Karten (eine fünfte zum Installieren, wo das geht). Sie erscheint genau einmal und nie für jemanden, der die App schon benutzt hat. Wieder öffnen lässt sie sich unter „Ansicht anpassen“ → „Einführung ansehen“. Die Claude-Version zeigt sie nicht. Weil alle anderen Prüfprogramme mit leerem Speicher beginnen, markieren sie die Einführung über `tests/intro-seen.js` als gesehen.

## Ladebildschirm

Beim Öffnen kommt zuerst der leere Hintergrund, bei längerem Laden mit einem zarten Umriss des Logos (nur CSS). Sobald die App dahinter fertig ist, zeichnen dünne Linien das Logo, es füllt sich grau, seine Teile leuchten nacheinander auf, und es fliegt an seinen Platz in der Kopfzeile (`src/s1.js`, zusammen rund 2,9 Sekunden). Ein Tipp oder eine Taste überspringt ihn. Er kommt einmal pro Öffnen, nicht nach dem Neuladen (`sessionStorage`), und verschwindet nach vier Sekunden auch dann, wenn das Programm nicht läuft. `src/early.js` läuft im Kopf der Seite vor dem ersten Bild: Es setzt das gewählte Hell oder Dunkel und schaltet den Ladebildschirm ein. Seine Prüfsumme steht wie die des Programms in der Content-Security-Policy.

## Videobibliothek

Was sich nicht zeichnen lässt (Wurftechnik, Beinarbeit, Ballhandling …), kommt als Video in die Bibliothek: „Video hinzufügen“, dann eine eigene Datei oder ein Link. Das Programm dazu ist `src/l1.js`. Der Eintrag liegt bei den anderen Einträgen (`kind:'video'`, mit kleinem Vorschaubild), die Videodatei in einer eigenen IndexedDB `courtplan-videos` nur auf dem Gerät: Sie wird nie hochgeladen und ist nie im Export. Beim Zuschneiden (Anfang, Ende, Bildausschnitt) bleibt die Datei ganz; der Eintrag merkt sich nur `from`, `to` und `crop`. Fehlt die Datei auf einem anderen Gerät, sagt der Eintrag das und nimmt die Datei neu an. Das Vorschaubild ist ein Standbild aus der Datei oder eine Zeichnung von der Taktiktafel („Auf der Tafel zeichnen“ im Formular, auch für Links). Die Zeichnung liegt als `cover` im Eintrag, nicht als Bild: Sie folgt Hell und Dunkel und lässt sich später ändern. Solange man sie zeichnet, bleibt der eigene Entwurf auf der Tafel unberührt. Links öffnen sich auf ihrer eigenen Seite, denn die Content-Security-Policy lässt keine fremden Inhalte in die App.

## Spielsystem

Constraints sind Regeln, die eine Übung verändern (höchstens zwei Dribblings, Überzahl, kleineres Feld). Eigene stehen in der Bibliothek (Einträge mit `kind:'rule'`, ohne Zeichnung), im Training hängt man sie an einen Block, dazu gibt es fertige Vorschläge. Der Block behält eine Kopie (`rules`), ein alter Plan ändert sich also nicht mit. Sie stehen auch in der Timer-Ansicht und im kopierten Text. Das Programm ist `src/r1.js`.

Im Bereich „Spielsystem“ steht, was eine Mannschaft spielt: Spielzüge, Actions und Videos aus der Bibliothek und Regeln in Worten, geordnet nach Spiellagen in Angriff und Verteidigung, jeweils mit Ansage, Stand (Geplant, Im Aufbau, Sitzt) und Triggern („Wenn … dann …“). Dazu kommen Prinzipien und die Rollen der Positionen 1 bis 5. Einträge aus der Bibliothek sind verknüpft, nicht kopiert. „Spielblatt“ zeigt alles kompakt für die Bank und druckt es auf A4. Das Programm ist `src/g1.js`, gespeichert wird in der eigenen Liste `systems`; Export, Import und „Als Datei teilen“ nehmen sie mit.

## Präsentieren

„Präsentieren“ in der Kopfzeile der Taktiktafel öffnet ein zweites Fenster für Beamer oder Fernseher. Es zeigt nur das Feld, so groß wie möglich, und die Notiz zum Schritt; im ersten Fenster bleibt alles zum Bearbeiten. „Standbild“ friert die Ausgabe ein, „Notizen“ blendet die Notiz aus. Chrome und Edge öffnen das Fenster auf Nachfrage gleich auf dem zweiten Bildschirm, sonst zieht man es dorthin und doppelklickt für Vollbild. Handys und Tablets zeigen Feld und Notiz auf dem eigenen Bildschirm. Das zweite Fenster ist dieselbe Seite mit `?ausgabe=…` (`src/p1.js`). Beide sprechen über einen BroadcastChannel, es geht nichts ins Internet, und die Ausgabe schreibt nie in den Speicher. In der Claude-Version fehlt der Knopf.

## Aussehen

Die Oberfläche ist Rauchglas über einem Lichtband: der Dreierlinie, groß und unscharf, die beim Wechsel zwischen Taktiktafel, Bibliothek und Training weiterwandert. Alles dazu steht im letzten Abschnitt von `src/head.html`, die Farben stehen ganz oben. Knöpfe haben nur eine feine Kante; was aktiv ist und der Hauptknopf stehen auf einem Lichtbogen (`--arc`). Feste Leisten und Fenster zeichnen den Hintergrund weich, Karten und Listen im Inhalt sind nur durchscheinend. Mit „Mehr Kontrast“ in der App oder „Transparenz reduzieren“ bzw. „Kontrast erhöhen“ im System sind alle Flächen deckend. Auch das Spielfeld ist aus Glas (`GLAS` in `src/a8.js`): fast ohne Farbe, der Dreierbereich leuchtet zur Linie hin. Unter „Ansicht anpassen“ wählt man Hell, Dunkel oder „Wie System“; andere Farben, Linienstärke und Dielen stellt man dort unter „Farben und Linien anpassen“ ein, die Farben getrennt für Hell und Dunkel. Texte haben genau acht Größen (`--t12` bis `--t56` in `:root`), nur große Titel wachsen mit dem Bildschirm. Auch Abstände kommen aus einer festen Reihe (`--s2` bis `--s55`: 2, 3, 5, 8, 13, 21, 34, 55 px, jede Zahl die Summe der zwei davor): 8 zwischen Kleinem, 13 zwischen Karten und Zeilen, 21 in Flächen, 34 zwischen Abschnitten. Die Uhr im Live-Timer ist gezeichnet wie die Anzeigetafel in der Halle: sieben Segmente je Ziffer (`clockShow` in `src/a6.js`). Schrift: Figtree, auf dem Feld Barlow Condensed.

## Mac-App

Der Ordner `mac/` ist eine kleine Electron-App: ein eigenes Fenster für die Adresse oben, mit deutschem Menü, Offline-Seite für den allerersten Start und eigenem Symbol (`mac/icon.js` zeichnet `mac/icon.icns`). Jeder Push auf `main`, der `mac/` ändert, startet `.github/workflows/mac.yml`: GitHub baut die App auf einem Mac für Apple Silicon und Intel, signiert sie ohne Apple-Konto nur für den Rechner (ad hoc) und prüft sie mit `mac/test.js`. Ist die Versionsnummer in `mac/package.json` neu, entsteht ein Release `mac-v<Version>` mit `Courtplan.dmg`.

```bash
cd mac && npm ci && npm start
```

## Android-App

Der Ordner [`mobil/`](mobil/README.md) verpackt `dist/` als App für Google Play. `src/n1.js` ist die Brücke zu Android; im Browser tut sie nichts. `.github/workflows/android.yml` baut die App und prüft sie auf einem Emulator.

## Prüfen

Die Prüfprogramme in `tests/` laufen mit Node und Playwright (Chromium), nach `sh build.sh`, zum Beispiel:

```bash
node tests/geraete-test.js
```

Prüfprogramme, die die Seite neu laden, öffnen den Build nicht als Datei, sondern über `tests/serve.js`: ein kleiner Server auf `http://localhost` mit freiem Port, der mit dem Prüfprogramm startet und endet (nichts extra zu starten). Über `file://` kommt Chromium ohne Fenster nach dem Neuladen manchmal mit älterem `localStorage` zurück. Der Server liefert kein `sw.js`, damit der Service Worker die Messung nicht verändert; ihn prüfen `app-pwa-test.js` und `csp-test.js` mit eigenem Server.

- `geraete-test.js`: Anzeige auf 16 Geräten, hochkant und quer, hell und dunkel
- `app-build-test.js`, `app-eingabe-test.js`, `app-daten-test.js`, `app-pwa-test.js`: Build, Bedienung, Speicher und Export/Import, Offline und Updates
- `hud-ueberarbeitung-test.js`, `symbole-test.js`, `actions-test.js`: Oberfläche, Linien und Symbole, Actions-Bibliothek
- `hilfslinien-test.js`: Hilfslinien pro Schritt (Korb-Korb-Linie, Freiwurflinie und Zonenlinien verlängert, Ball-Korb-Linie) – auf der Tafel, in den Schrittbildern und gespeicherten Spielzügen, im Halb- und Ganzfeld
- `notizen-test.js`: freie Notizen in eigenen Trainingsblöcken nach der Logik von Apple Notes (Überschriften, Listen, Checkliste, Enter/Rücktaste/Tab, Kürzel, Einfügen, Timer-Ansicht, Textexport)
- `farben-test.js`: Hell, Dunkel und „Wie System“, eigene Feldfarben getrennt für beide, Zurücksetzen, Übernahme alter Einstellungen
- `raster-test.js`: alle Abstände im CSS stammen aus der festen Reihe, und im Live-Timer bleibt der Balken des ganzen Trainings im Bild
- `uhr-test.js`: die Uhr im Live-Timer – die leuchtenden Segmente zeigen die richtige Zeit, passen in jeder Länge, ohne Bewegung bei „Bewegung reduzieren“
- `untertimer-test.js`: Untertimer in Trainingsblöcken – aufteilen, Zeiten in Minuten und Sekunden, Textexport, Import, Ablauf und Springen in der Timer-Ansicht
- `live-uebung-test.js`: die Übung im laufenden Training Stück für Stück ansehen – vor, zurück, wiederholen, ganzer Ablauf, Pfeiltasten, unabhängig vom Timer
- `bewegung-test.js`: Bewegungen der Oberfläche – Aufklappen, Umschalter, Abspielen/Stopp, gestapelte Meldungen, Blöcke am Griff ziehen, schwingende Figuren; der Zustand gilt immer sofort, und mit „Bewegung reduzieren“ bewegt sich nichts
- `schritte-test.js`: Schritte auf der Taktiktafel duplizieren und verschieben – im Menü neben der Leiste (auch mit der Tastatur) und durch Ziehen in der Leiste, mit Maus und Finger, Rückgängig, ein Tipp wählt weiter nur aus
- `schrittnotizen-test.js`: Notizen zu einem Schritt auf der Taktiktafel – schreiben, Schritt wechseln, Rückgängig, neuer Schritt ohne Notiz, Speichern, Bibliothek, laufendes Training, Export und Import (auch mit fremdem Inhalt), am Computer und am Handy
- `praesentation-test.js`: der Präsentationsmodus mit zwei echten Fenstern (nur Feld und Notiz auf der Ausgabe, alles kommt sofort an, Standbild, Notizen aus, die Ausgabe schreibt nichts in den Speicher), die Größen der Ausgabe und der Ersatz am Handy
- `figuren-test.js`: die Verteidigung als Mondsichel (Rücken zum Korb, dreht sich mit, überall gleich) und der Ball, der an der Stelle am Rand der Figur sitzt, an der man ihn losgelassen hat, sowie die Blickrichtung (Pfeil beim Überfahren, Drehen, Zurücksetzen; eine nicht von Hand gedrehte Verteidigerin schaut in Richtung ihres Laufwegs)
- `ballannahme-test.js`: Pass in den Laufweg – der Ball wird dort gefangen und läuft mit dem Angreifer weiter
- `losball-test.js`: Laufweg durch einen freien Ball – die Angreiferin bekommt ihn unterwegs und er läuft mit ihr weiter
- `steal-test.js`: Laufweg einer Verteidigerin durch einen Pass – im Auswahl-Fenster „Steal: Ja / Nein“; bei Ja bekommt sie den Ball dort, wo sie den Pass kreuzt, und er läuft mit ihr weiter
- `uebergabe-test.js`: Übergabe auf den Laufweg – das Ende rastet auf dem Laufweg ein, der Ball wechselt dort im Vorbeilaufen die Hand und bleibt dran, wenn der Laufweg verschoben wird
- `ebenen-test.js`: Hintergrund oder Vordergrund für jede Figur und jede Linie – Auswahl-Fenster, Zeichenreihenfolge, Speichern und Rückgängig
- `constraints-test.js`: Constraints – eigene schreiben, im Training an einen Block hängen, Bibliothek, Timer, Textexport, Datei, kaputte Werte
- `spielerfarben-test.js`: eigene Farben für Angriff und Verteidigung – wählen, in allen Schritten, ganzes Team, Rückgängig, neue Figuren und Aufstellungen, kaputte Werte, Kontrast hell und dunkel
- `shotclock-test.js`: die Shotclock auf der Tafel – setzen, Sekunden eingeben oder wählen, Grenzen, Rückgängig, herunterlaufen beim Abspielen, kaputte Werte, am Computer und am Handy
- `spielsystem-test.js`: das Spielsystem – alte Datenbank ohne Verlust erweitern, Spielzüge verknüpfen, Regeln, Trigger, Stand, Reihenfolge, für eine Lage zeichnen, Spielblatt und Druck, Teilen, Import und Kopie, gelöschte Bibliothekseinträge, Claude-Version
- `schadcode-import-test.js`: eine Import-Datei mit HTML und Skript in jedem Textfeld – in keiner Ansicht läuft etwas davon
- `csp-test.js`: die Content-Security-Policy – nur das eigene Skript läuft, nichts geht an andere Adressen, und die App selbst stößt nirgends an die Regel
- `datenschutz-test.js`: der Datenschutzhinweis im Speicher-Fenster, am Computer, am Handy und in der Claude-Version
- `onboarding-test.js`: die Einführung beim ersten Start – genau einmal, nie für bisherige Nutzer:innen, Datei beim Start, ohne Speicher, Wischen, Tastatur, weniger Bewegung, 8 Geräte hell und dunkel
- `ohne-beispiele-test.js`: Courtplan bringt keine eigenen Übungen mit – leere Bibliothek, Startaufstellung, Vorlage in Worten, alte Pläne und Systeme behalten die Namen
- `konto-test.js`, `nutzerfehler-test.js`, `konto-seiten-test.js`, `austausch-test.js`, `austausch-seiten-test.js`, `recht-test.js`: Konto, Abo, Abgleich, Austausch und Rechtsseiten (`server/README.md`)
- `glas-test.js`: die Glasflächen, das Lichtband, der Lichtbogen an aktiven Knöpfen und das gläserne Spielfeld als Standard – hell und dunkel, deckend bei mehr Kontrast oder weniger Transparenz, ohne Bewegung bei „Bewegung reduzieren“
- `videobibliothek-test.js`: die Videobibliothek – Videodatei oder Link anlegen, zuschneiden, ändern, löschen und zurückholen, Abspielen nach dem Neuladen, im Trainingsplan und im Timer, Export ohne Datei, Import mit Prüfung, kaputte Dateien, ohne Speicher, am Computer und am Handy
- `vorschaubild-test.js`: das Vorschaubild eines Videos auf der Taktiktafel zeichnen – Link und noch nicht gespeicherte Datei, ändern, abbrechen, Zurück-Taste, entfernen, der eigene Tafel-Entwurf bleibt, hell und dunkel, Export und Import, am Computer und am Handy
- `ladebildschirm-test.js`: der Ladebildschirm – Linien zeichnen das Logo, es wird grau, leuchtet auf und fliegt in die Kopfzeile, einmal pro Öffnen, überspringbar, gewähltes Hell oder Dunkel, weniger Bewegung, verschwindet auch ohne laufendes Programm
- `store-app-test.js`: was die Seite in der Store-App anders macht, mit einer nachgestellten Android-Seite
- `mobil/test.js`: die Android-App auf einem Gerät oder Emulator
- `mac/test.js`: die Mac-App (Fenster, Menü, Rechte, Download, offline, Einführung nur beim ersten Start); unter Linux mit `xvfb-run -a node test.js`

Persönliche Daten liegen nie im Repository, nur auf den Geräten.
