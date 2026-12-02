        function integrateRivalFlight(r, rIdx, dt, flightScale, flightDt, prevRaceTime, maxLateralSpeed, gateAhead, map2Pilot, gatePlan, desiredSpeed, prevRacerProgress, activeTargetX, activeTargetY) {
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
                const clearanceX = Math.max(0,gateAhead.clearX-r.radius-15);
                const clearanceY = Math.max(0,gateAhead.clearY-r.radius-15);
                const nextX = r.laneX + desiredVx*dt;
                const nextY = r.laneY + desiredVy*dt;
                if(Math.abs(nextX-gateAhead.laneX)>clearanceX) desiredVx=0;
                if(Math.abs(nextY-gateAhead.laneY)>clearanceY) desiredVy=0;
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
                return false;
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
                r.finished = true;
                r.finishTime = interpolatedRaceFinishTime(prevRacerProgress,nextRacerProgress,RACE_ROUTE_NOMINAL_DISTANCE,prevRaceTime,dt);
                r.routeProgress = RACE_ROUTE_NOMINAL_DISTANCE;
                r.currentSpeed = 0;
                r.isBoosting = false;
                r.isBraking = false;
                r.vx = 0;
                r.vy = 0;
            } else {
                r.routeProgress = nextRacerProgress;
            }

            return true;
        }

