# Courtplan – Design

Dieses Dokument legt fest, wie Courtplan aussehen und sich anfühlen soll. Es ist die Vorlage für alle Änderungen an `src/head.html` (Tokens und Stile) und `src/body.html` (Aufbau).

> **Hinweis zur Herkunft:** Die Mobbin-Suche nach Referenz-Screenshots war nicht möglich (Mobbin verlangt einen Bezahlplan). Die Richtung unten stammt deshalb aus dem Produkt selbst (Basketball-Training, Hallenboden, Taktikmappe) und aus bekannten Mustern der Nische: Taktiktafeln, Trainingsplaner, Video-Analyse. Liegen Screenshots vor, wird dieses Dokument daran geprüft und nachgeschärft.

## 1. Wofür die App da ist

- **Wer:** Trainer:innen im Verein, am Hallenrand, am Laptop zu Hause und mit dem Tablet in der Hand.
- **Aufgabe:** Spielzüge zeichnen, ablegen, abspielen; Trainingseinheiten planen und mit dem Timer durchführen; Szenen im Video markieren.
- **Bedingungen:** laute Halle, schlechtes Licht, Finger statt Maus, oft offline. Die Oberfläche muss auf einen Blick lesbar sein und mit einer Hand zu bedienen.

## 2. Leitidee: Die Tafel ist das Spielfeld, alles andere ist Hallenrand

Das Spielfeld ist das Einzige in der App, das Farbe und Charakter haben darf. Es ist groß, warm und holzig. Alles drumherum (Leisten, Listen, Dialoge) ist ruhig, hell oder dunkel neutral und tritt zurück, wie der Hallenrand neben dem Parkett.

Daraus folgen drei Regeln:

1. **Der Ball bleibt das Orange.** Orange gehört dem Ball und den Daten auf dem Feld. Die Bedienoberfläche bekommt eine andere Akzentfarbe, damit Bedienelemente und Spielinhalt nie verwechselt werden.
2. **Zahlen sind Trikotnummern.** Schrittzähler, Spielernummern, Timer und Dauer werden in der schmalen Zahlenschrift gesetzt, wie auf Trikot und Anzeigetafel.
3. **Struktur wird aus der Halle geborgt.** Linien, Klebeband-Streifen und Bänke stehen für echte Ordnung (Trennung, Auswahl, Reihenfolge), nicht als Schmuck.

## 3. Farben

Die Namen folgen dem Ort, nicht der Funktion. Die Zuordnung zu den vorhandenen Variablen steht rechts.

| Name | Hell | Dunkel | Variable | Rolle |
|---|---|---|---|---|
| Hallenweiß | `#f5f4f0` | – | `--bg` | Grundfläche |
| Bankgrau | `#ebeae5` | `#1e2227` | `--pan` | Leisten, Auswahl, Hover |
| Mappe | `#ffffff` | `#171a1e` | `--card` | Karten, Dialoge |
| Tafelschwarz | `#14171a` | `#0f1114` | `--ink` (hell) / `--bg` (dunkel) | Text, Dunkelmodus-Grund |
| Kreide | `#14171a` auf Hell, `#eceae6` auf Dunkel | | `--ink` | Text und Linien |
| Hallenband | `#f2c200` | `#f2c200` | `--acc` | der eine Akzent der Oberfläche |
| Hallenband dunkel | `#7a5c00` | – | neu: `--acc-ink` | Akzent als Schrift oder Linie auf Hell |
| Ball | `#f26a21` | `#f26a21` | `--ball` | nur Ball und Felddaten |

**Der Akzent ist Hallenband-Gelb**, die Farbe des Klebebands, mit dem Linien auf Hallenböden markiert werden, und des Textmarkers an der Taktikmappe. Er ist an Tafelschwarz als Text (`--acct`) mit über 10:1 Kontrast lesbar, im Dunkelmodus ebenso auf dem Grund.

Einsatz des Akzents, und nur hier:

- Hauptknopf (Füllung gelb, Text schwarz): *Abspielen*, *Speichern*, *Starten*.
- Gewählter Schritt, gewähltes Werkzeug, aktiver Reiter (gelbe Unterkante bzw. gelbe Füllung, kein farbiger Text).
- Fokusring (`2px` Hallenband mit `2px` Abstand, dazu ein schwarzer Innenring, damit er auf Gelb und auf Holz sichtbar ist).
- Fortschritt im Timer.

