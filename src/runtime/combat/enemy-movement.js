        function tickFlightEnemies(dt) {
            // 7. Yavaşlatılmış Düşman Gemileri Yapay Zekası (Boru İçinde Süzülme + Saldırı)
            if (state.combatEnabled && enemies.length < 4 && !state.bossActive) {
                if (state.kills > 0 && state.kills % 20 === 0) {
                    spawnBossCruiser();
                } else {
                    spawnEnemyWave(5 + state.stage);
                }
            }

            enemies.forEach(e => {
                e.weavePhase += e.weaveSpeed * dt;

                // Oyuncu yanlarından geçip gittiyse tekrar borunun ilerisine taşı
                if (e.mesh.position.z > state.pos.z + 90) {
                    const ang = Math.random() * Math.PI * 2;
                    const rad = Math.random() * (state.tubeRadius * 0.78);
                    e.mesh.position.set(
                        Math.cos(ang) * rad,
                        Math.sin(ang) * rad,
                        state.pos.z - 450 - Math.random() * 320
                    );
                }

                // Yavaş ve rahat nişan alınabilir süzülme hareketi
                e.mesh.position.x += Math.cos(e.weavePhase) * 28 * dt;
                e.mesh.position.y += Math.sin(e.weavePhase * 1.3) * 24 * dt;
                // Düşmanlar oyuncudan daha yavaş ilerler, böylece onlara yetişip vurabilirsiniz
                e.mesh.position.z -= (e.isElite ? 115 : 95) * dt;

                // Boru sınırında tut
                const eDist = Math.hypot(e.mesh.position.x, e.mesh.position.y);
                if (eDist > state.tubeRadius * 0.85) {
                    const ang = Math.atan2(e.mesh.position.y, e.mesh.position.x);
                    e.mesh.position.x = Math.cos(ang) * state.tubeRadius * 0.85;
                    e.mesh.position.y = Math.sin(ang) * state.tubeRadius * 0.85;
                }

                e.mesh.lookAt(state.pos);

                // Düşman Saldırısı (Kırmızı Lazer veya Burgulu Füze)
                const dist = e.mesh.position.distanceTo(state.pos);
                if (state.combatEnabled) {
                    e.fireTimer -= dt;
                    if (e.fireTimer <= 0 && dist < 580 && e.mesh.position.z < state.pos.z) {
                        const shootMissile = e.isElite || Math.random() < 0.3;
                        fireEnemyAttack(e.mesh.position, shootMissile);
                        e.fireTimer = 2.4 + Math.random() * 2.5;
                    }
                }
            });

            // 8. Boss Hareketi (Boru İçinde Oyuncunun Önünde)
            if (state.combatEnabled && state.bossActive && state.boss) {
                const b = state.boss;
                b.angle += dt * 0.35;
                const desiredPos = new THREE.Vector3(
                    Math.cos(b.angle) * 110,
                    Math.sin(b.angle * 1.4) * 65,
                    state.pos.z - 440
                );
                b.mesh.position.lerp(desiredPos, 2.5 * dt);
                b.mesh.lookAt(state.pos);
                b.core.rotation.y += dt * 3;

                b.fireTimer -= dt;
                if (b.fireTimer <= 0) {
                    fireEnemyAttack(b.mesh.position.clone().add(new THREE.Vector3(-35, 0, 0)), true);
                    fireEnemyAttack(b.mesh.position.clone().add(new THREE.Vector3(35, 0, 0)), true);
                    fireEnemyAttack(b.mesh.position, false);
                    b.fireTimer = 2.1;
                }

                const hpPct = Math.max(0, Math.round((b.hp / b.maxHp) * 100));
                document.getElementById('boss-hp-text').textContent = `${hpPct}%`;
                document.getElementById('boss-hp-bar').style.width = `${hpPct}%`;
            }

        }

