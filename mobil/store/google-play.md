# Google Play: Texte und Antworten

Entwurf für den Start mit Konto, Abo und Abgleich. Die jetzige Test-App kann das noch nicht. Was vor dem Start noch fehlt: [vor-dem-start.md](vor-dem-start.md).

Alles zum Hineinkopieren in die Play Console. Die Zahl in Klammern ist die Höchstlänge von Google.

## Store-Eintrag

**App-Name (30):** Courtplan: Basketball-Taktik

**Kurzbeschreibung (80):** Spielzüge zeichnen und abspielen, Training planen. Auf allen deinen Geräten.

**Vollständige Beschreibung (4000):**

Courtplan ist Taktiktafel, Übungsbibliothek, Trainingsplaner und Spielsystem für Basketball in einer App.

TAKTIKTAFEL
Zeichne Laufwege, Dribblings, Pässe und Blöcke auf das halbe oder ganze Feld. Leg mehrere Schritte an, tippe auf „Abspielen“, und alle laufen los.

BIBLIOTHEK
Sammle deine Übungen, Spielzüge und Actions an einem Ort, auch als Video, das du auf die richtige Stelle zuschneidest.

TRAINING
Stell dein Training aus Übungen zusammen und sieh sofort, ob die Zeit passt. In der Halle läuft die große Uhr mit und zeigt die Übung Schritt für Schritt.

VIDEO
Zeichne Laufwege direkt auf ein Spielvideo von deinem Gerät.

PRÄSENTIEREN
Zeig das Feld und die Notiz bildschirmfüllend.

AUF ALLEN DEINEN GERÄTEN
Mit Konto und dem Abo „Auf allen Geräten“ hast du deine Spielzüge auf Handy und Tablet. In der Halle arbeitest du auch ohne Internet weiter, abgeglichen wird später. Videodateien bleiben auf deinem Gerät.

AUSTAUSCH MIT ANDEREN TRAINERN
Übernimm Übungen anderer Trainerinnen und Trainer in deine Bibliothek. Mit dem Abo „Auf allen Geräten“ teilst du auch eigene.

OHNE WERBUNG
Keine Werbung, kein Verkauf deiner Daten.

ABO
Kostenlos: die Tafel, der Trainingsplan und bis zu 10 eigene Einträge.
Nur auf diesem Gerät: beliebig viele Einträge und eigene Spielsysteme, ganz ohne Konto. 59,99 € im Jahr, die ersten 14 Tage kostenlos, oder 5,99 € im Monat.
Auf allen Geräten: dazu der Abgleich zwischen deinen Geräten und das Teilen im Austausch. 119,99 € im Jahr, die ersten 14 Tage kostenlos, oder 11,99 € im Monat.
Ein Abo verlängert sich automatisch, bis du es bei Google Play kündigst.

**Kategorie:** Sport · **Sprache:** Deutsch · **Preis:** kostenlos laden, Abo in der App

**Bilder:** `play-handy/` (6), `play-tablet/` (6), `play-titelbild-1024x500.png`; Symbol: `src/app/icons/icon-512-v3.png`

## App-Inhalte

| Frage | Antwort | Warum |
|---|---|---|
| Datenschutzerklärung | Adresse der Datenschutzseite | erst veröffentlichen, wenn der Kontakt darin steht |
| Werbung | Nein | es gibt keine |
| App-Zugriff | Teile nur mit Anmeldung, Zugang zum Prüfen angeben | Google braucht ein Testkonto mit Abo. Die Anmeldung läuft über einen Code per E-Mail, deshalb vorher klären, wie Google an den Code kommt |
| Datensicherheit: Daten erhoben? | Ja: E-Mail-Adresse, Nutzer-ID, Kaufverlauf, andere von Nutzern erstellte Inhalte | Konto, Abo und Abgleich; Zweck ist jeweils „App-Funktionen“ und „Kontoverwaltung“ |
| Fotos (Vorschaubilder von Videos) | Ja, wenn sie mit abgeglichen werden | sie liegen dann auf dem Server |
| Daten geteilt? | Nein | der Serveranbieter arbeitet nur im Auftrag |
| Bei der Übertragung verschlüsselt? | Ja | muss so gebaut werden |
| Löschen möglich? | Ja, mit Adresse der Löschseite | Google verlangt den Weg in der App und im Web |
| Zielgruppe | 16 bis 17 und ab 18 | passt zum Mindestalter für das Konto |
| Altersfreigabe (Fragebogen) | keine Gewalt, kein Glücksspiel, digitale Käufe: ja, Austausch zwischen Nutzern: ja | Übungen im Austausch sehen alle mit Konto; melden und ausblenden geht in der App |
| Nachrichten, Gesundheit, Finanzen, Behörde | Nein | |

Die Antworten gelten für die geplante App mit Konto. Gleiche sie mit der fertigen App ab. Prüfe sie vor dem Absenden selbst: Du bestätigst sie gegenüber Google.

## Der Upload-Schlüssel

Jede Fassung für Google Play wird mit demselben Schlüssel unterschrieben. Er gehört nie in dieses Repository.

1. Schlüssel einmal anlegen und an zwei sicheren Orten aufheben.
2. In GitHub unter Settings → Secrets and variables → Actions zwei Secrets anlegen: `ANDROID_KEYSTORE_BASE64` (die Datei als Base64-Text) und `ANDROID_KEYSTORE_PASSWORD`.
3. Danach liegt nach jedem Zusammenführen die fertige Datei `Courtplan-Google-Play` beim Lauf „Android-App“.

Für jede neue Fassung zuerst die Versionsnummer in `mobil/package.json` erhöhen.
