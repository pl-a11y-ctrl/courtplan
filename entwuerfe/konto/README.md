# Entwürfe: Einführung, Anmeldung, Abo und Konto

Drei Vorschläge mit demselben Inhalt: **A Spielzug** (das Feld bleibt immer stehen, der Text kommt von unten, ein Laufweg zeigt den Fortschritt), **B Karten** (die heutige Einführung weitergeführt, eine ruhige Seite nach der anderen), **C Merkzettel** (alles auf einer Seite zum Abhaken, Reihenfolge egal). Noch keiner ist eingebaut, `build.sh` benutzt sie nicht.

Bilder erzeugen, nach `sh build.sh`:

```bash
node entwuerfe/konto/bilder.js bilder
```

Gewählt: **B Karten**, ohne den Schritt „Zeichne deinen ersten Laufweg“. Ein Spielsystem anlegen geht nur mit Abo. Eingebaut in `src/k3.js` und `src/konto.html`.
