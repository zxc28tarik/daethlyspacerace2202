        function chooseBalancedRaceItem(ship, roll = Math.random()) {
            // Oyuncu ve AI aynı algoritmaya tabidir; gizli hız/enerji avantajı yok.
            // Standart durumda eski 45/27/28 oranlarına döner.
            const energy = THREE.MathUtils.clamp(ship.energy || 0, 0, 100);
            const turboWeight = (ship.itemTurboTimer || 0) > 0.35 ? 10 : 45;
            const shieldWeight = (ship.powerShieldTimer || 0) > 1.0 ? 7 :
                (Number.isFinite(ship.shield) && ship.shield < 45 ? 48 : 27);
            const energyWeight = energy >= RACE_ITEM_BALANCE.fullEnergy ? 3 :
                energy < RACE_ITEM_BALANCE.lowEnergy ? 80 :
                energy < RACE_ITEM_BALANCE.mediumEnergy ? 55 : 28;
            const total = turboWeight + shieldWeight + energyWeight;
            const pick = THREE.MathUtils.clamp(Number.isFinite(roll) ? roll : 0.5, 0, 0.999999) * total;
            return pick < turboWeight ? 'HYPER_TURBO' :
                pick < turboWeight + shieldWeight ? 'SHIELD' : 'ENERGY';
        }
        function grantRandomItem(box, ship, isPlayer) {
            const item=chooseBalancedRaceItem(ship);
            let energyGained = 0;
            if(item==='HYPER_TURBO') ship.itemTurboTimer=Math.max(ship.itemTurboTimer||0,RACE_ITEM_BALANCE.hyperSeconds);
            if(item==='SHIELD') ship.powerShieldTimer=Math.max(ship.powerShieldTimer||0,RACE_ITEM_BALANCE.shieldSeconds);
            if(item==='ENERGY') {
                const before=ship.energy;
                ship.energy=Math.min(100,ship.energy+RACE_ITEM_BALANCE.energyAmount);
                energyGained=Math.max(0,ship.energy-before);
            }
            if(isPlayer) {
                // Kullanıcının kararı korunur: HER mor kutu lazeri 12 sn için açar.
                // Her kutu oyuncu/bot başına tek defa toplanabilir (claimed koruması).
                state.obstacleLaserTimer=map2Active()?0:OBSTACLE_LASER_PICKUP_SECONDS;
                if(!map2Active())state.laserPickups++;
                state.powerUpsCollected++;
                state.itemCounts[item]=(state.itemCounts[item]||0)+1;
                if(item==='ENERGY') {
                    state.itemEnergyGained+=energyGained;
                    state.itemEnergyWasted+=RACE_ITEM_BALANCE.energyAmount-energyGained;
                }
                state.lastPowerUp=item;
                state.lastPowerUpTimer=2.4;
                state.score+=350;
                const name=item==='HYPER_TURBO'?'HYPER TURBO 1.25s':item==='SHIELD'?'ENERGY SHIELD 5s':`ENERGY +${Math.round(energyGained)}`;
                spawnFloatingText(box.mesh.position,map2Active()?`${name} / +350`:`${name} / LASER ${OBSTACLE_LASER_PICKUP_SECONDS}s / +350`,'#ffb8ff');
            }
            return item;
        }
        function collectItemBoxesForShip(shipId, ship, previousState, isPlayer) {
            if(ship.dnf || (isPlayer && (state.playerDNF || state.finished && previousState.routeProgress>=RACE_ROUTE_NOMINAL_DISTANCE)))return;
            for(const b of activeCourseItems()){
                if(b.claimed.has(shipId))continue;
                if(previousState.routeProgress > b.routeProgress + b.radius || ship.routeProgress < b.routeProgress - b.radius)continue;
                if(courseSegmentTouch(b,previousState,ship,isPlayer?10:(ship.radius||12.5))){
                    b.claimed.add(shipId);grantRandomItem(b,ship,isPlayer);
                }else if(ship.routeProgress>b.routeProgress+b.radius){
                    b.claimed.add(shipId); // İkinci kez geri dönüp kutu alınamaz.
                }
            }
        }
        function applyStaticObstacleContact(shipId,ship,previousState,isPlayer) {
            if(ship.finished||ship.dnf||(isPlayer&&state.playerDNF))return;
            const shipRadius=isPlayer?10:(ship.radius||12.5);
            const indexed=map2Active();
            const obstacles=indexed?map2ContactCandidates(previousState,ship,shipRadius,shipId):activeCourseObstacles();
            const previousContacts=indexed?new Set():null;
            if(indexed)map2ContactPrevious.set(shipId,previousContacts);
            for(const o of obstacles){
                if(!o.active){if(previousContacts&&o.touchingShips.has(shipId))previousContacts.add(o);continue;}
                // AI-34: önce ucuz rota aralığı; sweep hesaplaması yalnızca adaylarda.
                const pad = o.type === 'WRECK_BOX' ? o.halfDepth + shipRadius + 8 : o.radius + shipRadius + 8;
                if (Math.max(previousState.routeProgress, ship.routeProgress) < o.routeProgress - pad ||
                    Math.min(previousState.routeProgress, ship.routeProgress) > o.routeProgress + pad) {
                    o.touchingShips.delete(shipId);
                    continue;
                }
                const touching=courseSegmentTouch(o,previousState,ship,shipRadius);
                if(!touching){o.touchingShips.delete(shipId);continue;}
                if(previousContacts)previousContacts.add(o);
                if(o.touchingShips.has(shipId))continue;
                o.touchingShips.add(shipId);
                const last=o.hitTimes[shipId];
                if(last!==undefined&&state.raceTime-last<1.2)continue;
                o.hitTimes[shipId]=state.raceTime;
                if(!registerCourseImpact(ship)) continue;
                if(isPlayer)triggerMap1ContactCue(
                    ship.powerShieldTimer>0?'SHIELD':'BARRIER',o.laneX
                );
                if(ship.powerShieldTimer>0){if(isPlayer)spawnFloatingText(o.mesh.position,'SHIELD DEFLECTED','#5bfffa');continue;}
                if(isPlayer){
                    applyPlayerDamage(13);
                    if(!state.running) return;
                    if(!state.playerDNF){ship.currentSpeed*=0.55;state.shake=Math.max(state.shake,0.85);}
                    state.barrierHits++;
                }else{
                    ship.currentSpeed*=0.55;
                    ship.shield=Math.max(0,ship.shield-13);
                    ship.aiStats && (ship.aiStats.wreckHits++);
                    if(ship.shield<=0){ship.dnf=true;ship.currentSpeed=0;}
                }
                if (o.mesh.visible) createExplosion(o.mesh.position,0xff9344,10,0.8);
            }
        }

        // Harita 1 — görünür fakat uçuşu engellemeyen neon koridor sınırları.
        // Gerçek sınır yarıçapı ile birebir eşleşir (tubeRadius = 360).
        const corridorGuideGroup = new THREE.Group();
        scene.add(corridorGuideGroup);
        // Top-level immutable palette: shared with browser visual QA,
        // while the original geometry/shader creation remains unchanged.
        const MAP1_C21N_MINOR_RING_GRADE=Object.freeze({
            tint:0x557fc4,opacity:.26,near:600,far:3000,floor:.08,
            pulseBase:.24,pulseAmplitude:.08
        });
