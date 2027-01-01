// before the first paint: the chosen light or dark mode, and the loading screen (once per opened app, not after a reload)
(()=>{const r=document.documentElement;let s=null;
try{const t=JSON.parse(localStorage.getItem('courtplan.hud')||'{}').theme;if(t==='light'||t==='dark')r.dataset.theme=t}catch(e){}
try{s=sessionStorage.getItem('courtplan.splash');sessionStorage.setItem('courtplan.splash','1')}catch(e){}
if(!s)r.dataset.splash='wait'})();
