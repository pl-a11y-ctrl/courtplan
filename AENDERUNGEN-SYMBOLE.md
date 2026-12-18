# Änderungen: Logik der Symbole und Pfeile

Umsetzung von `PROMPT-SYMBOLE.md`. Bauen mit `./build.sh` (erzeugt `index.html` aus `src/`).

## Was neu ist

**Pfeile hängen an Figuren**
- Jede Linie merkt sich, von wem sie ausgeht (`from`) und wohin sie geht (`to`).
- Beim Zeichnen zählt zuerst die Figur unter dem Finger, dann die nächste im Umkreis von 6 Einheiten. So bekommt bei eng stehenden Spielerinnen die richtige den Pfeil.
- Eine Linie kann auch am Ende einer anderen Linie beginnen, z. B. Dribbling und danach Pass. Sie läuft dann automatisch danach.
- Linien beginnen am Rand der Figur (Radius + 0,8). Pfeilspitze bzw. Block-Balken enden 0,8 vor dem Rand der Zielfigur, der Wurf endet am Ring.
- Wird eine Figur verschoben, wandern Anfang bzw. Ende ihrer Linien mit. Zwischenpunkte verschieben sich anteilig, die Kurve behält ihre Form.
- Wird eine Figur gelöscht, bleiben ihre Linien stehen und verlieren nur die Verbindung (mit „Rückgängig“).
- Beim Zeichnen zeigt ein oranger Ring, wo die Linie andocken wird.

**Andock-Regeln am Ende**
- Pass und Übergabe: Mitspielerin im Umkreis von 7. Ein Pass kann auch ans Ende eines Laufwegs gehen („Pass in den Lauf“).
- Laufweg, Dribbling, Block, Verteidigungsschritt: nur wenn das Ende auf einer Figur liegt (Umkreis 4,5). So docken „Auffüllen“-Laufwege nicht versehentlich an.
- Wurf: rastet immer am nächsten Korb ein.

**Ballbesitz**
- Der Ball speichert, wer ihn hat (`holder`). Er wird neben dieser Figur gezeichnet und wandert mit ihr.
- Setzen: Ball auf eine Figur ziehen, Ball nahe einer Figur setzen oder „Hat den Ball“ in der Auswahl anhaken. Lösen: Ball wegziehen oder Haken entfernen.

**Reihenfolge und Animation**
- Jede Aktion hat eine Nummer (`order`). Gleiche Nummern laufen gleichzeitig.
- Neue Linien bekommen die nächste Nummer nach der letzten Aktion derselben Spielerin (als Absenderin oder Empfängerin). Linien ohne Bezug starten bei 1.
- Ausnahmen: Ein Pass in den Lauf hat dieselbe Nummer wie der Laufweg. Ein Laufweg oder Dribbling, das an einem Block vorbeigeht, kommt nach dem Block.
- Nummern stehen an den Linien, sobald ein Schritt mehr als eine Gruppe hat (die ausgewählte Linie zeigt sie immer). Ändern lässt sich die Nummer in der Auswahl.
- Die Animation spielt Gruppe für Gruppe:
  - Laufwege brauchen je nach Länge 0,8 bis 1,3 s, Pässe 0,5 s. Zwischen den Gruppen gibt es 0,3 s Pause.
  - Erledigte Linien werden blass.
  - Ein Pass in den Lauf kommt genau an, wenn die Empfängerin ankommt.
  - Bei einer Übergabe holt sich die Empfängerin den Ball ab.
  - Wurde der Folgeschritt von Hand verändert, rutschen die Figuren am Ende an ihren Platz, z. B. die Zone.
- Bei „Bewegung reduzieren“ springt die Darstellung gruppenweise.
- „Neuer Schritt“ nutzt dieselben Regeln wie die Animation. Beides passt also immer zusammen.

**Linien bearbeiten**
- Eine ausgewählte Linie zeigt Griffe für Anfang, Ende und Knickpunkte. Am Handy sind sie mindestens 44 px groß.
- Doppeltipp auf die Linie fügt einen Knickpunkt ein, Doppeltipp auf einen Griff entfernt ihn.
- Anfang und Ende docken beim Loslassen an.
- Das Verschieben der ganzen Linie geht nur bei Linien, die nicht an einer Figur hängen.
- In der Auswahl:
  - Linienart ändern (die Form bleibt erhalten)
  - Reihenfolge
  - Pass „Gerade / Bogen“
  - Farbe (bei Linien ohne Figur)
  - Richtung umkehren
  - Entfernen
