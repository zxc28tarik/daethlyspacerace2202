        function tickFlightRaceTelemetry(prevPlayerFrameProgress, prevRaceTime, dt) {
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

        }

