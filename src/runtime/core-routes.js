        const gameCanvas = document.getElementById('game-canvas');
        const fxCanvas = document.getElementById('fx-canvas');
        const fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;

        let W = window.innerWidth;
        let H = window.innerHeight;
        if (fxCanvas) {
            fxCanvas.width = W;
            fxCanvas.height = H;
        }

        const keys = {};

        // HUD hız birimi: KM/S. Hız fiziği ve gösterge aynı sabitlerden beslenir.
        const SPEED_DISPLAY_SCALE = 3.5;
        const RACE_SPEEDS = Object.freeze({
            NORMAL: 3000 / SPEED_DISPLAY_SCALE,
            BRAKE: 1500 / SPEED_DISPLAY_SCALE,
            BOOST: 5000 / SPEED_DISPLAY_SCALE,
            HYPER: 5500 / SPEED_DISPLAY_SCALE
        });
        // AI-24: Engel lazeri iki namludan aynı anda çıkar; her çift atış boost enerjisinden harcar.
        const OBSTACLE_LASER_ENERGY_COST = 3;
        // AI-32: Her pilot için AYNI ihtiyaç-temelli kutu havuzu. Temel oranlar
        // korunur; dolu enerji ve hâlen aktif kalkan/turbo için boşa giden kutular azalır.
        const RACE_ITEM_BALANCE = Object.freeze({
            energyAmount: 42, hyperSeconds: 1.25, shieldSeconds: 5,
            lowEnergy: 30, mediumEnergy: 55, fullEnergy: 95
        });
        // AI-25: Oyuncu yalnızca sürpriz kutusu aldıktan sonra 12 saniye boyunca ateş edebilir.
        // Her yeni kutu süreyi tazeler. Süre bittiğinde lazer kilitlenir; enerji tüketimi değişmez.
        const OBSTACLE_LASER_PICKUP_SECONDS = 12;
        // AI-26: Görsel hedefleme ve çarpışma aynı lazer menzilini paylaşır.
        const OBSTACLE_LASER_RANGE = 2450;
        const OBSTACLE_LOCK_MAX_PX = 108;
        const OBSTACLE_SHARD_LIMIT = 72;
        // AI-19: 260 -> 360 yarıçap; parkur enine ölçülerini tek kaynaktan ölçekle.
        const COURSE_WIDTH_SCALE = 360 / 260;
        const ASTEROID_SIZE_SCALE = 1.23;


        const MAP_MODES = Object.freeze({ MAP1: 'map1', MAP2: 'map2', MAP4: 'map4' });
        const DEMO_MAP4_ENABLED=false; // Single reversible demo gate. All Map4 code and assets retained.
        const MAP_AVAILABLE = Object.freeze({ map1: true, map2: true, map4: DEMO_MAP4_ENABLED });

        // H4-04 — authoritatively time-gated hunt race. IMPORTANT: the real
        // crossing time, NOT the discounted time, decides eligibility.
        // Provisional balance parameter, adjustable in H4-05 after playtests.
        const MAP4_RACE_RULES = Object.freeze({
            realTimeLimit: 300,
            normalHunterPoints: 1,
            eliteHunterPoints: 3,
            finishTolerance: 0.000001
        });
        function validHunterFinish(finished, dnf, realTime) {
            return finished === true && dnf !== true && Number.isFinite(realTime) &&
                realTime >= 0 &&
                realTime <= MAP4_RACE_RULES.realTimeLimit + MAP4_RACE_RULES.finishTolerance;
        }
        function computeHunterRaceStandings() {
            const candidates = [{
                id: 'PLAYER', name: 'YOU', profile: 'PLAYER', isPlayer: true,
                finished:state.finished, dnf:state.playerDNF,
                finishTime:state.finishTime, routeProgress:state.routeProgress,
                kills:state.hunterKills||0, score:state.hunterScore||0, shots:state.hunterShots||0, hits:state.hunterHits||0
            }, ...racers.map(r=>({
                id:r.name, name:r.name, profile:r.profile, isPlayer:false,
                finished:r.finished, dnf:r.dnf, finishTime:r.finishTime,
                routeProgress:r.routeProgress, kills:r.hunterKills||0, score:r.hunterScore||0,
                shots:r.hunterShots||0, hits:r.hunterHits||0
            }))];
            for(const row of candidates) {
                row.validFinish=validHunterFinish(row.finished,row.dnf,row.finishTime);
                row.disqualified = row.dnf || (row.finished && !row.validFinish);
            }
            // Finishers first, ranked by corrected score. Unfinished entrants
            // stay provisional by progress; eliminated or late entrants are last.
            candidates.sort((a,b)=>{
                if(a.validFinish!==b.validFinish) return a.validFinish?-1:1;
                if(a.validFinish) {
                    if(a.score!==b.score)return b.score-a.score;
                    if(a.finishTime!==b.finishTime)return a.finishTime-b.finishTime;
                    if(a.kills!==b.kills) return b.kills-a.kills;
                    return a.id.localeCompare(b.id);
                }
                if(a.disqualified!==b.disqualified) return a.disqualified?1:-1;
                if(a.routeProgress!==b.routeProgress) return b.routeProgress-a.routeProgress;
                if(a.score!==b.score) return b.score-a.score;
                return a.id.localeCompare(b.id);
            });
            return candidates;
        }
        function finalizeHunterDeadline() {
            if(state.activeMap!==MAP_MODES.MAP4 || !state.running) return false;
            if(state.raceTime+MAP4_RACE_RULES.finishTolerance < MAP4_RACE_RULES.realTimeLimit) return false;
            // Never let a lap finish AFTER the real deadline qualify by discount.
            if(!validHunterFinish(state.finished,state.playerDNF,state.finishTime)) {
                state.finished=false;
                state.playerDNF=true;
                state.currentSpeed=0;
                state.isFiring=false;
            }
            for (const r of racers) {
                if(!validHunterFinish(r.finished,r.dnf,r.finishTime)) {
                    r.finished=false;
                    r.dnf=true;
                    r.currentSpeed=0;
                    r.isBoosting=false;
                    r.isBraking=false;
                }
            }
            endGame(true);
            return true;
        }

        /* UIUX-06: all metric text is derived from existing authoritative results.
           Nothing here changes ranks, validity, rewards, times or game state. */
        function uiSetResultOverview(mapId,status,metrics) {
            const screen=document.getElementById('gameover-screen');
            if(!['map1','map2','map4'].includes(mapId))return false;
            if(!['win','finish','dnf'].includes(status))return false;
            if(!Array.isArray(metrics)||metrics.length!==4)return false;
            screen.dataset.uiResultMap=mapId;
            screen.dataset.uiResultStatus=status;
            document.getElementById('ui-result-mode').textContent=mapId==='map4'?
                '04 / GEZEGEN · AVCI YARIŞI':mapId==='map2'?'02 / KEEP IT LOW':'01 / KORİDOR · HIZ YARIŞI';
            document.getElementById('ui-result-outcome').textContent=
                status==='win'?'BİRİNCİLİK':status==='dnf'?
                'GÖREV TAMAMLANAMADI':'GEÇERLİ VARIŞ';
            for(let i=0;i<4;i++) {
                const [label,value]=metrics[i];
                document.getElementById('ui-result-metric-'+(i+1)+'-label').textContent=String(label);
                document.getElementById('ui-result-metric-'+(i+1)+'-value').textContent=String(value);
            }
            document.getElementById('ui-result-criteria').textContent=mapId==='map4'?
                'SIRALAMA · önce 300 sn içinde geçerli çıkış, sonra avcı puanı, eşitlikte gerçek süre':
                'SIRALAMA · geçerli bitişte en kısa yarış süresi; DNF için derece uydurulmaz';
            document.getElementById('ui-results-table-title').textContent=mapId==='map4'?
                'AVCI İMHA YARIŞI · 6 PİLOT':'KORİDOR YARIŞI · 6 PİLOT';
            document.getElementById('ui-results-table-legend').textContent=mapId==='map4'?
                'PUAN / İMHA / GERÇEK VARIŞ':'PİLOT / PROFİL / SÜRE';
            window.deathlyResultsUiTelemetry={
                map:mapId,status,
                metrics:metrics.map(([label,value])=>({label:String(label),value:String(value)}))
            };
            return true;
        }

        function renderHunterRaceResults(standings) {
            const rank=standings.findIndex(row=>row.isPlayer)+1;
            const player=standings.find(row=>row.isPlayer);
            const leader=standings[0];
            const title=document.getElementById('gameover-title');
            const success=player.validFinish && rank===1;
            const failure=!player.validFinish;
            title.textContent = failure ? 'HARİTA 4 // GÖREV TAMAMLANAMADI · DNF'
                : success ? 'HARİTA 4 // AVCI YARIŞI ZAFERİ'
                : 'HARİTA 4 // SIRALAMA ' + rank + ' / ' + standings.length;
            title.className='text-2xl sm:text-4xl font-black tracking-widest uppercase mb-2 '+
                (failure?'text-red-500':success?'text-emerald-400':'text-cyan-300');
            title.style.textShadow='0 0 20px '+(failure?'#ff0044':success?'#00ff88':'#00f3ff');
            document.getElementById('race-summary-banner').textContent =
                'GERCEK '+(player.validFinish?formatRaceTime(player.finishTime):'DNF')+
                ' · AVCI '+player.kills+' · İMHA PUANI '+player.score+
                ' · LIDER '+(leader?leader.name:'—');
            document.getElementById('race-bonus-summary').textContent =
                'GERÇEK SÜRE LİMİTİ: '+MAP4_RACE_RULES.realTimeLimit+
                's · NORMAL AVCI +1 / ELİT AVCI +3 PUAN';
            document.getElementById('race-sector-splits').textContent =
                '5 DAKİKADA UZAY KATMANINA ÇIKIŞ ŞART; ÖNCE PUAN · EŞİTLİKTE HIZ';
            document.getElementById('race-telemetry-summary').textContent =
                'OYUNCU: '+player.shots+' ÇİFT ATIŞ / '+player.hits+' İSABET / '+player.kills+
                ' AVCI İMHA';
            document.getElementById('race-standings-head').innerHTML =
                '<div class="col-span-2">SIRA</div><div class="col-span-3">PILOT</div>'+
                '<div class="col-span-2">PUAN</div><div class="col-span-5 text-right">İMHA / GERÇEK VARIŞ</div>';
            const list=document.getElementById('race-standings-list');
            list.innerHTML='';
            standings.forEach((entry,index)=>{
                const row=document.createElement('div');
                row.className='grid grid-cols-12 items-center gap-1 py-1.5 px-2 rounded '+
                    (entry.isPlayer?'bg-cyan-500/20 border border-cyan-300/70 text-white font-bold':
                        'bg-slate-950/60 border border-slate-800 text-slate-300');
                const raw=entry.validFinish?formatRaceTime(entry.finishTime):
                    (entry.finished && Number.isFinite(entry.finishTime)?'GEC KALDI':'DNF');
                const cells=[
                    ['col-span-2 text-yellow-300',String(index+1)],
                    ['col-span-3 truncate',entry.name],
                    ['col-span-2 text-amber-300',String(entry.score)],
                    ['col-span-5 text-right text-[10px] sm:text-xs',entry.kills+' İMHA / '+raw]
                ];
                for(const [cls,value] of cells){
                    const node=document.createElement('div');
                    node.className=cls;
                    node.textContent=value;
                    row.appendChild(node);
                }
                list.appendChild(row);
            });
            document.getElementById('combat-stats-box').classList.add('hidden');
            const hunterTime=player.validFinish?
                formatRaceTime(player.finishTime):
                (player.finished&&Number.isFinite(player.finishTime)?
                    'GEÇ VARIŞ':'DNF');
            uiSetResultOverview('map4',failure?'dnf':success?'win':'finish',[
                ['SIRALAMA',player.validFinish?rank+' / '+standings.length:'DNF'],
                ['AVCI PUANI',player.score.toLocaleString('tr-TR')],
                ['AVCI İMHA',String(player.kills)],
                ['GERÇEK VARIŞ',hunterTime]
            ]);
            window.starbladeHunterFinal={
                realTimeLimit:MAP4_RACE_RULES.realTimeLimit,
                scoreRules:{normal:MAP4_RACE_RULES.normalHunterPoints,elite:MAP4_RACE_RULES.eliteHunterPoints},
                standings:standings.map(x=>({...x}))
            };
        }


        const state = {
            activeMap: MAP_MODES.MAP1,
            hunterKills: 0,
            hunterScore: 0,
            hunterPocketKills:{CENTER:0,WRECK:0,DEFENSE:0},
            map4Phase:1,
            map4ArenaStarted:false,
            map4ArenaElapsed:0,
            map4ClimbWarningTime:0,
            hunterShots: 0,
            hunterHits: 0,
            lastHunterHudTick: -1,
            running: false,
            paused: false,
            hudWarningTick: -1,
            hudWarning: null,
            combatEnabled: false,
            score: 0,
            kills: 0,
            stage: 1,
            shield: 100,
            energy: 100,
            h4Power:{mode:"BALANCED",weapons:100,shields:100,lastDamageAt:-1e9,lastBoostAt:-1e9,driftTimer:0,driftCount:0,modeSwitches:0,shotsDenied:0},
            combo: 1.0,
            comboTimer: 0,
            rank: 1,
            totalRacers: 6,

            // Dev Görünmez Boru (Tünel) Yarış Durumu
            tubeRadius: 360,
            finishZ: -50000,
            routeProgress: 0,
            laneX: 0,
            laneY: 0,
            raceTime: 0,
            finished: false,
            finishTime: null,
            playerDNF: false,
            postFinishWaitTimer: 0,
            maxPostFinishWait: 18.0,
            pos: new THREE.Vector3(0, 0, 0),
            vel: new THREE.Vector3(0, 0, 0),
            yaw: 0,
            pitch: 0,
            roll: 0,
            baseSpeed: RACE_SPEEDS.NORMAL,
            currentSpeed: RACE_SPEEDS.NORMAL,
            cameraMode: 'TURRET', // 'TURRET' (Köşe Silahlar) veya 'CHASE' (3. Şahıs GeoSword)
            wallCooldown: 0,
            wallFlash: 0,
            boundaryLevel: 0,
            boundaryFactor: 1,
            boundaryDamageRate: 0,
            boundarySide: 'NONE',
            boundaryDamageTotal: 0,
            asteroidHits: 0,
            shipContacts: 0,
            wallContacts: 0,

            // AI-14: Parkur içeriği, bölge zamanları ve yakın geçiş ödülleri
            itemTurboTimer: 0,
            powerShieldTimer: 0,
            powerUpsCollected: 0,
            barrierHits: 0,
            lastPowerUp: '',
            lastPowerUpTimer: 0,
            obstacleLaserTimer: 0,
            laserPickups: 0,
            nearMisses: 0,
            checkpointTimes: [],
            currentSector: 1,

            // Barrel Roll
            barrelRollTimer: 0,
            barrelRollCooldown: 0,
            barrelRollDir: 1,

            // Nişangah & Kilitlenme
            mouseX: W / 2,
            mouseY: H / 2,
            reticleAngle: 0,
            lockedTarget: null,
            lastLockedTarget: null,
            hitMarkerTimer: 0,
            isFiring: false,
            fireCooldown: 0,
            obstaclesDestroyed: 0,
            laserHits: 0,
            laserFeedback: '',
            laserFeedbackTimer: 0,
            obstacleLaserShots: 0,
            obstacleLaserLockCount: 0,
            laserSalvageEnergy: 0,
            laserEnergySpent: 0,
            boostEnergySpent: 0,
            itemEnergyGained: 0,
            itemEnergyWasted: 0,
            itemCounts: {HYPER_TURBO:0, SHIELD:0, ENERGY:0},
            laserBlockedNoEnergy: 0,
            lowEnergyAlertCooldown: 0,
            gunSide: 0,
            shake: 0,

            // Boss
            bossActive: false,
            boss: null
        };


        // NEXT-11C18: independently balanced three-system power distribution.
        // Scope: Map4 exclusively; Map1 shared energy and every AI unchanged.
        // This route-based game retains 3D sidestep/altitude, not full 6DOF.
        const H4_POWER_PROFILES=Object.freeze({
            BALANCED:Object.freeze({engine:10,weapons:10,shields:9,boost:1,repair:0}),
            ENGINES:Object.freeze({engine:18,weapons:3,shields:3,boost:1.05,repair:0}),
            WEAPONS:Object.freeze({engine:4,weapons:24,shields:3,boost:1,repair:0}),
            SHIELDS:Object.freeze({engine:4,weapons:4,shields:24,boost:1,repair:1.5})
        });
        const H4_WEAPON_SHOT_COST=5;
        const H4_DRIFT_COST=8;
        const H4_DRIFT_LENGTH=.72;
        const H4_POWER_NAMES=Object.freeze({
            BALANCED:"DENGELİ",ENGINES:"MOTOR",WEAPONS:"SİLAH",SHIELDS:"KALKAN"
        });
        function h4PowerReset(){
            state.h4Power={mode:"BALANCED",weapons:100,shields:100,
                lastDamageAt:-1e9,lastBoostAt:-1e9,
                driftTimer:0,driftCount:0,modeSwitches:0,shotsDenied:0};
        }
        function h4PowerChange(mode){
            if(state.activeMap!==MAP_MODES.MAP4||
                !state.running||state.finished||state.playerDNF||
                !H4_POWER_PROFILES[mode])return false;
            if(state.h4Power.mode===mode)return false;
            state.h4Power.mode=mode;
            state.h4Power.modeSwitches++;
            return true;
        }
        function h4PowerTick(dt,boosting,braking,itemTurbo){
            if(state.activeMap!==MAP_MODES.MAP4)return;
            const p=state.h4Power,profile=H4_POWER_PROFILES[p.mode];
            // Legacy engine meter state.energy stays unchanged outside Map4.
            // While boosting, energy only drains; switching priority changes
            // post-boost regeneration and boost performance.
            if(!boosting || braking || itemTurbo)
                state.energy=Math.min(100,state.energy+
                    dt*(profile.engine+(braking?4:0)));
            p.weapons=Math.min(100,p.weapons+dt*profile.weapons);
            p.shields=Math.min(100,p.shields+dt*profile.shields);
            // Repairs are deliberately slow, shield-focused ONLY, and
            // forbidden while suffering real physical/boundary damage.
            if(profile.repair && state.shield>0 && state.shield<100 &&
                state.boundaryDamageRate<=0 &&
                state.raceTime-p.lastDamageAt>=6){
                const repair=Math.min(100-state.shield,
                    profile.repair*dt,p.shields/2);
                state.shield+=repair;
                p.shields-=repair*2;
            }
            p.driftTimer=Math.max(0,p.driftTimer-dt);
        }
        function h4PowerTryDrift(){
            if(state.activeMap!==MAP_MODES.MAP4||
                !state.running||state.paused||state.finished||state.playerDNF)return false;
            const p=state.h4Power;
            if(p.driftTimer>0 || state.energy<H4_DRIFT_COST ||
                state.raceTime-p.lastBoostAt>1.25)return false;
            state.energy-=H4_DRIFT_COST;
            p.driftTimer=H4_DRIFT_LENGTH;
            p.driftCount++;
            return true;
        }
        function h4PowerHud(){
            const active=state.activeMap===MAP_MODES.MAP4;
            const panel=document.getElementById('h4-power-panel');
            panel.classList.toggle('hidden',!active);
            document.getElementById('energy-caption').textContent=active?
                'MOTOR KAPASİTÖRÜ':'ENERGY (BOOST / LAZER)';
            if(!active)return;
            const p=state.h4Power;
            document.getElementById('h4-power-mode').textContent=
                H4_POWER_NAMES[p.mode];
            for(const [id,value] of [
                ['engine',state.energy],['weapon',p.weapons],
                ['shield-power',p.shields]]){
                const v=Math.max(0,Math.min(100,value));
                document.getElementById('h4-'+id+'-bar').style.width=
                    v.toFixed(1)+'%';
                document.getElementById('h4-'+id+'-pct').textContent=
                    String(Math.round(v));
            }
            document.getElementById('h4-maneuver-hud').textContent=
                p.driftTimer>0?'DRIFT AKTİF · '+p.driftTimer.toFixed(1)+'s':
                'X: BOOST SONRASI DRIFT · ALT: SERBEST BAKIŞ';
            window.starbladePowerTelemetry={
                map:'MAP4',mode:p.mode,engine:+state.energy.toFixed(2),
                weapons:+p.weapons.toFixed(2),shieldReserve:+p.shields.toFixed(2),
                physicalShield:+state.shield.toFixed(2),
                lastDamageAt:p.lastDamageAt,
                driftTimer:+p.driftTimer.toFixed(2),
                driftCount:p.driftCount,modeSwitches:p.modeSwitches,
                shotsDenied:p.shotsDenied
            };
        }

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x040310);
        // NEXT11C21K: preserve all obstacles, but retain material contrast
        // farther down the rail. At 1,500 route units original 0.00055
        // fog transmission was ~0.51; 0.00044 yields ~0.65.
        // Map4 uses its own existing planetary atmosphere unchanged.
        const MAP1_C21K_DISTANCE_GRADE=Object.freeze({
            fogColor:0x0d0e21,
            density:0.00044,
            smallColor:0xb0b3be,
            mediumColor:0xa09aa7,
            largeColor:0xa3928a
        });
        scene.fog = new THREE.FogExp2(
            MAP1_C21K_DISTANCE_GRADE.fogColor,
            MAP1_C21K_DISTANCE_GRADE.density
        );

        // NEXT11C21L: restrained Map1-only existing-light hierarchy. No
        // new 3D parts, spawn changes, collisions or gameplay side effects.
        // Cooler purple rewards, restrained industrial amber warnings and
        // smaller distant stars keep the original pickups readable.
        const MAP1_C21L_LIGHT_BALANCE=Object.freeze({
            starSize:2.5,starOpacity:.78,
            barrierGlow:0xf4a667,barrierGlowOpacity:.74,
            barrierLine:0xf1c58d,barrierLineOpacity:.74,
            rewardRoughness:.48,rewardEmissive:.44,
            rewardEdge:0xd7c9ff,rewardEdgeOpacity:.82,
            rewardCore:0x95dcea,rewardCoreOpacity:.78
        });

        const camera = new THREE.PerspectiveCamera(68, W / H, 0.5, 4500);
        const renderer = new THREE.WebGLRenderer({ canvas: gameCanvas, antialias: true });
        renderer.setSize(W, H);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        // NEXT10/GFX10: user-selectable render budgets for Map4 only.
        // All game rules, weapon timing, pilot AI and collision remain invariant.
        const H4_GFX10_PROFILES=Object.freeze({
            HIGH:Object.freeze({resolutionScale:1,lodRange:1,detailRange:1,fxCap:1,localLights:true}),
            BALANCED:Object.freeze({resolutionScale:.84,lodRange:.86,detailRange:.84,fxCap:.75,localLights:true}),
            LOW:Object.freeze({resolutionScale:.67,lodRange:.68,detailRange:.66,fxCap:.50,localLights:false})
        });
        const H4_GFX10_ORDER=Object.freeze(['HIGH','BALANCED','LOW']);
        let h4Gfx10ProfileName=uiSettings.graphics;
        const h4Gfx10Stats={preset:'HIGH',pixelRatio:Math.min(window.devicePixelRatio||1,2),
            samples:0,frameP95Ms:null,frameMedianMs:null,renderCalls:0,
            triangles:0,geometries:0,textures:0,profileChanges:0,
            changedColliders:0,hardwareGpuFpsVerified:false};
        const h4Gfx10FrameWindow=[];
        function h4Gfx10CurrentProfile(){return H4_GFX10_PROFILES[h4Gfx10ProfileName];}
        function h4Gfx10SetProfile(preset){
            if(!Object.prototype.hasOwnProperty.call(H4_GFX10_PROFILES,preset))return false;
            h4Gfx10ProfileName=preset;
            if(uiSettings.graphics!==preset){uiSettings.graphics=preset;uiSaveSettings();}
            const pauseQuality=document.getElementById('ui-setting-graphics');
            if(pauseQuality)pauseQuality.value=preset;
            h4Gfx10Stats.preset=preset;
            h4Gfx10Stats.profileChanges++;
            const isMap4=state.activeMap===MAP_MODES.MAP4;
            const dpr=Math.min(window.devicePixelRatio||1,2);
            const ratio=isMap4?dpr*h4Gfx10CurrentProfile().resolutionScale:dpr;
            renderer.setPixelRatio(ratio);
            h4Gfx10Stats.pixelRatio=ratio;
            const select=document.getElementById('h4-quality-select');
            if(select)select.value=preset;
            const hud=document.getElementById('h4-quality-hud');
            if(hud){
                hud.textContent='GFX: '+preset+' (F7)';
                hud.classList.toggle('hidden',!isMap4);
            }
            return true;
        }
        function h4Gfx10RecordFrame(frameMilliseconds){
            if(state.activeMap!==MAP_MODES.MAP4||!state.running||
                state.paused||!Number.isFinite(frameMilliseconds)||
                frameMilliseconds<=0||frameMilliseconds>250)return;
            h4Gfx10FrameWindow.push(frameMilliseconds);
            if(h4Gfx10FrameWindow.length>240)h4Gfx10FrameWindow.shift();
            h4Gfx10Stats.samples++;
            h4Gfx10Stats.renderCalls=renderer.info.render.calls;
            h4Gfx10Stats.triangles=renderer.info.render.triangles;
            h4Gfx10Stats.geometries=renderer.info.memory.geometries;
            h4Gfx10Stats.textures=renderer.info.memory.textures;
            if(h4Gfx10FrameWindow.length>=30 && h4Gfx10Stats.samples%30===0){
                const ordered=[...h4Gfx10FrameWindow].sort((a,b)=>a-b);
                h4Gfx10Stats.frameMedianMs=ordered[Math.floor((ordered.length-1)*.5)];
                h4Gfx10Stats.frameP95Ms=ordered[Math.floor((ordered.length-1)*.95)];
            }
            // Browser rAF timing/SwiftShader != real native-GPU timing;
            // this flag intentionally stays false until external acceptance.
        }


        // Işıklandırma
        const ambientLight = new THREE.AmbientLight(0x443366, 1.6);
        scene.add(ambientLight);

        const nebulaLight1 = new THREE.DirectionalLight(0xff55aa, 1.8);
        nebulaLight1.position.set(-500, 400, -600);
        scene.add(nebulaLight1);

        const nebulaLight2 = new THREE.DirectionalLight(0x00e5ff, 1.6);
        nebulaLight2.position.set(500, -300, 400);
        scene.add(nebulaLight2);

        // NEXT11C21S: harmonize the EXISTING 2600 stars + 38 original
        // nebulae into a calmer cool-white/blue/violet/amber space field.
        // NO new geometry or particles, NO new Math.random calls, identical
        // star positions, nebula shapes, camera/physics and C21L star size.
        const MAP1_C21S_ORIGINAL_SPACE_GRADE=Object.freeze({
            starPalette:Object.freeze([0xf2f6ff,0x9ec6e5,0xd1b3d9,0xe8c39b]),
            nebulaPalette:Object.freeze([
                0x75315f,0xb75178,0xc77b54,0x345b91,0x4c3492
            ]),
            primary:0.89,quiet:0.73,highlight:1.0
        });
        const starGeo = new THREE.BufferGeometry();
        const starCount = 2600;
        const starPositions = new Float32Array(starCount * 3);
        const starColors = new Float32Array(starCount * 3);
        const starPaletteBins = new Uint8Array(starCount);
        const starPalette=MAP1_C21S_ORIGINAL_SPACE_GRADE.starPalette
            .map(value=>new THREE.Color(value));
        for (let i = 0; i < starCount; i++) {
            starPositions[i * 3] = (Math.random() - 0.5) * 3600;
            starPositions[i * 3 + 1] = (Math.random() - 0.5) * 3600;
            starPositions[i * 3 + 2] = (Math.random() - 0.5) * 3600;

            // Same fourth original random draw per star, same palette bin.
            // Deterministic luminance gives depth without adding stars.
            const bin=Math.floor(Math.random()*starPalette.length);
            starPaletteBins[i]=bin;
            const c=starPalette[bin];
            const brightness=i%13===0?MAP1_C21S_ORIGINAL_SPACE_GRADE.highlight:
                i%5===0?MAP1_C21S_ORIGINAL_SPACE_GRADE.quiet:
                MAP1_C21S_ORIGINAL_SPACE_GRADE.primary;
            starColors[i * 3] = c.r*brightness;
            starColors[i * 3 + 1] = c.g*brightness;
            starColors[i * 3 + 2] = c.b*brightness;
        }
        starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
        starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
        const starField = new THREE.Points(
            starGeo,
            new THREE.PointsMaterial({ size: MAP1_C21L_LIGHT_BALANCE.starSize, vertexColors: true, transparent: true, opacity: MAP1_C21L_LIGHT_BALANCE.starOpacity })
        );
        starField.userData.map1OriginalStarPaletteBins=starPaletteBins;
        starField.userData.map1VisualGrade='NEXT11C21S';
        scene.add(starField);

        // Same 38 original nebula spheres/positions/radius/opacity.
        const nebulaGroup = new THREE.Group();
        const nebulaColors = MAP1_C21S_ORIGINAL_SPACE_GRADE.nebulaPalette;
        // NEXT11C21K: the same 38 original nebula shapes remain in the
        // same positions, but subtler opacity reduces huge overlapping
        // foreground clouds that masked the track/hazard silhouettes.
        const MAP1_C21K_NEBULA_OPACITY=0.062;
        for (let i = 0; i < 38; i++) {
            const nebMat = new THREE.MeshBasicMaterial({
                color: nebulaColors[i % nebulaColors.length],
                transparent: true,
                opacity: MAP1_C21K_NEBULA_OPACITY,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            });
            const nebMesh = new THREE.Mesh(new THREE.SphereGeometry(260 + Math.random() * 420, 12, 12), nebMat);
            nebMesh.position.set(
                (Math.random() - 0.5) * 3200,
                (Math.random() - 0.5) * 2200,
                (Math.random() - 0.5) * 3200
            );
            nebulaGroup.add(nebMesh);
        }
        scene.add(nebulaGroup);

        // Uzay İstasyonu Silüetleri ve Asteroit Kuşağı (Boru İçi Engeller)
        const asteroids = [];
        // NEXT11C21H — strictly visual meteor refinement. Keep each
        // ORIGINAL dodecahedron vertex, radius, placement and collider.
        // Stone facets use class-specific natural mineral tones instead of
        // toy-like uniform lavender and sharp cyan wire silhouettes.
        const asteroidMaterials = {
            SMALL: new THREE.MeshStandardMaterial({
                color:MAP1_C21K_DISTANCE_GRADE.smallColor,roughness:.91,metalness:.035,
                flatShading:true,vertexColors:true,emissive:0x070a10
            }),
            MEDIUM: new THREE.MeshStandardMaterial({
                color:MAP1_C21K_DISTANCE_GRADE.mediumColor,roughness:.93,metalness:.045,
                flatShading:true,vertexColors:true,emissive:0x09080d
            }),
            LARGE: new THREE.MeshStandardMaterial({
                color:MAP1_C21K_DISTANCE_GRADE.largeColor,roughness:.94,metalness:.055,
                flatShading:true,vertexColors:true,emissive:0x100907
            })
        };
        // Each variant retains a faint rock edge cue, not a neon outline.
        const asteroidEdgeMaterials={
            SMALL:new THREE.LineBasicMaterial({
                color:0xb0c2ce,transparent:true,opacity:.18,
                depthWrite:false
            }),
            MEDIUM:new THREE.LineBasicMaterial({
                color:0xb1a6b9,transparent:true,opacity:.17,
                depthWrite:false
            }),
            LARGE:new THREE.LineBasicMaterial({
                color:0xc3a799,transparent:true,opacity:.17,
                depthWrite:false
            })
        };
        // NEXT11C21P: more coherent natural rock facet relief in the
        // EXISTING non-indexed vertex pigment, NOT an outline, geometry or
        // physical bump. Static object-space face orientation avoids random
        // spotty colors and reveals the same mineral faces in the chase camera.
        const MAP1_C21P_METEOR_RELIEF=Object.freeze({
            strength:.19,normalX:.25,normalY:.89,normalZ:.38
        });
        // Stable per-face pigment: NO Math.random calls, so no change to
        // track placement, sizes, AI, damage or procedural race seeding.
        // Geometry positions are untouched. Every non-indexed triangle
        // gets one nuanced tone: shaded mineral patches with no 3D clutter.
        function tintAsteroidFacets(geometry,meteorIndex,sizeClass){
            const positions=geometry.getAttribute('position');
            const colors=new Float32Array(positions.count*3);
            const floorTone={SMALL:.79,MEDIUM:.74,LARGE:.72}[sizeClass];
            const strata={SMALL:.06,MEDIUM:.10,LARGE:.13}[sizeClass];
            const pointA=new THREE.Vector3(),pointB=new THREE.Vector3(),
                pointC=new THREE.Vector3(),faceNormal=new THREE.Vector3(),
                edgeAB=new THREE.Vector3(),edgeAC=new THREE.Vector3();
            const hash=(n)=>{
                const x=Math.sin(n*12.9898+78.233)*43758.5453;
                return x-Math.floor(x);
            };
            for(let vertex=0;vertex<positions.count;vertex+=3){
                const p=vertex*3,face=vertex/3;
                const mix=hash((meteorIndex+1)*59.3+face*1.83);
                const mineral=hash((meteorIndex+1)*11.7+face*.37);
                // Existing triangle coordinates only: the direction of a
                // natural mineral face changes pigment but NOT its normal,
                // size, position, material, collider, or rendering pass.
                pointA.fromBufferAttribute(positions,vertex);
                pointB.fromBufferAttribute(positions,vertex+1);
                pointC.fromBufferAttribute(positions,vertex+2);
                edgeAB.subVectors(pointB,pointA);
                edgeAC.subVectors(pointC,pointA);
                faceNormal.crossVectors(edgeAB,edgeAC).normalize();
                const directional=Math.max(-1,Math.min(1,
                    faceNormal.x*MAP1_C21P_METEOR_RELIEF.normalX+
                    faceNormal.y*MAP1_C21P_METEOR_RELIEF.normalY+
                    faceNormal.z*MAP1_C21P_METEOR_RELIEF.normalZ));
                const faceRelief=1+MAP1_C21P_METEOR_RELIEF.strength*directional;
                const tone=(floorTone+.31*mix)*faceRelief;
                const streak=mineral>.83?strata:0;
                const rust=sizeClass==='LARGE'?.042:0;
                for(let k=vertex;k<Math.min(vertex+3,positions.count);k++){
                    const color=k*3;
                    colors[color]=tone*(1+rust+streak*.75);
                    colors[color+1]=tone*(1-streak*.30);
                    colors[color+2]=tone*(1+streak*.65);
                }
            }
            geometry.setAttribute('color',
                new THREE.BufferAttribute(colors,3));
            geometry.userData.map1MineralSurface='C21H_FACET_TINT';
            geometry.userData.map1DirectionalFacetRelief='NEXT11C21P';
            geometry.userData.sourceVertexPositionsUnchanged=true;
        }
        const driftTailMat = new THREE.LineBasicMaterial({ color: 0x63e9ff, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false });
        const approachTailMat = new THREE.LineBasicMaterial({ color: 0xffac66, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
        for (let i = 0; i < 320; i++) {
            // Boyut sınıfları: ~%40 Küçük (10–20), ~%40 Orta (21–38), ~%20 Büyük (39–62)
            let sizeClass = 'SMALL';
            let radius = 15;
            const mod = i % 5;
            if (mod === 0 || mod === 1) {
                sizeClass = 'SMALL';
                radius = 10 + Math.random() * 10;
            } else if (mod === 2 || mod === 3) {
                sizeClass = 'MEDIUM';
                radius = 21 + Math.random() * 17;
            } else {
                sizeClass = 'LARGE';
                radius = 39 + Math.random() * 23;
            }

            radius *= ASTEROID_SIZE_SCALE;
            const rockGeometry=new THREE.DodecahedronGeometry(radius,1);
            tintAsteroidFacets(rockGeometry,i,sizeClass);
            const ast = new THREE.Mesh(rockGeometry, asteroidMaterials[sizeClass]);
            ast.name='MAP1_ORIGINAL_METEOR_REFINED';
            ast.userData.visualRefinement='NEXT11C21H';
            ast.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
            const edgeGlow = new THREE.LineSegments(
                new THREE.EdgesGeometry(ast.geometry,25),
                asteroidEdgeMaterials[sizeClass]
            );
            edgeGlow.name='MAP1_METEOR_SOFT_FACET_EDGES';
            edgeGlow.userData.visualOnly=true;
            edgeGlow.userData.noCollider=true;
            ast.add(edgeGlow);
            scene.add(ast);
            const movementTail = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), driftTailMat);
            movementTail.frustumCulled = false;
            movementTail.visible = false;
            scene.add(movementTail);
            asteroids.push({
                movementTail,
                mesh: ast,
                sizeClass,
                radius,
                rotSpeed: (Math.random() - 0.5) * 0.8,
                routeProgress: 0,
                laneX: 0,
                laneY: 0,
                moveType: 'STATIC',
                driftVx: 0,
                driftVy: 0,
                approachSpeed: 0,
                baseLaneX: 0,
                baseLaneY: 0,
                motionAxisX: 1,
                motionAxisY: 0,
                motionAmplitude: 0,
                motionPhase: 0,
                motionRate: 0,
                active: true,
                durability: sizeClass === 'SMALL' ? 1 : (sizeClass === 'MEDIUM' ? 3 : Infinity),
                maxDurability: sizeClass === 'SMALL' ? 1 : (sizeClass === 'MEDIUM' ? 3 : Infinity),
                touchingShips: new Set(),
                hitTimes: Object.create(null)
            });
        }

        // Arka Plandaki Dev Uzay Kalesi / İstasyonu (Görseldeki Silüet)
        const stationGroup = new THREE.Group();
        const stHullMat = new THREE.MeshStandardMaterial({ color: 0x1c2238, roughness: 0.5, metalness: 0.7, flatShading: true });
        const mainSpine = new THREE.Mesh(new THREE.BoxGeometry(750, 75, 110), stHullMat);
        stationGroup.add(mainSpine);
        for (let i = -3; i <= 3; i++) {
            const tower = new THREE.Mesh(new THREE.BoxGeometry(45, 220 + Math.abs(i) * 25, 65), stHullMat);
            tower.position.set(i * 95, 60, 0);
            stationGroup.add(tower);
        }
        stationGroup.position.set(-180, 120, -1350);
        stationGroup.rotation.z = 0.18;
        stationGroup.rotation.y = 0.35;
        scene.add(stationGroup);

        // Bitiş Çizgisi Neon Halkası (z = -50000)
        const finishGateGroup = new THREE.Group();
        const finishRingOuter = new THREE.Mesh(
            new THREE.TorusGeometry(state.tubeRadius * 1.05, 6, 16, 64),
            new THREE.MeshBasicMaterial({ color: 0x00f3ff })
        );
        const finishRingInner = new THREE.Mesh(
            new THREE.TorusGeometry(state.tubeRadius * 0.96, 3, 16, 64),
            new THREE.MeshBasicMaterial({ color: 0x00ff88 })
        );
        finishGateGroup.add(finishRingOuter, finishRingInner);
        finishGateGroup.position.set(0, 0, state.finishZ);
        scene.add(finishGateGroup);

        // Harita 1 Virajlı Yarış Rotası Altyapısı (AI-05)
        // 50 km, 5 ayrı bölgeden oluşan gerçek 3D yarış yolu. Z her noktada geriye akar;
        // dönüşler hem yatay hem dikey olduğundan parkur bir kopyala-yapıştır düzlüğü değildir.
        const raceRouteControlPoints = [];
        for (let i = 0; i <= 50; i++) {
            const z = -i * 1000;
            const x = i <= 1 || i === 50 ? 0 :
                Math.sin(i * 0.61) * 540 + Math.sin(i * 0.23) * 330 + Math.sin(i * 0.095) * 240;
            const y = i <= 1 || i === 50 ? 0 :
                Math.cos(i * 0.48) * 180 + Math.sin(i * 0.19) * 160;
            raceRouteControlPoints.push(new THREE.Vector3(x, y, z));
        }

        const raceRouteCurve = new THREE.CatmullRomCurve3(raceRouteControlPoints, false, 'centripetal', 0.5);
        raceRouteCurve.arcLengthDivisions = 5000;
        raceRouteCurve.updateArcLengths();
        let RACE_ROUTE_NOMINAL_DISTANCE = 50000;
        // Oyuncu ve 5 bot bu aynı hız limitlerini ve enerji kurallarını kullanır.
        const RACE_ROUTE_TOTAL_ARC_LENGTH = raceRouteCurve.getLength();
        const WORLD_UP_VECTOR = new THREE.Vector3(0, 1, 0);
        // MAP2-01: separate closed track. Original Map1/Map4 curve never mutated.
        const MAP2_DISTANCE=175000;
        const MAP2_ARRIVAL_END=45000;
        // Temporary Map2 tempo. Internal flight speeds stay in the pilot's reference units.
        const MAP2_SPEED_MULTIPLIER=3;
        function raceFlightScale(){return map2Active()?MAP2_SPEED_MULTIPLIER:1;}
        function displayRaceSpeed(referenceSpeed){return referenceSpeed*SPEED_DISPLAY_SCALE*raceFlightScale();}
        const MAP2_SEGMENTS=Object.freeze([
            {from:0,to:.05,kind:'LINK'},
            {from:.05,to:.20,kind:'FAST'},
            {from:.20,to:.55,kind:'TECH'},
            {from:.55,to:.65,kind:'FAST'},
            {from:.65,to:1,kind:'TECH'}
        ]);
        function map2Active(){return state.activeMap===MAP_MODES.MAP2;}
        function map2Segment(d){const u=THREE.MathUtils.clamp(d/MAP2_DISTANCE,0,1);return MAP2_SEGMENTS.find(s=>u>=s.from&&u<s.to)||MAP2_SEGMENTS[4];}
        const MAP2_SPEEDWAY = Object.freeze({
            from: MAP2_SEGMENTS[3].from * MAP2_DISTANCE,
            to: MAP2_SEGMENTS[3].to * MAP2_DISTANCE
        });
        const MAP2_FINALE_FROM=149000,MAP2_ARENA_FROM=162550;
        const MAP2_WORKS_DISTRICTS=[
            [54200,'quarry'],[65200,'cargo'],[73500,'cooling'],
            [82200,'forge'],[90200,'locks'],[MAP2_SPEEDWAY.from,'power']
        ];
        const MAP2_CIVIC_DISTRICTS=[[124900,'viaduct'],[138200,'archive'],[MAP2_FINALE_FROM,'terrace']];
        const MAP2_FRONTAGE_DISTRICTS=[
            [MAP2_ARRIVAL_END,'arrival'],...MAP2_WORKS_DISTRICTS,[MAP2_SPEEDWAY.to,'speedway'],
            ...MAP2_CIVIC_DISTRICTS,[MAP2_ARENA_FROM,'observatory'],[MAP2_DISTANCE,'stadium']
        ];
        function map2FrontageDistrictAt(distance,offset=0){
            const d=((distance+offset)%MAP2_DISTANCE+MAP2_DISTANCE)%MAP2_DISTANCE;
            return MAP2_FRONTAGE_DISTRICTS.find(([end])=>d<end)[1];
        }
        function map2SpeedwayWidth(progress) {
            const {from,to}=MAP2_SPEEDWAY;
            if(progress<=from || progress>=to)return 0;
            return THREE.MathUtils.smoothstep(progress,from,from+2300) *
                (1-THREE.MathUtils.smoothstep(progress,to-3500,to));
        }
        function map2LateralScale(progress) {
            return 2 + map2SpeedwayWidth(progress);
        }
        const map2RouteCurve=(()=>{
            const points=[[0,0],[0,-2],[0,-10],[0,-19],[1,-20],[7,-20],[8,-19],[8,-15],
                [13,-15],[14,-14],[14,-8],[14,-3],[13,-2],[7,-2],[7,2],[6,3],[1,3],[0,2]]
                .map(([x,z])=>new THREE.Vector3(x,0,z));
            const c=new THREE.CatmullRomCurve3(points,true,'centripetal',.5);
            c.arcLengthDivisions=6000;c.updateArcLengths();
            const scale=RACE_ROUTE_TOTAL_ARC_LENGTH*3.5/c.getLength();
            points.forEach(p=>p.multiplyScalar(scale));
            c.updateArcLengths();return c;
        })();

        function getRaceFrameAtDistance(distance) {
            const clampedDist = THREE.MathUtils.clamp(Number(distance) || 0, 0, RACE_ROUTE_NOMINAL_DISTANCE);
            const u = clampedDist / RACE_ROUTE_NOMINAL_DISTANCE;

            // Gerçek eğri uzunluğu (arc-length) parametresi üzerinden örnekleme
            const curve=map2Active()?map2RouteCurve:raceRouteCurve;
            const center = curve.getPointAt(u);
            const tangent = curve.getTangentAt(u).normalize();

            // İleri yöne ve dünya yukarı yönüne dik normalize sağ vektör (tangent x worldUp)
            const right = new THREE.Vector3().crossVectors(tangent, WORLD_UP_VECTOR);
            if (right.lengthSq() < 1e-6) {
                right.set(1, 0, 0);
            } else {
                right.normalize();
            }

            // İleri yöne ve sağ yöne dik normalize yukarı vektör (right x tangent)
            const up = new THREE.Vector3().crossVectors(right, tangent).normalize();

            return { center, tangent, right, up };
        }



