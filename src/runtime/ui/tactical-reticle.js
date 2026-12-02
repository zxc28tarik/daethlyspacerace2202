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

