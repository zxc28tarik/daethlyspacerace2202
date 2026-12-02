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

