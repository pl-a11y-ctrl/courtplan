# Bilder der Drill-Kategorien

Die Vorschaubilder der Videobibliothek (`src/app/drills/`), als 3D-Szenen in Blender gebaut: eine Figur mitten in der Bewegung, der Ball mit Bewegungsunschärfe und eine Lichtspur. Die Kamera steht tief, nah und leicht gekippt. Die unteren Ecken bleiben ruhig, dort liegen Abspielzeichen und Länge.

- `studio.py`: Figur, Ball, Korb, Boden, Licht und Kamera
- `scenes.py`: je Kategorie eine Szene; `mann` wird zu `mann-mann.webp`, `ball_` (für unbekannte Kategorien) zu `ball.webp`
- `export.py`: verkleinert und schreibt die WebP-Dateien

Blender als Python-Paket (`bpy`) und Pillow installieren, dann eine oder alle Szenen rendern und übernehmen. Danach `sh build.sh`.

```bash
W=560 SPP=72 python scenes.py wurf
```

```bash
python export.py
```

Eine neue Kategorie braucht eine Szene hier und eine Zeile in `DRILLS` in `src/l2.js`.
