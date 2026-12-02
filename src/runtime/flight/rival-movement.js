        function tickFlightRivals(dt, flightScale, flightDt, prevRaceTime) {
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

                let {lookAheadDist, safetyMargin, overtakeDetectDist, competitorClearance, boostStartEnergy, boostStopEnergy, maxLateralSpeed} = getRivalFlightProfile(r);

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

                const minTimeToImpact = updateRivalHazardAvoidance(r, raceHazards, lookAheadDist, safetyMargin, maxSafeRadius, gateAhead);
                const blockingCompetitor = updateRivalOvertake(r, rIdx, dt, raceHazards, safetyMargin, overtakeDetectDist, competitorClearance, maxSafeRadius, gateAhead);
                const desiredSpeed = updateRivalSpeedPolicy(r, dt, flightDt, boostStartEnergy, boostStopEnergy, map2Pilot, gatePlan, map2BuildingPlan, minTimeToImpact, blockingCompetitor);
                const prevRacerProgress = r.routeProgress;
                const {activeTargetX, activeTargetY} = selectRivalFlightTarget(r, rIdx, dt, map2Pilot, gatePlan, map2BuildingPlan);
                if (!integrateRivalFlight(r, rIdx, dt, flightScale, flightDt, prevRaceTime, maxLateralSpeed, gateAhead, map2Pilot, gatePlan, desiredSpeed, prevRacerProgress, activeTargetX, activeTargetY)) return;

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

        }

