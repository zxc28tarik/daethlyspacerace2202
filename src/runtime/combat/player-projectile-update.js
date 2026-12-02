        function tickFlightPlayerProjectiles(dt) {
            // Harita 1 lazeri yalnızca parkur engellerine kilitlenebilir.
            // Aynı karede kamera taşındığı için dünya matrisini önce güncelle.
            camera.updateMatrixWorld(true);
            findMagneticLockTarget();

            // 4. Oyuncu Ateşleme
            if (state.isFiring || keys['KeyF']) tryFirePlayerLasers();
            if (state.fireCooldown > 0) state.fireCooldown = Math.max(0, state.fireCooldown - dt);

            // 5. Oyuncu Lazerleri Hareket & Vuruş Kontrolü
            for (let i = playerLasers.length - 1; i >= 0; i--) {
                const l = playerLasers[i];
                l.life -= dt;
                const laserFrom = l.mesh.position.clone();
                l.mesh.position.addScaledVector(l.dir, l.speed * dt);

                let hit = false;
                // Kareler arasında hızla ilerleyen ışının tüm segmentini test et.
                if (state.activeMap === MAP_MODES.MAP4) {
                    if(h4CitySegmentBlocked(laserFrom,l.mesh.position)){
                        // Actual cover blocks a projectile; no firing through towers.
                        hit=true;
                        createLaserImpactPulse(l.mesh.position,false,1);
                    }else{
                        const impact = findHunterLaserImpact(laserFrom, l.mesh.position);
                        if (impact) {
                            hit = true;
                            damageHunterTarget(impact.target, MAP4_HUNTERS.laserDamage, 'PLAYER', impact.point);
                        }
                    }
                } else if (!state.combatEnabled) {
                    const impact = findObstacleLaserImpact(laserFrom,l.mesh.position);
                    if(impact) {
                        hit=true;
                        handleObstacleLaserImpact(impact.obstacle,impact.point);
                    }
                }

                // Gelen Füzeleri Havada Vurma!
                for (let j = enemyProjectiles.length - 1; j >= 0 && state.combatEnabled; j--) {
                    const ep = enemyProjectiles[j];
                    if (l.mesh.position.distanceTo(ep.mesh.position) < ep.radius + 6) {
                        hit = true;
                        createExplosion(ep.mesh.position, 0x00ffcc, 10, 0.7);
                        spawnFloatingText(ep.mesh.position, 'INTERCEPT +300', '#00ffcc');
                        scene.remove(ep.mesh);
                        enemyProjectiles.splice(j, 1);
                        state.score += 300;
                        state.hitMarkerTimer = 0.15;
                        sound.playHit();
                        break;
                    }
                }

                // Rakip Yarışçıları Vurma ve Patlatma!
                if (!hit && state.combatEnabled) {
                    for (let j = racers.length - 1; j >= 0; j--) {
                        const r = racers[j];
                        if (l.mesh.position.distanceTo(r.mesh.position) < r.radius + 6) {
                            hit = true;
                            r.hp -= 12;
                            r.currentSpeed *= 0.88; // Vurulan yarışçı yavaşlar
                            state.hitMarkerTimer = 0.16;
                            sound.playHit();
                            createExplosion(l.mesh.position, 0x00ffcc, 5, 0.5);

                            if (r.hp <= 0) {
                                createExplosion(r.mesh.position, 0x00ffff, 32, 1.7);
                                const pts = Math.round(3000 * state.combo);
                                state.score += pts;
                                state.kills++;
                                state.combo = Math.min(8.0, +(state.combo + 0.35).toFixed(2));
                                state.comboTimer = 4.5;
                                state.energy = Math.min(100, state.energy + 20);
                                spawnFloatingText(r.mesh.position, `RACER ${r.name} WRECKED! +${pts}`, '#00ffff');

                                // Patlayan yarışçı kısa süre sonra arkadan yeniden yarışa katılır
                                const ang = Math.random() * Math.PI * 2;
                                const rad = Math.random() * (state.tubeRadius * 0.7);
                                r.mesh.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, state.pos.z + 260);
                                r.hp = r.maxHp;
                                r.currentSpeed = r.baseSpeed;
                            }
                            break;
                        }
                    }
                }

                // Düşman Avcı Gemilerini Vurma
                if (!hit && state.combatEnabled) {
                    for (let j = enemies.length - 1; j >= 0; j--) {
                        const e = enemies[j];
                        if (l.mesh.position.distanceTo(e.mesh.position) < e.radius + 6) {
                            hit = true;
                            e.hp -= 12;
                            state.hitMarkerTimer = 0.16;
                            sound.playHit();
                            createExplosion(l.mesh.position, 0x00f3ff, 5, 0.45);

                            if (e.hp <= 0) {
                                createExplosion(e.mesh.position, 0xff6600, 26, e.isElite ? 1.6 : 1.15);
                                const pts = Math.round((e.isElite ? 2500 : 1000) * state.combo);
                                state.score += pts;
                                state.kills++;
                                state.combo = Math.min(8.0, +(state.combo + 0.25).toFixed(2));
                                state.comboTimer = 4.5;
                                state.shield = Math.min(100, state.shield + 2);
                                spawnFloatingText(e.mesh.position, `DESTROYED +${pts}`, '#ffdd44');
                                scene.remove(e.mesh);
                                enemies.splice(j, 1);
                            }
                            break;
                        }
                    }
                }

                // Boss Vurma
                if (!hit && state.bossActive && state.boss) {
                    if (l.mesh.position.distanceTo(state.boss.mesh.position) < state.boss.radius) {
                        hit = true;
                        state.boss.hp -= 8;
                        state.hitMarkerTimer = 0.16;
                        sound.playHit();
                        createExplosion(l.mesh.position, 0xff3366, 6, 0.6);

                        if (state.boss.hp <= 0) {
                            createExplosion(state.boss.mesh.position, 0xffaa00, 65, 3.2);
                            state.score += 25000;
                            scene.remove(state.boss.mesh);
                            state.boss = null;
                            state.bossActive = false;
                            document.getElementById('boss-hud').classList.add('hidden');
                            state.stage++;
                            showCenterAnnouncement("COMMAND CRUISER DESTROYED!", `ADVANCING TO STAGE ${state.stage}`);
                            spawnEnemyWave(6 + state.stage);
                        }
                    }
                }

                if (hit || l.life <= 0) {
                    scene.remove(l.mesh);
                    playerLasers.splice(i, 1);
                }
            }

        }

