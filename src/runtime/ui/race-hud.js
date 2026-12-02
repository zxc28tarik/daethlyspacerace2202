        function updateHUD(incomingDanger) {
            updateMap4MissionHUD();
            uiFirstFlightUpdate();
            document.getElementById('score-text').textContent = state.score.toLocaleString('en-US').padStart(7, '0');
            document.getElementById('obstacle-kills').textContent = state.obstaclesDestroyed;
            document.getElementById('stage-text').textContent = `SECTOR ${state.currentSector} / 5`;
            document.getElementById('combo-text').textContent = `x${state.combo.toFixed(1)}`;
            document.getElementById('speed-text').textContent = Math.round(
                displayRaceSpeed(state.currentSpeed)*map4SpeedFactor(state.routeProgress)*
                h4IndustrialAdvanceMultiplier(state.routeProgress,state));
            h4PowerHud();
            const energyText = document.getElementById('energy-text');
            energyText.textContent = `${Math.round(state.energy)} / 100`;
            energyText.className = state.energy < 20 ? 'text-amber-300 font-bold' : 'text-white';
            const leaderGap = document.getElementById('leader-gap-text');
            const leaderProgress = Math.max(state.routeProgress, ...racers.map(r => r.routeProgress));
            const gap = Math.max(0, Math.round(leaderProgress-state.routeProgress));
            leaderGap.textContent = gap < 1 ? 'LİDER: SEN' : `LİDERE MESAFE: ${gap}m`;
            const activeBonus = document.getElementById('active-bonus-status');
            const activeEffects = [];
            if (state.itemTurboTimer > 0) activeEffects.push(`HYPER ${state.itemTurboTimer.toFixed(1)}s`);
            if (state.powerShieldTimer > 0) activeEffects.push(`KALKAN ${state.powerShieldTimer.toFixed(1)}s`);
            activeBonus.textContent = activeEffects.length ? activeEffects.join(' · ') : 'BONUS: YOK';
            activeBonus.dataset.uiActive = activeEffects.length ? 'true' : 'false'; // HUD-only flag
            const border = document.getElementById('boundary-alert');
            if (border) {
                if (state.boundaryLevel >= 3) {
                    const label = state.activeMap===MAP_MODES.MAP4 ?
                        (state.boundaryLevel>=4?'SAHA DIŞI':'DIŞ KUŞAK') :
                        (state.boundaryLevel>=4?'OUTSIDE':'HEAVY FRICTION');
                    border.textContent = `⚠ ${label} ${state.boundarySide} / -${Math.round((1-state.boundaryFactor)*100)}% / -${Math.round(state.boundaryDamageRate)} SHIELD/s`;
                    border.className = 'ml-2 text-red-400 font-black';
                } else if (state.boundaryLevel === 2) {
                    border.textContent = `⚡ WING SCRAPE ${state.boundarySide} / -${Math.round((1-state.boundaryFactor)*100)}%`;
                    border.className = 'ml-2 text-orange-300 font-black';
                } else if (state.boundaryLevel === 1) {
                    border.textContent = `EDGE FRICTION ${state.boundarySide}`;
                    border.className = 'ml-2 text-yellow-300';
                } else {
                    border.textContent = state.activeMap===MAP_MODES.MAP4 ?
                        'GEZEGEN UÇUŞ SAHASI SERBEST' : 'CORRIDOR SAFE';
                    border.className = 'ml-2 text-emerald-300';
                }
            }
            const boundaryFx = document.getElementById('boundary-scrape-overlay');
            if (boundaryFx) {
                const active = state.boundaryLevel > 0 && state.running && !state.finished;
                boundaryFx.style.opacity = active ? String(Math.min(0.85, state.boundaryLevel*0.16)) : '0';
                const edgeSide = state.boundarySide === 'LEFT' ? 'left' : state.boundarySide === 'RIGHT' ? 'right' : 'center';
                boundaryFx.style.background = `radial-gradient(ellipse at ${edgeSide} center, transparent 45%, rgba(255,119,55,.33) 100%)`;
            }
            const fastestActiveRival = racers.filter(r => !r.finished && !r.dnf).reduce((max, r) => Math.max(max, r.currentSpeed), 0);
            document.getElementById('rival-speed-text').textContent = fastestActiveRival > 0 ?
                Math.round(displayRaceSpeed(fastestActiveRival)*
                    map4SpeedFactor(state.routeProgress)) : '—';
            // AI-30: Read-only weapon telemetry for reproducible manual game tests.
            window.starbladeWeaponTelemetry = {
                shots: state.obstacleLaserShots,
                hits: state.laserHits,
                destroyed: state.obstaclesDestroyed,
                recoveredEnergy: Number(state.laserSalvageEnergy.toFixed(2)),
                laserEnergySpent: Number(state.laserEnergySpent.toFixed(2)),
                boostEnergySpent: Number(state.boostEnergySpent.toFixed(2)),
                itemEnergyGained: Number(state.itemEnergyGained.toFixed(2)),
                itemEnergyWasted: Number(state.itemEnergyWasted.toFixed(2)),
                itemCounts: {...state.itemCounts},
                lowEnergyWarnings: state.laserBlockedNoEnergy,
                activeSeconds: Number(state.obstacleLaserTimer.toFixed(2)),
                locked: !!state.lockedTarget,
                energy: Number(state.energy.toFixed(2))
            };
            const laserStatus = document.getElementById('laser-status');
            if (laserStatus) {
                if (state.activeMap === MAP_MODES.MAP4) {
                    const ready=state.h4Power.weapons>=H4_WEAPON_SHOT_COST;
                    laserStatus.textContent=ready?
                        'AVCI LAZERİ HAZIR · F / SOL TIK · -5 SİLAH GÜCÜ':
                        'LAZER ENERJİSİ BİTTİ · 3 SİLAH ODAĞI';
                    laserStatus.className=ready?
                        "block text-[11px] text-emerald-300 font-['Share_Tech_Mono'] font-bold":
                        "block text-[11px] text-amber-300 font-['Share_Tech_Mono'] font-bold";
                } else if (state.obstacleLaserTimer > 0) {
                    const ready = state.energy >= OBSTACLE_LASER_ENERGY_COST;
                    const expiring = state.obstacleLaserTimer < 3;
                    laserStatus.textContent=!ready ?
                        `LAZER AKTİF ${state.obstacleLaserTimer.toFixed(1)}s · ENERJİ YETERSİZ (3 GEREKLİ)` :
                        expiring ? `LAZER SÜRESİ BİTİYOR · ${state.obstacleLaserTimer.toFixed(1)}s` :
                        `LAZER AKTİF ${state.obstacleLaserTimer.toFixed(1)}s · F / SOL TIK · -3 ENERJİ`;
                    laserStatus.className=ready && !expiring ?
                        "block text-[11px] text-emerald-300 font-['Share_Tech_Mono'] font-bold" :
                        "block text-[11px] text-amber-300 font-['Share_Tech_Mono'] font-bold";
                } else {
                    laserStatus.textContent='LAZER KİLİTLİ — MOR KUTU TOPLA';
                    laserStatus.className="block text-[11px] text-rose-300 font-['Share_Tech_Mono'] font-bold";
                }
            }
            const targetStatus=document.getElementById('laser-target-status');
            if(targetStatus) {
                const isHunt = state.activeMap===MAP_MODES.MAP4;
                const hasLaser=isHunt || state.obstacleLaserTimer>0;
                const target=state.lockedTarget && (state.lockedTarget.source || state.lockedTarget);
                targetStatus.textContent=isHunt ? (target && target.alive ?
                    'AVCI: '+(target.isElite?'ELİT · ':'')+target.hp+'/'+target.maxHp+' HP' :
                    'AVCI HEDEFİ ARA') :
                    hasLaser?getLaserTargetLabel(target):'HEDEF: LAZER KİLİTLİ';
                targetStatus.className=hasLaser && state.lockedTarget?
                    "block text-[10px] text-emerald-300 font-['Share_Tech_Mono']":
                    "block text-[10px] text-cyan-200/90 font-['Share_Tech_Mono']";
            }
            const itemStatus = document.getElementById('item-status');
            if(itemStatus){
                if(state.itemTurboTimer>0)itemStatus.textContent=`HYPER TURBO ${state.itemTurboTimer.toFixed(1)}s`;
                else if(state.powerShieldTimer>0)itemStatus.textContent=`SHIELD ${state.powerShieldTimer.toFixed(1)}s`;
                else if(state.lastPowerUpTimer>0)itemStatus.textContent=`ITEM: ${state.lastPowerUp.replace('_',' ')}`;
                else itemStatus.textContent=`ITEMS ${state.powerUpsCollected}`;
                itemStatus.dataset.uiActive = state.itemTurboTimer>0 || state.powerShieldTimer>0 || state.lastPowerUpTimer>0 ? 'true' : 'false';
            }
            const bonus = document.getElementById('bonus-status');
            const gateWarning=map2Active()?upcomingWreckGate(state.routeProgress,2400*raceFlightScale()):upcomingWreckGate(state.routeProgress,2400);
            const inDanger = dangerBands.some(([from, to]) => state.routeProgress >= from && state.routeProgress <= to);
            if(map2Active()){
                if(gateWarning && gateWarning.distance >= state.routeProgress - 185){
                    const remaining=Math.max(0,Math.round(gateWarning.distance-state.routeProgress));
                    const multi=Array.isArray(gateWarning.openings)&&gateWarning.openings.length>1;
                    bonus.textContent=multi
                        ? `ALTERNATİF ROTA / ${gateWarning.openings.length} GEÇİT / ${remaining}m`
                        : `SANAYİ GEÇİDİ / ${remaining}m`;
                    bonus.className=multi
                        ? 'ml-2 text-cyan-300 font-black'
                        : 'ml-2 text-orange-300 font-black';
                }else if((state.draftStrength||0)>0.14){
                    bonus.textContent='SLIPSTREAM // ENERGY +';
                    bonus.className='ml-2 text-cyan-300 font-black';
                }else{
                    bonus.textContent='KEEP IT LOW / AÇIK HAT';
                    bonus.className='ml-2 text-emerald-300';
                }
            }else if (gateWarning && gateWarning.distance >= state.routeProgress - 185) {
                const command = gateWarning.mode==='TOP_ONLY' ? 'YUKARIDAN' :
                    gateWarning.mode==='BOTTOM_ONLY' ? 'ASAGIDAN' : 'ORTADAN';
                bonus.textContent = `⚠ ENKAZ GECIDI / ${command} / ${Math.max(0,Math.round(gateWarning.distance-state.routeProgress))}m`;
                bonus.className = 'ml-2 text-orange-300 font-black';
            } else if (inDanger) {
                bonus.textContent = '⚠ DEBRIS ZONE';
                bonus.className = 'ml-2 text-amber-300 font-black';
            } else if ((state.draftStrength||0)>0.14) {
                bonus.textContent = 'SLIPSTREAM // ENERGY +';
                bonus.className = 'ml-2 text-cyan-300 font-black';
            } else {
                bonus.textContent = 'ITEM BOXES / OPEN COURSE';
                bonus.className = 'ml-2 text-emerald-300';
            }
            document.getElementById('rank-text').textContent = `POS ${state.rank} / ${state.totalRacers}`;
            const remainingDist = Math.max(0, Math.round(RACE_ROUTE_NOMINAL_DISTANCE - state.routeProgress));
            document.getElementById('distance-text').textContent = `${remainingDist}m`;
            const displayedTime = state.finished && state.finishTime !== null ? state.finishTime : state.raceTime;
            document.getElementById('race-time-text').textContent = formatRaceTime(displayedTime);

            const shieldPct = Math.round(state.shield);
            if(map2Active() && MAP2_TEST_SHIELD_MULTIPLIER > 1)
                document.getElementById('shield-text').textContent = `${shieldPct}% ×15 TEST`;
            else document.getElementById('shield-text').textContent = `${shieldPct}%`;
            document.getElementById('shield-bar').style.width = `${shieldPct}%`;
            document.getElementById('energy-bar').style.width = `${Math.round(state.energy)}%`;

            const rollEl = document.getElementById('roll-status');
            if (state.barrelRollCooldown <= 0) {
                rollEl.textContent = 'BARREL ROLL: READY (Q/E)';
                rollEl.className = 'text-[10px] text-emerald-400 font-["Share_Tech_Mono"]';
            } else {
                rollEl.textContent = 'RECHARGING...';
                rollEl.className = 'text-[10px] text-yellow-400 font-["Share_Tech_Mono"]';
            }

            const dangerBanner = document.getElementById('danger-banner');
            if (incomingDanger) dangerBanner.classList.remove('hidden');
            else dangerBanner.classList.add('hidden');
            const raceWarning = updateRaceHudWarning();
            const raceWarningElement = document.getElementById('race-warning');
            raceWarningElement.classList.toggle('hidden', !raceWarning);
            if (raceWarning) {
                raceWarningElement.dataset.tone = raceWarning.tone;
                document.getElementById('race-warning-title').textContent = raceWarning.title;
                document.getElementById('race-warning-detail').textContent = raceWarning.detail;
            }
            window.starbladeHUDTelemetry = { warning: raceWarning ? {...raceWarning} : null,
                paused: state.paused, energy: state.energy, leaderGap: gap,
                itemTurbo: state.itemTurboTimer, powerShield: state.powerShieldTimer };

            // 360° Radar Noktaları (Düşmanlar Kırmızı/Sarı, Rakip Yarışçılar Mavi)
            const radarContainer = document.getElementById('radar-blips');
            if (radarContainer) {
                radarContainer.innerHTML = '';
                const invQuat = playerRig.quaternion.clone().invert();
                enemies.forEach(e => {
                    const rel = e.mesh.position.clone().sub(state.pos).applyQuaternion(invQuat);
                    const rx = Math.max(-48, Math.min(48, (rel.x / 650) * 48));
                    const rz = Math.max(-48, Math.min(48, (rel.z / 650) * 48));
                    const dot = document.createElement('div');
                    dot.className = `absolute w-2 h-2 rounded-full ${e.isElite ? 'bg-yellow-400' : 'bg-red-500'}`;
                    dot.style.left = `calc(50% + ${rx}px - 4px)`;
                    dot.style.top = `calc(50% + ${rz}px - 4px)`;
                    radarContainer.appendChild(dot);
                });
                if (state.activeMap===MAP_MODES.MAP4) hunterTargets.forEach(h => {
                    if(!h.alive) return;
                    const rel=h.mesh.position.clone().sub(state.pos).applyQuaternion(invQuat);
                    const rx=Math.max(-48,Math.min(48,(rel.x/650)*48));
                    const rz=Math.max(-48,Math.min(48,(rel.z/650)*48));
                    const dot=document.createElement('div');
                    dot.className='absolute w-2 h-2 rounded-full '+
                        (h.isElite?'bg-yellow-400':'bg-red-500');
                    dot.style.left=`calc(50% + ${rx}px - 4px)`;
                    dot.style.top=`calc(50% + ${rz}px - 4px)`;
                    radarContainer.appendChild(dot);
                });
                racers.forEach(r => {
                    const rel = r.mesh.position.clone().sub(state.pos).applyQuaternion(invQuat);
                    const rx = Math.max(-48, Math.min(48, (rel.x / 650) * 48));
                    const rz = Math.max(-48, Math.min(48, (rel.z / 650) * 48));
                    const dot = document.createElement('div');
                    dot.className = 'absolute w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_5px_#00f3ff]';
                    dot.style.left = `calc(50% + ${rx}px - 4px)`;
                    dot.style.top = `calc(50% + ${rz}px - 4px)`;
                    radarContainer.appendChild(dot);
                });
            }
        }


