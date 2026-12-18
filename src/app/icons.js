// node src/app/icons.js – draws the app icons from the logo of the header (the ball, on petrol) into src/app/icons/.
// Run it again only when the logo changes; build.sh copies the pictures into dist/.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const PETROL='#2f6b7d',ORANGE='#e2662c',OUT=path.join(__dirname,'icons');
// the ball of the logo (drawn on a 32 grid, radius 14), centred in a 512 square with radius r
const ball=(r,seam)=>`<g transform="translate(256 256) scale(${r/14}) translate(-16 -16)"><circle cx="16" cy="16" r="14" fill="${ORANGE}"/>`
 +`<path d="M2 16h28M16 2v28M6.5 6c5 5 5 15 0 20M25.5 6c-5 5-5 15 0 20" fill="none" stroke="${seam}" stroke-width="1.8" stroke-linecap="round"/></g>`;
const svg=body=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">${body}</svg>`;
const ART={
 any:svg(`<rect width="512" height="512" rx="112" fill="${PETROL}"/>${ball(168,PETROL)}`),   // rounded square, transparent corners
 full:svg(`<rect width="512" height="512" fill="${PETROL}"/>${ball(140,PETROL)}`),            // full bleed: maskable (ball inside the safe circle) and iOS
 fav:svg(ball(236,'#ffffff'))                                                                   // only the ball, for browser tabs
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
