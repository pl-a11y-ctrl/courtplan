# Courtplan als App installieren

Courtplan läuft auch außerhalb von Claude als eigene App: auf dem Computer, dem Tablet und dem Handy. Die App startet mit eigenem Symbol und ohne Browserleisten. Nach dem ersten Öffnen funktioniert sie auch ganz ohne Internet.

Die Adresse lautet:
**https://pl-a11y-ctrl.github.io/courtplan/**

## Installieren

### iPhone und iPad (Safari)
1. Die Adresse in **Safari** öffnen.
2. Unten (iPad: oben rechts) auf **Teilen** tippen, das Quadrat mit dem Pfeil nach oben.
3. **„Zum Home-Bildschirm“** wählen. Eventuell musst du dafür in der Liste nach unten scrollen.
4. Oben rechts auf **„Hinzufügen“** tippen.

In Courtplan zeigt **Ansicht anpassen → App installieren** dieselben Schritte noch einmal an.

### Android (Chrome)
1. Die Adresse in **Chrome** öffnen.
2. In Courtplan **Ansicht anpassen → App installieren** antippen und bestätigen.
   Alternativ: Menü **⋮** oben rechts → **„App installieren“** (bei manchen Geräten: „Zum Startbildschirm hinzufügen“).

### Windows, Linux und Mac (Chrome oder Edge)
1. Die Adresse öffnen.
2. In Courtplan **Ansicht anpassen → App installieren** anklicken. Alternativ: In der Adressleiste rechts auf das Symbol **„Installieren“** klicken.
3. Courtplan liegt danach im Startmenü bzw. im Programme-Ordner und öffnet sich in einem eigenen Fenster.

### Mac (Safari)
1. Die Adresse in **Safari** öffnen.
2. Menü **Ablage → „Zum Dock hinzufügen …“** wählen.

### Firefox
Firefox kann Web-Apps nicht überall installieren. Courtplan läuft dort ganz normal im Browser-Tab, auch offline, sobald die Seite einmal geladen war.

Ist Courtplan schon installiert, verschwindet der Eintrag „App installieren“.

## Deine Daten

- **Bibliothek, Trainingspläne und Video-Zeichnungen** liegen **nur auf dem jeweiligen Gerät**. Oben steht dann „Auf diesem Gerät gespeichert“. Ein Klick darauf zeigt, wie viel Platz belegt ist und wann du zuletzt exportiert hast.
- Handy, Tablet und Computer gleichen sich **nicht** von selbst ab. Zum Übertragen gibt es Dateien:
  - **Alles exportieren:** In der Bibliothek auf das Symbol mit dem Pfeil nach unten. Es entsteht eine Datei `courtplan-JJJJ-MM-TT.courtplan.json`. Auf dem Handy öffnet sich das Teilen-Menü (AirDrop, Messenger, Mail, Dateien …).
  - **Einzelnes teilen:** Im Eintrag, im Trainingsplan oder in der Videoliste auf **„Als Datei teilen“**.
  - **Importieren:** In der Bibliothek auf das Symbol mit dem Pfeil nach oben und die Datei wählen. Am Computer kannst du die Datei auch einfach auf die Bibliothek ziehen. Ist die App am Computer installiert (Chrome oder Edge), bietet das System bei einer `.courtplan.json`-Datei auch „Öffnen mit → Courtplan“ an.
  - Vor dem Übernehmen zeigt Courtplan, was neu ist und was sich ändert. Bei gleichen Einträgen gewinnt der neuere. **„Rückgängig“** im Hinweis unten macht den Import wieder rückgängig.
- Videos selbst werden nie gespeichert oder exportiert, nur deine Zeichnungen dazu. Das Video öffnest du auf dem neuen Gerät wieder aus deinen Dateien.
- **Tipp fürs iPhone und iPad:** Installiere Courtplan auf dem Home-Bildschirm. Safari löscht Daten von Webseiten, die man länger als 7 Tage nicht besucht hat. Installierte Apps sind davon ausgenommen.
- Exportiere ab und zu alles als Sicherung. Geht ein Gerät verloren oder wird der Browser zurückgesetzt, sind die Daten sonst weg.

### Umzug aus Claude
1. Courtplan in Claude öffnen, zur **Bibliothek** gehen und auf **Exportieren** (Pfeil nach unten) klicken. Claude lädt die Datei herunter.
2. Die App öffnen, in der Bibliothek auf **Importieren** (Pfeil nach oben) klicken und die Datei wählen.

Die Claude-Version bleibt, wie sie ist, und speichert weiter in deinem Claude-Konto.

## Updates

Wenn eine neue Version online ist, lädt die App sie im Hintergrund. Unten erscheint dann **„Neue Version bereit“** mit dem Knopf **„Neu laden“**. Die App lädt nie von selbst mitten in der Arbeit neu. Ein offener Entwurf auf der Tafel bleibt beim Neuladen erhalten. „Später“ blendet den Hinweis aus. Spätestens wenn du die App ganz schließt und wieder startest, läuft die neue Version.

## Offline

Nach dem ersten Öffnen liegen alle Teile der App auf dem Gerät: Seite, Schriften und Symbole. Tafel, Bibliothek, Training und Video funktionieren ohne Internet. Videos aus deinen eigenen Dateien öffnen sich auch offline.

## Veröffentlichen (einmalig, für dich)

1. Auf GitHub ein Repository anlegen und den Projektordner hochladen. Persönliche Daten liegen nie im Repository, nur auf deinen Geräten.
2. Im kostenlosen GitHub-Konto muss das Repository für GitHub Pages **öffentlich** sein. Der Code ist dann für alle lesbar.
3. Auf GitHub im Repository: **Settings → Pages → Build and deployment → Source: „GitHub Actions“**.
4. Ab jetzt baut GitHub bei jedem Hochladen auf den Hauptzweig die App neu (`sh build.sh`) und veröffentlicht den Ordner `dist/`. Das macht die Datei `.github/workflows/pages.yml`.
5. Die Adresse steht danach unter **Settings → Pages** und im Reiter **Actions** beim letzten Lauf.

### Ohne GitHub
Der Inhalt der Datei `courtplan-app.zip` (entpackt) bzw. des Ordners `dist/` läuft auf jedem Webspace mit einer **https**-Adresse. Lade alle Dateien so hoch, dass `index.html` und `sw.js` im selben Ordner liegen. Ohne https lässt sich die App nicht installieren und läuft nicht offline.

## Abhakliste für echte Geräte

Safari auf iPhone und iPad lässt sich nicht automatisch prüfen. Bitte einmal von Hand durchgehen:

- [ ] **Installieren:** iPhone, iPad, Android und Computer. Die App startet mit dem orangen Ball auf Petrol und ohne Browserleisten.
- [ ] **Offline starten:** Flugmodus an, App öffnen. Tafel, Bibliothek und Training gehen, die Schrift sieht aus wie online.
- [ ] **Notch und Home-Leiste:** Nichts liegt unter der Uhrzeit oben oder unter dem Strich unten, auch nicht quer.
- [ ] **Drehen:** hochkant → quer → hochkant, auch mit offenem Speichern-Fenster. Alles bleibt bedienbar, der Entwurf bleibt.
- [ ] **Export am Computer, Import auf dem Handy:** Die Bibliothek ist danach auf beiden gleich.
- [ ] **Video öffnen:** Ein Video aus den eigenen Dateien öffnen und darauf zeichnen.
- [ ] **Zurück-Taste (Android):** Ein offenes Fenster oder Menü schließt sich zuerst, erst dann wechselt der Bereich.
