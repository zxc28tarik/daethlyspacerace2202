        function worldToScreen(worldPos) {
            const vec = worldPos.clone();
            vec.project(camera);
            return {
                x: (vec.x * 0.5 + 0.5) * W,
                y: (-(vec.y * 0.5) + 0.5) * H,
                visible: vec.z < 1.0
            };
        }

        // AI-27: Line-of-sight for a precise lock; a solid bulkhead or asteroid
        // cannot be silently ignored just because a destructible target is behind it.
        function hasClearObstacleLaserPath(candidate, aimPoint) {
            const shotOrigin = state.pos.clone();
            const toTarget = aimPoint.clone().sub(shotOrigin);
            const distance = toTarget.length();
            if (distance <= 1 || distance > OBSTACLE_LASER_RANGE) return false;
            const impact = findObstacleLaserImpact(shotOrigin, aimPoint);
            if (!impact) return true; // Moving targets may have moved slightly after prediction.
            if (impact.obstacle === candidate) return true;
            // Another obstacle blocks the path before the target's expected front face.
            return impact.t >= 1 - Math.min(0.14, (candidate.radius || 24) / distance);
        }

        function findMagneticLockTarget() {
            if(map2Active()){state.lockedTarget=null;state.lastLockedTarget=null;return;}
            let bestTarget = null;
            const laserReady = state.combatEnabled || state.activeMap === MAP_MODES.MAP4 || state.obstacleLaserTimer > 0;
            const previousSource = state.lockedTarget && (state.lockedTarget.source || state.lockedTarget);
            let bestDist = state.activeMap===MAP_MODES.MAP4?
                MAP4_HUNTER_TARGETING.maxAutoAimPixels:
                state.combatEnabled?125:OBSTACLE_LOCK_MAX_PX;
            if (!state.combatEnabled && previousSource && isLaserDestructible(previousSource)) {
                // A small retention margin prevents target blinking at crosshair edges.
                bestDist += 18;
            }
            const candidates = state.activeMap === MAP_MODES.MAP4 ? hunterTargets.filter(h => h.alive) :
                state.combatEnabled ? [...enemies, ...racers] :
                laserReady ? asteroids.filter(a => isLaserDestructible(a) &&
                    a.routeProgress > state.routeProgress + 24 && a.routeProgress < state.routeProgress + OBSTACLE_LASER_RANGE)
                .concat(staticObstacles.filter(o => isLaserDestructible(o) &&
                    o.routeProgress > state.routeProgress + 24 && o.routeProgress < state.routeProgress + OBSTACLE_LASER_RANGE)) : [];
            if (state.combatEnabled) {
                enemyProjectiles.forEach(ep => { if (ep.isMissile) candidates.push(ep); });
                if (state.bossActive && state.boss) candidates.push(state.boss);
            }
            const possibilities = [];
            for (const c of candidates) {
                if (!c.mesh || c.mesh.visible === false) continue;
                const aimPos = (state.combatEnabled || state.activeMap === MAP_MODES.MAP4) ? c.mesh.position : predictObstacleAimPoint(c);
                if(state.activeMap===MAP_MODES.MAP4){
                    if(!c.alive || state.pos.distanceTo(aimPos)>MAP4_HUNTER_TARGETING.maxLockDistance)
                        continue;
                    if(h4CitySegmentBlocked(state.pos,aimPos))continue;
                }
                const scr = worldToScreen(aimPos);
                if (!scr.visible || scr.x < 0 || scr.x > W || scr.y < 0 || scr.y > H) continue;
                const d = Math.hypot(scr.x - state.mouseX, scr.y - state.mouseY);
                if (d > bestDist) continue;
                const stableScore = d - (!state.combatEnabled && c === previousSource ? 16 : 0);
                possibilities.push({source:c, screenX:scr.x, screenY:scr.y, distance:d, score:stableScore, aimPos});
            }
            possibilities.sort((a,b) => a.score-b.score);
            for (const p of possibilities) {
                if (!state.combatEnabled && state.activeMap !== MAP_MODES.MAP4 && !hasClearObstacleLaserPath(p.source, p.aimPos)) continue;
                bestTarget = {...p.source, source:p.source, screenX:p.screenX, screenY:p.screenY};
                break;
            }
            state.lockedTarget = bestTarget;
            if (bestTarget && (!state.lastLockedTarget ||
                    (state.lastLockedTarget.source || state.lastLockedTarget) !== bestTarget.source)) {
                sound.playLock();
                if (!state.combatEnabled && state.activeMap !== MAP_MODES.MAP4) state.obstacleLaserLockCount++;
            }
            state.lastLockedTarget = bestTarget;
        }

        function render2DTacticalReticle(dt) {
            if (!fxCtx) return;
            fxCtx.clearRect(0, 0, W, H);
            // C21J: brief unobtrusive peripheral screen marks for actual
            // Map1 contacts. This does not make a collectible/energy ring.
            paintMap1ContactCue();
            if (state.running && !state.finished) {
                const intensity = THREE.MathUtils.clamp((state.currentSpeed - RACE_SPEEDS.NORMAL) / (RACE_SPEEDS.BOOST - RACE_SPEEDS.NORMAL), 0, 1);
                if (intensity > 0.08) {
                    fxCtx.save();
                    fxCtx.strokeStyle = 'rgba(70,235,255,' + (0.12 + intensity * 0.26).toFixed(3) + ')';
                    fxCtx.lineWidth = 0.8 + intensity * 1.5;
                    const t = state.raceTime * (180 + 240 * intensity);
                    const baseR = Math.min(W, H) * 0.10;
                    const maxR = Math.hypot(W, H) * 0.51;
                    for (let k = 0; k < 34; k++) {
                        const angle = k * 2.399963229728653;
                        const radius = baseR + ((k * 67.31 + t) % Math.max(1, maxR - baseR));
                        const length = 9 + intensity * 32;
                        const ux = Math.cos(angle), uy = Math.sin(angle);
                        fxCtx.beginPath();
                        fxCtx.moveTo(W / 2 + ux * radius, H / 2 + uy * radius);
                        fxCtx.lineTo(W / 2 + ux * (radius + length), H / 2 + uy * (radius + length));
                        fxCtx.stroke();
                    }
                    fxCtx.restore();
                }
            }

            // Kanat sürtünmesinin hangi tarafta olduğunu gösteren kısa elektrik izleri.
            if (state.running && state.boundaryLevel > 0 && !state.finished && !state.playerDNF) {
                const intensity = Math.min(1, state.boundaryLevel / 4);
                fxCtx.save();
                fxCtx.lineWidth = 1.2 + intensity * 2.4;
                fxCtx.strokeStyle = 'rgba(255,178,96,' + (0.28 + 0.6*intensity).toFixed(2) + ')';
                const sides = state.boundarySide === 'BOTH' ? [-1, 1] : state.boundarySide === 'LEFT' ? [-1] : [1];
                for (const side of sides) {
                    for (let i=0;i<6;i++) {
                        const x = W*0.5 + side*(W*0.13 + Math.random()*W*0.06);
                        const y = H*(0.57+Math.random()*0.22);
                        fxCtx.beginPath();
                        fxCtx.moveTo(x,y);
                        fxCtx.lineTo(x + side*(9+Math.random()*26),y+8+Math.random()*38);
                        fxCtx.stroke();
                    }
                }
                fxCtx.restore();
            }

            state.reticleAngle += dt * (state.lockedTarget ? 3.2 : 1.1);

            const rx = state.lockedTarget ? state.lockedTarget.screenX : state.mouseX;
            const ry = state.lockedTarget ? state.lockedTarget.screenY : state.mouseY;
            const isLocked = !!state.lockedTarget;

            // Rakip Yarışçıların Üzerinde Turkuaz Elmas Etiketi
            racers.forEach(r => {
                const scr = worldToScreen(r.mesh.position);
                if (scr.visible && scr.x >= 0 && scr.x <= W && scr.y >= 0 && scr.y <= H) {
                    fxCtx.save();
                    fxCtx.strokeStyle = 'rgba(0, 243, 255, 0.85)';
                    fxCtx.lineWidth = 1.5;
                    fxCtx.translate(scr.x, scr.y);
                    fxCtx.rotate(Math.PI / 4);
                    fxCtx.strokeRect(-12, -12, 24, 24);
                    fxCtx.rotate(-Math.PI / 4);
                    fxCtx.font = 'bold 10px Orbitron, monospace';
                    fxCtx.fillStyle = '#00f3ff';
                    fxCtx.textAlign = 'center';
                    fxCtx.fillText(`${r.name} • ${Math.round(displayRaceSpeed(r.currentSpeed))}${r.isBoosting ? ' BOOST' : ''}`, 0, -20);
                    fxCtx.restore();
                }
            });

            // Düşmanların Üzerinde Hedef Çerçeveleri ve Ekran Dışı Tehdit Okları
            enemies.forEach(e => {
                const scr = worldToScreen(e.mesh.position);
                if (scr.visible && scr.x >= 0 && scr.x <= W && scr.y >= 0 && scr.y <= H) {
                    fxCtx.save();
                    fxCtx.strokeStyle = e.isElite ? '#ffaa00' : 'rgba(255, 60, 80, 0.78)';
                    fxCtx.lineWidth = 1.5;
                    fxCtx.translate(scr.x, scr.y);
                    fxCtx.strokeRect(-14, -14, 28, 28);
                    fxCtx.restore();
                } else {
                    // Ekran Dışı Yön Oku
                    const angle = Math.atan2(scr.y - H / 2, scr.x - W / 2);
                    const pad = 42;
                    const ax = W / 2 + Math.cos(angle) * (W / 2 - pad);
                    const ay = H / 2 + Math.sin(angle) * (H / 2 - pad);
                    fxCtx.save();
                    fxCtx.translate(ax, ay);
                    fxCtx.rotate(angle);
                    fxCtx.fillStyle = '#ff2a4b';
                    fxCtx.beginPath();
                    fxCtx.moveTo(10, 0);
                    fxCtx.lineTo(-8, -6);
                    fxCtx.lineTo(-8, 6);
                    fxCtx.closePath();
                    fxCtx.fill();
                    fxCtx.restore();
                }
            });

            // Görseldeki İkonik Çift Halkalı Mavi/Yeşil LOCK ON Nişangahı
            fxCtx.save();
            fxCtx.translate(rx, ry);

            // Dış Kesikli Mavi Halka
            fxCtx.save();
            fxCtx.rotate(state.reticleAngle);
            fxCtx.strokeStyle = isLocked ? '#00ff88' : '#00f3ff';
            fxCtx.lineWidth = 3;
            fxCtx.shadowColor = isLocked ? '#00ff88' : '#00f3ff';
            fxCtx.shadowBlur = 12;
            for (let i = 0; i < 4; i++) {
                fxCtx.beginPath();
                fxCtx.arc(0, 0, isLocked ? 44 : 52, i * (Math.PI / 2) + 0.18, (i + 1) * (Math.PI / 2) - 0.18);
                fxCtx.stroke();
            }
            fxCtx.restore();

            // İç Yeşil Halka ve Üçgen Kilit Okları
            fxCtx.save();
            fxCtx.rotate(-state.reticleAngle * 1.4);
            fxCtx.strokeStyle = '#00ff66';
            fxCtx.lineWidth = 2;
            fxCtx.beginPath();
            fxCtx.arc(0, 0, isLocked ? 28 : 34, 0, Math.PI * 2);
            fxCtx.stroke();

            for (let i = 0; i < 4; i++) {
                fxCtx.rotate(Math.PI / 2);
                fxCtx.fillStyle = isLocked ? '#00ff88' : '#00f3ff';
                fxCtx.beginPath();
                fxCtx.moveTo(0, -(isLocked ? 22 : 28));
                fxCtx.lineTo(-5, -(isLocked ? 30 : 36));
                fxCtx.lineTo(5, -(isLocked ? 30 : 36));
                fxCtx.closePath();
                fxCtx.fill();
            }
            fxCtx.restore();

            // Hit-Marker (X) Parlaması
            if (state.hitMarkerTimer > 0) {
                fxCtx.strokeStyle = '#ffffff';
                fxCtx.lineWidth = 2.5;
                fxCtx.beginPath();
                fxCtx.moveTo(-12, -12); fxCtx.lineTo(12, 12);
                fxCtx.moveTo(12, -12); fxCtx.lineTo(-12, 12);
                fxCtx.stroke();
            }

            // AI-26: Reticle açıkça silah kilidini, hedefin dayanıklılığını ve
            // isabet/sekme/parçalanma sonucunu gösterir. Rakip yarışçılar kilitlenmez.
            const weaponReady=state.combatEnabled || state.activeMap===MAP_MODES.MAP4 || state.obstacleLaserTimer>0;
            fxCtx.font = 'bold 13px Orbitron, monospace';
            fxCtx.textAlign = 'center';
            fxCtx.fillStyle = !weaponReady ? '#fb7185' : isLocked ? '#00ff88' : '#00f3ff';
            fxCtx.shadowColor = '#00f3ff';
            fxCtx.shadowBlur = 8;
            fxCtx.fillText(!weaponReady ? 'LAZER KİLİTLİ' : isLocked ? 'LOCK ON' : 'FREE AIM', 0, isLocked ? 64 : 70);
            if(!state.combatEnabled && isLocked) {
                fxCtx.font='bold 11px Share Tech Mono, monospace';
                const locked=state.lockedTarget.source || state.lockedTarget;
                const hp=state.activeMap===MAP_MODES.MAP4 ? locked.hp : locked.durability;
                const max=state.activeMap===MAP_MODES.MAP4 ? locked.maxHp : locked.maxDurability;
                fxCtx.fillText(`${hp} / ${max} HP`,0,82);
            }
            if(state.laserFeedbackTimer>0 && !state.combatEnabled) {
                fxCtx.fillStyle=state.laserFeedback.startsWith('ZIRH')?'#ff9b69':'#faffaa';
                fxCtx.font='bold 15px Share Tech Mono, monospace';
                fxCtx.fillText(state.laserFeedback,0,104);
            }
            fxCtx.restore();

            // Uçuşan Savaş Puan Yazıları
            for (let i = floatingTexts.length - 1; i >= 0; i--) {
                const ft = floatingTexts[i];
                ft.life -= dt;
                ft.pos.y += 12 * dt;
                const scr = worldToScreen(ft.pos);
                if (scr.visible) {
                    fxCtx.save();
                    fxCtx.font = 'bold 14px Orbitron, sans-serif';
                    fxCtx.fillStyle = ft.color;
                    fxCtx.globalAlpha = Math.max(0, ft.life);
                    fxCtx.textAlign = 'center';
                    fxCtx.fillText(ft.text, scr.x, scr.y);
                    fxCtx.restore();
                }
                if (ft.life <= 0) floatingTexts.splice(i, 1);
            }
        }

        // AI-35: One compact warning at a time, based on actual route geometry.
        // An approximate forward projection avoids inventing a safe direction.
        function computeRaceHudWarning(progress, laneX, laneY, speed, gate, hazards) {
            if (gate && gate.distance + 185 >= progress && gate.distance - progress <= 2400) {
                const label = gate.mode === 'TOP_ONLY' ? 'ÜSTTEN GEÇ' :
                    gate.mode === 'BOTTOM_ONLY' ? 'ALTTAN GEÇ' : 'ORTADAN GEÇ';
                const remaining = Math.max(0, Math.round(gate.distance - progress));
                return {tone: remaining < 800 ? 'urgent' : 'caution',
                    title: `ENKAZ GEÇİDİ · ${label}`,
                    detail: `${remaining}m · açıklığa erken hizalan`};
            }
            let closest = null;
            const lookAhead = Math.min(2150, Math.max(950, speed * 1.5));
            for (const o of hazards) {
                if (!o.active || o.type === 'WRECK_BOX') continue;
                const delta = o.routeProgress - progress;
                if (delta <= 0 || delta > lookAhead + (o.radius || 0)) continue;
                const lateral = Math.hypot(laneX-o.laneX, laneY-o.laneY);
                if (lateral > (o.radius || 0) + 32) continue;
                if (!closest || delta < closest.delta) closest = {o, delta};
            }
            if (closest) {
                const remaining = Math.round(closest.delta);
                return {tone: remaining < 650 ? 'urgent' : 'caution',
                    title: closest.o.type === 'BARRIER' || closest.o.type === 'WRECK' ?
                        'SABİT ENGEL ÖNDE' : 'ASTEROİT ÖNDE',
                    detail: `${remaining}m · konumunu değiştir veya uygunsa lazer kullan`};
            }
            return null;
        }
        // MAP2-06: use the existing single-line warning, not another on-screen widget.
        // Choose the opening with the smallest safety-corridor correction; the cues
        // never control the ship and do not alter physical obstacles.
        function map2PlayerApertureCue(gate,progress,laneX,laneY,shipRadius=12.5) {
            if(!gate||!gate.openings||!gate.openings.length)return null;
            let best=null;
            gate.openings.forEach((p,openingIndex)=>{
                const marginX=Math.max(0,p.hx-shipRadius-14);
                const marginY=Math.max(0,p.hy-shipRadius-14);
                const dx=p.x-laneX,dy=p.y-laneY;
                const excessX=Math.max(0,Math.abs(dx)-marginX);
                const excessY=Math.max(0,Math.abs(dy)-marginY);
                const score=Math.hypot(excessX,excessY)*2+Math.hypot(dx,dy)*.12;
                if(!best||score<best.score)best={openingIndex,dx,dy,excessX,excessY,score};
            });
            const entry=Math.max(0,Math.round(gate.distance-gate.depth/2-progress));
            const aligned=best.excessX===0&&best.excessY===0;
            const fork=gate===map2TransferFork?.gate?map2TransferFork:map2WorksForks.get(gate);
            const passage=fork?.passages?.[best.openingIndex];
            let side=gate.openings.length>1?
                (gate.openings[0].x===gate.openings[1].x
                    ? (best.openingIndex===0?'ALT YÜKLEME KATI':'ÜST YÜKLEME KATI')
                    : (best.openingIndex===0?'SOL AÇIKLIK':'SAĞ AÇIKLIK')):'SANAYİ GEÇİDİ';
            if(passage?.id==='LOW_PIPE')side='ALT BORU HATTI';
            else if(passage?.id==='OUTER_SERVICE')side='DIŞ SERVİS HATTI';
            const multi=gate.openings.length>1;
            const moves=[];
            if(best.excessX>0)moves.push(best.dx<0?'SOLA':'SAĞA');
            if(best.excessY>0)moves.push(best.dy<0?'ALÇAL':'YÜKSEL');
            return {openingIndex:best.openingIndex,aligned,entry,dx:best.dx,dy:best.dy,
                tone:entry<650&&!aligned?'urgent':'caution',
                title:multi?'ALTERNATİF ROTA · '+side:(aligned?'GEÇİT HİZASI TAMAM':side),
                detail:entry+'m · '+(aligned?(multi?'SEÇİLEN HATTI KORU':'HATTI KORU'):moves.join(' / '))};
        }
        function updateRaceHudWarning() {
            if (state.finished || state.playerDNF) return null;
            const nextTick = Math.floor(state.raceTime * 8); // 125 ms, no costly DOM update every frame.
            if (nextTick !== state.hudWarningTick) {
                state.hudWarningTick = nextTick;
                const gate=upcomingWreckGate(state.routeProgress,2400*raceFlightScale());
                if(map2Active()){
                    state.hudWarning=map2PlayerApertureCue(gate,state.routeProgress,state.laneX,state.laneY);
                }else state.hudWarning = computeRaceHudWarning(state.routeProgress, state.laneX,
                    state.laneY, state.currentSpeed, gate, asteroids.concat(staticObstacles));
            }
            return state.hudWarning;
        }
