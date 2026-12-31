// node icon.js – draws the Mac icon (the logo on petrol, in the Mac's rounded square with its margin and
// shadow) and packs it into icon.icns. Run it again only when the logo changes.
let pw;try{pw=require('playwright-core')}catch(e){pw=require('playwright')}
const fs=require('fs'),path=require('path');
const PETROL='#2f6b7d',ORANGE='#f0874f';
// the logo (left the three-point line with the paint, right half a basketball, together a circle; drawn on a 64 grid,
// radius 24), centred in the 1024 canvas at scale k: [line, paint and ball]. SMALL has wider gaps and no curved seam, for 16 to 32 px.
const LOGO=['M30.5 8.05A24 24 0 0 0 30.5 55.95V49.44A17.5 17.5 0 0 1 30.5 14.56z',
 'M30.5 25H26a7 7 0 0 0 0 14H30.5zM33.5 8.05A24 24 0 0 1 47.33 13.54C45.32 18.43 44.24 24.42 44.09 30.5H33.5zM49.64 15.73A24 24 0 0 1 55.95 30.5H46.95C47.09 25.25 47.99 20.07 49.64 15.73zM33.5 55.95A24 24 0 0 0 47.33 50.46C45.32 45.57 44.24 39.58 44.09 33.5H33.5zM49.64 48.27A24 24 0 0 0 55.95 33.5H46.95C47.09 38.75 47.99 43.93 49.64 48.27z'];
const SMALL=['M30 8.08A24 24 0 0 0 30 55.92V48.38A16.5 16.5 0 0 1 30 15.62z',
 'M30 25.5H26.5a6.5 6.5 0 0 0 0 13H30zM34 8.08A24 24 0 0 1 55.92 30H34zM34 55.92A24 24 0 0 0 55.92 34H34z'];
const mark=(k,[line,ball]=LOGO)=>`<g transform="translate(512 512) scale(${k}) translate(-32 -32)"><path d="${line}" fill="#fff"/><path d="${ball}" fill="${ORANGE}"/></g>`;
// the Mac's icon grid: an 824 square at 100, corner radius about 185, a soft shadow below
const svg=small=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="100%" height="100%">
<defs><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity=".28"/></filter>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#367a8e"/><stop offset="1" stop-color="${PETROL}"/></linearGradient></defs>
<rect x="100" y="100" width="824" height="824" rx="185" fill="url(#g)" filter="url(#s)"/>${small?mark(13,SMALL):mark(10.3)}</svg>`;
// icns: a list of PNG pictures, each with its 4-letter type
const TYPES=[['icp4',16],['icp5',32],['icp6',64],['ic07',128],['ic08',256],['ic09',512],['ic10',1024],['ic11',32],['ic12',64],['ic13',256],['ic14',512]];
(async()=>{
 const br=await pw.chromium.launch(),p=await br.newPage(),png={};
 for(const size of [...new Set(TYPES.map(t=>t[1]))]){
  await p.setViewportSize({width:size,height:size});
  await p.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}div{width:${size}px;height:${size}px}</style><div>${svg(size<=32)}</div>`);
  png[size]=await p.screenshot({omitBackground:true,clip:{x:0,y:0,width:size,height:size}});
 }
 await br.close();
 const parts=TYPES.map(([t,s])=>{const h=Buffer.alloc(8);h.write(t,0,'latin1');h.writeUInt32BE(png[s].length+8,4);return Buffer.concat([h,png[s]])});
 const body=Buffer.concat(parts),head=Buffer.alloc(8);head.write('icns',0,'latin1');head.writeUInt32BE(body.length+8,4);
 fs.writeFileSync(path.join(__dirname,'icon.icns'),Buffer.concat([head,body]));
 console.log('wrote icon.icns',body.length+8,'bytes');
})();
