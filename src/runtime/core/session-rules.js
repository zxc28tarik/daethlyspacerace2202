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
        // Player and rival engine energy use the same normal-race rates.
        const RACE_ENGINE_ENERGY=Object.freeze({brakeRegen:14,normalRegen:10,boostDrain:16});
        const RACE_INITIAL_RESOURCES=Object.freeze({shield:100,energy:100});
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

