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
