// node src/app/icons.js – draws the app icons from the logo (on petrol) into src/app/icons/.
// Run it again only when the logo changes; build.sh copies the pictures into dist/.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const PETROL='#2f6b7d',ORANGE='#f0874f',OUT=path.join(__dirname,'icons');
// the logo (half a court from above: the three-point line is the C, the paint stands in it; drawn on a 64 grid, its middle
// at 30.75/32), centred in the 512 canvas at scale k
const mark=k=>`<g transform="translate(256 256) scale(${k}) translate(-30.75 -32)"><path d="M53 12H32a20 20 0 0 0 0 40h21" fill="none" stroke="#fff" stroke-width="7"/>`
 +`<path d="M53 24H37a8 8 0 0 0 0 16h16z" fill="${ORANGE}"/></g>`;
const svg=body=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">${body}</svg>`;
const ART={
 any:svg(`<rect width="512" height="512" rx="112" fill="${PETROL}"/>${mark(5.8)}`),   // rounded square, transparent corners
 full:svg(`<rect width="512" height="512" fill="${PETROL}"/>${mark(5.2)}`),            // full bleed: maskable (logo inside the safe circle) and iOS
 fav:svg(`<rect width="512" height="512" rx="112" fill="${PETROL}"/>${mark(8)}`)                                                    // the logo larger, for browser tabs
};
const LIST=[['icon-192.png','any',192],['icon-512.png','any',512],['maskable-512.png','full',512],['apple-touch-180.png','full',180],['favicon.png','fav',64]];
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
