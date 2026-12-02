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

        }

