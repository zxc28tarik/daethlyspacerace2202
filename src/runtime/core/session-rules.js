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


