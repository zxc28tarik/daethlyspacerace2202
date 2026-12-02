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

        // AI-18: Kademeli sınır sürtünmesi. Fizik dt ile ölçeklenir; kanat uçları
        // ayrı örneklenir. Görsel/hasar eşikleri dünya-yerel koridor eksenindedir.
        const BOUNDARY_RULES = Object.freeze({
            safeRadius: 215 * COURSE_WIDTH_SCALE,
            softRadius: 235 * COURSE_WIDTH_SCALE,
            scrapeRadius: 250 * COURSE_WIDTH_SCALE,
            outsideRadius: 270 * COURSE_WIDTH_SCALE,
            maxRadius: 285 * COURSE_WIDTH_SCALE,
            playerWingHalfSpan: 18, rivalWingHalfSpan: 17
        });
        function evaluateBoundaryFriction(laneX, laneY, wingHalfSpan = 18, roll = 0, routeProgress = 0) {
            // Important: do not change approved Map1 boundary equations.
            if(state.activeMap===MAP_MODES.MAP4)
                return evaluatePlanetaryBoundary(laneX,laneY,wingHalfSpan,roll,routeProgress);
            const wingCos = Math.cos(roll) * wingHalfSpan;
            const wingSin = Math.sin(roll) * wingHalfSpan;
            const lateralScale=map2Active()?map2LateralScale(routeProgress):1;
            const left = Math.hypot((laneX - wingCos)/lateralScale, laneY - wingSin);
            const right = Math.hypot((laneX + wingCos)/lateralScale, laneY + wingSin);
            const radial = Math.hypot(laneX/lateralScale, laneY);
            const contactRadius = Math.max(radial, left, right);
            const ratio=getCorridorRadiusAt(routeProgress)/state.tubeRadius;
            const edge={
                safeRadius:BOUNDARY_RULES.safeRadius*ratio,
                softRadius:BOUNDARY_RULES.softRadius*ratio,
                scrapeRadius:BOUNDARY_RULES.scrapeRadius*ratio,
                outsideRadius:BOUNDARY_RULES.outsideRadius*ratio,
                maxRadius:BOUNDARY_RULES.maxRadius*ratio
            };
            let factor = 1, damagePerSecond = 0, level = 0;
            const lerp = (a,b,t) => a + (b-a)*Math.min(1, Math.max(0,t));
            if (contactRadius > edge.outsideRadius) {
                level = 4;
                const t = (contactRadius-edge.outsideRadius)/(edge.maxRadius-edge.outsideRadius);
                factor = lerp(0.25,0.15,t);
                damagePerSecond = lerp(7,12,t);
            } else if (contactRadius > edge.scrapeRadius) {
                level = 3;
                const t = (contactRadius-edge.scrapeRadius)/(edge.outsideRadius-edge.scrapeRadius);
                factor = lerp(0.65,0.25,t);
                damagePerSecond = lerp(3,7,t);
            } else if (contactRadius > edge.softRadius) {
                level = 2;
                const t = (contactRadius-edge.softRadius)/(edge.scrapeRadius-edge.softRadius);
                factor = lerp(0.90,0.65,t);
                damagePerSecond = lerp(1.25,3,t);
            } else if (contactRadius > edge.safeRadius) {
                level = 1;
                const t = (contactRadius-edge.safeRadius)/(edge.softRadius-edge.safeRadius);
                factor = lerp(1,0.90,t);
                damagePerSecond = lerp(0.5,1.25,t);
            }
            const leftHit = left > edge.safeRadius;
            const rightHit = right > edge.safeRadius;
            const side = leftHit && rightHit ? 'BOTH' : leftHit ? 'LEFT' : rightHit ? 'RIGHT' : 'NONE';
            return { level, factor, damagePerSecond, side, contactRadius, radial };
        }

        function clampToSoftBoundary(ship) {
            // Koridor fiziksel olarak 360; merkez 394.6'ya kadar çıkabilir.
            const lateralScale=map2Active()?map2LateralScale(ship.routeProgress):1;
            const radius = Math.hypot(ship.laneX/lateralScale, ship.laneY);
            const limit=state.activeMap===MAP_MODES.MAP4 ?
                map4BoundaryProfile(ship.routeProgress).maxRadius :
                BOUNDARY_RULES.maxRadius*getCorridorRadiusAt(ship.routeProgress)/state.tubeRadius;
            if (radius > limit) {
                const ratio = limit / radius;
                ship.laneX *= ratio;
                ship.laneY *= ratio;
                // Yanal enerji dışarıya doğru büyüyüp sert duvarda birikmesin.
                if (typeof ship.vx === 'number' && typeof ship.vy === 'number') {
                    if(map2Active()){
                        const nx=ship.laneX/(lateralScale*lateralScale),ny=ship.laneY;
                        const len=Math.hypot(nx,ny)||1;
                        const outward=(ship.vx*nx+ship.vy*ny)/len;
                        if(outward>0){ship.vx-=outward*nx/len;ship.vy-=outward*ny/len;}
                    }else{
                        const outward = (ship.vx*ship.laneX + ship.vy*ship.laneY) / limit;
                        if (outward > 0) {
                            ship.vx -= outward * ship.laneX / limit;
                            ship.vy -= outward * ship.laneY / limit;
                        }
                    }
                }
            }
        }

        // MAP2-TEST15: player-only 15x effective shield; URL opt-out map2TestShield=off.
        const MAP2_TEST_SHIELD_MULTIPLIER =
            new URLSearchParams(window.location.search).get('map2TestShield') === 'off' ? 1 : 15;
        function map2PlayerShieldDamage(amount) {
            return map2Active() ? amount / MAP2_TEST_SHIELD_MULTIPLIER : amount;
        }
        window.starbladeMap2TestShieldMultiplier = MAP2_TEST_SHIELD_MULTIPLIER;

        function applyBoundaryFriction(ship, desiredSpeed, dt, isPlayer) {
            if (ship.finished || ship.dnf || (isPlayer && state.playerDNF)) return;
            clampToSoftBoundary(ship);
            const previousLevel = ship.boundaryLevel || 0;
            const f = evaluateBoundaryFriction(ship.laneX, ship.laneY,
                isPlayer ? BOUNDARY_RULES.playerWingHalfSpan : BOUNDARY_RULES.rivalWingHalfSpan,
                isPlayer ? state.roll : (ship.bankAngle || 0), ship.routeProgress);
            ship.boundaryLevel = f.level;
            ship.boundaryFactor = f.factor;
            ship.boundaryDamageRate = f.damagePerSecond;
            ship.boundarySide = f.side;
            // Normal ivmelenme ve sınıra bağlı hedef hız aynı geçişte hesaplanır.
            // 5000 km/s boost dışarıda kademeli yavaşlar; hasar artık çok daha yumuşak.
            const frictionTarget = desiredSpeed * f.factor;
            const response=1-Math.pow(1-Math.min(1,5*dt),raceFlightScale());
            ship.currentSpeed += (frictionTarget - ship.currentSpeed) * response;
            if (!f.level) return;
            ship.currentSpeed = Math.max(0, ship.currentSpeed);
            if (ship.powerShieldTimer <= 0 && f.damagePerSecond > 0) {
                const damage = f.damagePerSecond * dt;
                if(map2Active() && isPlayer){
                    const receivedDamage = map2PlayerShieldDamage(damage);
                    ship.shield = Math.max(0, ship.shield - receivedDamage);
                    ship.boundaryDamageTotal = (ship.boundaryDamageTotal || 0) + receivedDamage;
                }else{
                    ship.shield = Math.max(0, ship.shield - damage);
                    ship.boundaryDamageTotal = (ship.boundaryDamageTotal || 0) + damage;
                }
                if(isPlayer&&state.activeMap===MAP_MODES.MAP4)
                    state.h4Power.lastDamageAt=state.raceTime;
                if (isPlayer && ship.shield <= 0) {
                    state.playerDNF = true;
                    state.currentSpeed = 0;
                    if(state.activeMap !== MAP_MODES.MAP4) endGame(false);
                    return;
                }
                if (!isPlayer && ship.shield <= 0) {
                    ship.dnf = true;
                    ship.currentSpeed = 0;
                    ship.isBoosting = false;
                    ship.isBraking = false;
                    return;
                }
            }
            if (isPlayer) {
                if(state.activeMap===MAP_MODES.MAP4){
                    // Radar warnings stay non-intrusive; visible shake only in real pressure.
                    if(f.level>=3) {
                        state.wallFlash=Math.max(state.wallFlash,f.level===4?0.19:0.08);
                        state.shake=Math.max(state.shake,f.level===4?0.09:0.035);
                    }
                }else{
                    state.wallFlash = Math.max(state.wallFlash, Math.min(0.55, 0.10 + f.level * 0.065));
                    state.shake = Math.max(state.shake, f.level >= 3 ? 0.19 : 0.075);
                }
                if(previousLevel===0) state.wallContacts++;
            }
        }

        function applyPlayerDamage(amount) {
            if (state.finished || state.playerDNF) return;
            if(state.powerShieldTimer>0) return;
            // Barrel Roll sırasında mermilerden sıyrılma (Invulnerability)
            if (state.barrelRollTimer > 0) {
                spawnFloatingText(
                    state.pos.clone().add(new THREE.Vector3(0, 6, -50).applyQuaternion(playerRig.quaternion)),
                    'EVADED!',
                    '#00ff88'
                );
                return;
            }
            if(map2Active())state.shield = Math.max(0, state.shield - map2PlayerShieldDamage(amount));
            else state.shield = Math.max(0, state.shield - amount);
            if(state.activeMap===MAP_MODES.MAP4)
                state.h4Power.lastDamageAt=state.raceTime;
            state.shake = 1.4;
            state.combo = 1.0;

            const flash = document.getElementById('damage-flash');
            flash.style.opacity = '1';
            setTimeout(() => (flash.style.opacity = '0'), 120);

            if (state.shield <= 0) {
                state.playerDNF = true;
                state.currentSpeed = 0;
                if(state.activeMap !== MAP_MODES.MAP4) endGame(false);
            }
        }

        // AI-31: Eski yarışın duyuru zamanlayıcısı yeni yarış ekranına dokunamaz.
        let centerAnnouncementTimeout = null;
        function cancelCenterAnnouncement() {
            if (centerAnnouncementTimeout !== null) {
                clearTimeout(centerAnnouncementTimeout);
                centerAnnouncementTimeout = null;
            }
        }
        function showCenterAnnouncement(sub, title) {
            cancelCenterAnnouncement();
            const box = document.getElementById('center-msg');
            document.getElementById('center-msg-sub').textContent = sub;
            document.getElementById('center-msg-title').textContent = title;
            box.style.opacity = '1';
            box.style.transform = 'scale(1)';
            centerAnnouncementTimeout = setTimeout(() => {
                centerAnnouncementTimeout = null;
                // Yarış bitiş ekranı başka bir duyuruyla kapatılmaz.
                if (!state.running || state.finished) return;
                box.style.opacity = '0';
                box.style.transform = 'scale(0.9)';
            }, 2400);
        }

        function updateGame(dt) {
            if (state.activeMap === MAP_MODES.MAP4) {
                if (state.raceTime >= MAP4_RACE_RULES.realTimeLimit) {
                    finalizeHunterDeadline();
                    return;
                }
                // Clock/physics cannot advance past 120; crossing times stay interpolated.
                dt = Math.min(dt, Math.max(0, MAP4_RACE_RULES.realTimeLimit-state.raceTime));
            }
            // Keep clocks and energy in real seconds while preserving steering room per metre.
            const flightScale=raceFlightScale(),flightDt=dt*flightScale;
            const prevRaceTime = state.raceTime;
            const prevPlayerFrameProgress = state.routeProgress;
            const prevPlayerCourse = {routeProgress:state.routeProgress,laneX:state.laneX,laneY:state.laneY};
            const prevRacerCourse = racers.map(r=>({routeProgress:r.routeProgress,laneX:r.laneX,laneY:r.laneY}));
            state.raceTime += dt;
            if(state.activeMap===MAP_MODES.MAP4)map4UpdatePhase(dt);
            state.itemTurboTimer = Math.max(0, state.itemTurboTimer - dt);
            state.powerShieldTimer = Math.max(0, state.powerShieldTimer - dt);
            state.lastPowerUpTimer = Math.max(0, state.lastPowerUpTimer - dt);
            state.lowEnergyAlertCooldown = Math.max(0, state.lowEnergyAlertCooldown - dt);
            if (!state.finished && !state.playerDNF) {
                state.obstacleLaserTimer = Math.max(0, state.obstacleLaserTimer - dt);
            }
            racers.forEach(r => {
                r.itemTurboTimer = Math.max(0, (r.itemTurboTimer || 0) - dt);
                r.powerShieldTimer = Math.max(0, (r.powerShieldTimer || 0) - dt);
            });
            animateItemBoxes(dt);
            state.wallCooldown = Math.max(0, state.wallCooldown - dt);
            state.wallFlash = Math.max(0, state.wallFlash - dt);
            updateVisibleCorridor();
            if (state.activeMap === MAP_MODES.MAP4) {
                updatePlanetaryWorld();
                updateHunterTargets(dt);
            }

            // 1. Hız, Boost ve Oyuncu Hareketi (Bitirmiş veya DNF olmuş oyuncu hareket etmez ve kontrol almaz)
            let moveX = 0;
            let moveY = 0;
            const normMouseX = (state.mouseX / W) * 2 - 1;
            const normMouseY = (state.mouseY / H) * 2 - 1;

            if (!state.finished && !state.playerDNF) {
                const cityActive=map4CityArenaActive();
                const boosting = (keys['ShiftLeft'] || keys['ShiftRight'] ||
                    (!cityActive && keys['KeyW'])) && state.energy > 4;
                const braking = !cityActive && keys['KeyS']; // S reverses in the city sphere.
                const itemTurbo = state.itemTurboTimer > 0;
                const h4PowerActive=state.activeMap===MAP_MODES.MAP4;

                let targetSpeed = state.baseSpeed;
                if (braking) {
                    targetSpeed = RACE_SPEEDS.BRAKE;
                    if(!h4PowerActive) state.energy = Math.min(100, state.energy + dt * 14);
                } else if (itemTurbo) {
                    // Hyper Turbo: both players and AI retain the same item speed.
                    targetSpeed = RACE_SPEEDS.HYPER;
                    if(!h4PowerActive) state.energy = Math.min(100, state.energy + dt * 10);
                } else if (boosting) {
                    targetSpeed = RACE_SPEEDS.BOOST *
                        (h4PowerActive?H4_POWER_PROFILES[state.h4Power.mode].boost:1);
                    const beforeBoostEnergy = state.energy;
                    state.energy = Math.max(0, state.energy - dt * 16);
                    state.boostEnergySpent += beforeBoostEnergy - state.energy;
                    if(h4PowerActive) state.h4Power.lastBoostAt=state.raceTime;
                } else if(!h4PowerActive) {
                    state.energy = Math.min(100, state.energy + dt * 10);
                }
                if(h4PowerActive)
                    h4PowerTick(dt,boosting&&!braking&&!itemTurbo,braking,itemTurbo);
                // Oyuncu da rakiplerle aynı takip enerjisi avantajını kazanır.
                applySlipstreamEnergy(state, dt, true);
                // Gerçek hız takibi applyBoundaryFriction içinde tek kez yapılır.

                // Dinamik Kamera FOV (Boost Hissi)
                const speedRatio = THREE.MathUtils.clamp((state.currentSpeed - RACE_SPEEDS.BRAKE) / (RACE_SPEEDS.BOOST - RACE_SPEEDS.BRAKE), 0, 1);
                const targetFov = state.activeMap===MAP_MODES.MAP4 ?
                    (state.cameraMode==='CHASE' ? (braking?66:71+speedRatio*7) : (braking?64:66+speedRatio*7)) :
                    (braking ? 64 : 65 + speedRatio * 18);
                camera.fov += (targetFov - camera.fov) * Math.min(1, 6 * dt);
                camera.updateProjectionMatrix();

                // 2. Serbest yanal ve dikey uçuş (Harita 4 ikinci aşamada ileri hareket kilitli)
                const h4FreeLook=state.activeMap===MAP_MODES.MAP4 &&
                    (keys['AltLeft']||keys['AltRight']);
                if(map4CityArenaActive()){
                    // CITY02: the mouse aims, not continuously strafes the craft.
                    // Previously mouse at the screen edge silently pushed the
                    // fighter into an invisible wall every frame.
                    moveX=(keys['KeyD']||keys['ArrowRight']?205:0)-
                        (keys['KeyA']||keys['ArrowLeft']?205:0);
                    moveY=(keys['ArrowUp']?175:0)-
                        (keys['ArrowDown']?175:0);
                }else{
                    moveX=h4FreeLook?0:normMouseX*850;
                    moveY=h4FreeLook?0:-normMouseY*750;
                    if(keys['KeyA']||keys['ArrowLeft'])moveX-=800;
                    if(keys['KeyD']||keys['ArrowRight'])moveX+=800;
                    if(keys['ArrowUp'])moveY+=690;
                    if(keys['ArrowDown'])moveY-=690;
                }
                // A paid, short post-boost vectoring window: more steering,
                // never collision immunity, teleportation or reverse flight.
                if(state.activeMap===MAP_MODES.MAP4&&state.h4Power.driftTimer>0){
                    moveX*=1.36;moveY*=1.24;
                }
                state.laneX += moveX * flightDt;
                state.laneY += moveY * flightDt;

                // Kanat sınır teması ve orantılı taşma payı. Hız cezasını
                // ilerleme hesabından önce uygula; yüksek FPS/farklı dt'de adil kalır.
                applyBoundaryFriction(state, targetSpeed, dt, true);
                if (state.playerDNF && state.activeMap !== MAP_MODES.MAP4) return;
                const prevPlayerProgress = state.routeProgress;
                const nextPlayerProgress = map4Advance(prevPlayerProgress,state.currentSpeed,dt,state);

                // Oyuncu Bitiş Çizgisi Geçişi ve İnterpolasyonlu Bitiş Zamanı Hesabı
                if (nextPlayerProgress >= RACE_ROUTE_NOMINAL_DISTANCE &&
                    state.activeMap===MAP_MODES.MAP4 &&
                    state.laneY < MAP4_PHASES.orbitAltitude) {
                    state.routeProgress=RACE_ROUTE_NOMINAL_DISTANCE-65;
                    if(state.map4ClimbWarningTime<state.raceTime){
                        state.map4ClimbWarningTime=state.raceTime+3;
                        showCenterAnnouncement('YÖRÜNGE ÇIKIŞI','↑ İLE YÜKSEL · İRTİFA GEREKLİ');
                    }
                } else if (nextPlayerProgress >= RACE_ROUTE_NOMINAL_DISTANCE) {
                    const progressDelta = nextPlayerProgress - prevPlayerProgress;
                    const fraction = progressDelta > 1e-6
                        ? THREE.MathUtils.clamp((RACE_ROUTE_NOMINAL_DISTANCE - prevPlayerProgress) / progressDelta, 0, 1)
                        : 1;
                    state.finished = true;
                    state.finishTime = Math.max(0, prevRaceTime + fraction * dt);
                    state.routeProgress = RACE_ROUTE_NOMINAL_DISTANCE;
                    state.currentSpeed = 0;
                    state.isFiring = false;
                    state.barrelRollTimer = 0;
                    state.postFinishWaitTimer = 0;
                } else {
                    state.routeProgress = nextPlayerProgress;
                }
            } else {
                // Bitirmiş oyuncu sabit kalır, FOV yumuşakça normale döner
                state.currentSpeed = 0;
                camera.fov += (68 - camera.fov) * 6 * dt;
                camera.updateProjectionMatrix();
            }

            sound.updateEngine(state.currentSpeed, state.running && !state.finished);
            // Rota Çerçevesi Üzerinden Dünya Konumu Hesabı
            const routeFrame = getRaceFrameAtDistance(state.routeProgress);
            state.pos.copy(routeFrame.center)
                .addScaledVector(routeFrame.right, state.laneX)
                .addScaledVector(routeFrame.up, state.laneY);

            // Bitiş halkası animasyonu
            finishGateGroup.rotation.z += dt * 0.8;

            // Geminin ve Kameranın Boru İçindeki Hafif Eğimi (Pitch / Yaw / Roll)
            const h4Looking=state.activeMap===MAP_MODES.MAP4 &&
                (keys['AltLeft']||keys['AltRight']);
            const targetYaw = state.finished || h4Looking ? 0 : -normMouseX * 0.32;
            const targetPitch = state.finished || h4Looking ? 0 : -normMouseY * 0.28;
            state.yaw += (targetYaw - state.yaw) * 8 * dt;
            state.pitch += (targetPitch - state.pitch) * 8 * dt;

            // Yana yatış (Bank angle) ve Barrel Roll
            let targetRoll = state.finished ? 0 : -(moveX / 180) * 0.48;
            if(state.activeMap===MAP_MODES.MAP4 &&
                state.h4Power.driftTimer>0)
                targetRoll*=1.24;
            if(map4CityArenaActive()){
                // CITY02: raw mouse steering previously caused a >120-degree
                // auto-bank and the chase camera followed it. The whole city
                // appeared sideways like a wall. Keep agile ship banking
                // WITHOUT rotating the city and terrain into a vertical wall.
                targetRoll=THREE.MathUtils.clamp(targetRoll,-.28,.28);
            }
            if (!state.finished && state.barrelRollTimer > 0) {
                state.barrelRollTimer -= dt;
                targetRoll += state.barrelRollDir * (1 - state.barrelRollTimer / 0.55) * Math.PI * 2;
            }
            if (state.barrelRollCooldown > 0) state.barrelRollCooldown -= dt;
            state.roll += (targetRoll - state.roll) * 10 * dt;

            // Rotanın temel yönelim matrisi (Yerel -Z ekseni routeFrame.tangent yönüne bakar)
            const routeBasisMatrix = new THREE.Matrix4().makeBasis(
                routeFrame.right,
                routeFrame.up,
                routeFrame.tangent.clone().negate()
            );
            const routeQuat = new THREE.Quaternion().setFromRotationMatrix(routeBasisMatrix);

            const localEuler = new THREE.Euler(state.pitch, state.yaw, state.roll, 'YXZ');
            const localQuat = new THREE.Quaternion().setFromEuler(localEuler);

            playerRig.quaternion.copy(routeQuat).multiply(localQuat);
            playerRig.position.copy(state.pos);

            // İstasyon virajlı rotanın ilerisine taşınır, ancak sürüş koridorunun dışında kalır.
            const stationFrame = getRaceFrameAtDistance(Math.min(RACE_ROUTE_NOMINAL_DISTANCE, state.routeProgress + 2600));
            stationGroup.position.copy(stationFrame.center)
                .addScaledVector(stationFrame.right, -220)
                .addScaledVector(stationFrame.up, 180);

            // Kamera: FPS sabit ve temiz, CHASE ise geminin arkasından yumuşak takip eder.
            if (state.cameraMode === 'CHASE') {
                const h4Chase=state.activeMap===MAP_MODES.MAP4;
                // Camera zoom should be relative to the craft, not lag
                // behind kilometers/sec world travel. Smooth the LOCAL
                // chase offset then carry it with the actual ship position.
                // Race and armored craft retain distinct original offsets.
                const speedExtra=THREE.MathUtils.clamp(
                    (state.currentSpeed-RACE_SPEEDS.NORMAL)/
                    (RACE_SPEEDS.BOOST-RACE_SPEEDS.NORMAL),0,1);
                const holdingBoost=!!(
                    keys['ShiftLeft']||keys['ShiftRight']||
                    (!map4CityArenaActive()&&keys['KeyW']))
                    &&state.energy>4;
                const blend=Math.max(speedExtra,holdingBoost?.48:0);
                h4Ship19CameraGoal.set(
                    (h4Chase?-1.65:-1.45)-state.roll*1.1,
                    (h4Chase?5.5:5.1)-blend*(h4Chase?.82:.72),
                    (h4Chase?18.5:18.2)-blend*(h4Chase?6.1:5.8)
                );
                h4Ship19CameraOffset.lerp(h4Ship19CameraGoal,
                    Math.min(1,(holdingBoost?8:5)*dt));
                const desiredCamPos=h4Gfx10bChaseTarget.copy(state.pos)
                    .add(h4Gfx10bChaseOffset.copy(
                        h4Ship19CameraOffset)
                        .applyQuaternion(playerRig.quaternion));
                const safeCameraPos=h4Chase?
                    h4Gfx09SafeChase(desiredCamPos,routeFrame):desiredCamPos;
                camera.position.copy(safeCameraPos);
                camera.quaternion.slerp(map4CityArenaActive()?
                    routeQuat:playerRig.quaternion,Math.min(1,9*dt));
            } else {
                camera.position.copy(state.pos);
                camera.quaternion.copy(map4CityArenaActive()?
                    routeQuat:playerRig.quaternion);
                if(state.activeMap===MAP_MODES.MAP4)
                    h4Gfx09CameraInfo.occluded=false;
            }
            if(h4Looking&&!state.finished){
                // ALT rotates the camera but NOT the ship or the route
                // frame; returning to normal view restores exact steering.
                const freeLook=new THREE.Quaternion().setFromEuler(
                    new THREE.Euler(-normMouseY*.58,
                        -normMouseX*.82,0,'YXZ'));
                camera.quaternion.multiply(freeLook);
            }
            if (state.shake > 0) {
                camera.position.addScaledVector(routeFrame.right, (Math.random() - 0.5) * state.shake * 2.2);
                camera.position.addScaledVector(routeFrame.up, (Math.random() - 0.5) * state.shake * 2.2);
                state.shake = Math.max(0, state.shake - dt * 4.5);
            }

            // Appearance only; game controls/camera/physics unchanged.
            h4Ship20ZenitVisualTick(dt);
            h4RewardTurboVisualTick(dt);

            // Köşe Taretlerin Geri Tepme Düzelmesi
            leftTurret.position.z += (-6.2 - leftTurret.position.z) * 12 * dt;
            rightTurret.position.z += (-6.2 - rightTurret.position.z) * 12 * dt;

            // Yıldızların ve Nebulaların Sonsuz Döngüsü
            const posAttr = starGeo.attributes.position;
            for (let i = 0; i < starCount; i++) {
                let sx = posAttr.getX(i);
                let sy = posAttr.getY(i);
                let sz = posAttr.getZ(i);
                if (sx - state.pos.x > 1800) sx -= 3600;
                if (sx - state.pos.x < -1800) sx += 3600;
                if (sy - state.pos.y > 1800) sy -= 3600;
                if (sy - state.pos.y < -1800) sy += 3600;
                if (sz - state.pos.z > 600) sz -= 3600;
                if (sz - state.pos.z < -3000) sz += 3600;
                posAttr.setXYZ(i, sx, sy, sz);
            }
            posAttr.needsUpdate = true;

            nebulaGroup.children.forEach(neb => {
                if (neb.position.z > state.pos.z + 500) {
                    neb.position.z -= 3400;
                }
            });

            // Asteroitleri yapay zekâ hesaplarından ÖNCE hareket ettir; çarpışmayı
            // bütün araçlar bu karede ilerledikten SONRA süpürmeli olarak çöz.
            updateCourseVisibility(state.routeProgress);
            if(!map2Active())asteroids.forEach(a => {
                if (!a.active) return;
                a.prevCourse = {routeProgress:a.routeProgress,laneX:a.laneX,laneY:a.laneY};
                if (a.mesh.visible) {
                    a.mesh.rotation.x += a.rotSpeed * dt;
                    a.mesh.rotation.y += a.rotSpeed * dt;
                }
                updateAsteroidMotion(a, dt);
                // Yaklaşan asteroid görünür alana girdiyse bir sonraki kareyi
                // beklemeden mesh konumunu bu karede de güncelle.
                if (state.activeMap!==MAP_MODES.MAP4 && !a.mesh.visible && isCourseWithinRenderRange(a.routeProgress, state.routeProgress)) {
                    a.mesh.visible = true;
                    updateAsteroidMotion(a, 0);
                }
            });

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

            // 6. Rakip Yarışçılar (Eşit Motor/Boost + 4 Pilot Profili + Asteroit Kaçınma + Gerçek Sollama + Bitiş Kontrolü)
            // AI hedefleri temel olarak güvenli iç bölgeyi kullanır; gerekirse
            // fizik, kısa süreli dışa taşmaya yine izin verir.
            const raceHazards = getRelevantRaceHazards();

            racers.forEach((r, rIdx) => {
                // Bitirmiş veya DNF olmuş rakip artık hızlanmaz, frenlemez, boost kullanmaz ve parkur sonunda hareket etmez
                if (r.finished || r.dnf) {
                    r.currentSpeed = 0;
                    r.isBoosting = false;
                    r.isBraking = false;
                    if (r.speedTrailGroup) r.speedTrailGroup.visible = false;
                    r.vx = 0;
                    r.vy = 0;
                    const finFrame = getRaceFrameAtDistance(r.routeProgress);
                    r.mesh.position.copy(finFrame.center)
                        .addScaledVector(finFrame.right, r.laneX)
                        .addScaledVector(finFrame.up, r.laneY);
                    const finLookTarget = r.mesh.position.clone().addScaledVector(finFrame.tangent, 60);
                    r.mesh.up.copy(finFrame.up);
                    r.mesh.lookAt(finLookTarget);
                    return;
                }

                const zDiff = r.mesh.position.z - state.pos.z;

                // B — Pilot Profil Parametreleri (Motor kapasitesi eşit, yalnızca karar eşikleri farklı)
                let lookAheadDist = 1950;
                let safetyMargin = r.radius + 18;
                let overtakeDetectDist = 460;
                let competitorClearance = 34;
                let boostStartEnergy = 28;
                let boostStopEnergy = 8;
                let maxLateralSpeed = 350 * COURSE_WIDTH_SCALE;

                if (r.profile === 'SPEED') {
                    lookAheadDist = 1860;
                    safetyMargin = r.radius + 16;
                    overtakeDetectDist = 500;
                    competitorClearance = 32;
                    boostStartEnergy = 16; // Düzlüklerde boost'u erken açar ve uzun sürdürür
                    boostStopEnergy = 5;
                    maxLateralSpeed = 370 * COURSE_WIDTH_SCALE;
                } else if (r.profile === 'CAUTIOUS') {
                    lookAheadDist = 2320;
                    safetyMargin = r.radius + 28; // Asteroitlere ve gemilere daha geniş güvenlik boşluğu bırakır
                    overtakeDetectDist = 540;
                    competitorClearance = 44;
                    boostStartEnergy = 42;
                    boostStopEnergy = 18;
                    maxLateralSpeed = 330 * COURSE_WIDTH_SCALE;
                } else if (r.profile === 'AGGRESSIVE') {
                    lookAheadDist = 1760;
                    safetyMargin = r.radius + 15;
                    overtakeDetectDist = 430; // Daha yakın mesafeden sollama fırsatı kollar
                    competitorClearance = 30;
                    boostStartEnergy = 20;
                    boostStopEnergy = 7;
                    maxLateralSpeed = 385 * COURSE_WIDTH_SCALE;
                } else {
                    // BALANCED
                    lookAheadDist = 2020;
                    safetyMargin = r.radius + 20;
                    overtakeDetectDist = 470;
                    competitorClearance = 36;
                    boostStartEnergy = 28;
                    boostStopEnergy = 8;
                    maxLateralSpeed = 350 * COURSE_WIDTH_SCALE;
                }

                // Hız yükseldiğinde aynı saniyelik tepki penceresini koru.
                // Eski sabit 1.7-2.3km görüş, 5000 km/s boost için çok geç kalabiliyordu.
                lookAheadDist = Math.max(lookAheadDist, r.currentSpeed * 2.25);
                overtakeDetectDist = Math.max(overtakeDetectDist, r.currentSpeed * 0.62);

                // Hedef koordinatın yerel daralma sınırları içerisinde olduğundan emin ol
                const maxSafeRadius = getCorridorRadiusAt(r.routeProgress) * 0.74;
                const targetDist = Math.hypot(r.targetX, r.targetY);
                if (targetDist > maxSafeRadius) {
                    const tAng = Math.atan2(r.targetY, r.targetX);
                    r.targetX = Math.cos(tAng) * maxSafeRadius;
                    r.targetY = Math.sin(tAng) * maxSafeRadius;
                }

                const gateAhead = upcomingWreckGate(r.routeProgress,2500);
                const map2Pilot=map2Active()?map2PilotPlan(r,gateAhead,maxLateralSpeed):null;
                const gatePlan=map2Pilot?map2Pilot.gatePlan:getGateApproachPlan(r,gateAhead,dt,maxLateralSpeed);
                const map2BuildingBasePlan=map2Pilot?map2ThroughRouteTargetAt(
                    r.routeProgress,
                    Math.min(620,Math.max(220,r.currentSpeed*.22))
                ):null;
                const map2BuildingPlan=map2Pilot?map2GapRouteTargetAt(r,map2BuildingBasePlan):null;

                // C.1 — Önündeki Aktif Asteroitleri Algılama ve Bilinçli Kaçınma Kararı (En Yüksek Öncelik)
                let mostUrgentThreat = null;
                let minTimeToImpact = Infinity;

                for (const a of raceHazards) {
                    if (!a.active) continue;

                    const relDist = a.routeProgress - r.routeProgress;
                    if (relDist <= -a.radius || relDist > lookAheadDist) continue;

                    const closingSpeed = Math.max(40, r.currentSpeed + (a.moveType === 'APPROACH' ? a.approachSpeed : 0));
                    const tti = Math.max(0, relDist) / closingSpeed;

                    // Hareketli asteroit salınır; sabit engel aynı konumda kalır.
                    const predictedOffset = a.moveType==='STATIC'?0:Math.sin(a.motionPhase + a.motionRate * tti) * a.motionAmplitude;
                    let predAstX = a.moveType==='STATIC'?a.laneX:a.baseLaneX + a.motionAxisX * predictedOffset;
                    let predAstY = a.moveType==='STATIC'?a.laneY:a.baseLaneY + a.motionAxisY * predictedOffset;
                    const predictedRad = Math.hypot(predAstX, predAstY);
                    const maxPredictedRad = getCorridorRadiusAt(a.routeProgress) - a.radius - 12;
                    if (predictedRad > maxPredictedRad) {
                        predAstX *= maxPredictedRad / predictedRad;
                        predAstY *= maxPredictedRad / predictedRad;
                    }

                    const refX = r.laneX + r.vx * Math.min(tti, 0.6);
                    const refY = r.laneY + r.vy * Math.min(tti, 0.6);
                    const clearance = Math.hypot(refX - predAstX, refY - predAstY);
                    const dangerRadius = a.radius + safetyMargin;

                    if (clearance < dangerRadius && tti < minTimeToImpact) {
                        minTimeToImpact = tti;
                        mostUrgentThreat = {
                            asteroid: a,
                            predX: predAstX,
                            predY: predAstY,
                            dangerRadius,
                            relDist
                        };
                    }
                }

                if (r.avoidAsteroid) {
                    if (!r.avoidAsteroid.active || (r.avoidAsteroid.routeProgress - r.routeProgress) < -(r.avoidAsteroid.radius + r.radius + 10) ||
                        (mostUrgentThreat && mostUrgentThreat.asteroid !== r.avoidAsteroid &&
                         mostUrgentThreat.relDist < r.avoidAsteroid.routeProgress-r.routeProgress-70)) {
                        r.avoidAsteroid = null;
                    }
                }

                if (mostUrgentThreat && mostUrgentThreat.asteroid !== r.avoidAsteroid) {
                    const currentAvoidStillUrgent = r.avoidAsteroid &&
                        r.avoidAsteroid.active &&
                        (r.avoidAsteroid.routeProgress > r.routeProgress) &&
                        ((r.avoidAsteroid.routeProgress - r.routeProgress) < (mostUrgentThreat.asteroid.routeProgress - r.routeProgress) + 25);

                    if (!currentAvoidStillUrgent) {
                        const a = mostUrgentThreat.asteroid;
                        const ax = mostUrgentThreat.predX;
                        const ay = mostUrgentThreat.predY;
                        const evadeRadius = mostUrgentThreat.dangerRadius + 24;

                        const candidateDirs = [
                            { x: 1, y: 0 },
                            { x: -1, y: 0 },
                            { x: 0, y: 1 },
                            { x: 0, y: -1 },
                            { x: 0.707, y: 0.707 },
                            { x: -0.707, y: 0.707 },
                            { x: 0.707, y: -0.707 },
                            { x: -0.707, y: -0.707 }
                        ];

                        let bestX = r.targetX;
                        let bestY = r.targetY;
                        let bestScore = -Infinity;

                        for (let d = 0; d < candidateDirs.length; d++) {
                            const dir = candidateDirs[d];
                            let candX = ax + dir.x * evadeRadius;
                            let candY = ay + dir.y * evadeRadius;

                            const candCenterDist = Math.hypot(candX, candY);
                            if (candCenterDist > maxSafeRadius) {
                                const scale = (maxSafeRadius - 6) / candCenterDist;
                                candX *= scale;
                                candY *= scale;
                            }

                            const actualClearance = Math.hypot(candX - ax, candY - ay);
                            const travelCost = Math.hypot(candX - r.laneX, candY - r.laneY);
                            const lineDeviation = Math.hypot(candX - r.targetX, candY - r.targetY);

                            const score = (actualClearance * 2.4) - (travelCost * 0.65) - (lineDeviation * 0.25)
                                + scoreRacingLane(candX,candY,r,raceHazards,gateAhead,safetyMargin);
                            if (score > bestScore) {
                                bestScore = score;
                                bestX = candX;
                                bestY = candY;
                            }
                        }

                        r.avoidAsteroid = a;
                        r.avoidTargetX = bestX;
                        r.avoidTargetY = bestY;
                    }
                }

                // C.2 — Gerçek Sollama Yapay Zekâsı (Diğer 4 Rakip + Oyuncu Değerlendirmesi)
                if (r.overtakeHoldTimer > 0) {
                    r.overtakeHoldTimer -= dt;
                }

                // Önünde veya çok yakınında bulunan gemileri tara
                let blockingCompetitor = null;
                let minAheadGap = Infinity;

                const checkCompetitor = (compId, compProgress, compLaneX, compLaneY, compSpeed) => {
                    const gap = compProgress - r.routeProgress;
                    // Aynı düzlemde (-18m) veya önde (overtakeDetectDist kadar) ise değerlendir
                    if (gap < -18 || gap > overtakeDetectDist) return;

                    const lateralDist = Math.hypot(r.laneX - compLaneX, r.laneY - compLaneY);
                    const closing = (r.currentSpeed >= compSpeed - 12) || gap < 55;

                    if (closing && lateralDist < competitorClearance && gap < minAheadGap) {
                        minAheadGap = gap;
                        blockingCompetitor = {
                            id: compId,
                            routeProgress: compProgress,
                            laneX: compLaneX,
                            laneY: compLaneY,
                            speed: compSpeed
                        };
                    }
                };

                // Oyuncuyu kontrol et (Oyuncu bitirmediyse)
                if (!state.finished && !state.playerDNF) {
                    checkCompetitor('PLAYER', state.routeProgress, state.laneX, state.laneY, state.currentSpeed);
                }

                // Diğer 4 rakibi kontrol et (Bitirmemiş olanları)
                for (let j = 0; j < racers.length; j++) {
                    if (j === rIdx) continue;
                    const other = racers[j];
                    if (other.finished || other.dnf) continue;
                    checkCompetitor(other.name, other.routeProgress, other.laneX, other.laneY, other.currentSpeed);
                }

                // Mevcut sollama tamamlandıysa veya hedef gemi geride kaldıysa sollama durumunu temizle
                if (r.overtakeTarget && r.overtakeHoldTimer <= 0) {
                    if (!blockingCompetitor) {
                        r.overtakeTarget = null;
                    }
                }

                // Asteroit kaçınması yokken önü kapanıyorsa yeni güvenli sollama şeridi seç ve kararı koru
                if (!r.avoidAsteroid && blockingCompetitor && r.overtakeHoldTimer <= 0) {
                    const bx = blockingCompetitor.laneX;
                    const by = blockingCompetitor.laneY;
                    const passOffset = competitorClearance + (r.profile === 'CAUTIOUS' ? 28 : 20);

                    const passDirs = [
                        { x: 1, y: 0 },
                        { x: -1, y: 0 },
                        { x: 0, y: 1 },
                        { x: 0, y: -1 },
                        { x: 0.707, y: 0.707 },
                        { x: -0.707, y: 0.707 },
                        { x: 0.707, y: -0.707 },
                        { x: -0.707, y: -0.707 }
                    ];

                    let bestPassX = r.targetX;
                    let bestPassY = r.targetY;
                    let bestPassScore = -Infinity;

                    for (let d = 0; d < passDirs.length; d++) {
                        const dir = passDirs[d];
                        let candX = bx + dir.x * passOffset;
                        let candY = by + dir.y * passOffset;

                        const candDist = Math.hypot(candX, candY);
                        if (candDist > maxSafeRadius) {
                            const scale = (maxSafeRadius - 8) / candDist;
                            candX *= scale;
                            candY *= scale;
                        }

                        // Aday sollama şeridinin yakındaki asteroitlere güvenli uzaklığı
                        let astPenalty = 0;
                        for (const ast of raceHazards) {
                            if (!ast.active) continue;
                            const aGap = ast.routeProgress - r.routeProgress;
                            if (aGap > -20 && aGap < 220) {
                                const dAst = Math.hypot(candX - ast.laneX, candY - ast.laneY);
                                if (dAst < ast.radius + safetyMargin) {
                                    astPenalty += 250;
                                }
                            }
                        }

                        const sepFromBlocker = Math.hypot(candX - bx, candY - by);
                        const moveCost = Math.hypot(candX - r.laneX, candY - r.laneY);
                        const baseLineCost = Math.hypot(candX - r.targetX, candY - r.targetY);

                        const score = (sepFromBlocker * 2.1) - (moveCost * 0.55) - (baseLineCost * 0.25) - astPenalty
                            + scoreRacingLane(candX,candY,r,raceHazards,gateAhead,safetyMargin);
                        if (score > bestPassScore) {
                            bestPassScore = score;
                            bestPassX = candX;
                            bestPassY = candY;
                        }
                    }

                    r.overtakeTarget = blockingCompetitor.id;
                    r.overtakeTargetX = bestPassX;
                    r.overtakeTargetY = bestPassY;
                    r.overtakeHoldTimer = 1.25; // Kararı koru: anlık sağ-sol salınım olmasın.
                    r.aiStats.laneChanges++;
                }

                // D — Taktiksel Boost, Fren ve Enerji Kararları (Kontrollü Durum Geçişleri)
                r.boostDecisionTimer -= flightDt;
                const severeAsteroidDanger = !!(!gatePlan && r.avoidAsteroid && minTimeToImpact < 0.36);
                const onSpeedway=map2Pilot&&r.routeProgress>=MAP2_SPEEDWAY.from&&r.routeProgress<MAP2_SPEEDWAY.to;
                const clearanceX=onSpeedway?r.laneX/map2LateralScale(r.routeProgress):r.laneX;
                const nearWall = Math.hypot(clearanceX, r.laneY) > getCorridorRadiusAt(r.routeProgress) * 0.77;

                // Enerji alt sınırın altına düştüğünde boost zorunlu olarak kapanır
                if (r.energy <= 4 || r.energy <= boostStopEnergy) {
                    r.isBoosting = false;
                }

                // Acil tehlike durumunda CAUTIOUS fren yapabilir, diğerleri boost'u keser
                if (severeAsteroidDanger) {
                    if (r.profile === 'CAUTIOUS' && minTimeToImpact < 0.65) {
                        r.isBoosting = false;
                        r.isBraking = true;
                    } else {
                        r.isBoosting = false;
                        r.isBraking = false;
                    }
                } else if (r.boostDecisionTimer <= 0) {
                    r.isBraking = false;
                    // Bir tehlike çok uzaktaysa boost'u gereksiz yere kapalı tutma.
                    const clearAhead = !nearWall && (!r.avoidAsteroid || minTimeToImpact > 0.72)
                        && !(gatePlan && gatePlan.shouldBrake);
                    const hasOvertakeOpportunity = !!(r.overtakeTarget || blockingCompetitor);

                    if (r.profile === 'SPEED') {
                        // Uygun düzlüklerde boost'u erken kullanır ve enerjisi bitene kadar sürdürür
                        if (clearAhead && r.energy >= (r.isBoosting ? boostStopEnergy : boostStartEnergy)) {
                            r.isBoosting = true;
                        } else if (!clearAhead) {
                            r.isBoosting = false;
                        }
                        r.boostDecisionTimer = 0.45;
                    } else if (r.profile === 'BALANCED') {
                        // Sollama fırsatlarında veya yüksek enerjili açık koridorda boost kullanır
                        if (clearAhead && ((hasOvertakeOpportunity && r.energy >= 20) || r.energy >= boostStartEnergy || (r.isBoosting && r.energy >= boostStopEnergy))) {
                            r.isBoosting = true;
                        } else {
                            r.isBoosting = false;
                        }
                        r.boostDecisionTimer = 0.28;
                    } else if (r.profile === 'CAUTIOUS') {
                        // Yalnızca tamamen güvenli, geniş alanda ve yüksek enerji rezervinde boost açar
                        const verySafe = clearAhead && minTimeToImpact > 0.95;
                        if (verySafe && (r.energy >= boostStartEnergy || (r.isBoosting && r.energy >= boostStopEnergy))) {
                            r.isBoosting = true;
                        } else {
                            r.isBoosting = false;
                        }
                        r.boostDecisionTimer = 0.34;
                    } else if (r.profile === 'AGGRESSIVE') {
                        // Sollama anında veya önü açıkken agresif şekilde boost açar
                        if (!severeAsteroidDanger && ((hasOvertakeOpportunity && r.energy >= 15) || (clearAhead && r.energy >= boostStartEnergy) || (r.isBoosting && r.energy >= boostStopEnergy))) {
                            r.isBoosting = true;
                        } else {
                            r.isBoosting = false;
                        }
                        r.boostDecisionTimer = 0.27;
                    }
                }

                // MAP2: anticipate turns and misaligned openings before spending boost energy.
                if(map2Pilot){
                    let cap=Math.min(map2Pilot.turnLimit,map2Pilot.gateLimit??Infinity);
                    if(map2BuildingPlan&&!map2Pilot.alignedInGallery){
                        const buildingError=Math.hypot(
                            map2BuildingPlan.x-r.laneX,
                            map2BuildingPlan.y-r.laneY
                        );
                        // Moderate speed only when the craft is genuinely late to a
                        // real building aperture. We do not globally slow the race.
                        if(map2BuildingPlan.inModule&&buildingError>105)
                            cap=Math.min(cap,RACE_SPEEDS.BRAKE);
                        else if(buildingError>68)
                            cap=Math.min(cap,RACE_SPEEDS.NORMAL);
                        map2Pilot.buildingPlan={...map2BuildingPlan,lateralError:buildingError};
                    }
                    r.map2SpeedLimit=cap;
                    if(cap<=RACE_SPEEDS.NORMAL)r.isBoosting=false;
                    r.isBraking=cap<=RACE_SPEEDS.BRAKE;
                    if(map2Pilot.turnBrake)r.aiStats.map2CurveBrakeSeconds=(r.aiStats.map2CurveBrakeSeconds||0)+dt;
                    if(map2Pilot.gatePlan?.shouldBrake)r.aiStats.map2GateBrakeSeconds=(r.aiStats.map2GateBrakeSeconds||0)+dt;
                    if(map2Pilot.buildingPlan&&cap<=RACE_SPEEDS.NORMAL)
                        r.aiStats.map2BuildingBrakeSeconds=(r.aiStats.map2BuildingBrakeSeconds||0)+dt;
                }

                // A — Oyuncuyla Birebir Aynı Motor, Boost, Fren ve Enerji Fiziği
                let desiredSpeed = r.baseSpeed; // 3000 KM/S
                if (r.isBraking) {
                    desiredSpeed = RACE_SPEEDS.BRAKE;
                    r.energy = Math.min(100, r.energy + dt * 14);
                } else if (r.itemTurboTimer > 0) {
                    desiredSpeed = RACE_SPEEDS.HYPER;
                    r.energy = Math.min(100, r.energy + dt * 10);
                } else if (r.isBoosting && r.energy > 4) {
                    desiredSpeed = RACE_SPEEDS.BOOST;
                    r.energy = Math.max(0, r.energy - dt * 16);
                } else {
                    r.isBoosting = false;
                    r.energy = Math.min(100, r.energy + dt * 10);
                }
                // Oyuncuyla aynı hız takip katsayısı (5 * dt)
                // Oyuncuyla aynı tek geçişli hız takibi aşağıdaki sınır fiziğinde uygulanır.

                const gateForPilot = gateAhead;
                if (gatePlan && gatePlan.shouldBrake) {
                    // Fren yalnızca kalan yol ve yanal erişim yetersizse açılır.
                    desiredSpeed=Math.min(desiredSpeed,RACE_SPEEDS.NORMAL*0.82);
                }
                if(map2Pilot)desiredSpeed=Math.min(desiredSpeed,r.map2SpeedLimit);
                // Aynı slipstream enerji hesabı AI sürücüleri için de geçerli.
                applySlipstreamEnergy(r,dt,false);
                r.aiStats.boostSeconds += (r.isBoosting && r.energy>4 ? dt : 0);
                r.aiStats.brakeSeconds += (r.isBraking || (gatePlan && gatePlan.shouldBrake) ? dt : 0);
                const prevRacerProgress = r.routeProgress;

                // Hedef Öncelik Sırası: 1. Asteroit Kaçınma > 2. Sollama Şeridi > 3. Normal Uçuş Çizgisi
                let activeTargetX = r.targetX;
                let activeTargetY = r.targetY;
                if (r.avoidAsteroid) {
                    activeTargetX = r.avoidTargetX;
                    activeTargetY = r.avoidTargetY;
                } else if (r.overtakeTarget) {
                    activeTargetX = r.overtakeTargetX;
                    activeTargetY = r.overtakeTargetY;
                } else {
                    // Dairesel bonuslar silindi; AI yalnızca mevcut eşya kutularına yönelir.
                    const box = activeCourseItems().find(b => !b.claimed.has(r.name) &&
                        b.routeProgress-r.routeProgress >= 30 && b.routeProgress-r.routeProgress < 1100);
                    if (box) {
                        activeTargetX = box.laneX;
                        activeTargetY = box.laneY;
                    }
                }

                // Map4: pilot styles choose how far to deviate toward hunt targets.
                // High-speed pilots do not automatically chase all aircraft;
                // riskier hunters sacrifice the straight line to earn combat points.
                if(state.activeMap===MAP_MODES.MAP4){
                    // W03: Sprinter seeks narrow fast gorge; hunters move toward
                    // the eastern target-rich flank. Other styles take safe middle.
                    if(r.routeProgress<H4_CANYON.end &&
                        r.routeProgress>=H4_CANYON.start &&
                        !state.map4ArenaStarted){
                        const strategy=r.hunterStrategy||'BALANCED';
                        activeTargetX=strategy==='SPRINTER'?H4_CANYON.fastCenter:
                            strategy==='HUNTER'||strategy==='ELITE'?
                                H4_CANYON.huntCenter:0;
                        activeTargetY=0;
                    }
                    if(state.map4Phase===2){
                        const style=r.hunterStrategy||'BALANCED';
                        const assigned=style==='ELITE'?H4_ARENA_POCKETS[2]:
                            style==='HUNTER'?H4_ARENA_POCKETS[1]:
                            style==='SPRINTER'?H4_ARENA_POCKETS[0]:
                            style==='CAUTIOUS'?H4_ARENA_POCKETS[0]:
                            H4_ARENA_POCKETS[1];
                        activeTargetX=assigned.side+(r.hunterPilotIndex%2?75:-75);
                        activeTargetY=assigned.altitude;
                    }
                    const selected=selectHunterForRival(r);
                    const strategy=r.hunterStrategy||'BALANCED';
                    const remaining=MAP4_RACE_RULES.realTimeLimit-state.raceTime;
                    const weight=strategy==='SPRINTER'?0:
                        strategy==='HUNTER'?0.96:
                        strategy==='ELITE'?(selected&&selected.isElite?0.86:0.28):
                        strategy==='CAUTIOUS'?0.30:0.62;
                    if(selected && remaining>18 && selected.routeProgress-r.routeProgress<1700){
                        activeTargetX += (selected.laneX-activeTargetX)*weight;
                        activeTargetY += (selected.laneY-activeTargetY)*weight;
                    }
                    if(state.map4Phase===3 && r.routeProgress>=H4_INDUSTRY.from &&
                            r.routeProgress<H4_INDUSTRY.to){
                        const preferred=h4IndustrialPreferredRoute(strategy);
                        const huntFactor=(strategy==='ELITE'||strategy==='HUNTER')&&selected?0.18:0;
                        const x=preferred.x+(selected?selected.laneX-preferred.x:0)*huntFactor;
                        const y=preferred.y+(selected?selected.laneY-preferred.y:0)*huntFactor;
                        const avoidance=h4IndustrialAvoidance(r,x,y);
                        activeTargetX=avoidance.x;
                        activeTargetY=avoidance.y;
                        r.w05Avoiding=avoidance.avoiding;
                        r.w05PreferredRoute=h4IndustrialRoute(r.routeProgress,activeTargetX,activeTargetY);
                    }
                }
                // Climb toward the orbital corridor while still engaging aircraft.
                if(state.activeMap===MAP_MODES.MAP4 &&
                    r.routeProgress>=MAP4_PHASES.industryEnd){
                    const ratio=THREE.MathUtils.clamp(
                        (r.routeProgress-MAP4_PHASES.industryEnd)/10000,0,1);
                    activeTargetY=Math.max(activeTargetY,200+ratio*850);
                    if(r.routeProgress>49000)activeTargetY=Math.max(activeTargetY,980);
                }
                // Gerçek enkaz açıklığı, bonus/sollama/asteroit kararlarından önce gelir.
                if (gatePlan && (map2Pilot||gatePlan.gap < 1650)) {
                    // Kalabalık yarışta gemiler aynı noktaya kilitlenmesin:
                    // Her bot geçidin güvenli boşluğu içinde farklı yatay şerit seçer.
                    activeTargetX=gatePlan.x + (map2Pilot?0:(rIdx - 2) * 28);
                    activeTargetY=gatePlan.y;
                    // Bu geçişte agresif sollama oyuncuyla metal gövde arasında sıkıştırmasın.
                    r.overtakeTarget=null;
                    r.overtakeHoldTimer=0;
                    // Rastgele engel kaçınma yerine metal geçidin açık hattı öncelikli.
                    r.avoidAsteroid=null;
                }

                // MAP2-25: between hard gate approaches, the copied building aperture
                // chain is the navigation line. Urgent asteroid avoidance can still
                // temporarily override it; an immediate legacy gate remains hard safety.
                if(map2Pilot&&map2BuildingPlan&&!r.avoidAsteroid&&
                    map2Segment(r.routeProgress).kind==='TECH'){
                    const hardGate=gatePlan&&gatePlan.gap<950&&gatePlan.gap>-190;
                    if(!hardGate){
                        activeTargetX=map2BuildingPlan.x;
                        activeTargetY=map2BuildingPlan.y;
                        r.overtakeTarget=null;
                        r.overtakeHoldTimer=0;
                        r.aiStats.map2BuildingRouteSeconds=(r.aiStats.map2BuildingRouteSeconds||0)+dt;
                        r.aiStats.map2BuildingRouteTargets=(r.aiStats.map2BuildingRouteTargets||0)+1;
                        if(map2BuildingPlan.multiPassage){
                            r.aiStats.map2MultiPassageSeconds=(r.aiStats.map2MultiPassageSeconds||0)+dt;
                            r.aiStats.map2MultiPassageTargets=(r.aiStats.map2MultiPassageTargets||0)+1;
                            r.aiStats.map2LastPassageId=map2BuildingPlan.passageId;
                            r.aiStats.map2LastPassageRole=map2BuildingPlan.passageRole;
                        }
                        if(map2BuildingPlan.inModule)
                            r.aiStats.map2ThroughBuildingSeconds=(r.aiStats.map2ThroughBuildingSeconds||0)+dt;
                    }
                }

                // Mevcut yerel pozisyondan (laneX, laneY) aktif hedef koordinatlarına yumuşak ve kademeli yönelim
                const dx = activeTargetX - r.laneX;
                const dy = activeTargetY - r.laneY;
                const distToTarget = Math.hypot(dx, dy);

                let desiredVx = 0;
                let desiredVy = 0;

                if (distToTarget > 0.5) {
                    const approachFactor = Math.min(1, distToTarget / 42);
                    const moveSpeed = maxLateralSpeed * approachFactor;
                    desiredVx = (dx / distToTarget) * moveSpeed;
                    desiredVy = (dy / distToTarget) * moveSpeed;
                }

                // Aynı ilerleme düzlemindeki gemilerin birbirine çarpmadan geçmesi için yumuşak yanal ayrım (Separation)
                const applySeparation = (otherProg, otherX, otherY) => {
                    // Reserved Map2 aperture lanes already account for nearby traffic.
                    // Do not let steering separation drive a ship through a solid pier.
                    if(map2Pilot&&gatePlan&&gatePlan.entry<440)return;
                    if (Math.abs(otherProg - r.routeProgress) < 24) {
                        const sepX = r.laneX - otherX;
                        const sepY = r.laneY - otherY;
                        const sepDist = Math.hypot(sepX, sepY);
                        const minSep = 28;
                        if (sepDist > 0.01 && sepDist < minSep) {
                            const push = ((minSep - sepDist) / minSep) * 26;
                            desiredVx += (sepX / sepDist) * push;
                            desiredVy += (sepY / sepDist) * push;
                        }
                    }
                };

                if (!state.finished && !state.playerDNF) {
                    applySeparation(state.routeProgress, state.laneX, state.laneY);
                }
                for (let j = 0; j < racers.length; j++) {
                    if (j === rIdx || racers[j].finished || racers[j].dnf) continue;
                    applySeparation(racers[j].routeProgress, racers[j].laneX, racers[j].laneY);
                }
                // Enkaz geçidinin güvenli dikdörtgeninden asla zorla çıkma.
                if (!map2Pilot && gatePlan && gatePlan.gap < 380 && gatePlan.gap > -185) {
                    const clearanceX = Math.max(0,gateForPilot.clearX-r.radius-15);
                    const clearanceY = Math.max(0,gateForPilot.clearY-r.radius-15);
                    const nextX = r.laneX + desiredVx*dt;
                    const nextY = r.laneY + desiredVy*dt;
                    if(Math.abs(nextX-gateForPilot.laneX)>clearanceX) desiredVx=0;
                    if(Math.abs(nextY-gateForPilot.laneY)>clearanceY) desiredVy=0;
                }

                const prevVx = r.vx || 0;
                const prevVy = r.vy || 0;
                const steerFollow = 1-Math.pow(1-Math.min(1,3.2*dt),flightScale);
                r.vx = prevVx + (desiredVx - prevVx) * steerFollow;
                r.vy = prevVy + (desiredVy - prevVy) * steerFollow;

                r.laneX += r.vx * flightDt;
                r.laneY += r.vy * flightDt;

                // Rakipler de oyuncuyla aynı kalkan/sürtünme fiziğini kullanır.
                // AI hedefleri merkezde tercih etmeye devam eder ama kenara kaçabilir.
                applyBoundaryFriction(r, desiredSpeed, dt, false);
                if (r.dnf) {
                    positionRacerOnRoute(r);
                    return;
                }
                const nextRacerProgress = map4Advance(prevRacerProgress,r.currentSpeed,dt,r);
                r.aiStats.distance += Math.max(0,nextRacerProgress-prevRacerProgress);
                if(map2Pilot&&gateAhead){
                    const exit=gateAhead.distance+gateAhead.depth/2+35;
                    if(prevRacerProgress<exit&&nextRacerProgress>=exit){
                        r.aiStats.map2GateExits=(r.aiStats.map2GateExits||0)+1;
                    }
                }
                if(map2Pilot&&map2Segment(prevRacerProgress).kind==='FAST'&&r.isBoosting)
                    r.aiStats.map2FastBoostSeconds=(r.aiStats.map2FastBoostSeconds||0)+dt;

                // Rakip Bitiş Çizgisi Geçişi ve İnterpolasyonlu Bitiş Zamanı Hesabı
                if (nextRacerProgress >= RACE_ROUTE_NOMINAL_DISTANCE &&
                    state.activeMap===MAP_MODES.MAP4 &&
                    r.laneY < MAP4_PHASES.orbitAltitude) {
                    r.routeProgress=RACE_ROUTE_NOMINAL_DISTANCE-65;
                } else if (nextRacerProgress >= RACE_ROUTE_NOMINAL_DISTANCE) {
                    const progressDelta = nextRacerProgress - prevRacerProgress;
                    const fraction = progressDelta > 1e-6
                        ? THREE.MathUtils.clamp((RACE_ROUTE_NOMINAL_DISTANCE - prevRacerProgress) / progressDelta, 0, 1)
                        : 1;
                    r.finished = true;
                    r.finishTime = Math.max(0, prevRaceTime + fraction * dt);
                    r.routeProgress = RACE_ROUTE_NOMINAL_DISTANCE;
                    r.currentSpeed = 0;
                    r.isBoosting = false;
                    r.isBraking = false;
                    r.vx = 0;
                    r.vy = 0;
                } else {
                    r.routeProgress = nextRacerProgress;
                }

                // Rota çerçevesini al ve rakibin dünya konumunu hesapla: center + right * laneX + up * laneY
                const rFrame = getRaceFrameAtDistance(r.routeProgress);
                r.mesh.position.copy(rFrame.center)
                    .addScaledVector(rFrame.right, r.laneX)
                    .addScaledVector(rFrame.up, r.laneY);

                if (r.speedTrailGroup) {
                    r.speedTrailGroup.visible =
                        state.activeMap===MAP_MODES.MAP1 && !r.finished;
                    r.speedTrailGroup.scale.z = r.isBoosting ? 2.8 : Math.max(0.75, r.currentSpeed / RACE_SPEEDS.NORMAL);
                }

                // Geminin yönelimi: Rotanın tangent ileri yönü + vx/vy yanal sapması + bankAngle yana yatışı
                const lookTarget = r.mesh.position.clone()
                    .addScaledVector(rFrame.tangent, 60)
                    .addScaledVector(rFrame.right, r.vx * 0.35)
                    .addScaledVector(rFrame.up, r.vy * 0.35);
                r.mesh.up.copy(rFrame.up);
                r.mesh.lookAt(lookTarget);

                const desiredBank = -THREE.MathUtils.clamp(r.vx / maxLateralSpeed, -1, 1) * 0.42;
                r.bankAngle = (r.bankAngle || 0) + (desiredBank - (r.bankAngle || 0)) * Math.min(1, 6.0 * dt);
                r.mesh.rotateZ(r.bankAngle);
                if (state.activeMap === MAP_MODES.MAP4) updateHunterRivalFire(r,dt);

                // Rakipler de birbirine veya oyuncuya ateş edebilir (yalnızca combatEnabled açıkken)
                if (state.combatEnabled && !r.finished) {
                    r.fireTimer -= dt;
                    if (r.fireTimer <= 0 && Math.abs(zDiff) < 420) {
                        fireEnemyAttack(r.mesh.position, false);
                        r.fireTimer = 2.6 + Math.random() * 2.5;
                    }
                }
            });

            if (state.activeMap === MAP_MODES.MAP4) {
                updateHunterRivalShots(dt);
                updateHunterCompetitionHUD();
            }

            // Physical building collision is separate from Map 1's debris hazards.
            if(state.activeMap===MAP_MODES.MAP4){
                h4UpdateCanyonContacts(prevPlayerCourse,prevRacerCourse);
                updatePlanetaryBuildingContacts(prevPlayerCourse,prevRacerCourse);
            }
            // AI-13: bütün gemiler yeni dünya pozisyonlarındayken çarpışmaları çöz.
            resolveShipContacts(prevPlayerCourse,prevRacerCourse);
            if (!state.running) return; // Gemiler arası temas oyuncuyu DNF yaptıysa kareyi sonlandır.

            // Yüksek hızda asteroidler kareler arasında atlanmasın:
            // gemi ve asteroidin aynı karedeki göreli hareketi boyunca en yakın yaklaşımı bul.
            if(state.activeMap!==MAP_MODES.MAP4&&!map2Active()) asteroids.forEach(a=>{
                if(!a.active) return;
                const test=(id,ship,prev,radius,isPlayer)=>{
                    if(!prev||ship.finished||ship.dnf||(isPlayer&&state.playerDNF)){
                        a.touchingShips.delete(id);return;
                    }
                    // AI-34: göreli hareket aralığı çakışmıyorsa gerçek swept test gereksiz.
                    const aPrevProgress = a.prevCourse ? a.prevCourse.routeProgress : a.routeProgress;
                    const band = a.radius + radius + 10;
                    if (Math.max(prev.routeProgress, ship.routeProgress) < Math.min(aPrevProgress, a.routeProgress) - band ||
                        Math.min(prev.routeProgress, ship.routeProgress) > Math.max(aPrevProgress, a.routeProgress) + band) {
                        a.touchingShips.delete(id);
                        return;
                    }
                    const hit=movingCourseTouch(a,prev,ship,radius);
                    // Yeniden çarpma ancak araç kaya bölgesinden ayrılıp tekrar yaklaşırsa mümkün.
                    if(!hit){a.touchingShips.delete(id);return;}
                    if(a.touchingShips.has(id))return;
                    a.touchingShips.add(id);
                    if(a.hitTimes[id]!==undefined&&state.raceTime-a.hitTimes[id]<1.3)return;
                    a.hitTimes[id]=state.raceTime;
                    if(!registerCourseImpact(ship)) return;
                    if(isPlayer)triggerMap1ContactCue(
                        ship.powerShieldTimer>0?'SHIELD':'ASTEROID',a.laneX
                    );
                    if(ship.powerShieldTimer>0){
                        if(isPlayer)spawnFloatingText(a.mesh.position,'SHIELD BLOCK','#5bfffa');
                        return;
                    }
                    if(isPlayer){
                        if(state.barrelRollTimer>0){applyPlayerDamage(16);return;}
                        applyPlayerDamage(16);
                        if(!state.running) return;
                        if(!state.playerDNF)ship.currentSpeed*=0.45;
                    }else{
                        ship.currentSpeed*=0.45;
                        ship.shield=Math.max(0,ship.shield-16);
                        ship.aiStats && (ship.aiStats.obstacleHits++);
                        if(ship.shield<=0){ship.dnf=true;ship.currentSpeed=0;}
                    }
                    if (isPlayer) state.asteroidHits++;
                    if (a.mesh.visible) createExplosion(a.mesh.position,0xff5500,10,0.85);
                };
                if(!state.finished&&!state.playerDNF)test('PLAYER',state,prevPlayerCourse,10,true);
                if (!state.running) return;
                racers.forEach((r,i)=>test(r.name,r,prevRacerCourse[i],r.radius,false));
            });

            if (!state.running) return; // Asteroit nedeniyle DNF sonrası ek hasar/ödül yazılmasın.

            // AI-15: sabit engel ve item kutusu kontrolleri; her gemiye ayrı hak ve temas kaydı.
            if(state.activeMap!==MAP_MODES.MAP4 && !state.playerDNF && !state.finished){
                applyStaticObstacleContact('PLAYER',state,prevPlayerCourse,true);
                if(!state.running) return;
                if(!state.playerDNF)collectItemBoxesForShip('PLAYER',state,prevPlayerCourse,true);
            }
            if(state.activeMap!==MAP_MODES.MAP4) racers.forEach((r,idx)=>{
                if(!r.finished&&!r.dnf){
                    applyStaticObstacleContact(r.name,r,prevRacerCourse[idx],false);
                    collectItemBoxesForShip(r.name,r,prevRacerCourse[idx],false);
                }
            });

            if (!state.running) return; // Metal enkaz teması sonucu DNF sonrası istatistikleri değiştirme.
            if(!state.running)return;

            // Dairesel bonus toplayıcılar yok; yakın geçiş ve sektör süreleri korunur.
            if (!state.playerDNF) {
                if(state.activeMap!==MAP_MODES.MAP4&&!map2Active()) updatePlayerNearMisses(prevPlayerFrameProgress);
                updatePlayerCheckpoints(prevPlayerFrameProgress, prevRaceTime, dt);
            }

            // AI-33 tanı verileri yalnızca yarım saniyelik ölçüm anlarında güncellenir;
            // her render karesinde 500 civarı nesneyi gereksiz taramayız.
            // AI-22 yarış ölçümü; geliştirici konsolundan window.starbladeRaceTelemetry okunabilir.
            if (Math.floor(state.raceTime*2)!==state.lastTelemetryTick) {
                state.lastTelemetryTick=Math.floor(state.raceTime*2);
                window.starbladeCollisionTelemetry = {
                    raceTime: state.raceTime,
                    player: {asteroidHits:state.asteroidHits,barrierHits:state.barrierHits,
                        lastCourseImpactAt:state.lastCourseImpactAt},
                    activeAsteroids: asteroids.filter(a=>a.active).length,
                    intactStatic: staticObstacles.filter(o=>o.active).length
                };
                window.starbladePerformanceTelemetry = {
                    raceTime: state.raceTime,
                    visible: {...courseVisibility},
                    totals: {asteroids: asteroids.length, obstacles: staticObstacles.length, items: itemBoxes.length},
                    graphics: {
                        drawCalls: renderer.info.render.calls,
                        triangles: renderer.info.render.triangles,
                        geometries: renderer.info.memory.geometries,
                        textures: renderer.info.memory.textures
                    },
                    particles: particles.length, shards: obstacleShards.length,
                    impacts: laserImpacts.length, activeLasers: playerLasers.length
                };
                window.starbladeRaceTelemetry={raceTime:state.raceTime,
                    player:{progress:state.routeProgress, speed:displayRaceSpeed(state.currentSpeed),
                        energy:state.energy, shield:state.shield, draftEnergy:state.draftEnergyEarned||0},
                    rivals:racers.map(r=>({name:r.name,profile:r.profile,progress:r.routeProgress,
                        speed:displayRaceSpeed(r.currentSpeed),energy:r.energy,shield:r.shield,
                        draftEnergy:r.draftEnergyEarned||0,stats:{...r.aiStats},dnf:r.dnf,finished:r.finished}))};
            }

            // Gerçek Zamanlı Sıralama Hesabı (Bitirenler finishTime'a, yarışanlar routeProgress'e göre)
            const liveStandings = state.activeMap === MAP_MODES.MAP4 ? computeHunterRaceStandings() : computeLiveRaceStandings();
            const playerStandingIdx = liveStandings.findIndex(e => e.isPlayer);
            state.rank = playerStandingIdx >= 0 ? (playerStandingIdx + 1) : 1;

            // H4 is governed by the full 120 real seconds, not Map1's 18s waiting cap.
            if(state.activeMap === MAP_MODES.MAP4){
                if(finalizeHunterDeadline()) return;
                if((state.finished || state.playerDNF) &&
                    racers.every(r=>r.finished || r.dnf)){
                    endGame(true);
                    return;
                }
            }
            // Oyuncu Bitişi Geçtikten Sonra Kalan Rakiplerin Bitişini Bekleme Akışı
            if (state.finished && state.running && state.activeMap !== MAP_MODES.MAP4) {
                const unfinishedRacers = racers.filter(r => !r.finished && !r.dnf);
                if (unfinishedRacers.length === 0) {
                    endGame(true);
                    return;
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
                    return;
                }
            }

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

            // 9. Gelen Düşman Mermileri ve Burgulu Füze Spiral Hareketi
            let incomingDanger = false;
            for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
                const ep = enemyProjectiles[i];
                ep.life -= dt;

                if (ep.isMissile) {
                    const toPlayer = state.pos.clone().sub(ep.basePos).normalize();
                    ep.dir.lerp(toPlayer, 2.2 * dt).normalize();
                    ep.basePos.addScaledVector(ep.dir, ep.speed * dt);
                    ep.spiralPhase += dt * 11;

                    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(ep.mesh.quaternion);
                    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(ep.mesh.quaternion);
                    ep.mesh.position.copy(ep.basePos)
                        .addScaledVector(right, Math.cos(ep.spiralPhase) * 4.2)
                        .addScaledVector(up, Math.sin(ep.spiralPhase) * 4.2);
                    ep.mesh.lookAt(state.pos);
                } else {
                    ep.mesh.position.addScaledVector(ep.dir, ep.speed * dt);
                }

                const distToPlayer = ep.mesh.position.distanceTo(state.pos);
                if (distToPlayer < 260) {
                    incomingDanger = true;
                }

                if (!state.finished && !state.playerDNF && distToPlayer < 14) {
                    applyPlayerDamage(ep.isMissile ? 14 : 8);
                    createExplosion(ep.mesh.position, 0xff2244, 12, 0.8);
                    scene.remove(ep.mesh);
                    enemyProjectiles.splice(i, 1);
                    continue;
                }

                if (ep.life <= 0) {
                    scene.remove(ep.mesh);
                    enemyProjectiles.splice(i, 1);
                }
            }

            // 10. Patlama Parçacıkları Güncellemesi
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.life -= dt;
                if(p.vq03Smoke){
                    p.mesh.position.addScaledVector(p.vel,dt);
                    const t=THREE.MathUtils.clamp(1-p.life/p.maxLife,0,1);
                    const d=p.baseSize*(1+t*2.1);
                    p.mesh.scale.set(d,d,1);
                }else if(p.vq03Shock){
                    const t=THREE.MathUtils.clamp(1-p.life/p.maxLife,0,1);
                    p.mesh.scale.setScalar(1+t*3.8);
                }else if (p.grow > 0) {
                    p.mesh.scale.addScalar(p.grow * dt);
                } else {
                    p.mesh.position.addScaledVector(p.vel, dt);
                }
                p.mesh.material.opacity = Math.max(0, p.life / p.maxLife)*
                    (p.vq03Smoke?.58:1);
                if (p.life <= 0) {
                    disposeExplosionParticle(p);
                    particles.splice(i, 1);
                }
            }

            // 11. Kombo ve Hit-Marker Zamanlayıcıları
            if (state.comboTimer > 0) {
                state.comboTimer -= dt;
                if (state.comboTimer <= 0) state.combo = 1.0;
            }
            if (state.hitMarkerTimer > 0) {
                state.hitMarkerTimer -= dt;
            }
            if(state.laserFeedbackTimer>0)state.laserFeedbackTimer=Math.max(0,state.laserFeedbackTimer-dt);
            updateObstacleShards(dt);
            updateLaserImpacts(dt);
            h4Gfx08Update(dt);

            render2DTacticalReticle(dt);
            updateHUD(incomingDanger);
        }