- Jeder Schritt lässt sich einzeln rückgängig machen.

**Darstellung**
- Pfeilspitze 3 × 2,6 Einheiten. Die Richtung kommt aus den letzten 3 Einheiten der Kurve.
- Dribbling-Zickzack mit ganzer Wellenzahl (Wellenlänge etwa 1,6 bis 2,2). Kurze Dribblings bekommen kürzere, flachere Wellen, schon ab 4 Einheiten mindestens zwei.
- Block-Balken: zur Zielfigur bzw. zur nächsten Gegenspielerin am Ende ausgerichtet, sonst quer zur Linie.
- Neue Symbole:
  - Übergabe: Linie mit Doppelstrich in der Mitte und Pfeilspitze, Taste U
  - Wurf: Doppellinie mit Pfeilspitze, Taste W
  - Verteidigungsschritt: Linie mit Querstrichen und Pfeilspitze, Taste G
- Vorschaubilder (Bibliothek, Planer, Schritt-Leiste) zeichnen Striche 1,1 statt 0,7 dick und Spitzen 1,6-fach. Gesteuert wird das über die CSS-Klasse `sm`.
- Legende in der Seitenleiste, ein- und ausklappbar.

**Daten**
- Neue Felder:
  - Linie: `from`, `to`, `order`, `curved`
  - Ball: `holder`
  - Neue Linienarten: `handoff`, `shot`, `slide`
- Alte Einträge laden weiter. Fehlende Felder werden beim Laden nur im Speicher aus den alten Nähe-Regeln ergänzt. Zurückgeschrieben wird erst beim eigenen Speichern.
- Alle 14 Beispiele haben die Felder ausdrücklich gesetzt.
- Einige Beispiele wurden dabei verbessert:
  - Laufwege führen nicht mehr durch Figuren (Horns, 3-gegen-3, Ausblocken).
  - Würfe statt Pässe zum Korb (Ausblocken, Zickzack, Korbleger, Closeout, 2-gegen-1).
  - Ein Pass im Bogen um die Zone.
  - Verteidigungsschritte (Closeout, 2-gegen-1).

## Was sich in der Bedienung ändert
- Die Werkzeugleiste hat drei neue Werkzeuge: Übergabe, Wurf, Verteidigungsschritt.
- Angedockte Linien werden über ihre Griffe bearbeitet, nicht mehr als Ganzes verschoben.
- Ein gebogen gezeichneter Pass bleibt ein Bogen. „Gerade“ in der Auswahl macht ihn gerade.

## Bewusst nicht umgesetzt
- Lücken an Linienkreuzungen (im Prompt optional). Auf der türkisen Zone würde der Lücken-Rand als heller Saum auffallen.

## Geprüft
- Logik in Node:
  - „Neuer Schritt“ ergibt für alle Beispiele die gespeicherten Folgeschritte. Ausnahmen sind nur gewollte Handänderungen: Zone, Rebound nach dem Wurf.
  - Alte Beispiele ergeben dieselben Folgeschritte wie die alte Version.
  - Zickzack, Kantenabstand und Block-Ausrichtung stimmen.
- Browser, Desktop: alle 12 Testfälle aus dem Prompt.
- Browser, Handy 390 px mit Touch: Zeichnen, Andocken, Griff ziehen; keine horizontale Scrollleiste.
- Alter Eintrag im Browser-Speicher: wird angezeigt, abgespielt und auf der Tafel ergänzt, ohne den gespeicherten Eintrag zu verändern.
- Keine Konsolenfehler, auch nicht im dunklen Modus und bei „Bewegung reduzieren“.

## Nachtrag: Pfeile von Punkt zu Punkt, leichte Bögen mit Assistenz

- **Zeichnen = Punkt zu Punkt.** Jeder Pfeil geht vom Startpunkt (Figur oder Linienende) zu dem Punkt, an dem der Finger loslässt. Den Weg dazwischen folgt er nicht nach.
- **Gerade ist Standard.** Ein ungefähr gerade gezogener Strich ergibt einen geraden Pfeil, auch wenn die Hand zittert.
- **Leichter Bogen, assistiert.** Wird der Strich sichtbar im Bogen gezogen, entsteht ein einziger, gleichmäßiger Bogen zur selben Seite:
  - Erkannt wird ein Bogen ab einer Ausbuchtung von 7 % der Länge, mindestens 30 cm auf dem Feld und mindestens 10 Bildschirmpixel. Gemessen wird über die Fläche zwischen Strich und Luftlinie, Zittern hebt sich dabei auf.
  - Die Krümmung ist auf 20 % der Länge begrenzt. Auch ein stark gezogener Bogen wird nur leicht gekrümmt.
  - Der Scheitel liegt etwa in der Mitte (zwischen 35 % und 65 % der Strecke).
  - Ein S-förmiger Strich ergibt einen geraden Pfeil.
  - Schon die Vorschau beim Zeichnen zeigt den fertigen Bogen.
