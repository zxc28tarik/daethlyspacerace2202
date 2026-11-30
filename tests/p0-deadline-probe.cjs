'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const map=process.env.MAP||'map1',seed=Number(process.env.SEED||17),scale=Number(process.env.SCALE||1);
assert.equal(map,'map2');
const dir=path.join(__dirname,'p0-deadline-evidence');fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-webgl-software-rendering','--disable-dev-shm-usage']});
 const three=fs.readFileSync(require.resolve('three/build/three.min.js'),'utf8');
 async function run(file,tag){
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.addInitScript(s=>{let rng=s>>>0;window.p6SeedReset=()=>{rng=s>>>0;};Math.random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};},seed);
   await page.route('**/cdnjs.cloudflare.com/ajax/libs/three.js/**',r=>r.fulfill({status:200,contentType:'text/javascript',body:three}));
   await page.route('**/cdn.tailwindcss.com/**',r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));
   await page.goto(pathToFileURL(path.resolve(file)).href+'?map2TestShield=off',{waitUntil:'domcontentloaded',timeout:90000});
   await page.waitForFunction(()=>typeof startGame==='function'&&typeof selectMap==='function');
   await page.locator('#map-choice-'+map.slice(-1)).click();
   await page.waitForFunction(()=>!document.getElementById('start-btn').disabled,null,{timeout:120000});
   // Freeze browser animation during setup; the simulation below uses actual updateGame.
   await page.locator('#start-btn').click();
   await page.waitForFunction(()=>state.running&&racers.length===5,null,{timeout:120000});
   const report=await page.evaluate(({tag})=>{
    // Start again synchronously at the exact seed, before any uncontrolled frame.
    window.p6SeedReset();startGame();state.paused=false;
    const start= [{name:'PLAYER',x:state.laneX,y:state.laneY},...racers.map(r=>({name:r.name,x:r.laneX,y:r.laneY,profile:r.profile}))];
    const controlled=[];const extended=tag==='after';
    const frames=[],leaderChanges=[],crossings=[],seen=new Set();
    const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
    let leader='',steps=0,elapsed=0;const pilotTicks={};let finishTrigger=null;const deadlineRecords=[];
    for(;steps<24000&&state.running;steps++){
     // Test-only scripted PLAYER input. No bot positions, energy, speed, shields,
     // physics or outcomes overwritten. Not a human lap or a bot-only race.
     if(!state.finished&&!state.playerDNF){
      const g=upcomingWreckGate(state.routeProgress,2500);
      let x=0,y=0;
      if(map2Active()){
       const p=map2ThroughRouteTargetAt(state.routeProgress,Math.min(620,Math.max(220,state.currentSpeed*.22)));
       if(p){x=p.x;y=p.y;}
       if(g&&g.distance-state.routeProgress<1250){
        const opening=g.openings.reduce((a,b)=>Math.hypot(a.x-state.laneX,a.y-state.laneY)<=Math.hypot(b.x-state.laneX,b.y-state.laneY)?a:b);
        x=opening.x;y=opening.y;
       }
      }else if(g){x=g.laneX;y=g.laneY;}
      else{
       const h=getRelevantRaceHazards().filter(h=>h.active&&h.routeProgress-state.routeProgress>0&&h.routeProgress-state.routeProgress<950).sort((a,b)=>a.routeProgress-b.routeProgress)[0];
       if(h&&Math.hypot(x-h.laneX,y-h.laneY)<h.radius+35){x=clamp(h.laneX+(h.laneX>0?-1:1)*(h.radius+75),-160,160);y=clamp(h.laneY,-110,110);}
      }
      const dx=x-state.laneX,dy=y-state.laneY;
      state.mouseX=W/2*(1+clamp(dx*4/850,-1,1));state.mouseY=H/2*(1-clamp(dy*4/750,-1,1));
      keys.KeyS=!!(g&&Math.hypot(dx,dy)>70&&g.distance-state.routeProgress<750);
      keys.ShiftLeft=!keys.KeyS&&(!g||g.distance-state.routeProgress>1800)&&state.energy>25;
     }
     const prior=racers.map(r=>r.routeProgress),wasFinished=state.finished;
     for(const r of racers){if(r.finished||r.dnf)continue;const t=pilotTicks[r.name]??={total:0,brake:0,boost:0,speedSum:0,afterPlayerFinish:0};t.total++;t.brake+=r.isBraking?1:0;t.boost+=r.isBoosting?1:0;t.speedSum+=r.currentSpeed;if(wasFinished)t.afterPlayerFinish++;}
     // Only in this diagnostic, let healthy bots continue up to 60 seconds after player finish.
     if(extended&&wasFinished)state.maxPostFinishWait=60;
     const t=performance.now();updateGame(1/30);elapsed+=performance.now()-t;
     if(!wasFinished&&state.finished)finishTrigger={raceTime:state.raceTime,playerTime:state.finishTime,remaining:racers.map(r=>({name:r.name,distance:RACE_ROUTE_NOMINAL_DISTANCE-r.routeProgress,speed:r.currentSpeed,finished:r.finished,dnf:r.dnf}))};
     if(wasFinished&&steps%30===0)deadlineRecords.push({raceTime:state.raceTime,wait:state.postFinishWaitTimer,rivals:racers.map(r=>({name:r.name,distance:RACE_ROUTE_NOMINAL_DISTANCE-r.routeProgress,speed:r.currentSpeed,brake:r.isBraking,boost:r.isBoosting,finished:r.finished,dnf:r.dnf,shield:r.shield}))});
     if(map2Active()){
      for(let i=0;i<racers.length;i++){
       const r=racers[i];
       for(const g of map2Gates){
        if(prior[i]>=g.distance||r.routeProgress<g.distance)continue;
        const key=r.name+':'+g.distance;if(seen.has(key))continue;seen.add(key);
        const choice=r.map2GateChoice;
        crossings.push({name:r.name,distance:g.distance,opening:choice?.openingIndex??null,inside:g.openings.some(p=>Math.abs(r.laneX-p.x)<=p.hx-r.radius&&Math.abs(r.laneY-p.y)<=p.hy-r.radius),shield:r.shield});
       }
      }
     }
     if(steps%30===0){
      const live=[{name:'PLAYER',progress:state.routeProgress,dnf:state.playerDNF},...racers.map(r=>({name:r.name,progress:r.routeProgress,dnf:r.dnf}))].filter(r=>!r.dnf).sort((a,b)=>b.progress-a.progress);
      if(live[0]?.name!==leader){leader=live[0]?.name||'';leaderChanges.push({t:state.raceTime,leader});}
     }
     if(steps%150===0)frames.push({t:state.raceTime,player:{d:state.routeProgress,energy:state.energy,shield:state.shield},bots:racers.map(r=>({name:r.name,d:r.routeProgress,x:r.laneX,y:r.laneY,energy:r.energy,shield:r.shield,boost:r.isBoosting,brake:r.isBraking,pass:r.overtakeTarget,gate:r.map2GateChoice?.distance,opening:r.map2GateChoice?.openingIndex,branch:r.aiStats.map2LastPassageId}))});
    }
    const player={progress:state.routeProgress,shield:state.shield,energy:state.energy,finished:state.finished,dnf:state.playerDNF,time:state.finishTime};
    const bots=racers.map(r=>({name:r.name,profile:r.profile,progress:r.routeProgress,shield:r.shield,energy:r.energy,finished:r.finished,dnf:r.dnf,time:r.finishTime,stats:{...r.aiStats}}));
    const diagnosis={scale:raceFlightScale(),maxPostFinishWait:state.maxPostFinishWait,actualPostFinishWait:state.postFinishWaitTimer,finishTrigger,deadlineRecords,pilotTicks};
    state.paused=true;return {start,controlled,steps,elapsed,leaderChanges,crossings,frames,player,bots,ended:!state.running,normalShield:MAP2_TEST_SHIELD_MULTIPLIER,route:RACE_ROUTE_NOMINAL_DISTANCE,diagnosis};
   },{tag});
   assert.equal(report.normalShield,1);assert.equal(report.bots.length,5);
   assert([report.player,...report.bots].every(r=>Number.isFinite(r.progress)&&Number.isFinite(r.shield)&&Number.isFinite(r.energy)&&r.energy>=0&&r.energy<=100&&r.shield>=0&&r.shield<=100));
   assert(report.bots.every(r=>!r.finished||(r.progress===report.route&&Number.isFinite(r.time))));
   assert.deepEqual(errors,[]);
   assert.equal(report.diagnosis.scale,scale);
   fs.writeFileSync(path.join(dir,tag+'.json'),JSON.stringify(report,null,2));
   return report;
  }finally{await page.close()}
 }
 try{
  const a=await run('p0-candidate-test.html','before'),b=await run('p0-candidate-test.html','after');
  assert.deepEqual(a.start,b.start,'Identical seeded spawn');
  assert.equal(a.route,b.route,'Same nominal race length');
  assert.deepEqual(a.diagnosis.finishTrigger,b.diagnosis.finishTrigger,'Identical state at player finish');
  assert.equal(a.diagnosis.maxPostFinishWait,18);
  assert.equal(b.diagnosis.maxPostFinishWait,60);
  assert.deepEqual(a.player,b.player,'Player outcome preserved');
  const brief=r=>({steps:r.steps,ended:r.ended,player:r.player,bots:r.bots,leaderChanges:r.leaderChanges.length,gateCrossings:r.crossings.length,outsideAtSample:r.crossings.filter(x=>!x.inside).length,meanUpdateMs:r.elapsed/Math.max(1,r.steps)});
  console.log('P0 RACE OUTCOMES '+JSON.stringify({map,seed,scale,before:brief(a),after:brief(b),beforeDiagnosis:a.diagnosis,afterDiagnosis:b.diagnosis}));
  // DNF is evidence, not success at completing a full race. Preserve the result
  // and explicitly mark the acceptance gate; do not fake finish or remove penalties.
  const complete=r=>r.ended&&r.player.finished&&r.bots.every(b=>b.finished||b.dnf);
  const comparable=r=>({steps:r.steps,ended:r.ended,player:r.player,bots:r.bots,leaderChanges:r.leaderChanges,crossings:r.crossings,frames:r.frames});
  const exactRaceParity=JSON.stringify(comparable(a))===JSON.stringify(comparable(b));
  const terminal=r=>r.ended&&[r.player,...r.bots].every(x=>x.finished||x.dnf);
  fs.writeFileSync(path.join(dir,'acceptance.json'),JSON.stringify({map,seed,scale,exactRaceParity,completeBefore:complete(a),completeAfter:complete(b),allRivalsFinishedBefore:a.bots.every(r=>r.finished),allRivalsFinishedAfter:b.bots.every(r=>r.finished),before:brief(a),after:brief(b)},null,2));
  console.log('P0 DEADLINE TERMINAL '+JSON.stringify({map,seed,scale,exactRaceParity,terminalBefore:terminal(a),terminalAfter:terminal(b),completeBefore:complete(a),completeAfter:complete(b)}));
  assert(terminal(a)&&terminal(b),'Both simulations must terminate with classified outcomes');
  console.log('P0 DEADLINE RESULT '+JSON.stringify({seed,scale,finished18:a.bots.filter(x=>x.finished).length,finished60:b.bots.filter(x=>x.finished).length,bots18:a.bots.map(x=>({name:x.name,finished:x.finished,shield:x.shield,progress:x.progress,time:x.time})),bots60:b.bots.map(x=>({name:x.name,finished:x.finished,shield:x.shield,progress:x.progress,time:x.time})),wait18:a.diagnosis.actualPostFinishWait,wait60:b.diagnosis.actualPostFinishWait}));
  // Map2 improvements are observed, not automatically judged from one scripted pilot.
  // No acceptance claim if the driver is DNF; raw evidence remains available.
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1});
