'use strict';
// Public Maps 1/2 and seeded spawn diagnostics, independent of historical Map4 QA.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const map=process.env.MAP||'map1',seed=Number(process.env.SEED||17);
assert(['map1','map2'].includes(map));assert(Number.isInteger(seed));
const out=path.resolve('tests/p0-evidence');fs.mkdirSync(out,{recursive:true});
const three=fs.readFileSync(require.resolve('three/build/three.min.js'),'utf8');
const current=path.resolve('index.html'),baseline=process.env.P0_BASELINE&&path.resolve(process.env.P0_BASELINE);
const offline=path.resolve('dist/Uzay_Yarisi_Guncel_Oynanabilir.html');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl-software-rendering','--disable-dev-shm-usage']});
 async function probe(file,tag,isOffline=false,publicContract=true){
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[],network=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>{if(/^https?:/i.test(req.url()))network.push(req.url());});
  try{
   await page.addInitScript(s=>{
    let rng=s>>>0,trace=false,calls=0,sites={};
    window.p0Begin=()=>{rng=s>>>0;calls=0;sites={};trace=true;};
    window.p0End=()=>{trace=false;return {calls,sites};};
    Math.random=()=>{
     rng=(Math.imul(rng,1664525)+1013904223)>>>0;
     if(trace){
      calls++;
      // Count call sites rather than storing every random value; no RNG calls are added.
      if(calls<=20000){const caller=(new Error().stack||'').split('\n').slice(2,4).map(l=>l.trim().replace(/file:\/\/\/.*?\.html(?:\?[^:]*)?:\d+:\d+/g,'<html>')).join(' | ');sites[caller]=(sites[caller]||0)+1;}
     }
     return rng/4294967296;
    };
   },seed);
   if(isOffline)await page.route(/^https?:\/\//,r=>r.abort('blockedbyclient'));
   else{
    await page.route('**/cdnjs.cloudflare.com/ajax/libs/three.js/**',r=>r.fulfill({status:200,contentType:'text/javascript',body:three}));
    await page.route('**/cdn.tailwindcss.com/**',r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));
   }
   await page.goto(pathToFileURL(file).href+'?map2TestShield=off',{waitUntil:'domcontentloaded',timeout:90000});
   await page.waitForFunction(()=>typeof startGame==='function'&&typeof selectMap==='function');
   if(publicContract){
    assert(await page.locator('#map-choice-4').isDisabled(),'Map4 remains disabled');
    assert.equal(await page.locator('#map-choice-4').isVisible(),false,'Map4 remains hidden');
    assert.equal(await page.evaluate(()=>planetaryWorldRegions.length),0,'no preloaded Map4');
   }
   await page.locator('#map-choice-'+map.slice(-1)).click();
   await page.waitForFunction(()=>!document.getElementById('start-btn').disabled,null,{timeout:120000});
   await page.locator('#start-btn').click();
   await page.waitForFunction(m=>state.running&&state.activeMap===m&&racers.length===5,map,{timeout:120000});
   await page.screenshot({path:path.join(out,tag+'.png')});
   const result=await page.evaluate(()=>{
    // Exactly one synchronous seeded restart, no browser frame can interleave.
    // Preserve all original startGame behavior and observe rather than overwrite positions.
    window.p0Begin();startGame();const rng=window.p0End();
    state.paused=true;
    return {map:state.activeMap,regions:planetaryWorldRegions.length,shield:state.shield,normalShield:typeof MAP2_TEST_SHIELD_MULTIPLIER==='undefined'?null:MAP2_TEST_SHIELD_MULTIPLIER,spawn:[{name:'PLAYER',x:state.laneX,y:state.laneY},...racers.map(r=>({name:r.name,profile:r.profile,x:r.laneX,y:r.laneY}))],rng};
   });
   fs.writeFileSync(path.join(out,tag+'.json'),JSON.stringify({result,errors,network},null,2));
   assert.equal(result.map,map);assert.equal(result.spawn.length,6);
   assert(result.spawn.every(r=>Number.isFinite(r.x)&&Number.isFinite(r.y)));
   assert.equal(result.shield,100,'normal player shield');
   if(map==='map2')assert.equal(result.normalShield,1,'no debug shield');
   if(publicContract)assert.equal(result.regions,0,'no Map4 fallback');
   assert.deepEqual(errors,[],'browser JS errors');
   if(isOffline)assert.deepEqual(network,[],'offline HTML must not request network');
   return result;
  }finally{await page.close();}
 }
 try{
  const a=await probe(current,'current-a'),b=await probe(current,'current-b');
  const bundled=await probe(offline,'offline',true);
  let ref=null;
  if(baseline){const x=await probe(baseline,'reference-a',false,false),y=await probe(baseline,'reference-b',false,false);ref={sameVersion:JSON.stringify(x.spawn)===JSON.stringify(y.spawn),sameAsCurrent:JSON.stringify(x.spawn)===JSON.stringify(a.spawn),referenceCalls:x.rng.calls,currentCalls:a.rng.calls};}
  const summary={map,seed,currentRepeat:JSON.stringify(a.spawn)===JSON.stringify(b.spawn),offlineMatches:JSON.stringify(a.spawn)===JSON.stringify(bundled.spawn),reference:ref};
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,2));console.log('P0 SEED '+JSON.stringify(summary));
  assert.deepEqual(a.spawn,b.spawn,'Same source/seed must reproduce spawn');
  assert.deepEqual(a.spawn,bundled.spawn,'Offline bundle must reproduce source spawn');
  if(ref){assert(ref.sameVersion,'Reference must be repeatable');assert(ref.sameAsCurrent,'Reference/current spawn mismatch: inspect RNG call sites; do not overwrite bot coordinates');}
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
