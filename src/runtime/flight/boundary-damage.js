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

