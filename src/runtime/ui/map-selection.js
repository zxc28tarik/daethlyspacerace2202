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

