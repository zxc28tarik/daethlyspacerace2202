        function resetRaceOpeningState() {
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
        }

        function resetRaceCoreState() {
            state.stage = 1;
            state.shield = 100;
            state.energy = 100;
            h4PowerReset();
        }

        function resetRaceFlightState() {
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
        }

        function resetRaceCourseState() {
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
        }

        function resetRaceCheckpointState() {
            state.nearMisses = 0;
            state.checkpointTimes = [];
            state.currentSector = 1;
            state.pos.set(0, 0, 0);
        }

