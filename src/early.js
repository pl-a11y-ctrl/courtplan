// before the first paint: the output window of a presentation is marked (src/p1.js) and nothing is kept for it; the chosen light or dark mode, and the loading screen (once per opened app, not after a reload)
(()=>{const r=document.documentElement,out=/[?&]ausgabe=/.test(location.search);let s=null;if(out)r.dataset.out='';
try{const t=JSON.parse(localStorage.getItem('courtplan.hud')||'{}').theme;if(t==='light'||t==='dark')r.dataset.theme=t}catch(e){}
if(!out)try{s=sessionStorage.getItem('courtplan.splash');sessionStorage.setItem('courtplan.splash','1')}catch(e){}
if(!s&&!out)r.dataset.splash='wait'})();
