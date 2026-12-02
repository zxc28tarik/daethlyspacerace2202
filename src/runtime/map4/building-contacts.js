        function updatePlanetaryBuildingContacts(previousPlayer,previousRivals) {
            if(state.activeMap!==MAP_MODES.MAP4 || (state.map4Phase!==2 && state.map4Phase!==3))return;
            const check=(ship,previous,isPlayer)=>{
                if(!previous || ship.finished || ship.dnf ||
                    (isPlayer && state.playerDNF))return;
                if((ship.map4ImpactCooldown||0)>state.raceTime)return;
                const current={routeProgress:ship.routeProgress,laneX:ship.laneX,laneY:ship.laneY};
                const lower=Math.min(previous.routeProgress,ship.routeProgress)-25;
                const upper=Math.max(previous.routeProgress,ship.routeProgress)+25;
                const activeColliders=state.map4Phase===2 ?
                    h4CityArenaColliders : planetaryBuildingColliders.concat(h4IndustrialColliders);
                for(const c of activeColliders){
                    if(c.progress+c.halfDepth<lower || c.progress-c.halfDepth>upper)continue;
                    if(!h4SegmentBoxHit(previous,current,c,isPlayer?12:(ship.radius||13)))continue;
                    ship.map4ImpactCooldown=state.raceTime+0.9;
                    if(isPlayer) {
                        applyPlayerDamage(12);
                        if(!state.playerDNF){
                            ship.currentSpeed*=0.68;
                            spawnFloatingText(state.pos,'YAPI ÇARPIŞMASI -12 KALKAN','#ffae80');
                        }
                    }else{
                        ship.shield=Math.max(0,ship.shield-12);
                        ship.currentSpeed*=0.68;
                        if(ship.shield<=0){ship.dnf=true;ship.currentSpeed=0;}
                    }
                    break;
                }
            };
            if(!state.finished&&!state.playerDNF)
                check(state,previousPlayer,true);
            racers.forEach((r,i)=>check(r,previousRivals[i],false));
        }

        // W02: large, repeatable silhouettes and mid-range scenery. Visual only.
        // Fixed arrays, shared materials and geometries; Map4 scenery is never an
        // invisible hitbox. Physical canyon hazards are a separate W03 deliverable.

