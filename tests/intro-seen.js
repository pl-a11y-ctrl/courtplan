// The app shows its introduction only on the very first start, and its loading screen once per opened app. The other checks
// start with empty storage, so every browser context they open marks both as seen before each load of a page, also after
// localStorage.clear() and a reload.
// Use: const br=introSeen(await chromium.launch()). introSeen.noSplash(br) leaves out only the loading screen
// (tests/onboarding-test.js); tests/ladebildschirm-test.js uses neither.
const mark=(br,f)=>{
 const make=br.newContext.bind(br);
 br.newContext=async o=>{const ctx=await make(o);await ctx.addInitScript(f);return ctx};
 br.newPage=async o=>(await br.newContext(o)).newPage();
 return br;
};
module.exports=br=>mark(br,()=>{try{localStorage.setItem('courtplan.intro','1');sessionStorage.setItem('courtplan.splash','1')}catch(e){}});
module.exports.noSplash=br=>mark(br,()=>{try{sessionStorage.setItem('courtplan.splash','1')}catch(e){}});
