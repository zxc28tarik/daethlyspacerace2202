        function setFlightPaused(paused) {
            if (!state.running || state.finished || state.playerDNF) return;
            state.paused = !!paused;
            document.getElementById('flight-help-screen').classList.toggle('hidden', !state.paused);
            if(state.paused){
                uiFirstFlightHide();
                // UIUX10: pause is one clear decision; advanced settings on demand.
                document.getElementById('ui-settings-panel').open=false;
            }
            state.isFiring = false;
            Object.keys(keys).forEach(k => { keys[k] = false; });
            if (state.paused) sound.updateEngine(0, false);
            else sound.updateEngine(state.currentSpeed, true);
        }
        function toggleFlightPaused() { setFlightPaused(!state.paused); }
        function makeRaceSectorSplits(checkpointTimes, finishTime) {
            const marks = checkpointTimes.slice();
            if (Number.isFinite(finishTime)) marks.push(finishTime);
            return marks.map((t,i) => `S${i+1}: ${formatRaceTime(Math.max(0,t-(i?marks[i-1]:0)))}`);
        }


        // UIUX-03: presentation-only Map4 stage director. NEVER updates game state.
        // All limits are read from MAP4_PHASES / MAP4_RACE_RULES rather than duplicated.
        const uiMap4MissionCache={phase:0,tick:-1};
        function updateMap4MissionHUD(force=false) {
            if(state.activeMap!==MAP_MODES.MAP4){
                // Map4's W/S city remapping never leaks into Map1 help text.
                const throttle=document.getElementById('ui-flight-throttle-hint');
                if(throttle)throttle.textContent='SHIFT / W BOOST · S FREN';
                const shortcuts=document.getElementById('ui-static-control-hint');
                if(shortcuts)shortcuts.textContent=
                    'A/D ↔ · ↑/↓ ↕ · SHIFT/W BOOST · F/SOL TIK LAZER · P YARDIM';
                delete document.body.dataset.uiPhase;
                uiMap4MissionCache.phase=0; uiMap4MissionCache.tick=-1;
                return;
            }
            const phase=Math.max(1,Math.min(4,state.map4Phase||1));
            const tick=Math.floor(Math.max(0,state.raceTime)*4);
            if(!force&&uiMap4MissionCache.phase===phase&&uiMap4MissionCache.tick===tick)return;
            const transition=phase!==uiMap4MissionCache.phase;
            uiMap4MissionCache.phase=phase;uiMap4MissionCache.tick=tick;
            document.body.dataset.uiPhase=String(phase);
            const headings=['','01 / 04 · VADİ ROTASI','02 / 04 · AVCI ARENASI',
                '03 / 04 · SANAYİ GEÇİŞİ','04 / 04 · YÖRÜNGE ÇIKIŞI'];
            const phases=['','VADİ ÇIKIŞINA','ARENA KAPISI AÇILANA',
                'SANAYİ ÇIKIŞINA','GEREKLİ İRTİFA'];
            const throttle=document.getElementById('ui-flight-throttle-hint');
            if(throttle)throttle.textContent=phase===2?
                'W/S İLERİ GERİ · A/D YAN · SHIFT BOOST':'SHIFT / W BOOST · S FREN';
            const shortcuts=document.getElementById('ui-static-control-hint');
            if(shortcuts)shortcuts.textContent=phase===2?
                'W/S İLERİ GERİ · A/D YAN · ↑/↓ İRTİFA · F LAZER':
                'A/D ↔ · ↑/↓ ↕ · SHIFT/W BOOST · F/SOL TIK LAZER · P YARDIM';
            const goalLabel=document.getElementById('ui-map4-goal-label');
            const goalValue=document.getElementById('ui-map4-goal-value');
            const goalContext=document.getElementById('ui-map4-goal-context');
            const directive=document.getElementById('ui-map4-phase-directive');
            const urgent=document.getElementById('ui-map4-urgent');
            const hud=document.getElementById('planetary-zone-hud');
            const airspace=document.getElementById('planetary-airspace-status');
            if(transition){
                for(const chip of hud.querySelectorAll('[data-ui-stage]')){
                    const id=Number(chip.dataset.uiStage);
                    chip.dataset.uiComplete=id<phase?'true':'false';
                    if(id===phase)chip.setAttribute('aria-current','step');
                    else chip.removeAttribute('aria-current');
                }
            }
            document.getElementById('ui-map4-phase-label').textContent=headings[phase];
            const meters=(n)=>Math.round(Math.max(0,n)).toLocaleString('tr-TR')+' m';
            const remainingRace=Math.max(0,RACE_ROUTE_NOMINAL_DISTANCE-state.routeProgress);
            let label=phases[phase],value='',context='',instruction='',fraction=0;
            if(phase===1){
                const remaining=Math.max(0,MAP4_PHASES.introEnd-state.routeProgress);
                fraction=100*(1-remaining/MAP4_PHASES.introEnd);
                value=meters(remaining);
                const route=h4CanyonRoute(state.routeProgress,state.laneX);
                context=route==='FAST'?'BATI · HIZ +%18':route==='HUNT'?'DOĞU · AVCI ROTASI':
                    route==='MAIN'?'ORTA · GÜVENLİ':'ROTA SEÇ';
                instruction=route==='FAST'?'DAR BATI GEÇİDİNDE KAYALARDAN KAÇIN':
                    route==='HUNT'?'DOĞUDA EK AVCI HEDEFLERİ VAR':
                    'BATI HIZLI · ORTA GÜVENLİ · DOĞU AVCI';
            } else if(phase===2){
                const remaining=Math.max(0,MAP4_PHASES.arenaSeconds-state.map4ArenaElapsed);
                fraction=100*(1-remaining/MAP4_PHASES.arenaSeconds);
                value=formatRaceTime(remaining);
                const pocket=h4ArenaPocketForLane(state.laneX);
                context='AVCI PUANI '+Math.round(state.hunterScore);
                const edge=state.cityBoundaryFraction||0;
                instruction=(edge>MAP4_CITY_ARENA.warningFraction?
                    'KÜRE SINIRINA YAKIN · İÇERİ DÖN · ':'W/S İLERİ GERİ · A/D YAN · ')+
                    pocket.name+' · NORMAL +1 / ELİT +3';
            } else if(phase===3){
                const remaining=Math.max(0,MAP4_PHASES.industryEnd-state.routeProgress);
                fraction=100*(1-remaining/(MAP4_PHASES.industryEnd-MAP4_PHASES.introEnd));
                value=meters(remaining);
                const route=h4IndustrialRoute(state.routeProgress,state.laneX,state.laneY);
                context=route==='FAST_LOW'?'ALT BORU · HIZ +%12':
                    route==='SAFE_UPPER'?'ÜST HAT · GÜVENLİ':
                    route==='HUNTER_FLANK'?'DOĞU · AVCI':'MERKEZ HAT';
                instruction=route==='FAST_LOW'?'DAR BORU KORİDORU · ENGELLERDEN KAÇIN':
                    route==='SAFE_UPPER'?'ÜST ROTAYI KORU · BORULARDAN UZAK DUR':
                    route==='HUNTER_FLANK'?'AVCILARI VUR · TESİS ÇARPIŞMASINDAN KAÇIN':
                    'ALT HIZLI · ÜST GÜVENLİ · DOĞU AVCI';
            } else {
                const altitude=Math.max(0,state.laneY);
                fraction=100*Math.min(1,altitude/MAP4_PHASES.orbitAltitude);
                value=meters(state.laneY);
                context=meters(remainingRace)+' PARKUR';
                instruction=state.laneY>=MAP4_PHASES.orbitAltitude?
                    'İRTİFA TAMAM · ÇIKIŞ KAPISINA İLERLE':
                    'İRTİFA '+MAP4_PHASES.orbitAltitude+' m HEDEFİNE ULAŞ · ↑ İLE YÜKSEL';
            }
            goalLabel.textContent=label;goalValue.textContent=value;
            goalContext.textContent=context;directive.textContent=instruction;
            const percent=Math.max(0,Math.min(100,fraction));
            document.getElementById('ui-map4-progress-fill').style.width=percent.toFixed(1)+'%';
            const progress=hud.querySelector('.ui-map4-progress-rail');
            progress.setAttribute('aria-valuenow',String(Math.round(percent)));
            progress.setAttribute('aria-valuetext',Math.round(percent)+'%, '+headings[phase]);
            const raceRemaining=Math.max(0,MAP4_RACE_RULES.realTimeLimit-state.raceTime);
            let warning='';
            if(raceRemaining<25)warning='SÜRE AZALIYOR · '+formatRaceTime(raceRemaining);
            else if(state.boundaryLevel>=2)warning='GÖREV SAHASI DIŞINA ÇIKMA · KALKAN RİSKİ';
            urgent.textContent=warning;urgent.classList.toggle('hidden',!warning);
            // Keep original boundary telemetry updating, but omit its safe/verbose line.
            if(airspace)airspace.dataset.uiSafe=state.boundaryLevel===0?'true':'false';
            document.getElementById('ui-map4-hunter-score').textContent=String(state.hunterScore);
            document.getElementById('ui-map4-hunter-kills').textContent=String(state.hunterKills);
            const competition=document.getElementById('ui-map4-competition-phase-text');
            competition.textContent=phase===2?'ARENA · '+formatRaceTime(
                    Math.max(0,MAP4_PHASES.arenaSeconds-state.map4ArenaElapsed))+' KALDI':
                phase===4?'YÖRÜNGE · '+Math.round(state.laneY)+' / '+MAP4_PHASES.orbitAltitude+' m':
                'YARIŞ LİMİTİ '+formatRaceTime(raceRemaining);
            // These values are for tests and UI debugging only; no physics mutation.
            window.deathlyUIPhaseTelemetry={
                map:'MAP4',phase,progress:Math.round(percent),label,value,context,
                raceTime:state.raceTime,arenaRemaining:Math.max(0,MAP4_PHASES.arenaSeconds-
                    state.map4ArenaElapsed),altitude:state.laneY,
                orbitTarget:MAP4_PHASES.orbitAltitude,
                totalRemaining:raceRemaining,
                score:state.hunterScore,kills:state.hunterKills,warning
            };
        }


        /* UIUX-04: concise briefing data is display-only; control bindings stay original. */
        const uiQuickBriefings=Object.freeze({
            map2:{code:'GÖREV 02 · KEEP IT LOW',type:'TEKNİK YARIŞ / 175 KM',title:'SANAYİ İÇİNDEN GEÇ.',objective:'Fabrikaların içinden ve alternatif açıklıklardan geç. Dar geçişlerde frenle; iki açık hız bölgesinde tam gaz.',stats:[['175 KM','PARKUR'],['1 TUR','KAPALI PİST'],['5 RAKİP','YARIŞ']],controls:['FARE / A-D · YÖN','SHIFT / W · BOOST','S · FREN'],pause:'KEEP IT LOW · YAPI GEÇİŞLERİ · SİLAH KAPALI'},
            map1:{
                code:'GÖREV 01 · HIZ YARIŞI',type:'YARIŞ / 50 KM',
                title:'6 PİLOT. BİRİNCİLİĞİ AL.',
                objective:'Koridorun sonuna ulaş. Beş rakibini geride bırak.',
                stats:[['50 KM','PARKUR'],['5 RAKİP','HEPSİNİ GEÇ'],['MOR KUTU','ÖDÜL / LAZER']],
                controls:['FARE / A-D · YÖN','SHIFT / W · BOOST','S · FREN'],
                pause:'HARİTA 1 · MOR KUTU LAZERİ AÇAR · BOOST SHIFT/W · F / SOL TIK'
            },
            map4:{
                code:'GÖREV 04 · GEZEGEN',type:'4 ETAP / SAVAŞ',
                title:'AVCILARI VUR. YÖRÜNGEYE ÇIK.',
                objective:'Vadiden geç, 60 saniye arenada savaş, sanayiyi aş ve irtifa kazan.',
                stats:[['60 SN','ŞEHİR ARENASI'],['300 SN','TOPLAM LİMİT'],['850 M','ÇIKIŞ İRTİFASI']],
                controls:['VADİ: W BOOST / S FREN','ŞEHİR: W İLERİ / S GERİ','SHIFT · BOOST'],
                pause:'HARİTA 4 · 60 SN ARENA · 300 SN TOPLAM · 850 M HEDEF · 1–4 GÜÇ MODU'
            }
        });
        function uiUpdateQuickBriefing(mapId){
            const brief=uiQuickBriefings[mapId];
            if(!brief)return;
            document.getElementById('ui-quick-mission-code').textContent=brief.code;
            document.getElementById('ui-quick-mission-type').textContent=brief.type;
            document.getElementById('ui-quick-mission-title').textContent=brief.title;
            document.getElementById('ui-quick-mission-objective').textContent=brief.objective;
            brief.stats.forEach(([value,label],i)=>{
                document.getElementById('ui-quick-stat-'+(i+1)+'-value').textContent=value;
                document.getElementById('ui-quick-stat-'+(i+1)+'-label').textContent=label;
            });
            const controls=document.getElementById('ui-quick-controls');
            controls.replaceChildren();
            for(const label of brief.controls){
                const span=document.createElement('span');span.textContent=label;
                controls.appendChild(span);
            }
            document.getElementById('ui-help-map-context').textContent=brief.pause;
            document.getElementById('map1-instructions').open=false;
            document.getElementById('map4-instructions').open=false;
        }

        /* First-flight guidance: driven ONLY by in-game time and existing map phases.
           The coach never writes speed, energy, position, mission time or key state. */
        const uiFirstFlight={
            seen:new Set(),map:null,active:false,dismissedThisRun:false,
            initial:false,startedAt:0,endsAt:0,phase:1,shownPhase:new Set(),
            displayedStep:-1,displayedPhase:-1
        };
        const uiFirstFlightSteps={
            map2:[['GEÇİT SEÇ','Yapıların gerçek açıklıklarını takip et; sağ veya sol alternatifleri değerlendir.'],['FREN VE BOOST','Dar geçiş öncesi hızını ayarla.'],['TAM GAZ','Açık hız kesimlerini değerlendir.']],
            map1:[
                ['YÖNÜ KONTROL ET','Fareyle yön ver. A / D veya yön tuşlarıyla şeridini değiştir.'],
                ['HIZINI YÖNET','SHIFT / W boost tüketir. S frendir; enerjiyi düz bölümlerde koru.'],
                ['MOR ÖDÜLLERİ TOPLA','Mor kutular ödül sağlar; lazer açıldıktan sonra F / sol tık kullan.']
            ],
            map4:[
                ['VADİDE ROTANI SEÇ','Batı hızlı, orta güvenli, doğu avcı hedefleriyle dolu.'],
                ['AVCILARA NİŞAN AL','Fare ile nişan al, F / sol tık ile ateş et. Silah gücüne dikkat.'],
                ['GÜCÜ YÖNET','1 denge · 2 motor · 3 silah · 4 kalkan. SHIFT / W boost.']
            ]
        };
        const uiMap4PhaseHints={
            2:['AVCI ARENASI','İlerleme 60 saniye kilitli. F / sol tık ile avcı vur; elit +3 puan.'],
            3:['SANAYİ GEÇİŞİ','Alt hat hızlı ama dar. Üst hat güvenli; boru ve köprülerden kaçın.'],
            4:['YÖRÜNGE ÇIKIŞI','↑ ile 850 m irtifaya yüksel, ardından bitişe ulaş. 300 sn limit.']
        };
        function uiFirstFlightHide(){
            document.getElementById('ui-first-flight').classList.add('hidden');
        }
        function uiFirstFlightBegin(){
            const ui=uiFirstFlight;
            ui.map=state.activeMap;
            ui.initial=!ui.seen.has(ui.map);
            ui.active=ui.initial;
            ui.startedAt=state.raceTime;
            ui.endsAt=ui.initial?state.raceTime+9:0;
            ui.phase=1;ui.shownPhase=new Set([1]);
            ui.dismissedThisRun=!ui.initial;
            ui.displayedStep=-1;ui.displayedPhase=-1;
            if(ui.active)uiFirstFlightUpdate(true);
            else uiFirstFlightHide();
        }
        function uiFirstFlightDismiss(){
            const ui=uiFirstFlight;
            ui.dismissedThisRun=true;ui.active=false;
            if(ui.map)ui.seen.add(ui.map);
            uiFirstFlightHide();
        }
        function uiFirstFlightUpdate(force=false){
            const ui=uiFirstFlight;
            if(!state.running||state.finished||state.playerDNF||
                    state.paused||ui.dismissedThisRun||ui.map!==state.activeMap){
                uiFirstFlightHide();return;
            }
            const now=state.raceTime;
            const phase=state.activeMap===MAP_MODES.MAP4?
                Math.max(1,Math.min(4,state.map4Phase||1)):1;
            if(ui.active && now>=ui.endsAt){
                ui.active=false;
                if(ui.initial){
                    ui.initial=false;
                    ui.seen.add(ui.map);
                }
            }
            if(!ui.active && ui.map===MAP_MODES.MAP4 && phase>1 &&
                    !ui.shownPhase.has(phase)){
                ui.active=true;ui.initial=false;ui.phase=phase;
                ui.shownPhase.add(phase);ui.startedAt=now;ui.endsAt=now+4.5;
                ui.displayedStep=-1;ui.displayedPhase=-1;
            }
            if(!ui.active){uiFirstFlightHide();return;}
            const element=document.getElementById('ui-first-flight');
            element.classList.remove('hidden');
            let step=ui.initial?
                Math.max(0,Math.min(2,Math.floor((now-ui.startedAt)/3))):0;
            // MAP2-11: first-flight copy follows the actual course context.
            // FAST never tells the player to fly low; TECH does.
            if(ui.initial&&ui.map===MAP_MODES.MAP2){
                const seg=map2Segment(state.routeProgress).kind;
                step=seg==='TECH'?0:seg==='FAST'?2:1;
            }
            if(force||step!==ui.displayedStep||phase!==ui.displayedPhase){
                let title,description;
                if(ui.initial)[title,description]=uiFirstFlightSteps[ui.map][step];
                else [title,description]=uiMap4PhaseHints[phase]||['GÖREV','HEDEFE İLERLE'];
                document.getElementById('ui-first-flight-title').textContent=title;
                document.getElementById('ui-first-flight-text').textContent=description;
                document.getElementById('ui-first-flight-step').textContent=
                    ui.initial?'İLK UÇUŞ · '+(step+1)+'/3':
                    'GÖREV AŞAMASI · '+phase+'/4';
                ui.displayedStep=step;ui.displayedPhase=phase;
            }
            const ratio=Math.max(0,Math.min(1,
                (now-ui.startedAt)/Math.max(.1,ui.endsAt-ui.startedAt)));
            document.getElementById('ui-first-flight-progress').style.width=
                (ratio*100).toFixed(1)+'%';
            // Read-only test mirror; no effect on game state.
            window.deathlyFirstFlightTelemetry={
                map:ui.map,phase,initial:ui.initial,step,
                active:ui.active,endsAt:ui.endsAt,now,
                seen:[...ui.seen],dismissed:ui.dismissedThisRun
            };
        }
        const uiFirstFlightDismissButton=document.getElementById('ui-first-flight-dismiss');
        uiFirstFlightDismissButton.addEventListener('mousedown',e=>e.stopPropagation());
        uiFirstFlightDismissButton.addEventListener('pointerdown',e=>e.stopPropagation());
        uiFirstFlightDismissButton.addEventListener('click',e=>{
            e.preventDefault();e.stopPropagation();uiFirstFlightDismiss();
        });
        function updateHUD(incomingDanger) {
            updateMap4MissionHUD();
            uiFirstFlightUpdate();
            document.getElementById('score-text').textContent = state.score.toLocaleString('en-US').padStart(7, '0');
            document.getElementById('obstacle-kills').textContent = state.obstaclesDestroyed;
            document.getElementById('stage-text').textContent = `SECTOR ${state.currentSector} / 5`;
            document.getElementById('combo-text').textContent = `x${state.combo.toFixed(1)}`;
            document.getElementById('speed-text').textContent = Math.round(
                displayRaceSpeed(state.currentSpeed)*map4SpeedFactor(state.routeProgress)*
                h4IndustrialAdvanceMultiplier(state.routeProgress,state));
            h4PowerHud();
            const energyText = document.getElementById('energy-text');
            energyText.textContent = `${Math.round(state.energy)} / 100`;
            energyText.className = state.energy < 20 ? 'text-amber-300 font-bold' : 'text-white';
            const leaderGap = document.getElementById('leader-gap-text');
            const leaderProgress = Math.max(state.routeProgress, ...racers.map(r => r.routeProgress));
            const gap = Math.max(0, Math.round(leaderProgress-state.routeProgress));
            leaderGap.textContent = gap < 1 ? 'LİDER: SEN' : `LİDERE MESAFE: ${gap}m`;
            const activeBonus = document.getElementById('active-bonus-status');
            const activeEffects = [];
            if (state.itemTurboTimer > 0) activeEffects.push(`HYPER ${state.itemTurboTimer.toFixed(1)}s`);
            if (state.powerShieldTimer > 0) activeEffects.push(`KALKAN ${state.powerShieldTimer.toFixed(1)}s`);
            activeBonus.textContent = activeEffects.length ? activeEffects.join(' · ') : 'BONUS: YOK';
            activeBonus.dataset.uiActive = activeEffects.length ? 'true' : 'false'; // HUD-only flag
            const border = document.getElementById('boundary-alert');
            if (border) {
                if (state.boundaryLevel >= 3) {
                    const label = state.activeMap===MAP_MODES.MAP4 ?
                        (state.boundaryLevel>=4?'SAHA DIŞI':'DIŞ KUŞAK') :
                        (state.boundaryLevel>=4?'OUTSIDE':'HEAVY FRICTION');
                    border.textContent = `⚠ ${label} ${state.boundarySide} / -${Math.round((1-state.boundaryFactor)*100)}% / -${Math.round(state.boundaryDamageRate)} SHIELD/s`;
                    border.className = 'ml-2 text-red-400 font-black';
                } else if (state.boundaryLevel === 2) {
                    border.textContent = `⚡ WING SCRAPE ${state.boundarySide} / -${Math.round((1-state.boundaryFactor)*100)}%`;
                    border.className = 'ml-2 text-orange-300 font-black';
                } else if (state.boundaryLevel === 1) {
                    border.textContent = `EDGE FRICTION ${state.boundarySide}`;
                    border.className = 'ml-2 text-yellow-300';
                } else {
                    border.textContent = state.activeMap===MAP_MODES.MAP4 ?
                        'GEZEGEN UÇUŞ SAHASI SERBEST' : 'CORRIDOR SAFE';
                    border.className = 'ml-2 text-emerald-300';
                }
            }
            const boundaryFx = document.getElementById('boundary-scrape-overlay');
            if (boundaryFx) {
                const active = state.boundaryLevel > 0 && state.running && !state.finished;
                boundaryFx.style.opacity = active ? String(Math.min(0.85, state.boundaryLevel*0.16)) : '0';
                const edgeSide = state.boundarySide === 'LEFT' ? 'left' : state.boundarySide === 'RIGHT' ? 'right' : 'center';
                boundaryFx.style.background = `radial-gradient(ellipse at ${edgeSide} center, transparent 45%, rgba(255,119,55,.33) 100%)`;
            }
            const fastestActiveRival = racers.filter(r => !r.finished && !r.dnf).reduce((max, r) => Math.max(max, r.currentSpeed), 0);
            document.getElementById('rival-speed-text').textContent = fastestActiveRival > 0 ?
                Math.round(displayRaceSpeed(fastestActiveRival)*
                    map4SpeedFactor(state.routeProgress)) : '—';
            // AI-30: Read-only weapon telemetry for reproducible manual game tests.
            window.starbladeWeaponTelemetry = {
                shots: state.obstacleLaserShots,
                hits: state.laserHits,
                destroyed: state.obstaclesDestroyed,
                recoveredEnergy: Number(state.laserSalvageEnergy.toFixed(2)),
                laserEnergySpent: Number(state.laserEnergySpent.toFixed(2)),
                boostEnergySpent: Number(state.boostEnergySpent.toFixed(2)),
                itemEnergyGained: Number(state.itemEnergyGained.toFixed(2)),
                itemEnergyWasted: Number(state.itemEnergyWasted.toFixed(2)),
                itemCounts: {...state.itemCounts},
                lowEnergyWarnings: state.laserBlockedNoEnergy,
                activeSeconds: Number(state.obstacleLaserTimer.toFixed(2)),
                locked: !!state.lockedTarget,
                energy: Number(state.energy.toFixed(2))
            };
            const laserStatus = document.getElementById('laser-status');
            if (laserStatus) {
                if (state.activeMap === MAP_MODES.MAP4) {
                    const ready=state.h4Power.weapons>=H4_WEAPON_SHOT_COST;
                    laserStatus.textContent=ready?
                        'AVCI LAZERİ HAZIR · F / SOL TIK · -5 SİLAH GÜCÜ':
                        'LAZER ENERJİSİ BİTTİ · 3 SİLAH ODAĞI';
                    laserStatus.className=ready?
                        "block text-[11px] text-emerald-300 font-['Share_Tech_Mono'] font-bold":
                        "block text-[11px] text-amber-300 font-['Share_Tech_Mono'] font-bold";
                } else if (state.obstacleLaserTimer > 0) {
                    const ready = state.energy >= OBSTACLE_LASER_ENERGY_COST;
                    const expiring = state.obstacleLaserTimer < 3;
                    laserStatus.textContent=!ready ?
                        `LAZER AKTİF ${state.obstacleLaserTimer.toFixed(1)}s · ENERJİ YETERSİZ (3 GEREKLİ)` :
                        expiring ? `LAZER SÜRESİ BİTİYOR · ${state.obstacleLaserTimer.toFixed(1)}s` :
                        `LAZER AKTİF ${state.obstacleLaserTimer.toFixed(1)}s · F / SOL TIK · -3 ENERJİ`;
                    laserStatus.className=ready && !expiring ?
                        "block text-[11px] text-emerald-300 font-['Share_Tech_Mono'] font-bold" :
                        "block text-[11px] text-amber-300 font-['Share_Tech_Mono'] font-bold";
                } else {
                    laserStatus.textContent='LAZER KİLİTLİ — MOR KUTU TOPLA';
                    laserStatus.className="block text-[11px] text-rose-300 font-['Share_Tech_Mono'] font-bold";
                }
            }
            const targetStatus=document.getElementById('laser-target-status');
            if(targetStatus) {
                const isHunt = state.activeMap===MAP_MODES.MAP4;
                const hasLaser=isHunt || state.obstacleLaserTimer>0;
                const target=state.lockedTarget && (state.lockedTarget.source || state.lockedTarget);
                targetStatus.textContent=isHunt ? (target && target.alive ?
                    'AVCI: '+(target.isElite?'ELİT · ':'')+target.hp+'/'+target.maxHp+' HP' :
                    'AVCI HEDEFİ ARA') :
                    hasLaser?getLaserTargetLabel(target):'HEDEF: LAZER KİLİTLİ';
                targetStatus.className=hasLaser && state.lockedTarget?
                    "block text-[10px] text-emerald-300 font-['Share_Tech_Mono']":
                    "block text-[10px] text-cyan-200/90 font-['Share_Tech_Mono']";
            }
            const itemStatus = document.getElementById('item-status');
            if(itemStatus){
                if(state.itemTurboTimer>0)itemStatus.textContent=`HYPER TURBO ${state.itemTurboTimer.toFixed(1)}s`;
                else if(state.powerShieldTimer>0)itemStatus.textContent=`SHIELD ${state.powerShieldTimer.toFixed(1)}s`;
                else if(state.lastPowerUpTimer>0)itemStatus.textContent=`ITEM: ${state.lastPowerUp.replace('_',' ')}`;
                else itemStatus.textContent=`ITEMS ${state.powerUpsCollected}`;
                itemStatus.dataset.uiActive = state.itemTurboTimer>0 || state.powerShieldTimer>0 || state.lastPowerUpTimer>0 ? 'true' : 'false';
            }
            const bonus = document.getElementById('bonus-status');
            const gateWarning=map2Active()?upcomingWreckGate(state.routeProgress,2400*raceFlightScale()):upcomingWreckGate(state.routeProgress,2400);
            const inDanger = dangerBands.some(([from, to]) => state.routeProgress >= from && state.routeProgress <= to);
            if(map2Active()){
                if(gateWarning && gateWarning.distance >= state.routeProgress - 185){
                    const remaining=Math.max(0,Math.round(gateWarning.distance-state.routeProgress));
                    const multi=Array.isArray(gateWarning.openings)&&gateWarning.openings.length>1;
                    bonus.textContent=multi
                        ? `ALTERNATİF ROTA / ${gateWarning.openings.length} GEÇİT / ${remaining}m`
                        : `SANAYİ GEÇİDİ / ${remaining}m`;
                    bonus.className=multi
                        ? 'ml-2 text-cyan-300 font-black'
                        : 'ml-2 text-orange-300 font-black';
                }else if((state.draftStrength||0)>0.14){
                    bonus.textContent='SLIPSTREAM // ENERGY +';
                    bonus.className='ml-2 text-cyan-300 font-black';
                }else{
                    bonus.textContent='KEEP IT LOW / AÇIK HAT';
                    bonus.className='ml-2 text-emerald-300';
                }
            }else if (gateWarning && gateWarning.distance >= state.routeProgress - 185) {
                const command = gateWarning.mode==='TOP_ONLY' ? 'YUKARIDAN' :
                    gateWarning.mode==='BOTTOM_ONLY' ? 'ASAGIDAN' : 'ORTADAN';
                bonus.textContent = `⚠ ENKAZ GECIDI / ${command} / ${Math.max(0,Math.round(gateWarning.distance-state.routeProgress))}m`;
                bonus.className = 'ml-2 text-orange-300 font-black';
            } else if (inDanger) {
                bonus.textContent = '⚠ DEBRIS ZONE';
                bonus.className = 'ml-2 text-amber-300 font-black';
            } else if ((state.draftStrength||0)>0.14) {
                bonus.textContent = 'SLIPSTREAM // ENERGY +';
                bonus.className = 'ml-2 text-cyan-300 font-black';
            } else {
                bonus.textContent = 'ITEM BOXES / OPEN COURSE';
                bonus.className = 'ml-2 text-emerald-300';
            }
            document.getElementById('rank-text').textContent = `POS ${state.rank} / ${state.totalRacers}`;
            const remainingDist = Math.max(0, Math.round(RACE_ROUTE_NOMINAL_DISTANCE - state.routeProgress));
            document.getElementById('distance-text').textContent = `${remainingDist}m`;
            const displayedTime = state.finished && state.finishTime !== null ? state.finishTime : state.raceTime;
            document.getElementById('race-time-text').textContent = formatRaceTime(displayedTime);

            const shieldPct = Math.round(state.shield);
            if(map2Active() && MAP2_TEST_SHIELD_MULTIPLIER > 1)
                document.getElementById('shield-text').textContent = `${shieldPct}% ×15 TEST`;
            else document.getElementById('shield-text').textContent = `${shieldPct}%`;
            document.getElementById('shield-bar').style.width = `${shieldPct}%`;
            document.getElementById('energy-bar').style.width = `${Math.round(state.energy)}%`;

            const rollEl = document.getElementById('roll-status');
            if (state.barrelRollCooldown <= 0) {
                rollEl.textContent = 'BARREL ROLL: READY (Q/E)';
                rollEl.className = 'text-[10px] text-emerald-400 font-["Share_Tech_Mono"]';
            } else {
                rollEl.textContent = 'RECHARGING...';
                rollEl.className = 'text-[10px] text-yellow-400 font-["Share_Tech_Mono"]';
            }

            const dangerBanner = document.getElementById('danger-banner');
            if (incomingDanger) dangerBanner.classList.remove('hidden');
            else dangerBanner.classList.add('hidden');
            const raceWarning = updateRaceHudWarning();
            const raceWarningElement = document.getElementById('race-warning');
            raceWarningElement.classList.toggle('hidden', !raceWarning);
            if (raceWarning) {
                raceWarningElement.dataset.tone = raceWarning.tone;
                document.getElementById('race-warning-title').textContent = raceWarning.title;
                document.getElementById('race-warning-detail').textContent = raceWarning.detail;
            }
            window.starbladeHUDTelemetry = { warning: raceWarning ? {...raceWarning} : null,
                paused: state.paused, energy: state.energy, leaderGap: gap,
                itemTurbo: state.itemTurboTimer, powerShield: state.powerShieldTimer };

            // 360° Radar Noktaları (Düşmanlar Kırmızı/Sarı, Rakip Yarışçılar Mavi)
            const radarContainer = document.getElementById('radar-blips');
            if (radarContainer) {
                radarContainer.innerHTML = '';
                const invQuat = playerRig.quaternion.clone().invert();
                enemies.forEach(e => {
                    const rel = e.mesh.position.clone().sub(state.pos).applyQuaternion(invQuat);
                    const rx = Math.max(-48, Math.min(48, (rel.x / 650) * 48));
                    const rz = Math.max(-48, Math.min(48, (rel.z / 650) * 48));
                    const dot = document.createElement('div');
                    dot.className = `absolute w-2 h-2 rounded-full ${e.isElite ? 'bg-yellow-400' : 'bg-red-500'}`;
                    dot.style.left = `calc(50% + ${rx}px - 4px)`;
                    dot.style.top = `calc(50% + ${rz}px - 4px)`;
                    radarContainer.appendChild(dot);
                });
                if (state.activeMap===MAP_MODES.MAP4) hunterTargets.forEach(h => {
                    if(!h.alive) return;
                    const rel=h.mesh.position.clone().sub(state.pos).applyQuaternion(invQuat);
                    const rx=Math.max(-48,Math.min(48,(rel.x/650)*48));
                    const rz=Math.max(-48,Math.min(48,(rel.z/650)*48));
                    const dot=document.createElement('div');
                    dot.className='absolute w-2 h-2 rounded-full '+
                        (h.isElite?'bg-yellow-400':'bg-red-500');
                    dot.style.left=`calc(50% + ${rx}px - 4px)`;
                    dot.style.top=`calc(50% + ${rz}px - 4px)`;
                    radarContainer.appendChild(dot);
                });
                racers.forEach(r => {
                    const rel = r.mesh.position.clone().sub(state.pos).applyQuaternion(invQuat);
                    const rx = Math.max(-48, Math.min(48, (rel.x / 650) * 48));
                    const rz = Math.max(-48, Math.min(48, (rel.z / 650) * 48));
                    const dot = document.createElement('div');
                    dot.className = 'absolute w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_5px_#00f3ff]';
                    dot.style.left = `calc(50% + ${rx}px - 4px)`;
                    dot.style.top = `calc(50% + ${rz}px - 4px)`;
                    radarContainer.appendChild(dot);
                });
            }
        }


        // GFX09 visual camera safety. This never moves the physical ship, collider,
        // rival, weapon projectile or race state; it ONLY shortens the chase view.
        const h4Gfx09CameraInfo={occlusionChecks:0,occlusionAdjustments:0,occluded:false,
            lastFov:68,photoMode:false};
        const h4Gfx09PhotoDebug=new URLSearchParams(window.location.search).has('gfx09debug');
        // Scratch vectors reused only in the single synchronous camera path.
        const h4Gfx10bCameraDelta=new THREE.Vector3();
        const h4Gfx10bCameraSafe=new THREE.Vector3();
        const h4Gfx10bChaseOffset=new THREE.Vector3();
        const h4Gfx10bChaseTarget=new THREE.Vector3();
        function h4Gfx09SafeChase(candidate,frame){
            if(state.activeMap!==MAP_MODES.MAP4||state.map4Phase!==3){
                h4Gfx09CameraInfo.occluded=false;
                return candidate;
            }
            const delta=h4Gfx10bCameraDelta.copy(candidate).sub(state.pos);
            let fraction=1;
            // GFX10B: walk the two existing collider arrays WITHOUT concat.
            // Art-only decorations never add collision or alter camera physics.
            for(let attempt=0;attempt<5;attempt++){
                const p=state.routeProgress+delta.dot(frame.tangent)*fraction;
                const x=state.laneX+delta.dot(frame.right)*fraction;
                const y=state.laneY+delta.dot(frame.up)*fraction;
                let collision=false;
                for(let group=0;group<2&&!collision;group++){
                    const blockers=group===0?planetaryBuildingColliders:h4IndustrialColliders;
                    for(const c of blockers){
                        if(Math.abs(c.progress-state.routeProgress)>350)continue;
                        h4Gfx09CameraInfo.occlusionChecks++;
                        if(Math.abs(p-c.progress)<c.halfDepth+12 &&
                           Math.abs(x-c.side)<c.halfSide+12 &&
                           Math.abs(y-c.altitude)<c.halfUp+12){
                            collision=true;
                            break;
                        }
                    }
                }
                if(!collision)break;
                fraction*=.52;
            }
            h4Gfx09CameraInfo.occluded=fraction<1;
            if(fraction<1)h4Gfx09CameraInfo.occlusionAdjustments++;
            return fraction===1?candidate:
                h4Gfx10bCameraSafe.copy(state.pos).addScaledVector(delta,fraction);
        }
        function h4Gfx09PostFrame(){
            h4Gfx11bUpdateCameraMask();
            const active=state.activeMap===MAP_MODES.MAP4;
            const overlay=document.getElementById('h4-post-overlay');
            if(!active){overlay.style.opacity='0';return;}
            // No fullscreen composer / blur / DOF: preserve the hunter reticle.
            const ratio=THREE.MathUtils.clamp(
                (state.currentSpeed-RACE_SPEEDS.NORMAL)/
                (RACE_SPEEDS.BOOST-RACE_SPEEDS.NORMAL),0,1);
            overlay.style.opacity=String(state.running ? .11+.13*ratio : .08);
            h4Gfx09CameraInfo.lastFov=camera.fov;
        }

        function toggleCameraMode() {
            if (state.cameraMode === 'TURRET') {
                state.cameraMode = 'CHASE';
                turretGroup.visible = false;
                geoSwordMesh.visible = true;
                document.getElementById('cam-mode-text').textContent = state.activeMap===MAP_MODES.MAP4 ? 'B-04 3RD PERSON' : 'SB-07 3RD PERSON';
            } else {
                state.cameraMode = 'TURRET';
                turretGroup.visible = true;
                geoSwordMesh.visible = false;
                document.getElementById('cam-mode-text').textContent = 'TURRET POV';
            }
        }

        function startGame() {
            // H4-05: only launch modes explicitly released in MAP_AVAILABLE.
            if (MAP_AVAILABLE[state.activeMap] !== true) return;
            map2PatrolReset();
            uiResetRacePodium();
            cancelCenterAnnouncement();
            state.paused = false;
            state.hudWarningTick = -1;
            state.hudWarning = null;
            document.getElementById('flight-help-screen').classList.add('hidden');
            document.getElementById('race-warning').classList.add('hidden');
            document.getElementById('leader-gap-text').textContent = 'LİDER FARKI: —';
            document.getElementById('active-bonus-status').textContent = 'BONUS: YOK';
            document.getElementById('energy-text').textContent = '100 / 100';
            window.starbladeHUDTelemetry = null;
            Object.keys(keys).forEach(k => { keys[k] = false; });
            sound.init();

            clearHunterTargets();
            enemies.forEach(e => scene.remove(e.mesh));
            enemies.length = 0;
            racers.forEach(disposeRacerMesh);
            racers.length = 0;
            playerLasers.forEach(l => scene.remove(l.mesh));
            playerLasers.length = 0;
            enemyProjectiles.forEach(ep => scene.remove(ep.mesh));
            enemyProjectiles.length = 0;
            particles.forEach(disposeExplosionParticle);
            particles.length = 0;
            h4ResetGfx04D();
            h4ResetGfx05c();
            h4Gfx08Reset();
            clearObstacleShards();
            clearLaserImpacts();
            map1ContactCue.kind='';
            map1ContactCue.side=0;
            map1ContactCue.at=-100;
            map1ContactCue.duration=0;
            map1ContactCue.lastNearAt=-100;
            for(const kind of Object.keys(map1ContactCue.count))
                map1ContactCue.count[kind]=0;
            floatingTexts.length = 0;
            shipContactTimes.clear();
            if (state.boss) {
                scene.remove(state.boss.mesh);
                state.boss = null;
            }

            state.running = true;
            state.score = 0;
            state.kills = 0;
            state.hunterKills = 0;
            state.hunterScore = 0;
            state.hunterPocketKills={CENTER:0,WRECK:0,DEFENSE:0};
            state.map4Phase=1;
            state.map4ArenaStarted=false;
            state.map4ArenaElapsed=0;
            state.map4ClimbWarningTime=0;
            state.hunterShots = 0;
            state.hunterHits = 0;
            state.lastHunterHudTick = -1;
            window.starbladeHunterTelemetry = null;
            window.starbladeHunterFinal = null;
            document.getElementById('hunter-competition-hud').classList.add('hidden');
            state.stage = 1;
            state.shield = 100;
            state.energy = 100;
            h4PowerReset();
            window.starbladePowerTelemetry=null;
            state.combo = 1.0;
            state.bossActive = false;
            state.routeProgress = 0;
            state.laneX = 0;
            state.laneY = 0;
            state.raceTime = 0;
            state.finished = false;
            state.finishTime = null;
            state.playerDNF = false;
            state.postFinishWaitTimer = 0;
            state.currentSpeed = state.baseSpeed;
            state.isFiring = false;
            state.fireCooldown = 0;
            state.obstaclesDestroyed = 0;
            state.laserHits = 0;
            state.laserFeedback = '';
            state.laserFeedbackTimer = 0;
            state.obstacleLaserShots = 0;
            state.obstacleLaserLockCount = 0;
            state.laserSalvageEnergy = 0;
            state.laserEnergySpent = 0;
            state.boostEnergySpent = 0;
            state.itemEnergyGained = 0;
            state.itemEnergyWasted = 0;
            state.itemCounts = {HYPER_TURBO:0, SHIELD:0, ENERGY:0};
            state.laserBlockedNoEnergy = 0;
            state.lowEnergyAlertCooldown = 0;
            state.lockedTarget = null;
            state.lastLockedTarget = null;
            state.barrelRollTimer = 0;
            state.barrelRollCooldown = 0;
            state.rank = 1;
            state.wallCooldown = 0;
            state.wallFlash = 0;
            state.boundaryLevel = 0;
            state.boundaryFactor = 1;
            state.boundaryDamageRate = 0;
            state.boundarySide = 'NONE';
            state.boundaryDamageTotal = 0;
            state.draftStrength = 0;
            state.draftEnergyEarned = 0;
            state.lastTelemetryTick = -1;
            window.starbladeRaceTelemetry = null;
            window.starbladeCollisionTelemetry = null;
            window.starbladeWeaponTelemetry = null;
            const boundaryFx = document.getElementById('boundary-scrape-overlay');
            if (boundaryFx) boundaryFx.style.opacity = '0';
            state.asteroidHits = 0;
            state.lastCourseImpactAt = -Infinity;
            state.shipContacts = 0;
            state.wallContacts = 0;
            state.itemTurboTimer = 0;
            state.powerShieldTimer = 0;
            state.powerUpsCollected = 0;
            state.barrierHits = 0;
            state.lastPowerUp = '';
            state.lastPowerUpTimer = 0;
            state.obstacleLaserTimer = 0;
            state.laserPickups = 0;
            const laserTargetStatus=document.getElementById('laser-target-status');
            if(laserTargetStatus)laserTargetStatus.textContent=state.activeMap===MAP_MODES.MAP4?'AVCI HEDEFİ ARA':'HEDEF: LAZER KİLİTLİ';
            const laserStatus = document.getElementById('laser-status');
            if (laserStatus) {
                laserStatus.textContent=state.activeMap===MAP_MODES.MAP4 ?
                    'AVCI LAZERİ HAZIR · F / SOL TIK · -5 SİLAH GÜCÜ' : 'LAZER KİLİTLİ — MOR KUTU TOPLA';
                laserStatus.className=state.activeMap===MAP_MODES.MAP4 ?
                    "block text-[11px] text-emerald-300 font-['Share_Tech_Mono'] font-bold" :
                    "block text-[11px] text-rose-300 font-['Share_Tech_Mono'] font-bold";
            }
            // H4 result headers must not bleed into the approved Map1 scoreboard.
            document.getElementById('race-standings-head').innerHTML=
                '<div class="col-span-2">POS</div><div class="col-span-4">PILOT</div>'+
                '<div class="col-span-3">PROFILE</div><div class="col-span-3 text-right">TIME / GAP</div>';
            resetItemAndBarrierCourse();
            state.nearMisses = 0;
            state.checkpointTimes = [];
            state.currentSector = 1;
            state.pos.set(0, 0, 0);
            camera.position.set(0, 0, 0);
            camera.fov = 68;
            camera.updateProjectionMatrix();
            h4Gfx09CameraInfo.occluded=false;
            h4Gfx09CameraInfo.photoMode=false;
            document.body.classList.remove('gfx09-photo-mode');
            state.yaw = 0;
            state.pitch = 0;
            state.roll = 0;
            document.getElementById('distance-text').textContent = RACE_ROUTE_NOMINAL_DISTANCE+'m';
            document.getElementById('obstacle-kills').textContent = '0';
            document.getElementById('race-time-text').textContent = '00:00.00';
            document.getElementById('race-mode-heading').textContent =
                state.activeMap===MAP_MODES.MAP4?'PLANET MISSION':map2Active()?'KEEP IT LOW':'CORRIDOR RACE';

            const centerBox = document.getElementById('center-msg');
            centerBox.style.opacity = '0';

            document.getElementById('boss-hud').classList.add('hidden');
            document.getElementById('start-screen').classList.add('hidden');
            document.getElementById('gameover-screen').classList.add('hidden');

            resetAsteroidField();
            updateCourseVisibility(state.routeProgress);
            spawnRacerFleet();
            applyPlanetaryEnvironment();
            // User chose camera #1 by default; boost eases toward #2.
            state.cameraMode='CHASE';
            h4Ship19CameraOffset.set(
                state.activeMap===MAP_MODES.MAP4?-1.65:-1.45,
                state.activeMap===MAP_MODES.MAP4?5.5:5.1,
                state.activeMap===MAP_MODES.MAP4?18.5:18.2);
            turretGroup.visible=false;
            geoSwordMesh.visible=true;
            h4Ship19Select();
            document.getElementById('cam-mode-text').textContent=
                state.activeMap===MAP_MODES.MAP4?
                'B-04 3RD PERSON':'SB-07 3RD PERSON';
            if (state.activeMap === MAP_MODES.MAP4) initializeHunterTargets();
            if (state.combatEnabled) {
                spawnEnemyWave(7);
            }
            showCenterAnnouncement(state.activeMap===MAP_MODES.MAP4 ?
                "GEZEGEN GÖREVİ · 4–5 DAKİKA" : "CORRIDOR RACE ENGAGED",
                state.activeMap===MAP_MODES.MAP4 ? "BÖLÜM 1 · KAYALIK VADİLER" : "STAGE 1: NEBULA FRONT");
            uiFirstFlightBegin();
        }


        /* UIUX14: view-only podium. Race timing, ranks, pilots and physics remain authoritative. */
        const UI_PODIUM_HOLD_MS=3400;
        let uiPodiumTimer=null;
        let uiPodiumSequence=0;
        function uiResetRacePodium(){
            uiPodiumSequence++;
            if(uiPodiumTimer!==null){clearTimeout(uiPodiumTimer);uiPodiumTimer=null;}
            const screen=document.getElementById('gameover-screen');
            delete screen.dataset.uiPodiumPhase;
            screen.classList.remove('ui-map-result-scene');
            delete screen.dataset.uiResultArtwork;
            const artwork=document.getElementById('ui-result-map-art');
            artwork.hidden=true;
            artwork.removeAttribute('src');
            const stage=document.getElementById('ui-race-podium');
            stage.hidden=true;
            document.getElementById('ui-podium-places').replaceChildren();
            document.getElementById('ui-podium-status').textContent='';
            document.getElementById('ui-results-reveal-wrap').removeAttribute('aria-hidden');
        }
        // UIUX15: reuse the exact approved illustration from the completed map's selection card.
        // No artwork duplication, remote dependency or new loading path is introduced.
        function uiSetRaceResultBackdrop(mapId){
            const imageByMap={
                map1:'#map-choice-1 .ui-map-retro-race-illustration',
                map4:'#map-choice-4 .ui-map-retro-city-illustration'
            };
            const srcNode=document.querySelector(imageByMap[mapId]||'#ui-never-match');
            const target=document.getElementById('ui-result-map-art');
            const screen=document.getElementById('gameover-screen');
            if(!srcNode || !(srcNode.currentSrc||srcNode.src)){
                target.hidden=true;
                target.removeAttribute('src');
                return;
            }
            target.src=srcNode.currentSrc||srcNode.src;
            target.hidden=false;
            screen.classList.add('ui-map-result-scene');
            screen.dataset.uiResultArtwork=mapId;
        }
        function uiPodiumFallbackShip(entry){
            const index=entry.isPlayer?-1:Math.max(0,racers.findIndex(r=>r.name===entry.name));
            const paint=entry.isPlayer?'#c45447':
                ['#74c7d0','#e3a268','#8da2ca','#b4c1ca','#d3b378'][index%5];
            const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 110" aria-hidden="true">'+
                '<path d="M52 88 105 70 117 27 123 27 137 70 189 88 148 91 134 86 130 97 110 97 106 86 92 91Z" fill="#b9c7d0" stroke="#233b4d" stroke-width="3"/>'+
                '<path d="M120 34 111 81 129 81Z" fill="#284c61"/>'+
                '<path d="M105 73 50 87 80 88 110 82M135 73 190 87 160 88 130 82" fill="'+paint+'"/>'+
                '<path d="M112 94 110 104 116 96M128 94 130 104 124 96" fill="#85c2d4"/>'+
                '<path d="M91 91h14m30 0h14" stroke="#233b4d" stroke-width="3"/>'+
                '</svg>';
            return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
        }
        function uiPodiumSnapshotShip(entry,painter){
            const fallback=uiPodiumFallbackShip(entry);
            if(!painter)return fallback;
            const source=entry.isPlayer?geoSwordMesh:
                (racers.find(r=>r.name===entry.name)||{}).mesh;
            if(!source)return fallback;
            try{
                const ship=source.clone(true);
                ship.position.set(0,0,0);
                ship.rotation.set(0,0,0);
                ship.visible=true;
                const scene=new THREE.Scene();
                scene.add(new THREE.AmbientLight(0xf2e8d5,1.85));
                const key=new THREE.DirectionalLight(0xe7eef2,2.2);key.position.set(25,35,22);scene.add(key);
                const fill=new THREE.DirectionalLight(0x6eafcb,1.2);fill.position.set(-15,8,-18);scene.add(fill);
                scene.add(ship);
                ship.updateMatrixWorld(true);
                const box=new THREE.Box3();
                ship.traverseVisible(node=>{
                    if(!node.isMesh||!node.geometry)return;
                    if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();
                    box.union(node.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld));
                });
                if(box.isEmpty())return fallback;
                const size=box.getSize(new THREE.Vector3());
                const center=box.getCenter(new THREE.Vector3());
                const dimension=Math.max(1,size.x,size.z,size.y*1.8);
                const halfHeight=dimension*.67;
                const camera=new THREE.OrthographicCamera(-halfHeight*2.4,halfHeight*2.4,
                    halfHeight,-halfHeight,.01,dimension*10+80);
                // Elevated near-vertical view: top hull, wings and nose, not a face-on craft.
                camera.position.set(center.x,center.y+dimension*2.5,
                    center.z+dimension*.12);
                camera.up.set(0,0,1);
                camera.lookAt(center);
                camera.updateProjectionMatrix();
                painter.render(scene,camera);
                // Tight framing: render the authentic craft, then crop transparent
                // WebGL margins so each pilot's ship reads at card size.
                const frame=document.createElement('canvas');frame.width=240;frame.height=100;
                const fctx=frame.getContext('2d',{willReadFrequently:true});
                fctx.drawImage(painter.domElement,0,0);
                const rgba=fctx.getImageData(0,0,240,100).data;
                let left=240,top=100,right=-1,bottom=-1;
                for(let y=0;y<100;y++)for(let x=0;x<240;x++){
                    if(rgba[(y*240+x)*4+3]<=45)continue;
                    if(x<left)left=x;if(x>right)right=x;
                    if(y<top)top=y;if(y>bottom)bottom=y;
                }
                if(right<left)return fallback;
                const width=right-left+1,height=bottom-top+1;
                const zoom=Math.min(222/width,88/height);
                const output=document.createElement('canvas');output.width=240;output.height=100;
                output.getContext('2d').drawImage(frame,left,top,width,height,
                    (240-width*zoom)/2,(100-height*zoom)/2,width*zoom,height*zoom);
                return output.toDataURL('image/png');
            }catch(err){
                return fallback; // no second WebGL context: static craft is still shown
            }
        }
        function uiShowRacePodium(standings,mapId){
            uiResetRacePodium();
            if(!Array.isArray(standings)||!standings.length)return;
            const screen=document.getElementById('gameover-screen');
            const stage=document.getElementById('ui-race-podium');
            const places=document.getElementById('ui-podium-places');
            stage.hidden=false;
            uiSetRaceResultBackdrop(mapId);
            screen.dataset.uiPodiumPhase='intro';
            document.getElementById('ui-results-reveal-wrap').setAttribute('aria-hidden','true');
            let painter=null;
            try{
                painter=new THREE.WebGLRenderer({canvas:document.createElement('canvas'),
                    alpha:true,antialias:false,preserveDrawingBuffer:true});
                painter.setSize(240,100,false);
                painter.setPixelRatio(1);
                painter.setClearColor(0x000000,0);
            }catch(err){painter=null;}
            // Visual order: silver, gold, bronze. Rank source: the actual results array.
            for(const index of [1,0,2]){
                const entry=standings[index];
                if(!entry)continue;
                const rank=index+1;
                const place=document.createElement('div');
                place.className='ui-podium-place';
                place.dataset.rank=String(rank);
                place.dataset.player=String(!!entry.isPlayer);
                place.setAttribute('role','listitem');
                place.setAttribute('aria-label',rank+'. '+entry.name);
                const ship=document.createElement('div');ship.className='ui-podium-craft';
                const img=document.createElement('img');img.alt=entry.name+' gemisi';
                img.decoding='async';
                img.src=uiPodiumSnapshotShip(entry,painter);
                ship.appendChild(img);
                const name=document.createElement('strong');name.className='ui-podium-name';
                name.textContent=entry.isPlayer?'SEN':entry.name;
                const metric=document.createElement('span');metric.className='ui-podium-meta';
                metric.textContent=mapId==='map4'
                    ?'PUAN '+String(entry.score||0)
                    :entry.finished&&!entry.dnf&&Number.isFinite(entry.finishTime)
                        ?formatRaceTime(entry.finishTime):'DNF';
                const step=document.createElement('div');step.className='ui-podium-step';
                step.textContent=String(rank);
                const label=document.createElement('div');label.className='ui-podium-label';
                label.append(step,name);
                place.append(ship,label,metric);
                places.appendChild(place);
            }
            if(painter){
                painter.dispose();
                if(typeof painter.forceContextLoss==='function')painter.forceContextLoss();
            }
            document.getElementById('ui-podium-status').textContent='TAM SIRALAMA BİRAZDAN GÖRÜNECEK';
            const token=uiPodiumSequence;
            const reveal=()=>{
                if(token!==uiPodiumSequence||screen.classList.contains('hidden'))return;
                screen.dataset.uiPodiumPhase='reveal';
                document.getElementById('ui-results-reveal-wrap').removeAttribute('aria-hidden');
                document.getElementById('ui-podium-status').textContent='TAM YARIŞ SIRALAMASI';
                uiPodiumTimer=null;
            };
            if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)
                reveal();
            else uiPodiumTimer=setTimeout(reveal,UI_PODIUM_HOLD_MS);
            const shell=screen.querySelector('.ui-results-shell');
            if(shell)shell.scrollTop=0;
        }

        function endGame(completedRoute = false) {
            // AI-31: Sonuç ekranını tek sefer oluştur; aynı karede ikinci DNF / bitiş işlenmesin.
            if (!state.running) return;
            state.paused = false;
            state.isFiring = false;
            document.getElementById('flight-help-screen').classList.add('hidden');
            document.getElementById('race-warning').classList.add('hidden');
            uiFirstFlightHide();
            cancelCenterAnnouncement();
            state.running = false;
            sound.updateEngine(0, false);
            const centerBox = document.getElementById('center-msg');
            centerBox.style.opacity = '0';

            // Oyuncu DNF olduysa veya bitiş ekranına geçildiyse, henüz bitirmemiş yarışçılara uydurma zaman yazılmaz (DNF işaretlenir)
            racers.forEach(r => {
                if (!r.finished) {
                    r.dnf = true;
                }
            });
            if (!state.finished) {
                state.playerDNF = true;
            }

            const standings = state.activeMap === MAP_MODES.MAP4 ? computeHunterRaceStandings() : computeLiveRaceStandings();
            if (state.activeMap === MAP_MODES.MAP4) {
                state.rank = standings.findIndex(e=>e.isPlayer)+1;
                renderHunterRaceResults(standings);
                uiShowRacePodium(standings,'map4');
                document.getElementById('gameover-screen').classList.remove('hidden');
                clearHunterRivalShots();
                return;
            }
            const playerIndex = standings.findIndex(e => e.isPlayer);
            const playerRank = playerIndex >= 0 ? (playerIndex + 1) : 6;
            state.rank = playerRank;
            const leader = standings[0];

            const titleEl = document.getElementById('gameover-title');
            if (state.playerDNF || !completedRoute || !state.finished) {
                titleEl.textContent = 'HARİTA 1 // YARIŞ TAMAMLANAMADI · DNF';
                titleEl.className = 'text-2xl sm:text-4xl font-black text-red-500 tracking-widest uppercase mb-2';
                titleEl.style.textShadow = '0 0 20px #ff0044';
            } else if (playerRank === 1) {
                titleEl.textContent = 'HARİTA 1 // BİRİNCİLİK ZAFERİ';
                titleEl.className = 'text-2xl sm:text-4xl font-black text-emerald-400 tracking-widest uppercase mb-2';
                titleEl.style.textShadow = '0 0 20px #00ff88';
            } else {
                titleEl.textContent = `HARİTA 1 // SIRALAMA ${playerRank} / ${state.totalRacers}`;
                titleEl.className = 'text-2xl sm:text-4xl font-black text-cyan-300 tracking-widest uppercase mb-2';
                titleEl.style.textShadow = '0 0 20px #00f3ff';
            }

            // Oyuncu derecesi ve 1. ile zaman farkı özeti
            const summaryBanner = document.getElementById('race-summary-banner');
            let gapText = 'GAP TO LEADER: N/A (DNF)';
            if (state.finished && state.finishTime !== null && leader && leader.finished && leader.finishTime !== null) {
                const diff = Math.max(0, state.finishTime - leader.finishTime);
                gapText = playerRank === 1 ? 'GAP TO LEADER: +0.00s (LEADER)' : `GAP TO LEADER: +${diff.toFixed(2)}s`;
            }
            summaryBanner.textContent = `YOUR RANK: ${ state.playerDNF ? 'DNF' : `POS ${playerRank} / ${state.totalRacers}` } | ${gapText}`;
            const bonusResult = document.getElementById('race-bonus-summary');
            bonusResult.textContent = `SKOR ${state.score.toLocaleString('tr-TR')} · YAKIN GEÇİŞ ${state.nearMisses} · KUTU ${state.powerUpsCollected}`;
            const sectorTimes = makeRaceSectorSplits(state.checkpointTimes,
                state.finished ? state.finishTime : null);
            document.getElementById('race-sector-splits').textContent = sectorTimes.length ?
                `SEKTÖR SÜRELERİ · ${sectorTimes.join('  ·  ')}` : 'SEKTÖR SÜRELERİ · KAYIT YOK';
            document.getElementById('race-telemetry-summary').textContent =
                `LAZER ${state.obstacleLaserShots} ATIŞ / ${state.laserHits} İSABET / ${state.obstaclesDestroyed} KIRILAN`+
                ` · ENERJİ: LAZER ${Math.round(state.laserEnergySpent)}, BOOST ${Math.round(state.boostEnergySpent)}`+
                ` · ÇARPIŞMA: ASTEROİT ${state.asteroidHits}, ENKAZ ${state.barrierHits}, GEMİ ${state.shipContacts}`+
                ` · SINIR KALKAN KAYBI ${Math.round(state.boundaryDamageTotal)}`;

            // 6 Yarışçılı Sonuç Listesini Oluştur
            const listEl = document.getElementById('race-standings-list');
            if (listEl) {
                listEl.innerHTML = '';
                standings.forEach((entry, idx) => {
                    const posNum = idx + 1;
                    const row = document.createElement('div');
                    const isPlayerRow = entry.isPlayer;
                    row.className = `grid grid-cols-12 items-center py-1.5 px-2 rounded ${
                        isPlayerRow
                            ? 'bg-cyan-500/20 border border-cyan-300/70 text-white font-bold shadow-[0_0_12px_rgba(0,243,255,0.25)]'
                            : 'bg-slate-950/60 border border-slate-800 text-slate-300'
                    }`;

                    let timeLabel = 'DNF';
                    let timeColor = 'text-red-400';
                    if (entry.finished && entry.finishTime !== null) {
                        timeLabel = formatRaceTime(entry.finishTime);
                        if (leader && leader.finished && leader.finishTime !== null && posNum > 1) {
                            timeLabel += ` (+${Math.max(0,entry.finishTime-leader.finishTime).toFixed(2)}s)`;
                        }
                        timeColor = posNum === 1 ? 'text-emerald-400' : (isPlayerRow ? 'text-cyan-200' : 'text-cyan-300');
                    }

                    const posColor = posNum === 1 ? 'text-yellow-300 font-black' : (isPlayerRow ? 'text-cyan-300' : 'text-slate-400');

                    row.innerHTML = `
                        <div class="col-span-2 ${posColor}">#${posNum}</div>
                        <div class="col-span-4 truncate ${isPlayerRow ? 'text-yellow-300' : 'text-white'}">${entry.name}</div>
                        <div class="col-span-3 text-[11px] text-cyan-400/90">${entry.profile}</div>
                        <div class="col-span-3 text-right ${timeColor}">${timeLabel}</div>
                    `;
                    listEl.appendChild(row);
                });
            }

            // Savaş istatistiklerini gelecekteki silahlı haritalar için koru ve yalnızca combatEnabled açıkken göster
            const combatStatsBox = document.getElementById('combat-stats-box');
            if (combatStatsBox) {
                if (state.combatEnabled) combatStatsBox.classList.remove('hidden');
                else combatStatsBox.classList.add('hidden');
            }

            const validRaceFinish=state.finished&&!state.playerDNF&&
                completedRoute&&Number.isFinite(state.finishTime);
            const validLeader=validRaceFinish&&leader&&leader.finished&&
                Number.isFinite(leader.finishTime);
            const leaderGap=validLeader?
                (playerRank===1?'+0,00 sn':
                    '+'+Math.max(0,state.finishTime-leader.finishTime).toFixed(2).replace('.',',')+' sn'):
                '—';
            uiSetResultOverview(state.activeMap,!validRaceFinish?'dnf':
                playerRank===1?'win':'finish',[
                ['SIRALAMA',validRaceFinish?playerRank+' / '+state.totalRacers:'DNF'],
                ['YARIŞ SÜRESİ',validRaceFinish?formatRaceTime(state.finishTime):'—'],
                ['LİDER FARKI',leaderGap],
                ['ÖDÜL KUTUSU',String(state.powerUpsCollected)]
            ]);
            uiShowRacePodium(standings,state.activeMap);
            document.getElementById('gameover-screen').classList.remove('hidden');
            document.getElementById('final-score').textContent = state.score.toLocaleString('en-US');
            document.getElementById('final-kills').textContent = state.kills;
            document.getElementById('final-stage').textContent = `STAGE ${state.stage}`;
        }

        window.addEventListener('mousemove', e => {
            state.mouseX = e.clientX;
            state.mouseY = e.clientY;
        });

        window.addEventListener('mousedown', e => {
            if (!state.running || state.paused) return;
            if (e.button === 0) state.isFiring = true;
            if (e.button === 2) triggerEMPShield();
        });
        window.addEventListener('mouseup', e => {
            if (e.button === 0) state.isFiring = false;
        });
        window.addEventListener('contextmenu', e => e.preventDefault());

        window.addEventListener('keydown', e => {
            if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
            if (['KeyP', 'KeyH'].includes(e.code) && !e.repeat) {
                e.preventDefault();
                toggleFlightPaused();
                return;
            }
            if (e.code === 'Escape' && state.paused) {
                setFlightPaused(false);
                return;
            }
            if (!state.running || state.paused) return;
            keys[e.code] = true;
            if (e.repeat) return;
            if (state.activeMap===MAP_MODES.MAP4){
                const powerKeys={
                    Digit1:'BALANCED',Digit2:'ENGINES',
                    Digit3:'WEAPONS',Digit4:'SHIELDS',
                    Numpad1:'BALANCED',Numpad2:'ENGINES',
                    Numpad3:'WEAPONS',Numpad4:'SHIELDS'
                };
                if(powerKeys[e.code]) h4PowerChange(powerKeys[e.code]);
                if(e.code==='KeyX')h4PowerTryDrift();
            }
            if (e.code === 'Space') triggerEMPShield();
            if (e.code === 'KeyQ') triggerBarrelRoll(-1);
            if (e.code === 'KeyE') triggerBarrelRoll(1);
            if (e.code === 'KeyC') toggleCameraMode();
            if (e.code === 'F7' && state.activeMap===MAP_MODES.MAP4){
                e.preventDefault();
                const next=(H4_GFX10_ORDER.indexOf(h4Gfx10ProfileName)+1)%H4_GFX10_ORDER.length;
                h4Gfx10SetProfile(H4_GFX10_ORDER[next]);
            }
            if (e.code === 'F8' && h4Gfx09PhotoDebug && state.activeMap===MAP_MODES.MAP4){
                e.preventDefault();
                h4Gfx09CameraInfo.photoMode=!h4Gfx09CameraInfo.photoMode;
                document.body.classList.toggle('gfx09-photo-mode',h4Gfx09CameraInfo.photoMode);
            }
        });
        window.addEventListener('keyup', e => {
            keys[e.code] = false;
        });

