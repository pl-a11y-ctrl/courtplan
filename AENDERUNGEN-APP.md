# Änderungen: Courtplan als eigenständige App

Stand 18.12.2026. Umgesetzt nach `PROMPT-APP.md` und dem Plan `docs/superpowers/plans/2026-12-18-eigenstaendige-app.md`.

Ziel: Courtplan läuft auf PC, Tablet und Handy auch außerhalb von Claude, als installierbare App mit eigenem Symbol, offline und ohne Anzeigefehler im HUD. Die Claude-Version bleibt, wie sie ist.

Wie man die App installiert und Daten überträgt: **`INSTALLIEREN.md`**.

## Ein Quellcode, zwei Ausgaben

- `sh build.sh` baut wie bisher `index.html` für Claude (eine Datei) und neu den Ordner **`dist/`** für die App.
- Die App hat dieselben Funktionen. Es gibt keinen zweiten Code-Zweig, nur einen Schalter (`APP_MODE`).
- In der App fehlen nur die Claude-Teile: Konto-Speicher, Live-Verbindung und Claudes Download-Dienst.
- `dist/` enthält nur App-Dateien: die Seite, das Manifest, den Service Worker, die Symbole und die Schriften Barlow und Barlow Condensed mit Lizenz (OFL). Die Schriften kommen vom eigenen Server statt von Google Fonts, auch offline.

## Anordnung nach Bildschirm statt nach Gerät

Die Anordnung richtet sich nur nach Breite, Höhe und Zeigerart, nie nach dem Gerätenamen:

| Lage | Wann | Was sich ändert |
|---|---|---|
| Handy quer | Höhe ≤ 500 px | Werkzeugleiste seitlich, Überlauf in „⋯ Weitere“, Logo ohne Schriftzug, Schritte als Nummern, „Halb/Ganz“ |
| Handy | Breite ≤ 720 px | Werkzeugleiste fest unten, Fenster als Blatt von unten, Feldhöhe so, dass die Schrittleiste sichtbar bleibt |
| Tablet | 721–1179 px | Seitenleiste als Blatt von rechts mit Kopfzeile und ×, Feld nutzt die ganze Breite |
| PC | ab 1180 px | wie bisher |

- **Notch und Home-Leiste:** Nichts liegt unter der Statusleiste, der Kamera-Aussparung oder dem Home-Strich, auch nicht quer. Hintergrundfarben reichen bis an den Rand, Knöpfe nicht.
- **Finger:** Bei Touch sind alle Bedienelemente mindestens 44 × 44 px groß, auch der Zeitregler im Video, das × im Speichern-Fenster und „Halbfeld/Ganzes Feld“.
- **Drehen:** Hochkant → quer → hochkant behält Entwurf, Auswahl und ein offenes Speichern-Fenster, die Titel-Eingabe bleibt sichtbar. Das Menü „Weitere“ schließt sich beim Drehen.
- **Bildschirmtastatur** schiebt offene Blätter nicht aus dem Bild.

## Speicher auf dem Gerät

- Bibliothek, Pläne und Video-Zeichnungen liegen in der App in **IndexedDB**. Der Speicher ist größer als der alte `localStorage`-Eintrag. Eine Bibliothek über 5 MB geht.
- Beim ersten Start zieht die App vorhandene Daten aus `localStorage` (`courtplan.data.v1`) einmalig um.
- Ohne IndexedDB, zum Beispiel im privaten Modus mancher Browser, läuft alles wie bisher über `localStorage`.
- Nach dem ersten Speichern bittet die App den Browser, die Daten nicht von selbst zu löschen.
- Schlägt Speichern fehl (Speicher voll), erscheint eine Meldung mit dem Knopf **„Exportieren“**.
- Oben steht **„Auf diesem Gerät gespeichert“**. Ein Klick darauf öffnet das Speicher-Fenster: belegter Platz, Anzahl der Einträge, letzter Export, Knöpfe für Import und Export.

## Austausch per Datei

- **Alles exportieren** und **Importieren** in der Bibliothek, außerdem **„Als Datei teilen“** bei einem Eintrag, einem Trainingsplan und einem Video.
- Das Dateiformat ist `.courtplan.json` (`{app:'courtplan', format:1, …}`). Beispiele aus der Bibliothek kommen nie in den Export. Ein Plan nimmt seine Übungen mit.
- Auf Handy und Tablet öffnet sich das Teilen-Menü (AirDrop, Messenger, Mail …), am PC wird heruntergeladen.
- **Vorschau vor dem Import:** Sie zeigt, wie viele Einträge neu, gleich, neuer und älter sind. Bei gleicher Id gewinnt der neuere Eintrag. „Alles als Kopie hinzufügen“ überschreibt nichts. **„Rückgängig“** stellt den Stand vor dem Import wieder her.
- Ein Entwurf, der gerade auf der Tafel offen ist, bleibt beim Import erhalten.
- Kaputte oder fremde Dateien, Dateien einer neueren Version, leere Dateien und Dateien über 20 MB ergeben eine klare Meldung. Es wird nichts überschrieben.
- Am PC kann man eine Datei auf die Bibliothek ziehen.
- Die Claude-Version kann ebenfalls exportieren, über Claudes Download. So zieht man von Claude in die App um.
- **Bilder und Videos** (PNG-Standbild, Video-Export) lädt die App ohne Claude direkt herunter bzw. teilt sie.

## App-Hülle

