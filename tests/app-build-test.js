// node tests/app-build-test.js – the two outputs of ./build.sh: index.html for Claude (as before) and dist/ for the
// installable app (own fonts, no Claude parts). Ends with ALL BUILD CHECKS PASSED, or exit 1.
const {chromium}=require('playwright'),introSeen=require('./intro-seen'),path=require('path'),fs=require('fs');
const ROOT=path.join(__dirname,'..'),DIST=path.join(ROOT,'dist');
let fails=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fails++};
const scripts=h=>(h.match(/<script>([\s\S]*?)<\/script>/g)||[]).join('\n');
// files the app may carry; nothing else belongs in dist/
const ALLOWED=/^(index\.html|manifest\.webmanifest|sw\.js|favicon\.(png|ico|svg)|icons\/[\w.-]+\.png|fonts\/[\w.-]+\.(woff2|css|txt)|drills\/[\w.-]+\.webp)$/;
const PICS=/const DRILLPIC=\{.*\};\n/;
const walk=(d,b='')=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name),b+e.name+'/'):[b+e.name]);

(async()=>{
 const app=path.join(DIST,'index.html');
 ok(fs.existsSync(app),'dist/index.html exists');
 if(!fs.existsSync(app)){console.log(`${fails} BUILD CHECKS FAILED`);process.exit(1)}
 const a=fs.readFileSync(app,'utf8'),c=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
 ok(/const APP_MODE='app'/.test(a),'app: APP_MODE is app');
 ok(/const APP_MODE='claude'/.test(c),'claude: APP_MODE is claude');
 ok(!a.includes('fonts.googleapis')&&!a.includes('fonts.gstatic'),'app: no fonts from the internet');
 ok(c.includes('fonts.googleapis'),'claude: fonts as before');
 ok(!/<claude-/.test(a),'app: no Claude parts in the page');
 ok(/<claude-people>/.test(c),'claude: Claude parts as before');
 ok(scripts(a).replace("APP_MODE='app'","")===scripts(c).replace("APP_MODE='claude'","").replace(PICS,''),'same program in both outputs, only APP_MODE and the pictures inside the Claude file differ');
 const inside=[...(PICS.exec(c)||[''])[0].matchAll(/"([\w-]+)":"data/g)].map(m=>m[1]+'.webp').sort().join();ok(inside&&inside===fs.readdirSync(path.join(DIST,'drills')).sort().join(),'the pictures of the categories: files in the app, inside the Claude file');
 const files=walk(DIST),bad=files.filter(f=>!ALLOWED.test(f));
 ok(!bad.length,'dist/ holds only app files '+bad.join(','));
 for(const f of ['fonts/fonts.css','fonts/OFL.txt'])ok(files.includes(f),'dist/'+f);
 ok(files.filter(f=>f.endsWith('.woff2')).length>=12,'six font styles in latin and latin-ext ('+files.filter(f=>f.endsWith('.woff2')).length+')');
 // offline: nothing but local files may load, and the fonts still show
 const br=introSeen(await chromium.launch()),ctx=await br.newContext(),p=await ctx.newPage(),errs=[],net=[];
 p.on('pageerror',e=>errs.push(e.message));
 await ctx.route('**/*',r=>{const u=r.request().url();if(u.startsWith('file:')||u.startsWith('data:')||u.startsWith('blob:'))return r.continue();net.push(u);return r.abort()});
 await p.goto('file://'+app+'#tafel');await p.waitForTimeout(800);
 const f=await p.evaluate(async()=>{const want=['400 16px Figtree','500 16px Figtree','600 16px Figtree','700 16px Figtree','600 16px "Barlow Condensed"','700 16px "Barlow Condensed"'];
  const got=[];for(const w of want){try{const l=await document.fonts.load(w,'Aä');got.push(w+':'+l.filter(x=>x.status==='loaded').length)}catch(e){got.push(w+':error')}}return got});
 ok(f.every(x=>/:[1-9]/.test(x)),'app offline: all six font styles load from the app '+JSON.stringify(f));
 ok(!net.length,'app: no request leaves the device '+net.slice(0,3).join(' '));
 // the bar at the top has no Video tab for now; the video area itself still opens at #video
 const nav=await p.$$eval('.nav a',l=>l.map(a=>a.textContent.trim()+' '+a.getAttribute('href')));
 ok(nav.join('|')==='Taktiktafel #tafel|Bibliothek #bibliothek|Training #training','app: the bar has Taktiktafel, Bibliothek and Training, no Video '+JSON.stringify(nav));
 await p.evaluate(()=>{location.hash='video'});await p.waitForTimeout(400);
 const vd=await p.evaluate(()=>({on:document.querySelector('#v-video').classList.contains('on'),file:!!document.querySelector('#v-file'),vis:document.querySelector('#v-video').getBoundingClientRect().height>0}));
 ok(vd.on&&vd.file&&vd.vis,'app: #video still opens the video area '+JSON.stringify(vd));
 ok(!errs.length,'app: no page errors '+errs.join(' | '));
 await br.close();
 console.log(fails?`${fails} BUILD CHECKS FAILED`:'ALL BUILD CHECKS PASSED');process.exit(fails?1:0);
})();
