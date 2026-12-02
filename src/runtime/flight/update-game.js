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

            const normMouseX = (state.mouseX / W) * 2 - 1;
            const normMouseY = (state.mouseY / H) * 2 - 1;
            const moveX = tickFlightPlayerMovement(dt, flightDt, prevRaceTime, normMouseX, normMouseY);
            if (moveX === null) return;
            tickFlightPlayerPose(dt, moveX, normMouseX, normMouseY);
            tickFlightEnvironment(dt);
            tickFlightPlayerProjectiles(dt);
            tickFlightRivals(dt, flightScale, flightDt, prevRaceTime);
            if (!tickFlightCourseContacts(prevPlayerCourse, prevRacerCourse)) return;
            tickFlightRaceTelemetry(prevPlayerFrameProgress, prevRaceTime, dt);
            if (!tickFlightRaceCompletion(dt)) return;
            tickFlightEnemies(dt);
            const incomingDanger = tickFlightEnemyProjectiles(dt);
            tickFlightEffects(dt);

            render2DTacticalReticle(dt);
            updateHUD(incomingDanger);
        }

