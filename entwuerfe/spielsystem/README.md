# Entwürfe: Bereich „Spielsystem“

Drei Vorschläge mit demselben Beispielinhalt: A Spielbuch, B Übersicht, C Wenn und Dann. Dazu S, das Spielblatt für die Bank, das zu allen dreien passt. Nicht Teil der App, `build.sh` benutzt sie nicht.

Zum Ansehen in einer Kopie von `dist/index.html`: den Inhalt von `entwurf.js` vor das letzte `}</script>` setzen, dazu `window.systemDraft=systemDraft`, und `entwurf.css` als letztes Stylesheet laden (die Content-Security-Policy muss dafür aus sein). Dann in der Konsole `systemDraft('A')`, `'B'`, `'C'` oder `'S'`. Die Knöpfe haben noch keine Funktion.

**A ist in der App eingebaut** (`src/g1.js`, Abschnitt „playing system“ in `src/head.html`).
