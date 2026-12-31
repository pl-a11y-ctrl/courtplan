# Entwürfe: Zeichen der Taktiktafel

Drei Vorschläge (A Lichtkante, B Milchglas, C Draufsicht). Nicht Teil der App, `build.sh` benutzt sie nicht.

Zum Ausprobieren in einer Kopie: `common.js` und danach `A.js`, `B.js` oder `C.js` an `src/a1.js` anhängen, die passende
`.css` ans Ende des Stylesheets in `src/head.html`. Die Verläufe `sv-gw` (Schein von unten), `sv-bl` (Licht auf dem Ball)
und `sv-sh` (Schatten) gehören als `radialGradient` neben `gl-t3` in `src/body.html`. `scene.js` ist die Beispielszene.

```html
<radialGradient id="sv-gw" cx=".5" cy="1.12" r=".85"><stop stop-color="currentColor" stop-opacity=".62"/><stop offset=".45" stop-color="currentColor" stop-opacity=".2"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>
<radialGradient id="sv-bl" cx=".34" cy=".26" r=".9"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3a1a08" stop-opacity=".45"/></radialGradient>
<radialGradient id="sv-sh"><stop offset=".7" stop-opacity=".38"/><stop offset="1" stop-opacity="0"/></radialGradient>
```
