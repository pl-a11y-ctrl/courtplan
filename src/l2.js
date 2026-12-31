// ---------- the picture of a category: what a video shows as long as it has no picture of its own.
// The pictures are src/app/drills/*.webp (480 x 360), rendered by entwuerfe/drillbilder. The app loads them as files of
// its own, the Claude build carries them inside (DRILLPIC, written by build.sh). A category without one shows the ball.
const DRILLS={'Wurftechnik':'wurftechnik','Beinarbeit':'beinarbeit','Ballhandling':'ballhandling','Athletik':'athletik','Beweglichkeit':'beweglichkeit',
 'Aufwärmen':'aufwaermen','Dribbling':'dribbling','Passen':'passen','Korbleger':'korbleger','Wurf':'wurf','Verteidigung':'verteidigung','Rebound':'rebound',
 'Schnellangriff':'schnellangriff','Angriff Mann-Mann':'mann-mann','Angriff Zone':'zone','Einwurf':'einwurf','Spielform':'spielform'};
const vCatArt=cat=>{const k=Object.hasOwn(DRILLS,cat)?DRILLS[cat]:'ball';return `<img class="vca" src="${APP_MODE==='app'?`drills/${k}.webp`:DRILLPIC[k]}" alt="" decoding="async">`};
