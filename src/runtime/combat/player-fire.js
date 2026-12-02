        // AI-30: One GPU geometry and two materials for the whole race. Removing a
        // laser no longer leaves an undisposed geometry/material on every volley.
        const sharedLaserGeometry = new THREE.CylinderGeometry(0.32, 0.32, 26, 6);
        sharedLaserGeometry.rotateX(Math.PI / 2);
        const sharedLaserMaterials = [
            new THREE.MeshBasicMaterial({ color: 0x00f3ff }),
            new THREE.MeshBasicMaterial({ color: 0x00ff66 })
        ];
        function firePlayerLasers() {
            // Yüksek hızlarda taretler eski karedeki konumdan ateş etmesin.
            playerRig.updateMatrixWorld(true);
            sound.playLaser();

            // Nişangah veya Kilitli Hedef Yönünü Hesapla
            let aimWorldPoint;
            const liveLock = state.lockedTarget &&
                (state.lockedTarget.source || state.lockedTarget);
            const lockValid=!!liveLock && !!liveLock.mesh &&
                (state.activeMap!==MAP_MODES.MAP4 ||
                    (liveLock.alive && state.pos.distanceTo(liveLock.mesh.position)<=
                        MAP4_HUNTER_TARGETING.maxLockDistance &&
                        !h4CitySegmentBlocked(state.pos,liveLock.mesh.position)));
            if (lockValid) {
                // Read live target only while physically in lock range.
                aimWorldPoint = state.activeMap === MAP_MODES.MAP4
                    ? predictHunterAimPoint(liveLock, state.pos)
                    : state.combatEnabled ? liveLock.mesh.position.clone() : predictObstacleAimPoint(liveLock);
            } else {
                const ndcX = (state.mouseX / W) * 2 - 1;
                const ndcY = -(state.mouseY / H) * 2 + 1;
                const raycaster = new THREE.Raycaster();
                raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
                aimWorldPoint = raycaster.ray.origin.clone().add(raycaster.ray.direction.clone().multiplyScalar(state.combatEnabled ? 600 : OBSTACLE_LASER_RANGE));
            }

            // Sol ve Sağ Köşeden Çifte الماس/Mavi ve Yeşil Lazer Ateşle (Görseldeki İkiz Lazer Çizgileri)
            const offsets = [
                { pos: new THREE.Vector3(-5.2, -3.4, -7.5), color: 0x00f3ff },
                { pos: new THREE.Vector3(5.2, -3.4, -7.5), color: 0x00ff66 }
            ];

            offsets.forEach((cfg, barrelIndex) => {
                const startPos = cfg.pos.clone().applyMatrix4(playerRig.matrixWorld);
                const dir = aimWorldPoint.clone().sub(startPos).normalize();
                if(state.activeMap===MAP_MODES.MAP4)
                    h4Gfx08Emit('MUZZLE',startPos,1.45,cfg.color,dir);

                const laserMesh = new THREE.Mesh(sharedLaserGeometry, sharedLaserMaterials[barrelIndex]);

                laserMesh.position.copy(startPos);
                laserMesh.lookAt(aimWorldPoint);
                scene.add(laserMesh);

                playerLasers.push({
                    mesh: laserMesh,
                    dir,
                    speed: state.combatEnabled || state.activeMap === MAP_MODES.MAP4 ? 2050 : 4550,
                    life: state.activeMap===MAP_MODES.MAP4?
                        MAP4_HUNTER_TARGETING.projectileRange/MAP4_HUNTER_TARGETING.projectileSpeed:
                        state.combatEnabled?1.15:0.54
                });
            });

            // Taret Geri Tepme Efekti
            leftTurret.position.z = -5.4;
            rightTurret.position.z = -5.4;
        }

        // AI-24: Çift lazerin iki namlusuna ayrı ayrı değil, bir volleye tek enerji bedeli uygula.
        // Boost ve ateş aynı oyuncu enerji havuzunu paylaşır. Yetersiz enerjiyle bedava lazer çıkmaz.
        // Gelecekteki combatEnabled modu şimdilik eski ateş mekanikleriyle korunur.
        function tryFirePlayerLasers() {
            if(map2Active())return false;
            if (!state.running || state.finished || state.playerDNF || state.fireCooldown > 0) return false;
            // Gelecekteki savaş modu etkilenmez; mevcut yarışta silah ancak kutudan açılır.
            if (!state.combatEnabled && state.activeMap !== MAP_MODES.MAP4 && state.obstacleLaserTimer <= 0) return false;
            if (!state.combatEnabled && state.activeMap !== MAP_MODES.MAP4 && state.lockedTarget &&
                !isLaserDestructible(state.lockedTarget.source || state.lockedTarget)) {
                state.lockedTarget = null; // Gone targets must never attract new shots.
            }
            const h4Fire=state.activeMap===MAP_MODES.MAP4;
            const energyCost=h4Fire?H4_WEAPON_SHOT_COST:
                state.combatEnabled?0:OBSTACLE_LASER_ENERGY_COST;
            const reserve=h4Fire?state.h4Power.weapons:state.energy;
            if (reserve < energyCost) {
                if(h4Fire){
                    state.h4Power.shotsDenied++;
                    setLaserFeedback('SİLAH KAPASİTÖRÜ BOŞ · 3 İLE SİLAH ODAĞI',0.65);
                }
                if (!state.combatEnabled && state.lowEnergyAlertCooldown <= 0) {
                    state.laserBlockedNoEnergy++;
                    state.lowEnergyAlertCooldown = 0.8;
                    setLaserFeedback('LAZER: ENERJİ YETERSİZ',0.6);
                }
                return false;
            }
            if (energyCost) {
                if(h4Fire)state.h4Power.weapons=
                    Math.max(0,state.h4Power.weapons-energyCost);
                else state.energy=Math.max(0,state.energy-energyCost);
                state.laserEnergySpent += energyCost;
            }
            firePlayerLasers();
            if (state.activeMap === MAP_MODES.MAP4) state.hunterShots++;
            if (!state.combatEnabled && state.activeMap !== MAP_MODES.MAP4) state.obstacleLaserShots++;
            state.fireCooldown = (state.combatEnabled || state.activeMap === MAP_MODES.MAP4) ? 0.15 : 0.19;
            return true;
        }

