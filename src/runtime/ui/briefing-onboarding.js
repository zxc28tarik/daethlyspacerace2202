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
