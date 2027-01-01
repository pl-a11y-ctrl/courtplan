# Trainingsbilder (Blender)

18 gerenderte Bilder (4:3), eine Halle, ein Licht. Nichts davon ist in die App eingebaut.

- `gym.py` Halle, Korb, Ball, Licht, Kamera; `netsim.py` Netz-Physik
- `human.py` Spieler, Posen, Kleidung, Gelenk- und Kontaktprüfung (`AUDIT=1`)
- `scenes2.py` alle Szenen, `s10b.py` Bild „wurf", `s18.py` Bild „ball"
- `bvh.py`, `armfind.py` Bewegungsaufnahmen laden und durchsuchen
- `final.sh` rendert alles, `grade.py` Farbkorrektur

Die Pfade zeigen auf einen temporären Arbeitsordner und müssen vor einem neuen Lauf angepasst werden.
Nicht im Repo: `bodies.blend` (Körper) und die BVH-Aufnahmen.

## Quellen

- Körper: MakeHuman/MPFB-Assets (CC0)
- Bewegungen: The data used in this project was obtained from mocap.cs.cmu.edu.
  The database was created with funding from NSF EIA-0196217.
