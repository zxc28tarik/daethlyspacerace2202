        // AI-13: Taşıtların birbirine temas etmesi. Motor üst sınırları değiştirilmez.
        const shipContactTimes = new Map();
        function positionRacerOnRoute(r) {
            const f = getRaceFrameAtDistance(r.routeProgress);
            r.mesh.position.copy(f.center)
                .addScaledVector(f.right, r.laneX)
                .addScaledVector(f.up, r.laneY);
        }
        function resolveShipContacts(prevPlayerCourse, prevRacerCourse) {
            if (state.playerDNF) return;
            const ships = [];
            if (!state.finished) ships.push({ id: 'PLAYER', radius: 10, player: true, routeProgress: state.routeProgress, laneX: state.laneX, laneY: state.laneY, pos: state.pos,
                prev: prevPlayerCourse });
            racers.forEach((r,idx) => {
                if (!r.finished && !r.dnf) ships.push({ id: r.name, radius: r.radius, player: false, racer: r, routeProgress: r.routeProgress, laneX: r.laneX, laneY: r.laneY, pos: r.mesh.position,
                    prev: prevRacerCourse[idx] });
            });
            for (let i = 0; i < ships.length; i++) {
                for (let j = i + 1; j < ships.length; j++) {
                    const a = ships[i], b = ships[j];
                    const minContact = a.radius + b.radius + 3;
                    const distanceWorld = a.pos.distanceTo(b.pos);
                    // Mevcut konumları ayrık olsa bile bir karede birbirlerinin
                    // içinden geçebilirler. Başlangıç/bitiş göreli segmenti tara.
                    const relativeStart={routeProgress:a.prev.routeProgress-b.prev.routeProgress,
                        laneX:a.prev.laneX-b.prev.laneX,laneY:a.prev.laneY-b.prev.laneY};
                    const relativeEnd={routeProgress:a.routeProgress-b.routeProgress,
                        laneX:a.laneX-b.laneX,laneY:a.laneY-b.laneY};
                    const sweptShipContact=courseSegmentSphereImpact({routeProgress:0,laneX:0,laneY:0,radius:0},
                        relativeStart,relativeEnd,minContact)!==null;
                    if(distanceWorld>=minContact && !sweptShipContact)continue;
                    let dx = a.laneX - b.laneX, dy = a.laneY - b.laneY;
                    let sideDistance = Math.hypot(dx, dy);
                    if (sideDistance < 0.01) {
                        const angle = (i * 3 + j * 7) * 1.618;
                        dx = Math.cos(angle); dy = Math.sin(angle); sideDistance = 1;
                    }
                    const nx = dx / sideDistance, ny = dy / sideDistance;
                    const push = Math.min(12, Math.max(1.5, (minContact - distanceWorld) * 0.4));
                    for (const [ship, sign] of [[a, 1], [b, -1]]) {
                        const limit = BOUNDARY_RULES.maxRadius*getCorridorRadiusAt(ship.routeProgress)/state.tubeRadius;
                        const xx = ship.laneX + nx * push * sign;
                        const yy = ship.laneY + ny * push * sign;
                        const onSpeedway=map2Active()&&ship.routeProgress>=MAP2_SPEEDWAY.from&&ship.routeProgress<MAP2_SPEEDWAY.to;
                        const lateralScale=onSpeedway?map2LateralScale(ship.routeProgress):1;
                        const mag = Math.hypot(xx/lateralScale, yy);
                        ship.laneX = mag > limit ? xx * limit / mag : xx;
                        ship.laneY = mag > limit ? yy * limit / mag : yy;
                        if (ship.player) {
                            state.laneX = ship.laneX; state.laneY = ship.laneY;
                            const f = getRaceFrameAtDistance(state.routeProgress);
                            state.pos.copy(f.center).addScaledVector(f.right, state.laneX).addScaledVector(f.up, state.laneY);
                            playerRig.position.copy(state.pos);
                        } else {
                            ship.racer.laneX = ship.laneX; ship.racer.laneY = ship.laneY;
                            positionRacerOnRoute(ship.racer);
                        }
                    }
                    const key = [a.id, b.id].sort().join('|');
                    const previousHit = shipContactTimes.get(key);
                    if (previousHit === undefined || state.raceTime - previousHit > 1.25) {
                        shipContactTimes.set(key, state.raceTime);
                        state.shipContacts++;
                        for (const ship of [a, b]) {
                            if (ship.player) {
                                if(state.powerShieldTimer>0)continue;
                                state.currentSpeed *= 0.84;
                                state.shake = Math.max(state.shake, 0.6);
                                applyPlayerDamage(4);
                            } else {
                                if(ship.racer.powerShieldTimer>0)continue;
                                ship.racer.currentSpeed *= 0.84;
                                ship.racer.shield = Math.max(0,ship.racer.shield-4);
                                ship.racer.aiStats && (ship.racer.aiStats.contacts++);
                                if(ship.racer.shield<=0){ship.racer.dnf=true;ship.racer.currentSpeed=0;}
                            }
                        }
                        createExplosion(a.pos.clone().lerp(b.pos, 0.5), 0x55ccff, 8, 0.6);
                    }
                }
            }
        }

        function spawnFloatingText(worldPos, text, color = '#00f3ff') {
            floatingTexts.push({
                pos: worldPos.clone(),
                text,
                color,
                life: 0.85
            });
        }

        function triggerEMPShield() {
            if (!state.running || !state.combatEnabled || state.energy < 35) return;
            state.energy -= 35;
            sound.playEMP();

            const ring = document.getElementById('shield-ring');
            const empFlash = document.getElementById('emp-flash');
            ring.classList.add('shield-ring-active');
            empFlash.style.opacity = '1';
            setTimeout(() => {
                ring.classList.remove('shield-ring-active');
                empFlash.style.opacity = '0';
            }, 350);

            // Gelen Tüm Füze ve Lazerleri İmha Et
            let cleared = 0;
            for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
                const ep = enemyProjectiles[i];
                if (ep.mesh.position.distanceTo(state.pos) < 650) {
                    createExplosion(ep.mesh.position, 0x00f3ff, 8, 0.7);
                    scene.remove(ep.mesh);
                    enemyProjectiles.splice(i, 1);
                    cleared++;
                }
            }
            if (cleared > 0) {
                state.score += cleared * 250;
                spawnFloatingText(
                    state.pos.clone().add(new THREE.Vector3(0, 10, -80).applyQuaternion(playerRig.quaternion)),
                    `EMP SHIELD x${cleared} CLEARED!`,
                    '#00ffcc'
                );
            }
        }

        function triggerBarrelRoll(dir) {
            if (!state.running || state.finished || state.playerDNF) return;
            if (state.barrelRollCooldown > 0 || state.barrelRollTimer > 0) return;
            state.barrelRollDir = dir;
            state.barrelRollTimer = 0.55;
            state.barrelRollCooldown = 1.4;
            sound.playEMP();
        }

