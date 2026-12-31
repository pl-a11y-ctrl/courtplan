// node tests/notizen-test.js – free notes in an own training block, after the logic of Apple Notes: lines of text, headings,
// bullets, numbers, checklist; Enter continues a list, Enter on an empty item ends it, Backspace at the start makes text,
// Tab indents, Markdown shortcuts, ticks, the old single-line note, the copied plan, the timer view (build first: sh build.sh).
// Ends with ALL NOTE CHECKS PASSED, or exit 1.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),introSeen=require('./intro-seen'),serve=require('./serve');
let URL; // index.html on http://localhost, set at the start
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const A=new Function(fs.readFileSync(path.join(__dirname,'..','src','a1.js'),'utf8')+'\nreturn {normLines,noteLines,noteNums,linesText,linesHTML};')();
const {normLines,noteLines,noteNums,linesText,linesHTML}=A;

// ---------- 1. the data
{
 const L=normLines([{k:'cl',x:'a',d:true,i:1},{k:'zzz',x:'<b>',d:true,i:2},{k:'t',x:'x\ny',i:2,d:true},null,5,{k:'ol',x:'n',i:9}]);
 ok(L.length===4&&L[0].d===true&&L[0].i===1,'lines: a checklist keeps tick and indent');
 ok(L[1].k==='t'&&!('d' in L[1])&&!('i' in L[1]),'lines: an unknown kind becomes text, no tick or indent on text');
 ok(L[2].x==='x y'&&!('i' in L[2]),'lines: line breaks inside a line are flattened');
 ok(L[3].i===2,'lines: indent is at most 2');
 ok(normLines('x').length===0&&normLines([{k:'t',x:'a'.repeat(5000)}])[0].x.length===1000&&normLines(Array(400).fill({k:'t',x:'a'})).length===300,'lines: no array → none, text and count are capped');
 const nn=noteNums(normLines([{k:'ol'},{k:'ol'},{k:'ol',i:1},{k:'ol',i:1},{k:'ol'},{k:'t'},{k:'ol'}]));
 ok(nn.join()==='1,2,1,2,3,0,1','numbers: count on, restart under an indent, restart after text ('+nn+')');
 ok(noteLines({note:'eins\nzwei'}).map(l=>l.x).join('|')==='eins|zwei'&&noteLines({note:'eins',lines:[{k:'h',x:'neu'}]})[0].k==='h','old note: becomes lines; lines win');
 ok(linesText(normLines([{k:'ul',x:'a'},{k:'cl',x:'b',d:true,i:1},{k:'cl',x:'c'},{k:'ol',x:'d'}])).join('/')==='• a/  ☑ b/☐ c/1. d','text: bullets, ticks, numbers');
 const h=linesHTML(normLines([{k:'t',x:'<img src=x onerror=1>'}]),false);ok(!/<img/.test(h)&&/&lt;img/.test(h),'html: text is escaped');
}

