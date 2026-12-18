# Courtplan

Taktiktafel, Bibliothek, Trainingspläne und Video-Zeichnungen für Basketball. Courtplan läuft im Browser und als installierbare App auf PC, Tablet und Handy, auch offline.

**App:** https://pl-a11y-ctrl.github.io/courtplan/

- Installieren und Daten übertragen: [`INSTALLIEREN.md`](INSTALLIEREN.md)
- Was die App kann und wie sie gebaut ist: [`PLAN.md`](PLAN.md) und die Berichte `AENDERUNGEN-*.md`

## Bauen

```bash
sh build.sh
```

Das baut `index.html` (die Version für Claude, eine Datei) und den Ordner `dist/` (die App mit Manifest, Service Worker, Symbolen und eigenen Schriften). Bei jedem Push auf `main` baut GitHub die App neu und veröffentlicht `dist/` auf GitHub Pages (`.github/workflows/pages.yml`).

## Prüfen

Die Prüfprogramme in `tests/` laufen mit Node und Playwright (Chromium), zum Beispiel:

```bash
node tests/geraete-test.js
```

Persönliche Daten liegen nie im Repository, nur auf den Geräten.
