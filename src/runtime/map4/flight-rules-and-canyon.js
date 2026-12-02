        // H4-P01: One continuous planetary theatre in four connected regions.
        // Geometry is native Three.js, with bounded static allocations (no frame-by-frame creation).
        const PLANETARY_REGIONS = Object.freeze([
            {from:0,to:12500,name:'KAYALIK VADİLER',type:'canyon',ground:0x886044,sky:0xa6725c},
            {from:12500,to:14000,name:'SAVAŞ ŞEHRİ',type:'battlefield',ground:0x725648,sky:0x96736a},
            {from:14000,to:34000,name:'ENDÜSTRİ BÖLGESİ',type:'industrial',ground:0x494c51,sky:0x647484},
            {from:34000,to:50001,name:'ASKERÎ ÜS VE YÖRÜNGE ÇIKIŞI',type:'fortress',ground:0x57434c,sky:0x735b72}
        ]);
        const PLANETARY_FLIGHT_RADIUS = 1340; // Legacy baseline, kept for comparison.
        // W02: each phase has a genuinely different wide airspace envelope.
        // These are local 3D radial flight-space units, not screen pixels.
        const MAP4_AIRSPACE = Object.freeze({
            opening:3700, arena:4100, industry:3350, ascent:3550,
            safeFraction:0.82, warningFraction:0.91,
            cautionFraction:1.00, pressureFraction:1.08, maxFraction:1.18,
            transition:1300
        });
        function map4AirspaceRadius(progress) {
            const smooth=(t)=>{const n=THREE.MathUtils.clamp(t,0,1);return n*n*(3-2*n);};
            const edge=MAP4_PHASES.introEnd;
            const industry=MAP4_PHASES.arenaEnd;
            const ascent=MAP4_PHASES.industryEnd;
            const openingToArena=smooth((progress-edge+MAP4_AIRSPACE.transition)/
                (MAP4_AIRSPACE.transition*2));
            const arenaToIndustry=smooth((progress-industry)/
                (MAP4_AIRSPACE.transition*2));
            const industryToAscent=smooth((progress-ascent)/
                (MAP4_AIRSPACE.transition*2));
            const first=THREE.MathUtils.lerp(MAP4_AIRSPACE.opening,MAP4_AIRSPACE.arena,openingToArena);
            const second=THREE.MathUtils.lerp(first,MAP4_AIRSPACE.industry,arenaToIndustry);
            return THREE.MathUtils.lerp(second,MAP4_AIRSPACE.ascent,industryToAscent);
        }
        function map4BoundaryProfile(progress) {
            const radius=map4AirspaceRadius(progress);
            return {
                safeRadius:radius*MAP4_AIRSPACE.safeFraction,
                softRadius:radius*MAP4_AIRSPACE.warningFraction,
                scrapeRadius:radius*MAP4_AIRSPACE.cautionFraction,
                outsideRadius:radius*MAP4_AIRSPACE.pressureFraction,
                maxRadius:radius*MAP4_AIRSPACE.maxFraction
            };
        }
        function evaluatePlanetaryBoundary(laneX,laneY,wingHalfSpan,roll,progress) {
            const wingCos=Math.cos(roll)*wingHalfSpan,wingSin=Math.sin(roll)*wingHalfSpan;
            const left=Math.hypot(laneX-wingCos,laneY-wingSin);
            const right=Math.hypot(laneX+wingCos,laneY+wingSin);
            const radial=Math.hypot(laneX,laneY);
            const contactRadius=Math.max(left,right,radial);
            const edge=map4BoundaryProfile(progress);
            const lerp=(a,b,start,end)=>{
                const t=THREE.MathUtils.clamp((contactRadius-start)/(end-start),0,1);
                return THREE.MathUtils.lerp(a,b,t);
            };
            let level=0,factor=1,damagePerSecond=0;
            if(contactRadius>edge.outsideRadius){
                level=4;
                factor=lerp(0.64,0.36,edge.outsideRadius,edge.maxRadius);
                damagePerSecond=lerp(1.5,3.5,edge.outsideRadius,edge.maxRadius);
            }else if(contactRadius>edge.scrapeRadius){
                level=3;
                factor=lerp(0.86,0.64,edge.scrapeRadius,edge.outsideRadius);
                damagePerSecond=lerp(0,1.5,edge.scrapeRadius,edge.outsideRadius);
            }else if(contactRadius>edge.softRadius){
                level=2;
                factor=lerp(1,0.86,edge.softRadius,edge.scrapeRadius);
            }else if(contactRadius>edge.safeRadius){
                level=1; // Radar advisory only: no friction and no damage.
            }
            const leftHit=left>edge.safeRadius,rightHit=right>edge.safeRadius;
            const side=leftHit&&rightHit?'BOTH':leftHit?'LEFT':rightHit?'RIGHT':'NONE';
            return {level,factor,damagePerSecond,side,contactRadius,radial};
        }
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

        // W03: Three optional paths in the first valley. No mandatory tunnel.
        // The west gorge gives a tangible speed advantage, the east flank gives
        // extra hunter opportunities, and the center remains wide and safe.
        const H4_CANYON = Object.freeze({
            start:550,end:11950,fastCenter:-1150,huntCenter:1250,
            laneTolerance:360,fastMultiplier:1.18
        });
        const h4CanyonColliders=[];
        const h4CanyonVisualGroups=[];
        function h4CanyonRoute(progress,laneX){
            if(state.activeMap!==MAP_MODES.MAP4 || progress<H4_CANYON.start ||
                progress>H4_CANYON.end)return 'NONE';
            if(Math.abs(laneX-H4_CANYON.fastCenter)<H4_CANYON.laneTolerance)
                return 'FAST';
            if(Math.abs(laneX-H4_CANYON.huntCenter)<H4_CANYON.laneTolerance+160)
                return 'HUNT';
            return 'MAIN';
        }
        function h4CanyonSpeedMultiplier(progress,laneX){
            return h4CanyonRoute(progress,laneX)==='FAST'?
                H4_CANYON.fastMultiplier:1;
        }
        function h4SegmentBoxHit(previous,current,volume,padding=14){
            // Swept AABB in route/right/up coordinates prevents high-speed tunneling.
            if(!previous || !current)return false;
            const axes=[
                ['routeProgress',volume.progress,volume.halfDepth+padding],
                ['laneX',volume.side,volume.halfSide+padding],
                ['laneY',volume.altitude,volume.halfUp+padding]
            ];
            let enter=0,exit=1;
            for(const [axis,center,half] of axes){
                const a=previous[axis]-center,b=current[axis]-center;
                const velocity=b-a;
                if(Math.abs(velocity)<1e-9){
                    if(Math.abs(a)>half)return false;
                    continue;
                }
                const t1=(-half-a)/velocity,t2=(half-a)/velocity;
                enter=Math.max(enter,Math.min(t1,t2));
                exit=Math.min(exit,Math.max(t1,t2));
                if(enter>exit)return false;
            }
            return exit>=0&&enter<=1;
        }
        function h4UpdateCanyonContacts(previousPlayer,previousRivals){
            if(state.activeMap!==MAP_MODES.MAP4||state.map4Phase!==1)return;
            const test=(ship,previous,isPlayer)=>{
                if(!previous||ship.finished||ship.dnf||
                    (isPlayer&&state.playerDNF)||state.raceTime<(ship.h4CanyonCooldown||0))return;
                const now={routeProgress:ship.routeProgress,laneX:ship.laneX,laneY:ship.laneY};
                for(const rock of h4CanyonColliders){
                    if(!h4SegmentBoxHit(previous,now,rock,isPlayer?12:(ship.radius||13)))continue;
                    ship.h4CanyonCooldown=state.raceTime+0.75;
                    if(isPlayer){
                        applyPlayerDamage(11);
                        ship.currentSpeed*=0.71;
                        state.shake=Math.max(state.shake,0.12);
                        spawnFloatingText(state.pos,'KAYA ÇARPIŞMASI · -11 KALKAN','#ffb079');
                    }else{
                        ship.shield=Math.max(0,ship.shield-11);
                        ship.currentSpeed*=0.71;
                        if(ship.shield<=0){ship.dnf=true;ship.currentSpeed=0;}
                    }
                    break;
                }
            };
            if(!state.finished&&!state.playerDNF)test(state,previousPlayer,true);
            racers.forEach((r,i)=>test(r,previousRivals[i],false));
        }
        function h4PopulateCanyonRoutes(zone){
            if(h4CanyonVisualGroups.length)return;
            const root=new THREE.Group();
            root.name='CANYON_W03_THREE_FLIGHT_PATHS';
            const defs=[
                {at:3150,name:'KIZIL GECIT'},
                {at:6150,name:'MESA YARIGI'},
                {at:9150,name:'KAYA TUNELI'}
            ];
            for(const def of defs){
                const group=new THREE.Group();
                group.name='GAP_'+def.name;
                // WEST: two *visible* massive rock pillars make an actual gap.
                // Collision volumes are authored together with the exact mesh.
                for(const dir of [-1,1]){
                    const side=H4_CANYON.fastCenter+dir*335;
                    const h=790+((def.at/100+dir*17)%110);
                    const boulder=h4PlaceStructure(group,def.at,side,-440+h*0.5,
                        H4_MESHES.rock,H4_DETAIL_MAT.sandstone,[210,h,245]);
                    const collider={
                        progress:def.at,side,altitude:-440+h*0.5,
                        halfSide:105,halfUp:h*0.5,halfDepth:123,
                        kind:'CANYON_ROCK',mesh:boulder
                    };
                    boulder.userData.h4CanyonCollider=collider;
                    h4CanyonColliders.push(collider);
                    // Adjacent shoulders make a recognisable ravine, not invisible walls.
                    h4PlaceStructure(group,def.at-110,side+dir*320,-190,
                        H4_MESHES.rock,H4_DETAIL_MAT.cliffShadow,[250,520,260]);
                }
                // Physical pillar pair leaves an 880-wide central opening, with
                // a bright marker for sight-reading while moving at full speed.
                const fastBeacon=h4PlaceStructure(group,def.at-260,
                    H4_CANYON.fastCenter,85,H4_DETAIL_GEO.ring,H4_DETAIL_MAT.cyan,[96,96,96]);
                fastBeacon.rotateX(Math.PI/2);
                // East airspace stays open for fighting; amber navigation lights
                // signal the hunter detour without inventing solid obstacles.
                for(const side of [-1,1]){
                    const marker=h4PlaceStructure(group,def.at-260,
                        H4_CANYON.huntCenter+side*390,70,
                        H4_DETAIL_GEO.mast,H4_DETAIL_MAT.warning,[18,145,18]);
                    marker.userData.h4VisualOnly=true;
                }
                root.add(group);
            }
            // Flight choice beacons before the first split.
            for(const [x,material] of [
                [H4_CANYON.fastCenter,H4_DETAIL_MAT.cyan],
                [0,H4_DETAIL_MAT.energy],
                [H4_CANYON.huntCenter,H4_DETAIL_MAT.warning]
            ]){
                const m=h4PlaceStructure(root,850,x,50,H4_DETAIL_GEO.ring,material,[74,74,74]);
                m.rotateX(Math.PI/2);
            }
            zone.add(root);
            h4CanyonVisualGroups.push(root);
        }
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

