        function startGame() {
            // H4-05: only launch modes explicitly released in MAP_AVAILABLE.
            if (MAP_AVAILABLE[state.activeMap] !== true) return;
            map2PatrolReset();
            uiResetRacePodium();
            cancelCenterAnnouncement();
            state.paused = false;
            state.hudWarningTick = -1;
            state.hudWarning = null;
            document.getElementById('flight-help-screen').classList.add('hidden');
            document.getElementById('race-warning').classList.add('hidden');
            document.getElementById('leader-gap-text').textContent = 'LİDER FARKI: —';
            document.getElementById('active-bonus-status').textContent = 'BONUS: YOK';
            document.getElementById('energy-text').textContent = '100 / 100';
            window.starbladeHUDTelemetry = null;
            Object.keys(keys).forEach(k => { keys[k] = false; });
            sound.init();

            clearHunterTargets();
            enemies.forEach(e => scene.remove(e.mesh));
            enemies.length = 0;
            racers.forEach(disposeRacerMesh);
            racers.length = 0;
            playerLasers.forEach(l => scene.remove(l.mesh));
            playerLasers.length = 0;
            enemyProjectiles.forEach(ep => scene.remove(ep.mesh));
            enemyProjectiles.length = 0;
            particles.forEach(disposeExplosionParticle);
            particles.length = 0;
            h4ResetGfx04D();
            h4ResetGfx05c();
            h4Gfx08Reset();
            clearObstacleShards();
            clearLaserImpacts();
            map1ContactCue.kind='';
            map1ContactCue.side=0;
            map1ContactCue.at=-100;
            map1ContactCue.duration=0;
            map1ContactCue.lastNearAt=-100;
            for(const kind of Object.keys(map1ContactCue.count))
                map1ContactCue.count[kind]=0;
            floatingTexts.length = 0;
            shipContactTimes.clear();
            if (state.boss) {
                scene.remove(state.boss.mesh);
                state.boss = null;
            }

            resetRaceOpeningState();
            window.starbladeHunterTelemetry = null;
            window.starbladeHunterFinal = null;
            document.getElementById('hunter-competition-hud').classList.add('hidden');
            resetRaceCoreState();
            window.starbladePowerTelemetry=null;
            resetRaceFlightState();
            window.starbladeRaceTelemetry = null;
            window.starbladeCollisionTelemetry = null;
            window.starbladeWeaponTelemetry = null;
            const boundaryFx = document.getElementById('boundary-scrape-overlay');
            if (boundaryFx) boundaryFx.style.opacity = '0';
            resetRaceCourseState();
            const laserTargetStatus=document.getElementById('laser-target-status');
            if(laserTargetStatus)laserTargetStatus.textContent=state.activeMap===MAP_MODES.MAP4?'AVCI HEDEFİ ARA':'HEDEF: LAZER KİLİTLİ';
            const laserStatus = document.getElementById('laser-status');
            if (laserStatus) {
                laserStatus.textContent=state.activeMap===MAP_MODES.MAP4 ?
                    'AVCI LAZERİ HAZIR · F / SOL TIK · -5 SİLAH GÜCÜ' : 'LAZER KİLİTLİ — MOR KUTU TOPLA';
                laserStatus.className=state.activeMap===MAP_MODES.MAP4 ?
                    "block text-[11px] text-emerald-300 font-['Share_Tech_Mono'] font-bold" :
                    "block text-[11px] text-rose-300 font-['Share_Tech_Mono'] font-bold";
            }
            // H4 result headers must not bleed into the approved Map1 scoreboard.
            document.getElementById('race-standings-head').innerHTML=
                '<div class="col-span-2">POS</div><div class="col-span-4">PILOT</div>'+
                '<div class="col-span-3">PROFILE</div><div class="col-span-3 text-right">TIME / GAP</div>';
            resetItemAndBarrierCourse();
            resetRaceCheckpointState();
            camera.position.set(0, 0, 0);
            camera.fov = 68;
            camera.updateProjectionMatrix();
            h4Gfx09CameraInfo.occluded=false;
            h4Gfx09CameraInfo.photoMode=false;
            document.body.classList.remove('gfx09-photo-mode');
            state.yaw = 0;
            state.pitch = 0;
            state.roll = 0;
            document.getElementById('distance-text').textContent = RACE_ROUTE_NOMINAL_DISTANCE+'m';
            document.getElementById('obstacle-kills').textContent = '0';
            document.getElementById('race-time-text').textContent = '00:00.00';
            document.getElementById('race-mode-heading').textContent =
                state.activeMap===MAP_MODES.MAP4?'PLANET MISSION':map2Active()?'KEEP IT LOW':'CORRIDOR RACE';

            const centerBox = document.getElementById('center-msg');
            centerBox.style.opacity = '0';

            document.getElementById('boss-hud').classList.add('hidden');
            document.getElementById('start-screen').classList.add('hidden');
            document.getElementById('gameover-screen').classList.add('hidden');

            resetAsteroidField();
            updateCourseVisibility(state.routeProgress);
            spawnRacerFleet();
            applyPlanetaryEnvironment();
            // User chose camera #1 by default; boost eases toward #2.
            state.cameraMode='CHASE';
            h4Ship19CameraOffset.set(
                state.activeMap===MAP_MODES.MAP4?-1.65:-1.45,
                state.activeMap===MAP_MODES.MAP4?5.5:5.1,
                state.activeMap===MAP_MODES.MAP4?18.5:18.2);
            turretGroup.visible=false;
            geoSwordMesh.visible=true;
            h4Ship19Select();
            document.getElementById('cam-mode-text').textContent=
                state.activeMap===MAP_MODES.MAP4?
                'B-04 3RD PERSON':'SB-07 3RD PERSON';
            if (state.activeMap === MAP_MODES.MAP4) initializeHunterTargets();
            if (state.combatEnabled) {
                spawnEnemyWave(7);
            }
            showCenterAnnouncement(state.activeMap===MAP_MODES.MAP4 ?
                "GEZEGEN GÖREVİ · 4–5 DAKİKA" : "CORRIDOR RACE ENGAGED",
                state.activeMap===MAP_MODES.MAP4 ? "BÖLÜM 1 · KAYALIK VADİLER" : "STAGE 1: NEBULA FRONT");
            uiFirstFlightBegin();
        }


