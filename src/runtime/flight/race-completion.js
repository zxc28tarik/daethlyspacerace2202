        function tickFlightRaceCompletion(dt) {
            // Gerçek Zamanlı Sıralama Hesabı (Bitirenler finishTime'a, yarışanlar routeProgress'e göre)
            const liveStandings = state.activeMap === MAP_MODES.MAP4 ? computeHunterRaceStandings() : computeLiveRaceStandings();
            const playerStandingIdx = liveStandings.findIndex(e => e.isPlayer);
            state.rank = playerStandingIdx >= 0 ? (playerStandingIdx + 1) : 1;

            // H4 is governed by the full 120 real seconds, not Map1's 18s waiting cap.
            if(state.activeMap === MAP_MODES.MAP4){
                if(finalizeHunterDeadline()) return false;
                if((state.finished || state.playerDNF) &&
                    racers.every(r=>r.finished || r.dnf)){
                    endGame(true);
                    return false;
                }
            }
            // Oyuncu Bitişi Geçtikten Sonra Kalan Rakiplerin Bitişini Bekleme Akışı
            if (state.finished && state.running && state.activeMap !== MAP_MODES.MAP4) {
                const unfinishedRacers = racers.filter(r => !r.finished && !r.dnf);
                if (unfinishedRacers.length === 0) {
                    endGame(true);
                    return false;
                }

                state.postFinishWaitTimer += dt;
                const centerBox = document.getElementById('center-msg');
                const remainingWait = Math.max(0, state.maxPostFinishWait - state.postFinishWaitTimer);
                document.getElementById('center-msg-sub').textContent = `FINISH TIME: ${formatRaceTime(state.finishTime)} // CURRENT POS ${state.rank} / ${state.totalRacers}`;
                document.getElementById('center-msg-title').textContent = `AWAITING RACERS (${unfinishedRacers.length}) - ${remainingWait.toFixed(1)}s`;
                centerBox.style.opacity = '1';
                centerBox.style.transform = 'scale(1)';

                if (state.postFinishWaitTimer >= state.maxPostFinishWait) {
                    unfinishedRacers.forEach(r => {
                        r.dnf = true;
                        r.currentSpeed = 0;
                        r.isBoosting = false;
                        r.isBraking = false;
                    });
                    centerBox.style.opacity = '0';
                    endGame(true);
                    return false;
                }
            }

            return true;
        }

