// node src/app/icons.js – draws the app icons from the logo (on petrol) into src/app/icons/.
// Run it again only when the logo changes, and then count VER up, here, in manifest.webmanifest and in head-app.html:
// browsers keep the icon of an installed app for as long as its address stays the same. build.sh copies the pictures into dist/.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const PETROL='#2f6b7d',ORANGE='#f0874f',OUT=path.join(__dirname,'icons');
// the logo (left the three-point line with the paint, right half a basketball, together a circle; drawn on a 64 grid,
// radius 24), centred in the 512 canvas at scale k: [line, paint and ball]. SMALL has wider gaps and no curved seam, for 16 to 32 px.
const LOGO=['M30.5 8.05A24 24 0 0 0 30.5 55.95V49.44A17.5 17.5 0 0 1 30.5 14.56z',
 'M30.5 25H26a7 7 0 0 0 0 14H30.5zM33.5 8.05A24 24 0 0 1 47.33 13.54C45.32 18.43 44.24 24.42 44.09 30.5H33.5zM49.64 15.73A24 24 0 0 1 55.95 30.5H46.95C47.09 25.25 47.99 20.07 49.64 15.73zM33.5 55.95A24 24 0 0 0 47.33 50.46C45.32 45.57 44.24 39.58 44.09 33.5H33.5zM49.64 48.27A24 24 0 0 0 55.95 33.5H46.95C47.09 38.75 47.99 43.93 49.64 48.27z'];
const SMALL=['M30 8.08A24 24 0 0 0 30 55.92V48.38A16.5 16.5 0 0 1 30 15.62z',
 'M30 25.5H26.5a6.5 6.5 0 0 0 0 13H30zM34 8.08A24 24 0 0 1 55.92 30H34zM34 55.92A24 24 0 0 0 55.92 34H34z'];
const mark=(k,[line,ball]=LOGO)=>`<g transform="translate(256 256) scale(${k}) translate(-32 -32)"><path d="${line}" fill="#fff"/><path d="${ball}" fill="${ORANGE}"/></g>`;
const svg=body=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">${body}</svg>`;
const ART={
 any:svg(`<rect width="512" height="512" rx="112" fill="${PETROL}"/>${mark(6.4)}`),   // rounded square, transparent corners
 full:svg(`<rect width="512" height="512" fill="${PETROL}"/>${mark(5.8)}`),            // full bleed: maskable (logo inside the safe circle) and iOS
 fav:svg(`<rect width="512" height="512" rx="112" fill="${PETROL}"/>${mark(8.8,SMALL)}`)                                                    // the small logo, for browser tabs
};
const VER='v3';
// 32 and 48 px are for the task bar: the small logo, which fills its square
const LIST=[['icon-32','fav',32],['icon-48','fav',48],['icon-192','any',192],['icon-512','any',512],['maskable-512','full',512],['apple-touch-180','full',180]].map(([n,...x])=>[`${n}-${VER}.png`,...x]).concat([['favicon.png','fav',64]]);
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const br=await chromium.launch(),p=await br.newPage();
 for(const [name,art,size] of LIST){
  await p.setViewportSize({width:size,height:size});
  await p.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}div{width:${size}px;height:${size}px}</style><div>${ART[art]}</div>`);
  await p.screenshot({path:path.join(OUT,name),omitBackground:true,clip:{x:0,y:0,width:size,height:size}});
  console.log('wrote',name,size);
 }
 await br.close();
})();