Der Akzent steht nie als Textfarbe auf Hell. Dort gilt `--acc-ink`. Status bleibt wie bisher: Fehler `--bad`, Erfolg `--ok`, Warnung `--warn`.

Hochkontrast-Modus (`data-contrast=high`) bleibt erhalten: Linien dunkler, Akzent unverändert, Schrift `--mute` stärker.

### Spielfeld

Das Spielfeld behält Holz, Zonenfarbe und Linien. Es wird nicht gestylt, sondern nur sauber gehalten:

- Parkett `#e3c49b` (hell) / `#6a543e` (dunkel), Zone `#2f6b7d` bzw. `#2a5563`, Rand `#cfae86` bzw. `#4c3c2c`.
- Spielerfiguren behalten schwarze Scheiben mit weißer Nummer (Angriff) und Mondsichel (Verteidigung).
- Der Rand um das Feld ist so breit, dass er zugleich Platz für Griffe und Ziehflächen gibt.

## 4. Schrift

Die Schriften sind schon lokal eingebunden (offline, keine fremden Adressen, siehe CSP). Es bleibt bei **Barlow** und **Barlow Condensed**, aber mit klarer Aufgabenteilung:

| Aufgabe | Schrift | Gewicht | Größe |
|---|---|---|---|
| Ansichtstitel (z. B. Name der Einheit) | Barlow Condensed | 700 | 2rem, Zeilenhöhe 1.05 |
| Abschnittstitel in Seitenleiste und Dialogen | Barlow | 600 | 1rem, Satzschrift |
| Fließtext, Felder, Knöpfe | Barlow | 400/600 | 0.875–1rem |
| Zahlen: Schritt, Spielernummer, Dauer, Timer | Barlow Condensed | 700, tabellarisch | 1–3rem je nach Ort |
| Nebentext, Hilfen | Barlow | 400 | 0.8125rem, `--mute` |

Regeln:

- **Abschnittstitel in der Seitenleiste (bisher GROSSBUCHSTABEN, gesperrt) werden in Satzschrift gesetzt**: „Legende“, „Aufstellung“, „Hilfslinien“. Großschreibung sagt dort nichts, die Gewichtung `600` genügt.
- Der Timer im Training ist die größte Schrift der App (`clamp(3.5rem, 12vw, 7rem)`), schmale Zahlen, tabellarisch, damit sie aus fünf Metern lesbar ist.
- Textzeilen bleiben unter 70 Zeichen. Alle Größen skalieren mit `--fsc` (Schriftgröße in „Ansicht anpassen“).

## 5. Form und Fläche

- **Radien nach Rang:** Felder und Knöpfe `6px`, Karten und Leisten `10px`, Dialoge und die Schrittleiste `14px`, Vorschaubilder der Schritte `6px` (wie das Feld selbst). Eine Stufe pro Rang statt ein Radius für alles.
- **Linien statt Schatten.** Karten tragen eine `1px`-Linie (`--rule`), keinen Schatten. Schatten (`--sh`) gibt es nur für das, was über der Tafel schwebt: Menüs, Dialoge, die Werkzeugleiste am Handy.
- **Dichte:** Die drei Stufen (kompakt `32px`, Standard `36px`, groß `44px`) und die Berührungsmaße (`44px`, bei großer Dichte `56px`) bleiben. Berührungsflächen sind nie kleiner als `44px`.
- **Gelber Streifen als Wiedererkennung:** Genau eine Stelle trägt ihn: die `3px`-Unterkante unter dem aktiven Reiter der Hauptnavigation. Er sieht aus wie ein Stück Hallenband und ersetzt die bisherige orangefarbene Linie.

## 6. Aufbau je Ansicht

### Taktiktafel

```
┌ Courtplan  Taktiktafel Bibliothek Training ─────── Status ⛶ ⚙ ┐
│ ┌──┐        [Halb|Ganz] ↶ ↷ 🗑 Speichern             ┌────────┐ │
│ │▶ │   ┌────────────────────────────┐                │Legende │ │
│ │① │   │                            │                │Aufstel.│ │
│ │… │   │        Spielfeld           │                │Hilfsl. │ │
│ └──┘   │                            │                └────────┘ │
│        └────────────────────────────┘                           │
│   [1][2][3][+]    ◀ Schritt 1 von 3 ▶   [▶ Abspielen]            │
└──────────────────────────────────────────────────────────────┘
```

