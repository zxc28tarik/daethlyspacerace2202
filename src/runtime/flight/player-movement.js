        function tickFlightPlayerMovement(dt, flightDt, prevRaceTime, normMouseX, normMouseY) {
            // 1. Hız, Boost ve Oyuncu Hareketi (Bitirmiş veya DNF olmuş oyuncu hareket etmez ve kontrol almaz)
            let moveX = 0;
            let moveY = 0;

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
                if (state.playerDNF && state.activeMap !== MAP_MODES.MAP4) return null;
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
            return moveX;
        }

