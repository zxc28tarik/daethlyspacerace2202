        function map4SpeedFactor(progress) {
            if(state.activeMap!==MAP_MODES.MAP4)return 1;
            // The old 60-second position freeze made the arena look like hovering.
            if(map4CityArenaActive())return .6;
            if(progress<MAP4_PHASES.introEnd)return MAP4_PHASES.introSpeed;
            if(progress<MAP4_PHASES.industryEnd)return MAP4_PHASES.industrialSpeed;
            return MAP4_PHASES.ascentSpeed;
        }
        function map4Advance(progress,speed,dt,ship=null) {
            if(state.activeMap!==MAP_MODES.MAP4)return progress+speed*dt*raceFlightScale();
            if(map4CityArenaActive()){
                const rate=ship===state ?
                    keys['KeyS']?MAP4_CITY_ARENA.reverseThrottle:
                    keys['KeyW']?MAP4_CITY_ARENA.forwardThrottle:
                        (ship.arenaAutoDirection||1)*MAP4_CITY_ARENA.forwardCruise:
                    (ship&&ship.arenaDirection||1)*MAP4_CITY_ARENA.rivalPatrol;
                return map4ConstrainCityArena(ship,progress+speed*rate*dt);
            }
            if(state.map4ArenaElapsed<MAP4_PHASES.arenaSeconds){
                // The valley still hands off at the original arena entrance.
                const routeBonus=ship?h4CanyonSpeedMultiplier(progress,ship.laneX):1;
                return Math.min(MAP4_PHASES.introEnd,
                    progress+speed*MAP4_PHASES.introSpeed*routeBonus*dt);
            }
            const factor=map4SpeedFactor(progress);
            const industrialBonus=h4IndustrialAdvanceMultiplier(progress,ship);
            let next=progress+speed*factor*industrialBonus*dt;
            // Keep accurate speed after crossing an actual sector transition.
            const boundary=MAP4_PHASES.industryEnd;
            if(progress<boundary && next>boundary){
                const spent=(boundary-progress)/(Math.max(0.0001,speed*factor*industrialBonus));
                next=boundary+speed*MAP4_PHASES.ascentSpeed*Math.max(0,dt-spent);
            }
            return next;
        }
        function map4EnterArena() {
            if(state.activeMap!==MAP_MODES.MAP4||state.map4ArenaStarted)return;
            state.map4ArenaStarted=true;
            state.map4ArenaElapsed=0;
            state.map4Phase=2;
            state.routeProgress=MAP4_PHASES.introEnd;
            state.arenaAutoDirection=1;
            for(const pilot of racers){
                if(pilot.dnf || pilot.finished)continue;
                pilot.routeProgress=MAP4_PHASES.introEnd;
                pilot.currentSpeed=RACE_SPEEDS.NORMAL;
                pilot.mesh.position.copy(h4WorldPosition(pilot.routeProgress,pilot.laneX,pilot.laneY));
            }
            h4RefreshArenaHunters();
            state.lastHunterHudTick=-1; // Show arena scoring immediately.
            showCenterAnnouncement('ŞEHİR İÇİ HAVA SAVAŞI',
                '60 SN · W/S İLERİ GERİ · A/D YAN · ↑/↓ YÜKSEKLİK');
        }
        function map4UpdatePhase(dt) {
            if(state.activeMap!==MAP_MODES.MAP4||!state.running)return;
            if(!state.map4ArenaStarted && state.routeProgress>=MAP4_PHASES.introEnd-0.001){
                map4EnterArena();
            }
            if(state.map4ArenaStarted && state.map4ArenaElapsed<MAP4_PHASES.arenaSeconds){
                state.map4ArenaElapsed=Math.min(MAP4_PHASES.arenaSeconds,
                    state.map4ArenaElapsed+dt);
                if(state.map4ArenaElapsed>=MAP4_PHASES.arenaSeconds){
                    state.map4Phase=3;
                    showCenterAnnouncement('ŞEHİR ÇIKIŞI AÇILDI','SANAYİ BÖLGESİNE DOĞRU İLERLE');
                }
                return;
            }
            state.map4Phase=state.routeProgress>=MAP4_PHASES.industryEnd?4:
                state.map4ArenaStarted?3:1;
        }

        const planetaryWorldGroup = new THREE.Group();
        const planetaryWorldRegions = [];
        const planetaryBuildingColliders = [];
        scene.add(planetaryWorldGroup);
        planetaryWorldGroup.visible = false;