- Das Spielfeld bekommt allen freien Platz. Seitenleiste und Werkzeugleiste ziehen sich zusammen, bevor das Feld schrumpft.
- **Werkzeugleiste links:** zwei Gruppen mit einer Trennlinie: *Figuren* (Auswahl, Spieler, Verteidiger, Ball, Hütchen, Text) und *Linien* (Lauf, Dribbling, Pass, Block u. a.). Das gewählte Werkzeug ist gelb gefüllt mit schwarzem Symbol. Mit „Beschriftungen“ (`data-labels`) steht der Name neben dem Symbol.
- **Schrittleiste unten wie ein Filmstreifen:** Vorschaubilder mit Schrittnummer in Zahlenschrift, der aktive Schritt mit gelbem Rahmen. „+ Schritt“ als gestrichelte Fläche. Abspielen ist der einzige gelbe Vollknopf auf der Ansicht.
- **Handy:** Feld oben, Schrittleiste darunter, Werkzeuge in einer unteren Leiste mit den häufigsten Werkzeugen und „Mehr“. Sie liegt über dem Sicherheitsrand (`--safe-b`).

### Bibliothek

- Raster aus **Karten, die das Spielfeld zeigen**: Vorschaubild des ersten Schritts füllt die Karte, darunter Name, Kategorie, Schrittzahl in Zahlenschrift.
- Filter als Reihe waagerecht scrollbarer Auswahlknöpfe (Angriff, Verteidigung, Übung, Eigene) oben, Suche darüber. Gewählter Filter ist gelb gefüllt.
- Eigene und mitgelieferte Beispiele sind durch einen kleinen Hinweis („Beispiel“) in Nebentext unterscheidbar, nicht durch Farbe.
- Leere Bibliothek: ein Satz und ein Knopf: „Noch nichts gespeichert. Zeichne einen Spielzug und speichere ihn.“ / *Zur Taktiktafel*.

### Training

- **Eine Einheit ist eine Zeitleiste:** Blöcke stehen untereinander, ihre Höhe richtet sich nach der Dauer. Jeder Block zeigt Titel, Dauer in Zahlenschrift und das Vorschaubild der Übung. Die Summe steht oben.
- Reihenfolge ändern durch Ziehen am Griff links (sichtbar, `44px` groß).
- **Durchführung:** Vollbild, dunkel. Oben Name der Übung, in der Mitte der Timer in der größten Schrift, darunter Pause/Weiter in `56px`-Knöpfen. Der Fortschritt ist ein gelber Balken am unteren Rand. Das Vorschaubild der Übung steht daneben (quer) oder darüber (hoch).

### Video

- Dunkle Bühne unabhängig vom Farbschema, damit Farben im Video nicht verfälscht werden.
- Zeichenwerkzeuge in derselben Leiste und mit denselben Symbolen wie in der Tafel. Marken auf der Zeitleiste sind kleine gelbe Striche.

### Dialoge (Speichern, Ansicht anpassen, Datenschutz)

- Mittig am Rechner, als Blatt von unten am Handy. Titel in Satzschrift, der Hauptknopf unten rechts, „Abbrechen“ daneben als Textknopf.
- Eine Sache pro Dialog. „Ansicht anpassen“ ist in Gruppen (Anzeige, Werkzeuge, Bibliothek, Einführung) mit Überschrift gegliedert.

## 7. Texte

- Satzschrift, aktive Verben, ein Name pro Aktion durch den ganzen Ablauf: *Speichern* im Knopf, „Gespeichert“ in der Meldung.
- Knöpfe sagen, was passiert: „Zu Bibliothek hinzufügen“, nicht „OK“.
- Fehler sagen, was schiefging und was zu tun ist („Datei konnte nicht gelesen werden. Wähle eine Courtplan-Datei (.json).“). Keine Entschuldigung, keine Ausrufezeichen.
- Anrede neutral und mit Doppelpunkt, wie im Rest der App („Trainer:innen“).

## 8. Bewegung

- **Auf Eingabe antworten, sonst ruhig.** Wählen, Ziehen, Einrasten und Dialoge dürfen sich bewegen (`.15s`, `--dur`), alles andere nicht.
- **Ein inszenierter Moment:** Beim Abspielen laufen die Figuren und der Ball über das Feld. Das ist die einzige große Animation der App, und sie ist der Zweck der App.
- Kein Einblenden von Abschnitten beim Laden, keine Hover-Bewegung auf Karten.
- `prefers-reduced-motion` schaltet die Übergänge ab; das Abspielen springt dann von Schritt zu Schritt.

