        // A four-stage mission; intro and travel lengths are tuned for a 4–5 minute
        // normal run. Boost or combat choices can make the actual duration differ.
        const MAP4_PHASES = Object.freeze({
            introEnd:12500, arenaEnd:14000, industryEnd:34000,
            arenaSeconds:60, orbitAltitude:850,
            introSpeed:0.36, industrialSpeed:0.29, ascentSpeed:0.19
        });
        // H4-CITY01: a genuinely navigable three-dimensional city volume.
        // The centre follows the route frame; the boundary is invisible in the world.
        const MAP4_CITY_ARENA=Object.freeze({
            centerProgress:(MAP4_PHASES.introEnd+MAP4_PHASES.arenaEnd)/2,
            centerY:150,radius:1850,craftMargin:55,minAltitude:-315,
            // Arena speed is separate from the high-speed canyon race.
            // Keep fighters controllable while aiming between city buildings.
            warningFraction:.84,forwardCruise:.14,forwardThrottle:.32,
            reverseThrottle:-.26,rivalPatrol:.21
        });
        function map4CityArenaActive(){
            return state.activeMap===MAP_MODES.MAP4 && state.map4ArenaStarted &&
                state.map4ArenaElapsed<MAP4_PHASES.arenaSeconds;
        }
        function map4CityArenaDistance(ship,progress=ship.routeProgress){
            return Math.hypot(progress-MAP4_CITY_ARENA.centerProgress,
                ship.laneX,ship.laneY-MAP4_CITY_ARENA.centerY);
        }
        function map4ConstrainCityArena(ship,nextProgress){
            if(!ship)return nextProgress;
            const a=MAP4_CITY_ARENA;
            // Flying under the city ground is not a legitimate escape route.
            // Terrain is at roughly -440: preserve clearance above its surface.
            ship.laneY=Math.max(a.minAltitude,ship.laneY);
            const limit=a.radius-a.craftMargin-(ship===state?0:Math.max(0,(ship.radius||12)-12));
            const dz=nextProgress-a.centerProgress,dx=ship.laneX,dy=ship.laneY-a.centerY;
            const distance=Math.hypot(dz,dx,dy);
            ship.cityBoundaryFraction=Math.min(1,distance/limit);
            if(distance<=limit)return nextProgress;
            const ratio=limit/Math.max(.0001,distance);
            ship.laneX=dx*ratio;
            ship.laneY=a.centerY+dy*ratio;
            if(ship!==state)ship.arenaDirection=-(ship.arenaDirection||1);
            else {
                // City02: repeated .86 multipliers used to drag speed to zero
                // and leave the player hovering motionless at the unseen wall.
                // Reverse passive patrol INWARD; preserve throttle response.
                ship.arenaAutoDirection=dz>=0?-1:1;
            }
            ship.cityBoundaryFraction=1;
            return a.centerProgress+dz*ratio;
        }
        function map4PhaseFromProgress(progress){
            if(progress<MAP4_PHASES.introEnd)return 1;
            if(state.map4ArenaElapsed<MAP4_PHASES.arenaSeconds)return 2;
            if(progress<MAP4_PHASES.industryEnd)return 3;
            return 4;
        }


        function map4IndustrialPhaseActive(){
            return state.activeMap===MAP_MODES.MAP4 && state.map4Phase===3;
        }
        function map4IndustrialDetailActive(){
            return map4IndustrialPhaseActive() && h4Gfx10ProfileName!=='LOW';
        }
