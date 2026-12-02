        function updateRivalHazardAvoidance(r, raceHazards, lookAheadDist, safetyMargin, maxSafeRadius, gateAhead) {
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

            return minTimeToImpact;
        }

        function updateRivalOvertake(r, rIdx, dt, raceHazards, safetyMargin, overtakeDetectDist, competitorClearance, maxSafeRadius, gateAhead) {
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

            return blockingCompetitor;
        }

