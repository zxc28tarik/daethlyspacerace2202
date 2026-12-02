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

