# Entwürfe: Logo

Fünf Vorschläge, alle nebeneinander in `uebersicht.png`. `build.sh` benutzt diese Dateien nicht.

1 (Dreierlinie) war kurz in der App, jetzt ist es ein Logo der zweiten Runde (unten).

1. **Dreierlinie**: Halbes Feld von oben. Die Dreierlinie ist das C, die Zone steht darin.
2. **Fünf**: Fünf Spieler um die Dreierlinie bilden ein C, einer hat den Ball.
3. **Laufweg**: Ein Laufweg führt um einen Spieler herum und wird zum P.
4. **Korb**: Der Ball fällt durch den Ring, darunter das Netz.
5. **Ball und Plan**: Links der Ball, rechts derselbe Ball gestrichelt gezeichnet wie auf der Taktiktafel.

Je Entwurf vier Dateien: `-symbol` (App-Symbol), `-einfarbig` (nimmt mit `currentColor` die Textfarbe an), `-schriftzug-hell` und `-schriftzug-dunkel` (für hellen und dunklen Grund). Die Schrift ist in Pfade umgewandelt: Figtree bei 1, 2 und 5, Barlow Condensed bei 3 und 4.

## Zweite Runde: Dreierlinie und Ball als Kreis

In `kreis/`, nebeneinander in `kreis/uebersicht.png`: links die Dreierlinie mit der Zone, rechts ein halber Basketball, zusammen ein Kreis. 1 Hälften, 2 Aus einem Guss, 3 Eine Linie, 4 Zwei Flächen, 5 Schräg, 6 Guss, getrennt (wie 2, aber Zone und Ball durch einen Spalt getrennt). Dateien wie oben.

**6 (Guss, getrennt) ist in der App eingebaut** (`src/body.html`, `src/a7.js`, `src/app/icons.js`, `mac/icon.js`). Für 16 bis 32 px gibt es dort eine vereinfachte Fassung ohne die gebogene Naht.
