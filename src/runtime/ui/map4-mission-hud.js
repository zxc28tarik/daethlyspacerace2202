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


