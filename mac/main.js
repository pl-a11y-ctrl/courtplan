// Courtplan for the Mac: a window of its own that opens Courtplan from its address on the web.
// The page's service worker keeps the app on the Mac: after the first start it runs without internet, and new versions
// arrive from the website by themselves („Neue Version bereit“). Data stay on the Mac (IndexedDB of this app).
const {app,BrowserWindow,Menu,screen,shell,session,nativeTheme}=require('electron');
const path=require('path');

const START=process.env.COURTPLAN_URL||'https://pl-a11y-ctrl.github.io/courtplan/';
const HOME=new URL(START);
// only Courtplan's own pages open in the window: same origin and below its folder
const inApp=u=>{try{const x=new URL(u);return x.origin===HOME.origin&&x.pathname.startsWith(HOME.pathname)}catch(e){return false}};
// what the page may never ask for (it uses the clipboard, keeping the screen on and its storage)
const DENY=new Set(['media','geolocation','notifications','midi','midiSysex','display-capture','mediaKeySystem','hid','serial','usb',
 'idle-detection','window-management','pointerLock','keyboardLock','openExternal','speaker-selection']);

if(!app.requestSingleInstanceLock())app.quit();
let win=null,out=null;
// the one second window the page may open: the output of a presentation (only the court and the note), on the other screen
// in full screen when there is one
const isOut=u=>{try{return inApp(u)&&new URL(u).searchParams.has('ausgabe')}catch(e){return false}};
function outOpts(){
 const here=screen.getDisplayMatching(win.getBounds()),d=screen.getAllDisplays().find(x=>x.id!==here.id);
 return {title:'Courtplan Ausgabe',autoHideMenuBar:true,minWidth:320,minHeight:240,backgroundColor:nativeTheme.shouldUseDarkColors?'#13161a':'#f6f6f4',
  ...(d?{...d.bounds,fullscreen:true}:{width:1280,height:720}),webPreferences:{contextIsolation:true,sandbox:true,nodeIntegration:false,spellcheck:false}};
}

function open(){
 win=new BrowserWindow({width:1280,height:820,minWidth:360,minHeight:480,title:'Courtplan',show:false,
  backgroundColor:nativeTheme.shouldUseDarkColors?'#13161a':'#f6f6f4',
  webPreferences:{contextIsolation:true,sandbox:true,nodeIntegration:false,spellcheck:false}});
 win.once('ready-to-show',()=>win.show());
 // the window keeps its name (the page's title is longer)
 win.on('page-title-updated',e=>e.preventDefault());
 win.on('closed',()=>{win=null;if(out&&!out.isDestroyed())out.close()});
 const wc=win.webContents;
 // links to other addresses open in the browser, never in this window
 wc.setWindowOpenHandler(({url})=>{if(isOut(url)&&!out)return {action:'allow',overrideBrowserWindowOptions:outOpts()};if(/^(https?|mailto):/.test(url)&&!inApp(url))shell.openExternal(url);return {action:'deny'}});
 wc.on('will-navigate',(e,url)=>{if(inApp(url))return;e.preventDefault();if(/^(https?|mailto):/.test(url))shell.openExternal(url)});
 wc.on('did-create-window',w=>{out=w;w.on('closed',()=>{out=null});w.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  w.webContents.on('will-navigate',(e,url)=>{if(!isOut(url))e.preventDefault()})});
 // the very first start without internet: a page that says so and tries again
 wc.on('did-fail-load',(e,code,desc,url,main)=>{if(main&&code!==-3&&inApp(url))win.loadFile(path.join(__dirname,'offline.html'),{query:{u:START+'#tafel'}})});
 win.loadURL(START+'#tafel');
}

function menu(){
 const mac=process.platform==='darwin';
 // the page has its own Cmd+Z, Cmd+Y (undo, redo), Cmd+S (save) and Cmd+, (settings): the menu leaves them alone
 return Menu.buildFromTemplate([
  ...(mac?[{label:'Courtplan',submenu:[{role:'about',label:'Über Courtplan'},{type:'separator'},{role:'hide',label:'Courtplan ausblenden'},
   {role:'hideOthers',label:'Andere ausblenden'},{role:'unhide',label:'Alle einblenden'},{type:'separator'},{role:'quit',label:'Courtplan beenden'}]}]:[]),
  {label:'Bearbeiten',submenu:[{role:'cut',label:'Ausschneiden'},{role:'copy',label:'Kopieren'},{role:'paste',label:'Einsetzen'},{role:'selectAll',label:'Alles auswählen'}]},
  {label:'Ansicht',submenu:[{role:'reload',label:'Neu laden'},{type:'separator'},{role:'resetZoom',label:'Originalgröße'},{role:'zoomIn',label:'Vergrößern'},
   {role:'zoomOut',label:'Verkleinern'},{type:'separator'},{role:'togglefullscreen',label:'Vollbild'}]},
  {label:'Fenster',submenu:[{role:'minimize',label:'Im Dock ablegen'},{role:'zoom',label:'Zoomen'},...(mac?[{type:'separator'},{role:'front',label:'Alle nach vorne bringen'}]:[]),
   {type:'separator'},{role:'close',label:'Fenster schließen'}]}
 ]);
}

app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
app.whenReady().then(()=>{
 const ok=(wc,perm,url)=>!DENY.has(perm)&&inApp(url||(wc&&wc.getURL())||'');
 session.defaultSession.setPermissionRequestHandler((wc,perm,cb,d)=>cb(ok(wc,perm,d&&d.requestingUrl)));
 session.defaultSession.setPermissionCheckHandler((wc,perm,origin)=>ok(wc,perm,origin&&origin+HOME.pathname));
 app.setAboutPanelOptions({applicationName:'Courtplan',applicationVersion:app.getVersion(),copyright:'Taktiktafel, Bibliothek, Training und Video für Basketball'});
 Menu.setApplicationMenu(menu());
 open();
 app.on('activate',()=>{if(!win)open()});
});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()});