## 9. Lesbarkeit und Bedienung

- Kontrast mindestens 4.5:1 für Text, 3:1 für Bedienelemente und Spielfeldlinien. Gelb trägt immer schwarze Schrift, nie weiße.
- Fokus ist auf Hell, Dunkel und auf Holz sichtbar (Ring aus zwei Farben).
- Alle Funktionen sind per Tastatur erreichbar, Symbolknöpfe haben `aria-label`.
- Ganze Oberfläche hell und dunkel (`light-dark()`), Wahl in „Ansicht anpassen“ oder vom System.
- Prüfung auf 16 Geräten, hochkant und quer, wie in `tests/geraete-test.js`.

## 10. Was sich gegenüber heute ändert

Heute: Barlow, neutrale Flächen, orangefarbener Akzent (`#c04a1a` / `#f0874f`), Abschnittstitel in gesperrten Großbuchstaben, Holz-Feld.

| Bereich | Heute | Neu | Warum |
|---|---|---|---|
| Akzent | Orange, nahe am Ball | Hallenband-Gelb mit schwarzer Schrift | Bedienung und Ball nicht verwechseln, Kontrast in der Halle |
| Aktiver Reiter | orange Unterkante | gelbe `3px`-Kante | einziges Wiedererkennungsmerkmal |
| Abschnittstitel | GROSSBUCHSTABEN, gesperrt | Satzschrift, Gewicht 600 | lesbarer, ruhiger |
| Zahlen | gemischt | immer Barlow Condensed, tabellarisch | Trikot-/Anzeigetafel-Gefühl, Timer lesbar |
| Karten | Linie plus Schatten | nur Linie; Schatten nur bei Schwebendem | ruhiger Hallenrand, Feld im Mittelpunkt |
| Radien | 6 / 10 | 6 / 10 / 14 nach Rang | klare Hierarchie |
| Bibliothek | Listen | Raster mit Spielfeld-Vorschau | das Feld ist das Bild der App |
| Training | Liste | Zeitleiste nach Dauer, großer Timer | Übersicht, Lesbarkeit aus Distanz |

Die Selbstprüfung vor dem Festlegen: Ein cremefarbener Grund mit Serif und Terrakotta, ein schwarzer Grund mit Neongrün oder eine Zeitungs-Optik hätten für jede App gepasst. Hallenband-Gelb und Trikotzahlen sind aus Basketball selbst abgeleitet. Das Gelb war zuerst auch für Warnungen vorgesehen und wurde davon getrennt (`--warn` bleibt Bernstein), damit der Akzent nur „auswählen und handeln“ bedeutet.

## 11. Umsetzung

Reihenfolge, jeweils mit `sh build.sh` und den Prüfprogrammen aus der README (`geraete-test.js`, `hud-ueberarbeitung-test.js`, `onboarding-test.js`):

1. **Tokens** in `src/head.html`: `--acc-l`, `--acc-d`, `--acct-l`, `--acct-d` ändern, `--acc-ink` ergänzen, Fokusring auf zwei Farben, `--r3:14px` ergänzen.
2. **Schrift:** Abschnittstitel (`text-transform`, `letter-spacing`) zurücknehmen, Zahlen-Klasse `.num` auf Barlow Condensed.
3. **Navigation und Werkzeugleiste:** Reiter-Kante und gewähltes Werkzeug in Gelb.
4. **Schrittleiste:** Filmstreifen-Form, aktiver Rahmen, Abspielen als Hauptknopf.
5. **Bibliothek:** Kartenraster mit Vorschau, Filterreihe.
6. **Training:** Zeitleiste und Durchführungsansicht.
7. **Video und Dialoge.**
8. Alle Farbstellen prüfen, die heute `--acc` als Schriftfarbe auf Hell nutzen, und auf `--acc-ink` umstellen.

Randbedingungen, die bleiben: eine Datei für die Claude-Version, Content-Security-Policy mit Prüfsumme (keine neuen Fremdadressen, keine Inline-Ereignisse), Schriften lokal, alles offline, Daten nur auf dem Gerät.
