# Courtplan für Android

Dieselbe App wie im Browser (`dist/`), mit Capacitor verpackt. Alle Dateien liegen in der App, sie braucht kein Internet. Neue Fassungen kommen über den Store, nicht über die Website.

```bash
sh build.sh && cd mobil && npm ci && npm run apk
```

Das braucht Node 24, Java 21 und das Android-SDK (`ANDROID_HOME`). Ohne das alles baut GitHub die App: `.github/workflows/android.yml`, bei jeder Änderung an `src/` oder `mobil/`.

- `capacitor.config.json`: Kennung `app.courtplan`. Nach dem ersten Hochladen zu Google Play lässt sie sich nicht mehr ändern.
- `android/…/MainActivity.java`: Start, Vollbild, Zurück-Taste
- `android/…/Geraet.java` mit `src/n1.js`: Dateien speichern und teilen, drucken, Bildschirm anlassen, Farbe der Statusleiste
- `test.js`: prüft die Test-App auf einem Gerät oder Emulator (`node test.js bilder`)
- `store/`: Texte und Antworten für Google Play, Entwurf der Datenschutzseite, offene Punkte vor dem Start mit Konto und Abo

## Mit Konto und Abo

Die Version zum Ausprobieren braucht keinen Server und kein Google: Der Code ist immer 123456, Kaufen kostet nichts.

```bash
KONTO_DATEI=server/vorschau.json sh build.sh && cd mobil && COURTPLAN_WEB=../dist-vorschau npm run apk
```

Für Google Play baust du mit `server/echt.json` und `COURTPLAN_WEB=../dist-konto`. Der Bau bricht ab, solange das Konto fehlt oder eine Rechtsseite Lücken hat. `android/…/Abo.java` holt Preise und Käufe von Google Play.

Die Test-App heißt „Courtplan Test“ und steht neben der aus dem Store. Ihre Daten sind getrennt.
