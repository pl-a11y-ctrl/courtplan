// node tests/field-eval.js <case> <from> <to> [json-arg]: runs a test case over seeds, one JSON line per seed
const {chromium}=require('playwright');
(async()=>{const [cs,from,to,arg]=process.argv.slice(2);const b=await chromium.launch();const p=await b.newPage();
 p.on('pageerror',e=>console.error('PAGEERR',e.message));
 await p.goto('file://'+__dirname+'/eval.html');
 for(let s=+from;s<=+to;s++){const r=await p.evaluate(([cs,s,arg])=>CASES[cs](s,arg?JSON.parse(arg):undefined),[cs,s,arg]);console.log(JSON.stringify(r))}
 await b.close()})();
