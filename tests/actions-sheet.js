// node tests/actions-sheet.js <out-folder> [id-prefix]: every action, every step, as the library dialog shows it, one
// sheet per group (<out>/pick-roll.png, bloecke-ohne-ball.png, uebergaben.png, schnitte.png, post.png) to check by eye
const {chromium}=require('playwright'),path=require('path'),fs=require('fs');
const OUT=process.argv[2],PRE=process.argv[3]||'a-';if(!OUT){console.error('usage: node tests/actions-sheet.js <out-folder> [id-prefix]');process.exit(2)}
const SLUG={'Pick & Roll':'pick-roll','Blöcke ohne Ball':'bloecke-ohne-ball','Übergaben':'uebergaben','Schnitte':'schnitte','Post':'post'};
(async()=>{fs.mkdirSync(OUT,{recursive:true});
 const br=await chromium.launch(),p=await br.newPage({viewport:{width:1280,height:900}});
 await p.goto('file://'+path.join(__dirname,'..','index.html')+'#bibliothek');await p.waitForTimeout(400);
 await p.click('#lf-kind [data-k="action"]');await p.waitForTimeout(150);
 const cards=await p.$$eval('#lib-grid .card',c=>c.map(x=>({id:x.dataset.open,k:x.querySelector('.k').textContent,h:x.querySelector('.h').textContent})).filter(x=>x.id.startsWith('a-')));
 const groups={};
 for(const c of cards.filter(c=>c.id.startsWith(PRE))){await p.click(`[data-open="${c.id}"]`);await p.waitForTimeout(150);
  const n=+((await p.textContent('#m-fi')).match(/von (\d+)/)||[0,1])[1],shots=[];
  for(let i=0;i<n;i++){shots.push((await p.locator('#m-svg').screenshot()).toString('base64'));if(i<n-1){await p.click('#m-next');await p.waitForTimeout(120)}}
  await p.keyboard.press('Escape');await p.waitForTimeout(120);
  const cat=c.k.split(' · ')[1];(groups[cat]=groups[cat]||[]).push({...c,shots})}
 for(const [cat,list] of Object.entries(groups)){const q=await br.newPage({viewport:{width:1400,height:600}});
  await q.setContent(`<style>body{font:14px system-ui;margin:12px}h2{margin:18px 0 4px}div{display:flex;gap:8px}img{width:300px;border:1px solid #ccc}</style><h1>${cat}</h1>`+
   list.map(a=>`<h2>${a.id} · ${a.h}</h2><div>${a.shots.map(s=>`<img src="data:image/png;base64,${s}">`).join('')}</div>`).join(''));
  await q.screenshot({path:path.join(OUT,(SLUG[cat]||'andere')+'.png'),fullPage:true});await q.close();console.log(cat,list.length)}
 await br.close()})();
