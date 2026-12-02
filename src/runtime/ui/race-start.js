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

            state.running = true;
            state.score = 0;
            state.kills = 0;
            state.hunterKills = 0;
            state.hunterScore = 0;
            state.hunterPocketKills={CENTER:0,WRECK:0,DEFENSE:0};
            state.map4Phase=1;
            state.map4ArenaStarted=false;
            state.map4ArenaElapsed=0;
            state.map4ClimbWarningTime=0;
            state.hunterShots = 0;
            state.hunterHits = 0;
            state.lastHunterHudTick = -1;
            window.starbladeHunterTelemetry = null;
            window.starbladeHunterFinal = null;
            document.getElementById('hunter-competition-hud').classList.add('hidden');
            state.stage = 1;
            state.shield = 100;
            state.energy = 100;
            h4PowerReset();
            window.starbladePowerTelemetry=null;
            state.combo = 1.0;
            state.bossActive = false;
            state.routeProgress = 0;
            state.laneX = 0;
            state.laneY = 0;
            state.raceTime = 0;
            state.finished = false;
            state.finishTime = null;
            state.playerDNF = false;
            state.postFinishWaitTimer = 0;
            state.currentSpeed = state.baseSpeed;
            state.isFiring = false;
            state.fireCooldown = 0;
            state.obstaclesDestroyed = 0;
            state.laserHits = 0;
            state.laserFeedback = '';
            state.laserFeedbackTimer = 0;
            state.obstacleLaserShots = 0;
            state.obstacleLaserLockCount = 0;
            state.laserSalvageEnergy = 0;
            state.laserEnergySpent = 0;
            state.boostEnergySpent = 0;
            state.itemEnergyGained = 0;
            state.itemEnergyWasted = 0;
            state.itemCounts = {HYPER_TURBO:0, SHIELD:0, ENERGY:0};
            state.laserBlockedNoEnergy = 0;
            state.lowEnergyAlertCooldown = 0;
            state.lockedTarget = null;
            state.lastLockedTarget = null;
            state.barrelRollTimer = 0;
            state.barrelRollCooldown = 0;
            state.rank = 1;
            state.wallCooldown = 0;
            state.wallFlash = 0;
            state.boundaryLevel = 0;
            state.boundaryFactor = 1;
            state.boundaryDamageRate = 0;
            state.boundarySide = 'NONE';
            state.boundaryDamageTotal = 0;
            state.draftStrength = 0;
            state.draftEnergyEarned = 0;
            state.lastTelemetryTick = -1;
            window.starbladeRaceTelemetry = null;
            window.starbladeCollisionTelemetry = null;
            window.starbladeWeaponTelemetry = null;
            const boundaryFx = document.getElementById('boundary-scrape-overlay');
            if (boundaryFx) boundaryFx.style.opacity = '0';
            state.asteroidHits = 0;
            state.lastCourseImpactAt = -Infinity;
            state.shipContacts = 0;
            state.wallContacts = 0;
            state.itemTurboTimer = 0;
            state.powerShieldTimer = 0;
            state.powerUpsCollected = 0;
            state.barrierHits = 0;
            state.lastPowerUp = '';
            state.lastPowerUpTimer = 0;
            state.obstacleLaserTimer = 0;
            state.laserPickups = 0;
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
            state.nearMisses = 0;
            state.checkpointTimes = [];
            state.currentSector = 1;
            state.pos.set(0, 0, 0);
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