// ---------- 2. the editor
const board=p=>p.waitForTimeout(900).then(()=>p.evaluate(()=>JSON.parse(localStorage.getItem('courtplan.data.v1')||'{}').plans||[]));
(async()=>{
 const srv=await serve();URL=srv.url+'index.html';
 const br=introSeen(await chromium.launch());
 try{
  const ctx=await br.newContext({viewport:{width:1366,height:860}}),p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(URL+'#training');await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForTimeout(600);
  await p.click('#p-new2');await p.waitForTimeout(300);
  await p.click('[data-quick="4"]');await p.waitForTimeout(300);
  const vals=()=>p.$$eval('.blk .nlt',a=>a.map(t=>t.value)),kinds=()=>p.$$eval('.blk .nl',a=>a.map(d=>d.className.replace(/\bnl\b/,'').trim()));
  ok((await vals()).length===1&&await p.$('.blk .nbar')!==null,'own block: one empty line and a format bar');
  ok(await p.$('.blk input[data-f="note"]')===null,'own block: the one-line note field is gone');
  await p.click('.blk .nlt');
  await p.keyboard.type('# Aufbau');await p.keyboard.press('Enter');
  ok((await kinds())[0].startsWith('k-h')&&(await vals())[0]==='Aufbau','shortcut: "# " makes a heading');
  ok((await kinds())[1].startsWith('k-t'),'enter after a heading: text');
  await p.keyboard.type('- Hütchen');await p.keyboard.press('Enter');await p.keyboard.type('Bälle');await p.keyboard.press('Enter');
  ok((await kinds()).slice(1,4).every(k=>k.startsWith('k-ul')),'enter in a list continues the list');
  await p.keyboard.press('Tab');await p.keyboard.type('Gelbe');
  ok((await kinds())[3].includes('in1'),'tab: the empty item steps in and takes text');
  await p.keyboard.press('Enter');await p.keyboard.press('Enter');
  ok((await kinds())[4].startsWith('k-ul')&&!(await kinds())[4].includes('in1'),'enter on an empty indented item steps out one level');
  await p.keyboard.press('Enter');
  ok((await kinds())[4].startsWith('k-t'),'enter on an empty item ends the list');
  await p.keyboard.type('[] Pinnen holen');await p.keyboard.press('Enter');await p.keyboard.type('Trikots');
  ok((await kinds()).slice(4,6).every(k=>k.startsWith('k-cl')),'shortcut "[] ": checklist, and it continues');
  await p.click('.blk .ck >> nth=0');
  ok(await p.$eval('.blk .ck',e=>e.getAttribute('aria-checked'))==='true'&&(await kinds())[4].includes('dn'),'a tap on the circle ticks the item');
  // backspace at the start: list → text → joins the line above
  await p.keyboard.press('Home');await p.keyboard.press('Backspace');
  ok((await kinds())[5].startsWith('k-t'),'backspace at the start of a list item: plain text');
  await p.keyboard.press('Backspace');
  ok((await vals()).length===5&&(await vals())[4]==='Pinnen holenTrikots','backspace at the start of text: joins the line above ('+(await vals())[4]+')');
  // the format bar
  await p.keyboard.press('Home');await p.click('.blk .nb[data-nk="ol"]');
  ok((await kinds())[4].startsWith('k-ol'),'format bar: numbered list');
  await p.click('.blk .nb[data-nk="ol"]');
  ok((await kinds())[4].startsWith('k-t'),'format bar: the same button again turns it back to text');
  await p.click('.blk .nb[data-nk="s"]');
  ok((await kinds())[4].startsWith('k-s'),'format bar: subheading');
  // paste of several lines
  await p.evaluate(()=>{const ta=document.querySelector('.blk .nlt[data-i="4"]');ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);
   const dt=new DataTransfer();dt.setData('text','eins\nzwei\ndrei');ta.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}))});
  ok((await vals()).slice(-3).join('|')==='Pinnen holenTrikotseins|zwei|drei','paste: several lines become several lines');
  // saved
  const pl=await board(p),b=pl[0].blocks[0];
  ok(Array.isArray(b.lines)&&b.lines[0].k==='h'&&b.lines[0].x==='Aufbau'&&b.lines.some(l=>l.k==='cl'||l.k==='ul'),'saved: the lines are in the plan');
  ok(b.lines.every(l=>['t','h','s','ul','ol','cl'].includes(l.k)),'saved: only known kinds');
  // copied text
  const txt=await p.evaluate(pp=>planText(pp),pl[0]);
  ok(/Aufbau/.test(txt)&&/• Hütchen/.test(txt)&&/\n\s+  • Gelbe/.test(txt),'copied plan: headings, bullets and indent are in the text');
  // reload: still there
  await p.reload();await p.waitForTimeout(700);
  ok((await vals()).length>=7&&(await vals())[0]==='Aufbau','after a reload the note is still there');
  // timer view
  await p.click('.blk .nlt >> nth=-1');await p.click('.blk .nb[data-nk="cl"]');await p.click('.blk .ck');await p.waitForTimeout(100);
  await p.click('#p-live');await p.waitForTimeout(400);
  ok(await p.$eval('#l-note',e=>/Aufbau/.test(e.textContent)&&!!e.querySelector('.k-h')),'timer: the note is shown with its headings');
  await p.click('#l-note .ck >> nth=0');
  const pl2=await board(p);ok(pl2[0].blocks[0].lines.filter(l=>l.k==='cl'&&l.d).length===0,'timer: a tap on the circle takes the tick off again');
  await p.click('#l-close');
  // an old plan with a one-line note
  await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('courtplan.data.v1'));d.plans[0].blocks.push({id:'old1',itemId:null,title:'Alt',cat:'Spielform',minutes:5,note:'Gruppen A/B'});localStorage.setItem('courtplan.data.v1',JSON.stringify(d))});
  await p.reload();await p.waitForTimeout(1500);
  ok((await p.$$eval('.blk[data-b="old1"] .nlt',a=>a.map(t=>t.value))).join()==='Gruppen A/B','old note: shown as the first line');
  ok(!errs.length,'no page errors '+errs.join(' | '));
  await ctx.close();
 }catch(e){ok(false,e.message.split('\n')[0])}
 finally{await br.close();srv.close()}
 console.log(fails?fails+' FAILED':'ALL NOTE CHECKS PASSED');process.exit(fails?1:0);
})();