- **Manifest und Symbole:** Name „Courtplan“, oranger Ball auf Petrol. Es gibt Symbole für Android (auch „maskable“), iPhone/iPad und den Browser-Tab. Die App startet ohne Browserleisten.
- **Offline:** Ein Service Worker legt beim ersten Besuch alle App-Dateien ab. Danach starten Tafel, Bibliothek, Training und Video ohne Internet, mit den richtigen Schriften. Videos aus eigenen Dateien öffnen sich auch offline.
- **Updates:** Eine neue Version meldet sich unten mit **„Neue Version bereit“** und den Knöpfen **„Neu laden“** und **„Später“**. Die App lädt nie von selbst neu. Vor dem Neuladen speichert sie den Entwurf, die Video-Zeichnungen und laufende Speichervorgänge.
- **App installieren:** Neuer Abschnitt „App“ oben in **Ansicht anpassen**:
  - Chrome, Edge und Android nutzen den Installationsdialog des Browsers.
  - iPhone und iPad zeigen eine kurze Anleitung (Teilen → „Zum Home-Bildschirm“).
  - Ist die App schon installiert, ist der Abschnitt weg.
- **Zurück-Taste (Android, Browser):** Ein offenes Fenster, Blatt, Menü, das Panel „Ansicht anpassen“ oder der Live-Bereich schließt sich zuerst. Erst danach wechselt der Bereich. Beim Schließen springt die Seite nicht.
- **Dateien öffnen:** Bei installierter App am Computer bietet das System „Öffnen mit → Courtplan“ für JSON-Dateien an. Courtplan zeigt dann die Import-Vorschau.
- **Veröffentlichen:** `.github/workflows/pages.yml` baut bei jedem Hochladen auf `main` mit `sh build.sh` und veröffentlicht `dist/` auf GitHub Pages.

## Vorher / Nachher

Geräte-Prüfung über 16 Geräte (iPhone SE bis PC 2560, dazu 200 % Zoom), hochkant und quer, hell und dunkel, Voreinstellungen „Standard“ und „Spielfeldrand“:

| | vorher | nachher |
|---|---|---|
| fehlerhafte Kombinationen | 197 (in 43 Läufen) | 0 (in 43 Läufen) |
| unter Notch/Home-Leiste („inset“) | 1185 | 0 |
| Feld oder „Abspielen“ abgeschnitten (Handy quer) | 107 | 0 |
| zu klein für den Finger | 35 | 0 |
| seitlich aus dem Bild (Werkzeugleiste „Spielfeldrand“) | 40 | 0 |
| Absturz beim Tippen im Panel (iPhone SE) | 5 | 0 |

Bilder: `screenshots/app/vorher-*.png` und `screenshots/app/nachher-*.png`.

## Prüfungen

Alle am 18.12.2026 grün:

| Prüfung | Was sie prüft | Ergebnis |
|---|---|---|
| `tests/geraete-test.js` voll gegen `dist/` über `http://localhost` | 16 Geräte × hochkant/quer × hell/dunkel × 2 Voreinstellungen: nichts abgeschnitten, verdeckt, zu klein, unter Notch/Home-Leiste, kein seitliches Scrollen, kein Text, der aus seinem Kasten läuft, keine Seitenfehler, Drehen behält den Zustand | 0 von 43 Läufen fehlerhaft |
| `tests/geraete-test.js --quick` gegen `index.html` (Claude) | dieselben Regeln, 6 Geräte | 0 von 18 Läufen fehlerhaft |
| `tests/app-build-test.js` | zwei Ausgaben, keine Claude-Teile in `dist/`, Schriften offline | grün |
| `tests/app-eingabe-test.js` | Lagen, Ränder, Tablet-Blatt, Handy quer, Stift und Handballen, Drehen mit offenem Fenster | grün |
| `tests/app-daten-test.js` | Umzug, über 5 MB, voller Speicher, ohne IndexedDB, Export → leeren → Import, Vorschau, Rückgängig, kaputte Dateien, offener Entwurf beim Import, Teilen, Video-Standbild, Claude-Export | grün |
| `tests/app-pwa-test.js` | installierbar, Manifest, Symbole, offline (Tafel, Bibliothek, Training, Schriften, lokales Video), Update ohne Selbst-Neuladen mit Entwurf, Update trotz Browser-Cache, „App installieren“, Zurück-Taste ohne Springen, kein Service Worker in Claude | grün |
| 22 bisherige Prüfprogramme (`hud-ueberarbeitung`, `symbole`, `actions` und 19 weitere) | Tafel, Pfeile, Ball, HUD, Video, Erkennung | alle grün |

Bilder: `screenshots/app/nachher-*.png`. Dazu gibt es Bilder zu dunkel, Tablet-Blatt, Speichern-Blatt, Speicher-Fenster, Import-Vorschau und Installieren-Anleitung.

## Was offen bleibt

- **Safari auf iPhone und iPad** lässt sich hier nicht automatisch prüfen. Die Abhakliste steht in `INSTALLIEREN.md`.
- Die Geräte gleichen sich nicht von selbst ab. Übertragen geht per Datei. Ein gemeinsamer Speicher bräuchte einen Server mit Konto.
- „Öffnen mit“ gilt für alle JSON-Dateien. Chrome erlaubt nur einfache Endungen.
- Wird eine Ebene geschlossen und gleich danach der Bereich gewechselt (z. B. „Zum Plan“), tut ein späteres Zurück einmal sichtbar nichts.
