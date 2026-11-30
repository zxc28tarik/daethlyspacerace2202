/* P0-02 — current release Map1 HUD acceptance, derived from UIUX-02 without historical Map4 entry. */
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const out=path.join(__dirname,'p0-map1-evidence');fs.mkdirSync(out,{recursive:true});
const viewports=[{width:1600,height:900,name:'desktop'},
 {width:1366,height:768,name:'laptop'},
 {width:1280,height:720,name:'hd'},
 {width:390,height:844,name:'narrow'}];
(async()=>{
 const browser=await chromium.launch({headless:true,args:[
  '--no-sandbox','--use-gl=angle','--use-angle=swiftshader',
  '--enable-webgl-software-rendering','--disable-dev-shm-usage']});
 const report=[],failures=[];
 try{
  for(const vp of viewports){
   const page=await browser.newPage({viewport:{width:vp.width,height:vp.height},deviceScaleFactor:1});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   try {
   const three=fs.readFileSync(require.resolve('three/build/three.min.js'),'utf8');
   await page.route('**/cdnjs.cloudflare.com/ajax/libs/three.js/**',r=>
    r.fulfill({status:200,contentType:'text/javascript',body:three}));
   await page.route('**/cdn.tailwindcss.com/**',r=>
    r.fulfill({status:200,contentType:'text/javascript',body:''}));
   await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).toString(),
     {waitUntil:'domcontentloaded',timeout:30000});
   await page.waitForFunction(()=>typeof state==='object'&&typeof selectMap==='function',null,{timeout:20000});
   assert.equal(await page.evaluate(()=>document.body.dataset.uiMode),'map1');
   await page.locator('#start-btn').click();
   await page.waitForFunction(()=>state.running&&state.raceTime>.08,null,{timeout:30000});
   const selectors=['#ui-flight-metrics-panel','#rank-text','#distance-text','#race-time-text',
    '#speed-text','#item-status','#ui-resources-panel','#shield-text','#energy-text',
    '#ui-score-panel','#laser-status','#stage-text'];
   // UIUX09 approved compact/detailed density contract supersedes UIUX02's
   // unconditional visibility rule. Preserve the rule for detailed mode and
   // require the essential flight/resource indicators in compact mode.
   assert.equal(await page.evaluate(()=>document.body.dataset.uiHudDensity),'COMPACT');
   assert.equal(await page.locator('#race-hud-details').evaluate(e=>getComputedStyle(e).display),'none');
   const visibility=async()=>Object.fromEntries(await Promise.all(selectors.map(async q=>[q,{
     count:await page.locator(q).count(),visible:await page.locator(q).isVisible()
   }])));
   const compactVisibility=await visibility();
   console.log('P0 MAP1 COMPACT '+vp.name+' '+JSON.stringify(compactVisibility));
   await page.screenshot({path:path.join(out,vp.name+'-compact-before-checks.png')});
   // An inactive reward is not an essential flight metric. Verify the
   // actual reward signal while active, below, instead of assuming visibility.
   for(const q of ['#ui-flight-metrics-panel','#rank-text','#distance-text','#speed-text','#ui-resources-panel','#shield-text','#energy-text','#ui-score-panel','#laser-status'])
     assert.equal(compactVisibility[q].visible,true,q+' essential compact indicator missing in '+vp.name);
   const rewardEvidence=await page.evaluate(()=>{
     const inspect=id=>{
       const e=document.getElementById(id);
       const chain=[];
       for(let n=e;n&&n!==document.body;n=n.parentElement){
         const c=getComputedStyle(n),r=n.getBoundingClientRect();
         chain.push({id:n.id,display:c.display,visibility:c.visibility,opacity:c.opacity,w:r.width,h:r.height});
       }
       return {text:e.textContent,active:e.dataset.uiActive,chain};
     };
     const before={item:inspect('item-status'),bonus:inspect('active-bonus-status')};
     const old={turbo:state.itemTurboTimer,power:state.lastPowerUpTimer};
     state.itemTurboTimer=6.5;state.lastPowerUpTimer=1;updateHUD(false);
     const after={item:inspect('item-status'),bonus:inspect('active-bonus-status')};
     return {before,after,old};
   });
   console.log('P0 MAP1 REWARD VISIBILITY '+vp.name+' '+JSON.stringify(rewardEvidence));
   await page.screenshot({path:path.join(out,vp.name+'-compact-active-reward.png')});
   assert.equal(rewardEvidence.after.bonus.active,'true','reward state must activate');
   assert.match(rewardEvidence.after.bonus.text,/HYPER/);
   // P0 verified defect: keep it a failing acceptance condition, but do
   // not let it prevent the remaining HUD checks for this viewport.
   if(!(await page.locator('#active-bonus-status').isVisible()) &&
      !(await page.locator('#item-status').isVisible())){
     failures.push({viewport:vp.name,defect:'P0-HUD-01',
       error:'Active HYPER text is hidden in compact HUD',evidence:rewardEvidence});
   }
   await page.evaluate(old=>{state.itemTurboTimer=old.turbo;state.lastPowerUpTimer=old.power;updateHUD(false);},rewardEvidence.old);
   await page.keyboard.press('p');
   await page.waitForFunction(()=>state.paused,null,{timeout:15000});
   assert(await page.locator('#flight-help-screen').isVisible());
   assert.equal(await page.locator('#ui-setting-hud-density').inputValue(),'COMPACT');
   // UIUX10 moved settings behind an explicit pause-menu control.
   if(!(await page.locator('#ui-settings-panel').evaluate(e=>e.open))){
     await page.locator('#ui-pause-open-settings').click();
   }
   assert(await page.locator('#ui-setting-hud-density').isVisible());
   await page.locator('#ui-setting-hud-density').selectOption('DETAILED');
   assert.equal(await page.evaluate(()=>document.body.dataset.uiHudDensity),'DETAILED');
   assert.notEqual(await page.locator('#race-hud-details').evaluate(e=>getComputedStyle(e).display),'none');
   await page.locator('#resume-btn').click();
   await page.waitForFunction(()=>state.running&&!state.paused,null,{timeout:15000});
   const detailedVisibility=await visibility();
   console.log('P0 MAP1 DETAILED '+vp.name+' '+JSON.stringify(detailedVisibility));
   await page.screenshot({path:path.join(out,vp.name+'-detailed-before-checks.png')});
   for(const q of selectors)assert.equal(detailedVisibility[q].visible,true,q+' is not visible in detailed '+vp.name);
   await page.keyboard.press('p');
   await page.waitForFunction(()=>state.paused,null,{timeout:15000});
   // UIUX10 moved settings behind an explicit pause-menu control.
   if(!(await page.locator('#ui-settings-panel').evaluate(e=>e.open))){
     await page.locator('#ui-pause-open-settings').click();
   }
   assert(await page.locator('#ui-setting-hud-density').isVisible());
   await page.locator('#ui-setting-hud-density').selectOption('COMPACT');
   assert.equal(await page.evaluate(()=>document.body.dataset.uiHudDensity),'COMPACT');
   assert.equal(await page.locator('#race-hud-details').evaluate(e=>getComputedStyle(e).display),'none');
   await page.locator('#resume-btn').click();
   await page.waitForFunction(()=>state.running&&!state.paused,null,{timeout:15000});
   const sig=await page.evaluate(()=>{
    const b=q=>{let r=document.querySelector(q).getBoundingClientRect();return{
     x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};};
    const style=q=>{let x=getComputedStyle(document.querySelector(q));
     return {fontSize:x.fontSize,display:x.display,visibility:x.visibility};};
    return {
     mode:document.body.dataset.uiMode,
     metrics:b('#ui-flight-metrics-panel'),score:b('#ui-score-panel'),
     resources:b('#ui-resources-panel'),radar:style('#ui-radar-panel'),
     rank:style('#rank-text'),speed:style('#speed-text'),
     rankText:document.querySelector('#rank-text').textContent,
     active:document.querySelector('#active-bonus-status').dataset.uiActive,
     energy:state.energy,colliders:[h4CanyonColliders.length,h4IndustrialColliders.length,
       planetaryBuildingColliders.length],racers:racers.length,
     items:itemBoxes.length,
     width:innerWidth,height:innerHeight
    };
   });
   assert.equal(sig.mode,'map1');
   assert.equal(sig.radar.display,'none','Map1 compact radar intentionally hidden');
   // Planet colliders initialize only after switching to Map4.
   // Map1 may legitimately report zero planet colliders.
   assert.equal(sig.racers,5);assert.equal(sig.items,49);
   assert(sig.metrics.x>=0&&sig.metrics.right<=vp.width+2,'race metrics horizontal fit '+JSON.stringify(sig));
   assert(sig.metrics.bottom<sig.resources.y,'race metrics must not overlap resources '+JSON.stringify(sig));
   assert(sig.resources.right<=sig.score.x+2,'bottom cards should not overlap '+JSON.stringify(sig));
   assert(sig.score.right<=vp.width+2,'score card fit '+JSON.stringify(sig));
   assert(parseFloat(sig.rank.fontSize)>=12,'rank must be legible');
   await page.screenshot({path:path.join(out,vp.name+'-map1-default.png')});
   await page.evaluate(()=>{
     state.itemTurboTimer=6.5;state.lastPowerUpTimer=1;
     state.energy=75;
     updateHUD(false);
   });
   const bonus=await page.evaluate(()=>({
     item:document.querySelector('#item-status').textContent,
     itemOn:document.querySelector('#item-status').dataset.uiActive,
     bonus:document.querySelector('#active-bonus-status').textContent,
     bonusOn:document.querySelector('#active-bonus-status').dataset.uiActive,
     energy:document.querySelector('#energy-text').textContent,
     energyWidth:document.querySelector('#energy-bar').style.width
   }));
   assert.equal(bonus.itemOn,'true','active item should be emphasized');
   assert.equal(bonus.bonusOn,'true','boost state should be visible');
   assert.match(bonus.bonus,/HYPER/);
   assert.match(bonus.item,/HYPER/);
   assert.equal(bonus.energyWidth,'75%');
   await page.screenshot({path:path.join(out,vp.name+'-map1-reward.png')});
   // Current release exposes only Map1/Map2. Do not bypass the locked Map4.
   await page.evaluate(()=>endGame(false));
   await page.locator('#menu-btn').click();
   const locked=page.locator('#map-choice-4');
   assert.equal(await locked.isDisabled(),true,'Map4 remains locked');
   assert.equal(await locked.isVisible(),false,'Map4 remains hidden');
   assert.equal(await page.evaluate(()=>planetaryWorldRegions.length),0);
   assert.deepEqual(errors,[],'JavaScript errors '+vp.name);
   report.push({viewport:vp.name,metrics:sig.metrics,resources:sig.resources,
     score:sig.score,reward:bonus.item,map4Locked:true});
   } catch(e) {
     failures.push({viewport:vp.name,error:e.stack||String(e),errors});
     console.error('P0 MAP1 FAILURE '+vp.name+' '+(e.stack||e));
   } finally {await page.close();}
  }
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({report,failures},null,2));
  assert.deepEqual(failures,[],'one or more viewports failed');
  console.log('PASS P0-02 MAP1 '+JSON.stringify(report));
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