- Der Bogen gilt für Laufweg, Dribbling, Pass, Block und Verteidigungsschritt. Übergabe und Wurf sind immer gerade, nur **Freihand** folgt dem Strich.
- Kurven aus drei Punkten werden als gleichmäßiger Bogen gezeichnet, ohne Spitze am Scheitel. Das gilt auch für Linien, die mit dem + gebogen wurden.
- Ein Strich, der fast wieder am Start endet (kürzer als 40 cm Luftlinie), erzeugt keinen Pfeil.
- **Danach fein anpassen:**
  - Eine ausgewählte Linie zeigt in der Mitte jedes Stücks ein **+**. Wer daran zieht, biegt den Pfeil an dieser Stelle. Ein bloßes Antippen ändert nichts.
  - Ein Doppeltipp auf einen Punkt nimmt ihn wieder weg.
  - Start und Ende lassen sich an ihren Griffen verschieben und docken dabei an Figuren an.
  - Am Handy ist das + mindestens 44 px groß.
- **Gerade / Bogen** im Linienfeld gibt es für alle Pfeilarten außer Übergabe, Wurf und Freihand.
- Rückgängig (Strg+Z) macht jeden Schritt einzeln rückgängig.

## Nachtrag: Ball wechselt mit dem Pass (Dezember 2026)

**Wunsch:** Ist ein Pass eingezeichnet, soll der Ball im nächsten Schritt bei der Empfängerin sein, wo immer das möglich ist.

**Bisher** wechselte der Ball nur, wenn der Pass genau an einer Figur andockte und der Ball an der Passgeberin hing. Ein Schritt, der schon vor dem Pass angelegt war, blieb unverändert.

**Jetzt:**
- **Pass knapp daneben:** Endet ein Pass bis etwa 1,2 m neben einer Mitspielerin, bekommt sie den Ball. Gezählt wird dort, wo sie nach ihrem eigenen Laufweg steht. Verteidiger:innen bekommen den Ball so nie; ein Pass ins Leere bleibt ein freier Ball an der Pfeilspitze.
- **Ball nur daneben:** Liegt der Ball neben der Passgeberin, ohne an ihr zu hängen, wird er trotzdem gepasst.
- **Pass beginnt am Ball statt an der Figur:** Dann gilt die Figur, die den Ball hat, als Passgeberin.
- **Zwei Pässe mit derselben Nummer, die aufeinander aufbauen:** Sie werden in der Reihenfolge ausgeführt, die funktioniert.
- **Folgeschritt gibt es schon:** Wird in einem Schritt ein Pass gezeichnet, geändert oder gelöscht, zieht der Ball im nächsten Schritt mit, und eine kurze Meldung sagt, wer ihn jetzt hat.
  - Das passiert nur, wenn die Empfängerin dort auch vorkommt und der Ball dort noch so liegt, wie der Schritt ihn vorher hinterlassen hat.
  - Einen Ball, den du im nächsten Schritt von Hand woanders hingelegt hast, lässt die App in Ruhe.
  - Rückgängig nimmt beides zusammen zurück.
- „Neuer Schritt“ und die Animation nutzen dieselben Regeln.

**Geprüft:**
- 8 Fälle direkt am Ablauf-Modell: angedockt, 1 m daneben, nur Verteidiger in der Nähe, Pass in den Lauf, loser Ball, Pass ab dem Ball, zwei Pässe mit derselben Nummer in umgekehrter Reihenfolge, Pass ins Leere.
- In der App: Pass in Schritt 1 zeichnen ändert den bestehenden Schritt 2; Pass löschen gibt den Ball zurück; ein von Hand gelegter Ball bleibt; Rückgängig; „Neuer Schritt“ nach einem Pass knapp neben die Empfängerin.
- Alle bisherigen Tests (Ablauf der Beispiele, Bedienung, Pfeile, Dunkel, Video) laufen weiter durch.
