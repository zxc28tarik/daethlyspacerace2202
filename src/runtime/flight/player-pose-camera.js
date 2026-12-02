        function tickFlightPlayerPose(dt, moveX, normMouseX, normMouseY) {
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

        }

