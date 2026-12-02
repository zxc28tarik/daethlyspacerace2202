        // CITY06: collision-aware hunter steering in phase 2 only.
        // Try a short lateral dodge, then a rooftop climb. The swept test
        // prevents passing through a facade between successive frames.
        function h4City06HunterAvoid(previous,proposed,hunter){
            if(!h4CityArenaColliders.length)return proposed;
            const blocked=point=>h4CityArenaColliders.some(box=>
                h4SegmentBoxHit(previous,point,box,hunter.radius+9));
            if(!blocked(proposed))return proposed;
            const sideSign=previous.laneX<0?-1:1;
            const sideSteps=[-180,180,-360,360];
            for(const offset of sideSteps){
                const point={...proposed,
                    laneX:THREE.MathUtils.clamp(previous.laneX+
                        offset*sideSign,-1750,1750),
                    laneY:previous.laneY};
                if(!blocked(point))return point;
            }
            for(const elevation of [90,180,360,620]){
                const point={...proposed,
                    laneX:previous.laneX,
                    laneY:Math.max(previous.laneY,elevation)};
                if(!blocked(point))return point;
            }
            // Turn away from the obstruction instead of phasing through it.
            hunter.arenaDirection*=-1;
            hunter.cityAvoidanceTurns=(hunter.cityAvoidanceTurns||0)+1;
            return {...previous};
        }
        function updateHunterTargets(dt) {
            if (state.activeMap !== MAP_MODES.MAP4 || !state.running) return;
            for (let i = 0; i < hunterTargets.length; i++) {
                const target = hunterTargets[i];
                if (!target.alive) {
                    target.respawnTimer = Math.max(0, target.respawnTimer - dt);
                    if (target.respawnTimer === 0) spawnHunterTarget(target, i);
                    continue;
                }
                const arenaActive=state.map4ArenaStarted &&
                    state.map4ArenaElapsed<MAP4_PHASES.arenaSeconds;
                const city06Previous=arenaActive?{
                    routeProgress:target.routeProgress,
                    laneX:target.laneX,laneY:target.laneY}:null;
                if(arenaActive){
                    const pocket=h4ArenaPocketForSlot(i);
                    target.arenaPocketId=pocket.id;
                    target.routeProgress+=target.moveSpeed*target.arenaDirection*dt;
                    const low=MAP4_PHASES.introEnd+pocket.minAhead;
                    const high=MAP4_PHASES.introEnd+pocket.maxAhead;
                    if(target.routeProgress>=high || target.routeProgress<=low){
                        target.routeProgress=THREE.MathUtils.clamp(target.routeProgress,low,high);
                        target.arenaDirection*=-1;
                    }
                }else target.routeProgress += target.moveSpeed * dt;
                // Only escape after EVERY still-active pilot has passed the hunter.
                // Using the finished player's 50k progress here would incorrectly
                // despawn all targets while slower AI pilots are still hunting.
                const liveProgress = racers.filter(r=>!r.finished && !r.dnf)
                    .map(r=>r.routeProgress);
                if(!state.finished && !state.playerDNF) liveProgress.push(state.routeProgress);
                const lastPilotProgress = liveProgress.length ?
                    Math.min(...liveProgress) : RACE_ROUTE_NOMINAL_DISTANCE;
                if (target.routeProgress < lastPilotProgress - 120 ||
                        target.routeProgress >= RACE_ROUTE_NOMINAL_DISTANCE - 30) {
                    beginHunterRespawn(target, true); // Escaping isn't a player kill.
                    continue;
                }
                target.weavePhase += target.weaveSpeed * dt;
                const availableWidth = getCorridorRadiusAt(target.routeProgress) * 0.78;
                const pocket=arenaActive?h4ArenaPocketForSlot(i):null;
                target.laneX = THREE.MathUtils.clamp(target.baseLaneX +
                    Math.cos(target.weavePhase)*(pocket?pocket.rangeX:25),
                    -availableWidth,availableWidth);
                target.laneY = THREE.MathUtils.clamp(target.baseLaneY +
                    Math.sin(target.weavePhase*1.21)*(pocket?pocket.rangeY:23),
                    -availableWidth,availableWidth);
                if(arenaActive){
                    const adjusted=h4City06HunterAvoid(city06Previous,{
                        routeProgress:target.routeProgress,
                        laneX:target.laneX,laneY:target.laneY},target);
                    target.routeProgress=adjusted.routeProgress;
                    target.laneX=adjusted.laneX;
                    target.laneY=adjusted.laneY;
                }
                setHunterWorldPosition(target);
            }
        }
