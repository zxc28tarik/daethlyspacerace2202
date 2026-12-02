        function getHunterContestStandings() {
            return computeHunterRaceStandings().map(r=>({...r,progress:r.routeProgress}));
        }
        function updateHunterCompetitionHUD() {
            if (state.activeMap !== MAP_MODES.MAP4 || !state.running) return;
            if (Math.floor(state.raceTime*4) === state.lastHunterHudTick) return;
            state.lastHunterHudTick = Math.floor(state.raceTime*4);
            const standings = getHunterContestStandings();
            const header = document.getElementById('hunter-competition-hud');
            const list = document.getElementById('hunter-competition-scores');
            header.classList.remove('hidden');
            list.textContent = standings.map((e,i) =>
                (i+1)+'. '+e.name+' '+e.score+' PUAN / '+e.kills+' İMHA'+
                (e.validFinish ? ' · '+formatRaceTime(e.finishTime) : e.disqualified?' · DNF':' · DEVAM')).join('   |   ');
            document.getElementById('hunter-time-limit').textContent =
                'KALAN '+formatRaceTime(Math.max(0, MAP4_RACE_RULES.realTimeLimit-state.raceTime))+
                ' · NORMAL +1 / ELİT +3 PUAN';
            window.starbladeHunterTelemetry = {
                arena:state.map4Phase===2?{
                    pocket:h4ArenaPocketForLane(state.laneX).id,
                    counts:H4_ARENA_POCKETS.map(p=>({
                        id:p.id,alive:hunterTargets.filter(t=>t.alive&&
                            t.arenaPocketId===p.id).length
                    })),
                    playerKillsByPocket:{...state.hunterPocketKills},
                    rivalKillsByPocket:racers.map(r=>({
                        id:r.name,kills:{...r.hunterPocketKills}
                    })),
                    timeRemaining:Math.max(0,MAP4_PHASES.arenaSeconds-
                        state.map4ArenaElapsed)
                }:null,
                raceTime:state.raceTime, alive:hunterTargets.filter(t=>t.alive).length,
                spawned:hunterCounters.spawned, destroyed:hunterCounters.destroyed,
                escaped:hunterCounters.escaped, activeShots:hunterRivalShots.length,
                timeRemaining:Math.max(0, MAP4_RACE_RULES.realTimeLimit-state.raceTime),
                scoreRules:{normal:MAP4_RACE_RULES.normalHunterPoints,elite:MAP4_RACE_RULES.eliteHunterPoints},
                standings:standings.map(e=>({...e}))
            };
        }

