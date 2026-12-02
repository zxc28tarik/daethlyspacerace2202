        // H4-01: mode selection is intentionally separate from the racing runtime.
        function selectMap(mapId) {
            if (MAP_AVAILABLE[mapId]!==true) return;
            if (state.running) return; // A running race can never switch maps.
            map2PatrolReset();
            state.activeMap = mapId;
            RACE_ROUTE_NOMINAL_DISTANCE=map2Active()?MAP2_DISTANCE:50000;
            document.body.dataset.uiMode = mapId; // UI presentation only; no gameplay change.
            if(mapId!==MAP_MODES.MAP4)delete document.body.dataset.uiPhase;
            if(map2Active()){
                const launch=document.getElementById('start-btn');
                launch.disabled=true;
                launch.textContent='BİNALAR HAZIRLANIYOR…';
                return map2LoadIndependentLibrary().then(library=>{
                    if(state.activeMap!==mapId||state.running)return;
                    if(!library){
                        launch.disabled=true;
                        launch.textContent='HARİTA 2 AÇILAMADI — TARAYICIYI GÜNCELLE';
                        return;
                    }
                    finishMapSelection(mapId);
                });
            }
            finishMapSelection(mapId);
        }
        function finishMapSelection(mapId){
            applyPlanetaryEnvironment();
            const ready = MAP_AVAILABLE[mapId] === true;
            document.getElementById('map-choice-1').setAttribute('aria-pressed', String(mapId === MAP_MODES.MAP1));
            document.getElementById('map-choice-2').setAttribute('aria-pressed',String(map2Active()));
            document.getElementById('ui-side-map2').setAttribute('aria-pressed',String(map2Active()));
            document.getElementById('map-choice-4').setAttribute('aria-pressed', String(mapId === MAP_MODES.MAP4));
            // UIUX-08: side navigation mirrors the real, available map selection.
            document.getElementById('ui-side-map1').setAttribute('aria-pressed',String(mapId===MAP_MODES.MAP1));
            document.getElementById('ui-side-map4').setAttribute('aria-pressed',String(mapId===MAP_MODES.MAP4));
            const launch = document.getElementById('start-btn');
            launch.disabled = !ready;
            const isMap4=mapId===MAP_MODES.MAP4;
            document.getElementById('map1-instructions').classList.toggle('hidden',isMap4||map2Active());
            document.getElementById('map4-instructions').classList.toggle('hidden',!isMap4);
            uiUpdateQuickBriefing(mapId);
            document.getElementById('h4-power-help').classList.toggle('hidden',!isMap4);
            document.getElementById('h4-quality-picker').classList.toggle('hidden',!isMap4);
            h4Gfx10SetProfile(h4Gfx10ProfileName);
            launch.textContent = ready ? (isMap4?'GEZEGEN GÖREVİNİ BAŞLAT':'YARIŞI BAŞLAT') :
                'GÖREV HAZIR DEĞİL';
            document.getElementById('h4-power-panel').classList.toggle('hidden',!isMap4);
            const status = document.getElementById('map-selection-status');
            status.textContent = !ready ? 'Harita henüz oynanabilir değil.'
                : isMap4 ? 'Harita 4: dört aşama, 60 sn avcı arenası, uzaya yükseliş ve 4–5 dk hedef.'
                : map2Active()?'Harita 2: 175 km, tek tur, sanayi geçişleri ve alternatif açıklıklar.':'Harita 1 tamamlandı: saf hız yarışını başlatabilirsiniz.';
            status.className = ready ? 'text-xs text-emerald-300 mt-2' : 'text-xs text-amber-300 mt-2';
        }
        document.getElementById('map-choice-1').addEventListener('click', () => selectMap(MAP_MODES.MAP1));
        document.getElementById('map-choice-2').addEventListener('click',()=>selectMap(MAP_MODES.MAP2));
        document.getElementById('ui-side-map2').addEventListener('click',()=>selectMap(MAP_MODES.MAP2));
        document.getElementById('map-choice-4').addEventListener('click', () => selectMap(MAP_MODES.MAP4));
        document.getElementById('ui-side-map1').addEventListener('click',()=>selectMap(MAP_MODES.MAP1));
        document.getElementById('ui-side-map4').addEventListener('click',()=>selectMap(MAP_MODES.MAP4));
        document.getElementById('ui-side-guide').addEventListener('click',()=>{
            if(map2Active()){document.getElementById('ui-quick-mission-title').scrollIntoView({block:'nearest'});return;}
            const guide=document.getElementById(state.activeMap===MAP_MODES.MAP4?
                'map4-instructions':'map1-instructions');
            guide.open=!guide.open;
            guide.scrollIntoView({block:'nearest',behavior:'instant'});
            guide.querySelector('summary')?.focus({preventScroll:true});
        });
        document.getElementById('h4-quality-select').addEventListener('change',event=>{
            if(state.running||state.activeMap!==MAP_MODES.MAP4)return;
            h4Gfx10SetProfile(event.target.value);
        });

        /* UIUX-05 actual settings controllers: every control has a real consumer. */
        function uiApplyDisplaySettings(){
            document.body.dataset.uiHudText=uiSettings.hudText;
            document.body.dataset.uiHudDensity=uiSettings.hudDensity;
            document.body.classList.toggle('ui-high-contrast',uiSettings.highContrast);
            document.body.classList.toggle('ui-reduced-motion',uiSettings.reducedMotion);
        }
        function uiRefreshSettingsControls(){
            document.getElementById('ui-setting-volume').value=String(uiSettings.masterVolume);
            document.getElementById('ui-setting-volume-output').textContent=uiSettings.masterVolume+'%';
            document.getElementById('ui-setting-graphics').value=uiSettings.graphics;
            document.getElementById('ui-setting-hud-text').value=uiSettings.hudText;
            document.getElementById('ui-setting-hud-density').value=uiSettings.hudDensity;
            document.getElementById('ui-setting-contrast').checked=uiSettings.highContrast;
            document.getElementById('ui-setting-reduced-motion').checked=uiSettings.reducedMotion;
            document.getElementById('ui-settings-save-status').textContent=
                uiStorageAvailable===false?'Depolama kapalı · geçici ayarlar':
                uiStorageAvailable===true?'Tercihler bu tarayıcıya kaydedildi':
                'Değişiklikler otomatik kaydedilir';
        }
        function uiChangeSetting(key,value){
            if(!Object.prototype.hasOwnProperty.call(UI_SETTINGS_DEFAULTS,key))return false;
            switch(key){
                case 'masterVolume':{
                    const n=Number(value);
                    if(!Number.isFinite(n))return false;
                    uiSettings.masterVolume=Math.max(0,Math.min(100,Math.round(n/5)*5));
                    sound.setVolume(uiSettings.masterVolume);
                    break;
                }
                case 'graphics':
                    if(!H4_GFX10_ORDER.includes(value))return false;
                    h4Gfx10SetProfile(value);
                    break;
                case 'hudDensity':
                    if(!['COMPACT','DETAILED'].includes(value))return false;
                    uiSettings.hudDensity=value;
                    break;
                case 'hudText':
                    if(!['NORMAL','LARGE'].includes(value))return false;
                    uiSettings.hudText=value;
                    break;
                case 'highContrast':
                case 'reducedMotion':
                    if(typeof value!=='boolean')return false;
                    uiSettings[key]=value;
                    break;
                default:return false;
            }
            uiApplyDisplaySettings();
            uiSaveSettings();
            uiRefreshSettingsControls();
            return true;
        }
        document.getElementById('ui-setting-volume').addEventListener('input',event=>{
            uiChangeSetting('masterVolume',event.target.value);
        });
        document.getElementById('ui-setting-graphics').addEventListener('change',event=>{
            uiChangeSetting('graphics',event.target.value);
        });
        document.getElementById('ui-setting-hud-density').addEventListener('change',event=>{
            uiChangeSetting('hudDensity',event.target.value);
        });
        document.getElementById('ui-setting-hud-text').addEventListener('change',event=>{
            uiChangeSetting('hudText',event.target.value);
        });
        document.getElementById('ui-setting-contrast').addEventListener('change',event=>{
            uiChangeSetting('highContrast',event.target.checked);
        });
        document.getElementById('ui-setting-reduced-motion').addEventListener('change',event=>{
            uiChangeSetting('reducedMotion',event.target.checked);
        });
        document.getElementById('ui-settings-reset').addEventListener('click',()=>{
            Object.assign(uiSettings,UI_SETTINGS_DEFAULTS);
            sound.setVolume(uiSettings.masterVolume);
            h4Gfx10SetProfile(uiSettings.graphics);
            uiApplyDisplaySettings();
            uiSaveSettings();uiRefreshSettingsControls();
        });
        uiApplyDisplaySettings();
        uiRefreshSettingsControls();
        // Restore Map4 access by changing only DEMO_MAP4_ENABLED; preserve its menu node and artwork.
        if(DEMO_MAP4_ENABLED){
            const card=document.getElementById('map-choice-4'),side=document.getElementById('ui-side-map4');
            for(const el of [card,side]){el.disabled=false;el.removeAttribute('aria-disabled');}
            card.classList.remove('ui-map-locked');
            const badge=card.querySelector('.ui-map-status');badge.className='ui-map-status ui-map-status--wip';badge.textContent='OYNA · PROTOTİP';
            side.querySelector('small').textContent='HARİTA 04 · OYNANABİLİR';
        }
        selectMap(MAP_MODES.MAP1);
        // Return from either results screen to the chooser without launching a race.
        function returnToMapSelection() {
            if (state.running) return;
            uiResetRacePodium();
            cancelCenterAnnouncement();
            clearHunterTargets();
            state.isFiring=false;
            state.paused=false;
            Object.keys(keys).forEach(k=>{keys[k]=false;});
            document.getElementById('hunter-competition-hud').classList.add('hidden');
            document.getElementById('flight-help-screen').classList.add('hidden');
            uiFirstFlightHide();
            document.getElementById('gameover-screen').classList.add('hidden');
            document.getElementById('start-screen').classList.remove('hidden');
            selectMap(state.activeMap);
            applyPlanetaryEnvironment();
        }
        document.getElementById('menu-btn').addEventListener('click',returnToMapSelection);
        async function requestRaceStart(){
            if(!map2Active()||map2CourseGpuReady){
                startGame();
                return;
            }
            if(map2CourseWarming)return;
            sound.init();
            map2CourseWarming=true;
            const launch=document.getElementById('start-btn');
            launch.disabled=true;
            launch.textContent='HARİTA HAZIRLANIYOR…';
            try{
                // Let the browser paint the preparation state before the first GPU draw.
                await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
                if(!map2Active()||state.running)return;
                startGame();
                try{
                    map2WarmCourseGpu();
                    map2CourseGpuReady=!renderer.getContext().isContextLost();
                }catch(error){
                    console.warn('Map 2 GPU preparation failed:',error);
                }
                lastTime=performance.now();
            }finally{
                map2CourseWarming=false;
                if(map2Active()){
                    launch.disabled=false;
                    launch.textContent='YARIŞI BAŞLAT';
                }
            }
        }
        document.getElementById('start-btn').addEventListener('click',requestRaceStart);
        document.getElementById('restart-btn').addEventListener('click', startGame);
        document.getElementById('resume-btn').addEventListener('click', () => setFlightPaused(false));
        // UIUX-08: pause actions use the existing simulation and reset functions.
        document.getElementById('ui-pause-restart').addEventListener('click',()=>{
            if(state.running&&state.paused)startGame();
        });
        document.getElementById('ui-pause-return').addEventListener('click',()=>{
            if(!state.running||!state.paused)return;
            endGame(false); // A manually abandoned run is a real DNF, not a fictional finish.
            returnToMapSelection();
        });
        document.getElementById('ui-pause-open-settings').addEventListener('click',()=>{
            if(!state.paused)return;
            const panel=document.getElementById('ui-settings-panel');
            panel.open=true;
            panel.querySelector('summary').focus({preventScroll:true});
            panel.scrollIntoView({block:'nearest'});
        });
        for(const tab of document.querySelectorAll('.ui-pause-options-tab')){
            tab.addEventListener('click',()=>{
                if(!state.paused)return;
                const id=tab.dataset.target,control=document.getElementById(id);
                if(!control)return;
                document.querySelectorAll('.ui-pause-options-tab').forEach(button=>{
                    button.setAttribute('aria-pressed',String(button===tab));
                });
                if(id==='ui-pause-controls-guide')control.open=true;
                else document.getElementById('ui-settings-panel').open=true;
                control.scrollIntoView({block:'nearest'});
                (control.tagName==='DETAILS'?control.querySelector('summary'):control)
                    ?.focus({preventScroll:true});
            });
        }
        window.addEventListener('blur', () => {
            state.isFiring = false;
            Object.keys(keys).forEach(k => { keys[k] = false; });
            if (state.running && !state.finished && !state.paused) setFlightPaused(true);
        });

        window.addEventListener('resize', () => {
            W = window.innerWidth;
            H = window.innerHeight;
            camera.aspect = W / H;
            camera.updateProjectionMatrix();
            renderer.setSize(W, H);
            h4Gfx10SetProfile(h4Gfx10ProfileName);
            if (fxCanvas) {
                fxCanvas.width = W;
                fxCanvas.height = H;
            }
        });

