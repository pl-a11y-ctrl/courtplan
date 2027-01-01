# Google Play: Texte und Antworten

Alles zum Hineinkopieren in die Play Console. Die Zahl in Klammern ist die Höchstlänge von Google.

## Store-Eintrag

**App-Name (30):** Courtplan: Basketball-Taktik

**Kurzbeschreibung (80):** Spielzüge zeichnen und abspielen, Training planen. Ohne Konto, auch offline.

**Vollständige Beschreibung (4000):**

Courtplan ist Taktiktafel, Übungsbibliothek, Trainingsplaner und Spielsystem für Basketball in einer App.

TAKTIKTAFEL
Zeichne Laufwege, Dribblings, Pässe und Blöcke auf das halbe oder ganze Feld. Leg mehrere Schritte an, tippe auf „Abspielen“, und alle laufen los.

BIBLIOTHEK
51 Übungen, Spielzüge und Actions sind schon dabei. Deine eigenen kommen dazu, auch als Video, das du auf die richtige Stelle zuschneidest.

TRAINING
Stell dein Training aus Übungen zusammen und sieh sofort, ob die Zeit passt. In der Halle läuft die große Uhr mit und zeigt die Übung Schritt für Schritt.

VIDEO
Zeichne Laufwege direkt auf ein Spielvideo von deinem Gerät.

PRÄSENTIEREN
Zeig das Feld und die Notiz bildschirmfüllend.

OHNE KONTO, OHNE WERBUNG
Alles bleibt auf deinem Gerät. Courtplan funktioniert auch ohne Internet. Mit Export und Import nimmst du deine Spielzüge mit auf ein anderes Gerät.

**Kategorie:** Sport · **Sprache:** Deutsch · **Preis:** kostenlos

**Bilder:** `play-handy/` (6), `play-tablet/` (6), `play-titelbild-1024x500.png`; Symbol: `src/app/icons/icon-512-v3.png`

## App-Inhalte

| Frage | Antwort | Warum |
|---|---|---|
| Datenschutzerklärung | Adresse der Datenschutzseite | erst veröffentlichen, wenn der Kontakt darin steht |
| Werbung | Nein | es gibt keine |
| App-Zugriff | Alles ohne Anmeldung nutzbar | kein Konto |
| Datensicherheit: Daten erhoben? | Nein | nichts verlässt das Gerät |
| Datensicherheit: Daten geteilt? | Nein | eine Datei teilt nur, wer selbst darauf tippt |
| Zielgruppe | ab 13 | für Trainer:innen; Kinder sind nicht die Zielgruppe |
| Altersfreigabe (Fragebogen) | keine Gewalt, kein Glücksspiel, keine Käufe, kein Austausch zwischen Nutzern | |
| Nachrichten, Gesundheit, Finanzen, Behörde | Nein | |

Die Antworten gelten für die App, wie sie jetzt ist. Prüfe sie vor dem Absenden selbst: Du bestätigst sie gegenüber Google.

## Der Upload-Schlüssel

Jede Fassung für Google Play wird mit demselben Schlüssel unterschrieben. Er gehört nie in dieses Repository.

1. Schlüssel einmal anlegen und an zwei sicheren Orten aufheben.
2. In GitHub unter Settings → Secrets and variables → Actions zwei Secrets anlegen: `ANDROID_KEYSTORE_BASE64` (die Datei als Base64-Text) und `ANDROID_KEYSTORE_PASSWORD`.
3. Danach liegt nach jedem Zusammenführen die fertige Datei `Courtplan-Google-Play` beim Lauf „Android-App“.

Für jede neue Fassung zuerst die Versionsnummer in `mobil/package.json` erhöhen.
