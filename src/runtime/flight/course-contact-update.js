        function tickFlightCourseContacts(prevPlayerCourse, prevRacerCourse) {
            // Physical building collision is separate from Map 1's debris hazards.
            if(state.activeMap===MAP_MODES.MAP4){
                h4UpdateCanyonContacts(prevPlayerCourse,prevRacerCourse);
                updatePlanetaryBuildingContacts(prevPlayerCourse,prevRacerCourse);
            }
            // AI-13: bütün gemiler yeni dünya pozisyonlarındayken çarpışmaları çöz.
            resolveShipContacts(prevPlayerCourse,prevRacerCourse);
            if (!state.running) return false; // Gemiler arası temas oyuncuyu DNF yaptıysa kareyi sonlandır.

            // Yüksek hızda asteroidler kareler arasında atlanmasın:
            // gemi ve asteroidin aynı karedeki göreli hareketi boyunca en yakın yaklaşımı bul.
            if(state.activeMap!==MAP_MODES.MAP4&&!map2Active()) asteroids.forEach(a=>{
                if(!a.active) return;
                const test=(id,ship,prev,radius,isPlayer)=>{
                    if(!prev||ship.finished||ship.dnf||(isPlayer&&state.playerDNF)){
                        a.touchingShips.delete(id);return;
                    }
                    // AI-34: göreli hareket aralığı çakışmıyorsa gerçek swept test gereksiz.
                    const aPrevProgress = a.prevCourse ? a.prevCourse.routeProgress : a.routeProgress;
                    const band = a.radius + radius + 10;
                    if (Math.max(prev.routeProgress, ship.routeProgress) < Math.min(aPrevProgress, a.routeProgress) - band ||
                        Math.min(prev.routeProgress, ship.routeProgress) > Math.max(aPrevProgress, a.routeProgress) + band) {
                        a.touchingShips.delete(id);
                        return;
                    }
                    const hit=movingCourseTouch(a,prev,ship,radius);
                    // Yeniden çarpma ancak araç kaya bölgesinden ayrılıp tekrar yaklaşırsa mümkün.
                    if(!hit){a.touchingShips.delete(id);return;}
                    if(a.touchingShips.has(id))return;
                    a.touchingShips.add(id);
                    if(a.hitTimes[id]!==undefined&&state.raceTime-a.hitTimes[id]<1.3)return;
                    a.hitTimes[id]=state.raceTime;
                    if(!registerCourseImpact(ship)) return;
                    if(isPlayer)triggerMap1ContactCue(
                        ship.powerShieldTimer>0?'SHIELD':'ASTEROID',a.laneX
                    );
                    if(ship.powerShieldTimer>0){
                        if(isPlayer)spawnFloatingText(a.mesh.position,'SHIELD BLOCK','#5bfffa');
                        return;
                    }
                    if(isPlayer){
                        if(state.barrelRollTimer>0){applyPlayerDamage(16);return;}
                        applyPlayerDamage(16);
                        if(!state.running) return;
                        if(!state.playerDNF)ship.currentSpeed*=0.45;
                    }else{
                        ship.currentSpeed*=0.45;
                        ship.shield=Math.max(0,ship.shield-16);
                        ship.aiStats && (ship.aiStats.obstacleHits++);
                        if(ship.shield<=0){ship.dnf=true;ship.currentSpeed=0;}
                    }
                    if (isPlayer) state.asteroidHits++;
                    if (a.mesh.visible) createExplosion(a.mesh.position,0xff5500,10,0.85);
                };
                if(!state.finished&&!state.playerDNF)test('PLAYER',state,prevPlayerCourse,10,true);
                if (!state.running) return;
                racers.forEach((r,i)=>test(r.name,r,prevRacerCourse[i],r.radius,false));
            });

            if (!state.running) return false; // Asteroit nedeniyle DNF sonrası ek hasar/ödül yazılmasın.

            // AI-15: sabit engel ve item kutusu kontrolleri; her gemiye ayrı hak ve temas kaydı.
            if(state.activeMap!==MAP_MODES.MAP4 && !state.playerDNF && !state.finished){
                applyStaticObstacleContact('PLAYER',state,prevPlayerCourse,true);
                if(!state.running) return false;
                if(!state.playerDNF)collectItemBoxesForShip('PLAYER',state,prevPlayerCourse,true);
            }
            if(state.activeMap!==MAP_MODES.MAP4) racers.forEach((r,idx)=>{
                if(!r.finished&&!r.dnf){
                    applyStaticObstacleContact(r.name,r,prevRacerCourse[idx],false);
                    collectItemBoxesForShip(r.name,r,prevRacerCourse[idx],false);
                }
            });

            if (!state.running) return false; // Metal enkaz teması sonucu DNF sonrası istatistikleri değiştirme.

            return true;
        }

