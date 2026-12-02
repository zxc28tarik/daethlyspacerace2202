        function updateRivalSpeedPolicy(r, dt, flightDt, boostStartEnergy, boostStopEnergy, map2Pilot, gatePlan, map2BuildingPlan, minTimeToImpact, blockingCompetitor) {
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
                r.energy = Math.min(100, r.energy + dt * RACE_ENGINE_ENERGY.brakeRegen);
            } else if (r.itemTurboTimer > 0) {
                desiredSpeed = RACE_SPEEDS.HYPER;
                r.energy = Math.min(100, r.energy + dt * RACE_ENGINE_ENERGY.normalRegen);
            } else if (r.isBoosting && r.energy > 4) {
                desiredSpeed = RACE_SPEEDS.BOOST;
                r.energy = Math.max(0, r.energy - dt * RACE_ENGINE_ENERGY.boostDrain);
            } else {
                r.isBoosting = false;
                r.energy = Math.min(100, r.energy + dt * RACE_ENGINE_ENERGY.normalRegen);
            }
            // Oyuncuyla aynı hız takip katsayısı (5 * dt)
            // Oyuncuyla aynı tek geçişli hız takibi aşağıdaki sınır fiziğinde uygulanır.

            if (gatePlan && gatePlan.shouldBrake) {
                // Fren yalnızca kalan yol ve yanal erişim yetersizse açılır.
                desiredSpeed=Math.min(desiredSpeed,RACE_SPEEDS.NORMAL*0.82);
            }
            if(map2Pilot)desiredSpeed=Math.min(desiredSpeed,r.map2SpeedLimit);
            // Aynı slipstream enerji hesabı AI sürücüleri için de geçerli.
            applySlipstreamEnergy(r,dt,false);
            r.aiStats.boostSeconds += (r.isBoosting && r.energy>4 ? dt : 0);
            r.aiStats.brakeSeconds += (r.isBraking || (gatePlan && gatePlan.shouldBrake) ? dt : 0);
            return desiredSpeed;
        }

        function selectRivalFlightTarget(r, rIdx, dt, map2Pilot, gatePlan, map2BuildingPlan) {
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

            return {activeTargetX, activeTargetY};
        }

