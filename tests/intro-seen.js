// The app shows its introduction only on the very first start. The other checks start with empty storage, so every
// browser context they open marks it as seen before each load of a page, also after localStorage.clear() and a reload.
// Use: const br=introSeen(await chromium.launch()). tests/onboarding-test.js does not use it.
module.exports=br=>{
 const make=br.newContext.bind(br);
 br.newContext=async o=>{const ctx=await make(o);await ctx.addInitScript(()=>{try{localStorage.setItem('courtplan.intro','1')}catch(e){}});return ctx};
 return br;
};
