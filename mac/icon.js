// node icon.js – draws the Mac icon (the logo on petrol, in the Mac's rounded square with its margin and
// shadow) and packs it into icon.icns. Run it again only when the logo changes.
let pw;try{pw=require('playwright-core')}catch(e){pw=require('playwright')}
const fs=require('fs'),path=require('path');
const PETROL='#2f6b7d',ORANGE='#f0874f';
// the logo (half a court from above: the three-point line is the C, the paint stands in it; drawn on a 64 grid, its middle
// at 30.75/32), centred in the 1024 canvas at scale k
const mark=k=>`<g transform="translate(512 512) scale(${k}) translate(-30.75 -32)"><path d="M53 12H32a20 20 0 0 0 0 40h21" fill="none" stroke="#fff" stroke-width="7"/>`
 +`<path d="M53 24H37a8 8 0 0 0 0 16h16z" fill="${ORANGE}"/></g>`;
// the Mac's icon grid: an 824 square at 100, corner radius about 185, a soft shadow below
const SVG=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="100%" height="100%">
<defs><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity=".28"/></filter>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#367a8e"/><stop offset="1" stop-color="${PETROL}"/></linearGradient></defs>
<rect x="100" y="100" width="824" height="824" rx="185" fill="url(#g)" filter="url(#s)"/>${mark(9.4)}</svg>`;
// icns: a list of PNG pictures, each with its 4-letter type
const TYPES=[['icp4',16],['icp5',32],['icp6',64],['ic07',128],['ic08',256],['ic09',512],['ic10',1024],['ic11',32],['ic12',64],['ic13',256],['ic14',512]];
(async()=>{
 const br=await pw.chromium.launch(),p=await br.newPage(),png={};
 for(const size of [...new Set(TYPES.map(t=>t[1]))]){
  await p.setViewportSize({width:size,height:size});
  await p.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}div{width:${size}px;height:${size}px}</style><div>${SVG}</div>`);
  png[size]=await p.screenshot({omitBackground:true,clip:{x:0,y:0,width:size,height:size}});
 }
 await br.close();
 const parts=TYPES.map(([t,s])=>{const h=Buffer.alloc(8);h.write(t,0,'latin1');h.writeUInt32BE(png[s].length+8,4);return Buffer.concat([h,png[s]])});
 const body=Buffer.concat(parts),head=Buffer.alloc(8);head.write('icns',0,'latin1');head.writeUInt32BE(body.length+8,4);
 fs.writeFileSync(path.join(__dirname,'icon.icns'),Buffer.concat([head,body]));
 console.log('wrote icon.icns',body.length+8,'bytes');
})();
