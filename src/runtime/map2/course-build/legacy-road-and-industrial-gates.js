            // MAP2-27: retire the obsolete central-road scaffolding.
            // Hard-safety gates remain intact. We only remove old generic CITY_TURN
            // collision/meshes where the route is already physically defined by
            // real Map4 architecture, and hide artificial aperture-corner line
            // guides in long real-building chains.
            const map2RetireLegacyCentralRoadScaffolding=()=>{
                const route=window.starbladeMap2ThroughRoute;
                const chains=window.starbladeMap2LongBuildingChains;
                const building=window.starbladeMap2BuildingColliders||[];
                if(!route?.modules?.length||!chains?.chains?.length)return null;

                const longChains=chains.chains.filter(c=>c.span>=10000);
                const inLongChain=d=>longChains.some(c=>d>=c.from&&d<=c.to);
                const inRealModule=d=>route.modules.some(m=>
                    d>=m.entrance.distance-120&&d<=m.exit.distance+120
                );
                const nearbyBuildingPhysics=d=>building.filter(o=>
                    Math.abs((o.routeProgress??-999999)-d)<=520
                ).length;
                const isGateObstacleName=name=>
                    /^MAP2_(?:HANGAR|GANTRY|DUAL_FACTORY|MACHINE_SLOT)_/.test(name||'');

                const before=map2Obstacles.length;
                const keep=[];
                const retired=[];
                let hiddenMeshes=0,gatePreserved=0;

                for(const obstacle of map2Obstacles){
                    if(obstacle.map2BuildingDerived){keep.push(obstacle);continue;}
                    const d=Number(obstacle.routeProgress);
                    const name=obstacle.mesh?.name||obstacle.name||'';
                    if(isGateObstacleName(name)){
                        gatePreserved++;
                        keep.push(obstacle);
                        continue;
                    }

                    const cityTurn=/^MAP2_CITY_TURN_/.test(name);
                    const replaceable=cityTurn&&Number.isFinite(d)&&
                        map2Segment(d).kind==='TECH'&&
                        inLongChain(d)&&inRealModule(d)&&
                        nearbyBuildingPhysics(d)>=1;

                    if(!replaceable){
                        keep.push(obstacle);
                        continue;
                    }

                    obstacle.active=false;
                    obstacle.map2RetiredForBuildingRoute=true;
                    obstacle.map2RetiredByMAP227=true;
                    if(obstacle.mesh){
                        if(obstacle.mesh.visible!==false)hiddenMeshes++;
                        obstacle.mesh.visible=false;
                        obstacle.mesh.userData.map2RetiredForBuildingRoute=true;
                        obstacle.mesh.userData.map2RetiredByMAP227=true;
                    }
                    retired.push({
                        name,d,
                        buildingPhysicsNearby:nearbyBuildingPhysics(d)
                    });
                }

                map2Obstacles.length=0;
                map2Obstacles.push(...keep);

                let guidesHidden=0;
                const hiddenGuides=[];
                map2CourseGroup.traverse(o=>{
                    if(o.name!=='MAP2_APERTURE_CORNERS'||o.visible===false)return;
                    const d=Number(
                        o.userData?.map2TargetDistance??
                        o.userData?.map2Distance??
                        o.userData?.routeProgress
                    );
                    if(!Number.isFinite(d)||!inLongChain(d))return;
                    // Keep entrance/exit-region hints near TECH boundaries. Deep
                    // inside long real-building chains, architecture itself guides.
                    const seg=map2Segment(d);
                    if(seg.kind!=='TECH')return;
                    const edgeDist=Math.min(
                        ...MAP2_SEGMENTS.filter(sg=>sg.kind==='TECH')
                            .map(sg=>Math.min(
                                Math.abs(d-sg.from*MAP2_DISTANCE),
                                Math.abs(d-sg.to*MAP2_DISTANCE)
                            ))
                    );
                    if(edgeDist<1200)return;

                    const closeModule=route.modules.some(m=>
                        Math.abs(m.centerDistance-d)<=950||
                        (d>=m.entrance.distance-150&&d<=m.exit.distance+150)
                    );
                    if(!closeModule)return;

                    o.visible=false;
                    o.userData.map2RetiredByMAP227=true;
                    o.userData.map2LegacyGuideHidden=true;
                    guidesHidden++;
                    hiddenGuides.push({name:o.name,d});
                });

                // MAP2-25 already published its retirement count. MAP2-27 extends
                // the same explicit accounting instead of silently changing totals.
                const prior=window.starbladeMap2RetiredLegacyObstacles||0;
                const totalRetired=prior+retired.length;
                window.starbladeMap2RetiredLegacyObstacles=totalRetired;
                map2VisualStageStats.throughBuildingRetiredLegacyObstacles=totalRetired;

                const result={
                    philosophy:'REAL_BUILDINGS_REPLACE_LEGACY_CENTRAL_ROAD',
                    before,
                    after:map2Obstacles.length,
                    retired,
                    retiredCount:retired.length,
                    hiddenMeshes,
                    guidesHidden,
                    hiddenGuides,
                    gatePreserved,
                    priorRetired:prior,
                    totalRetired,
                    longChains:longChains.map(c=>({
                        from:c.from,to:c.to,span:c.span,count:c.count
                    }))
                };
                window.starbladeMap2LegacyRoadRetirement=result;

                map2VisualStageStats.legacyRoadTurnsRetired=retired.length;
                map2VisualStageStats.legacyRoadMeshesHidden=hiddenMeshes;
                map2VisualStageStats.legacyApertureGuidesHidden=guidesHidden;
                map2VisualStageStats.legacyRoadObstaclesBefore=before;
                map2VisualStageStats.legacyRoadObstaclesAfter=map2Obstacles.length;
                map2VisualStageStats.legacyRoadGateObstaclesPreserved=gatePreserved;
                return result;
            };

            const map2RetireLegacyObstaclesOnBuildingRoute=()=>{
                const route=window.starbladeMap2ThroughRoute;
                if(!route?.routeAnchors?.length)return 0;
                let retired=0;
                const keep=[];
                for(const obstacle of map2Obstacles){
                    if(obstacle.map2BuildingDerived){keep.push(obstacle);continue;}
                    const d=Number(obstacle.routeProgress);
                    if(!Number.isFinite(d)||map2Segment(d).kind!=='TECH'){
                        keep.push(obstacle);continue;
                    }
                    const hd=obstacle.halfDepth||obstacle.radius||45;
                    const gateProtected=map2Gates.some(g=>
                        Math.abs(g.distance-d)<Math.max(330,hd+260)
                    );
                    if(gateProtected){keep.push(obstacle);continue;}

                    let crosses=false;
                    const from=Math.max(0,d-hd-140);
                    const to=Math.min(MAP2_DISTANCE,d+hd+140);
                    let prev=null;
                    for(let sd=from;sd<=to+1;sd+=70){
                        const qd=Math.min(sd,to);
                        if(map2Segment(qd).kind!=='TECH'){prev=null;continue;}
                        const q=map2BuildingPassageAt(qd);
                        const node={routeProgress:qd,laneX:q.x,laneY:q.y};
                        if(prev&&courseSegmentTouch(obstacle,prev,node,12.5)){
                            crosses=true;break;
                        }
                        prev=node;
                    }
                    if(crosses){
                        obstacle.active=false;
                        obstacle.map2RetiredForBuildingRoute=true;
                        if(obstacle.mesh){
                            obstacle.mesh.visible=false;
                            obstacle.mesh.userData.map2RetiredForBuildingRoute=true;
                        }
                        retired++;
                    }else keep.push(obstacle);
                }
                map2Obstacles.length=0;
                map2Obstacles.push(...keep);
                map2VisualStageStats.throughBuildingRetiredLegacyObstacles=retired;
                window.starbladeMap2RetiredLegacyObstacles=retired;
                return retired;
            };

            const map2BuildPhysicalMap4BuildingObstacles=()=>{
                const roots=map2ExactBuildingRoots();
                const candidates=[];
                const legacySafetySegments=[];
                for(const seg of MAP2_SEGMENTS.filter(s=>s.kind==='TECH')){
                    const start=seg.from*MAP2_DISTANCE,end=seg.to*MAP2_DISTANCE;
                    const gates=map2Gates.filter(g=>g.distance>=start&&g.distance<end);
                    for(let gi=1;gi<gates.length;gi++){
                        const a=gates[gi-1],b=gates[gi];
                        const from=a.distance+a.depth/2+40;
                        const to=b.distance-b.depth/2-40;
                        const run=Math.max(1,to-from);
                        const blend=Math.min(170,run*.16);
                        const smooth=t=>t*t*(3-2*t);
                        for(const p of a.openings){
                            const q=b.openings.slice().sort((u,v)=>
                                Math.hypot(u.x-p.x,u.y-p.y)-Math.hypot(v.x-p.x,v.y-p.y)
                            )[0];
                            if(!q)continue;
                            const nodes=[{routeProgress:from,laneX:p.x,laneY:p.y}];
                            for(let d=from+90;d<to;d+=90){
                                const lane=map2BuildingPassageAt(d);
                                let x=lane.x,y=lane.y;
                                if(d<from+blend){
                                    const t=smooth((d-from)/blend);
                                    x=p.x+(x-p.x)*t;y=p.y+(y-p.y)*t;
                                }
                                if(d>to-blend){
                                    const t=smooth((d-(to-blend))/blend);
                                    x=x+(q.x-x)*t;y=y+(q.y-y)*t;
                                }
                                nodes.push({routeProgress:d,laneX:x,laneY:y});
                            }
                            nodes.push({routeProgress:to,laneX:q.x,laneY:q.y});
                            for(let ni=1;ni<nodes.length;ni++)
                                legacySafetySegments.push([nodes[ni-1],nodes[ni]]);
                        }
                    }
                }
                let legacySafetyRejects=0;
                const seenMeshes=new Set();
                for(const root of roots){
                    const rootD=Number(root.userData.map2TargetDistance);
                    if(!Number.isFinite(rootD)||map2Segment(rootD).kind==='FAST')continue;
                    root.updateMatrixWorld(true);
                    root.traverse(mesh=>{
                        if(!mesh.isMesh||mesh.isInstancedMesh||seenMeshes.has(mesh.uuid))return;
                        seenMeshes.add(mesh.uuid);
                        // Hidden fallback geometry must never receive invisible physics.
                        let visible=true,n=mesh;
                        while(n&&n!==root.parent){visible=visible&&n.visible;n=n.parent;}
                        if(!visible)return;
                        const box=new THREE.Box3().setFromObject(mesh);
                        if(box.isEmpty())return;
                        const initial=map2ProjectedBoxAt(box,rootD);
                        const initialZ=(initial.minZ+initial.maxZ)*.5;
                        const d=rootD+initialZ;
                        if(!Number.isFinite(d)||d<0||d>MAP2_DISTANCE||map2Segment(d).kind!=='TECH')return;
                        // Re-project at the collider's actual route progress. On sharp
                        // bends this keeps the collision centre inside the real mesh.
                        const q=map2ProjectedBoxAt(box,d);
                        const cx=(q.minX+q.maxX)*.5,cy=(q.minY+q.maxY)*.5;
                        let hx=(q.maxX-q.minX)*.5,hy=(q.maxY-q.minY)*.5,hd=(q.maxZ-q.minZ)*.5;
                        // Existing authored gates already handle their own immediate
                        // collision. Use real buildings mainly between those gates.
                        if(map2Gates.some(g=>Math.abs(g.distance-d)<280))return;
                        // Reject rails/lights/small facade trim; retain structural mass.
                        if(hx<30||hy<28||hd<14)return;
                        if(Math.abs(cx)>520||cy<-360||cy>380)return;
                        // An enormous aggregate box can hide real internal openings.
                        // Smaller child masses make much more faithful building physics.
                        if(hx>430||hy>360||hd>500)return;

                        // Pull the collider well inside the rendered mesh. This avoids
                        // the old "invisible box" feeling at rotated/irregular edges.
                        hx=Math.min(215,hx*.78);
                        hy=Math.min(205,hy*.78);
                        hd=Math.min(230,hd*.72);
                        if(hx<22||hy<22||hd<10)return;

                        // Physics must live on the visible building itself. On very
                        // sharp route bends, a route-local projection can drift away
                        // from the source mesh; reject that candidate instead of ever
                        // creating an invisible-feeling collision volume.
                        const physicalFrame=getRaceFrameAtDistance(d);
                        const physicalCenter=physicalFrame.center.clone()
                            .addScaledVector(physicalFrame.right,cx)
                            .addScaledVector(physicalFrame.up,cy);
                        if(box.distanceToPoint(physicalCenter)>80)return;

                        // Preserve the entire authored gate approach volume, not just
                        // the gate centre. A deep building mass whose AABB reaches a
                        // gate can otherwise close GANTRY/dual openings from afar.
                        if(map2Gates.some(g=>Math.abs(g.distance-d)<260+hd))return;

                        const pass=map2BuildingPassageAt(d);
                        const passageHalfX=45,passageHalfY=38;
                        const blocksPassage=
                            Math.abs(cx-pass.x)<hx+passageHalfX&&
                            Math.abs(cy-pass.y)<hy+passageHalfY;
                        if(blocksPassage)return;

                        const roadOverlap=Math.max(0,360-(Math.abs(cx)-hx));
                        if(roadOverlap<=25)return;

                        const safetyProbe={
                            routeProgress:d,laneX:cx,laneY:cy,
                            halfX:hx,halfY:hy,halfDepth:hd,
                            radius:Math.hypot(hx,hy,hd),
                            type:'WRECK_BOX',moveType:'STATIC',active:true
                        };
                        if(legacySafetySegments.some(([sa,sb])=>
                            courseSegmentTouch(safetyProbe,sa,sb,12.5)
                        )){
                            legacySafetyRejects++;
                            return;
                        }

                        const volume=hx*hy*hd;
                        const blocksCentre=Math.abs(cx)<hx+15&&Math.abs(cy)<hy+15;
                        const centrePressure=blocksCentre?(Math.abs(cy)<175?4.4:2.6):1;
                        candidates.push({
                            routeProgress:d,laneX:cx,laneY:cy,
                            halfX:hx,halfY:hy,halfDepth:hd,
                            mesh,root,blocksCentre,
                            score:volume*(1+roadOverlap/360)*centrePressure,
                            passageX:pass.x,passageY:pass.y
                        });
                    });
                }

                // At most two real building masses in each 420 m slice. This keeps
                // the route difficult and three-dimensional without turning it into
                // an accidental solid wall or thousands of tiny collision checks.
                const bins=new Map();
                for(const c of candidates){
                    const key=Math.floor(c.routeProgress/420);
                    if(!bins.has(key))bins.set(key,[]);
                    bins.get(key).push(c);
                }
                const selected=[];
                for(const arr of bins.values()){
                    arr.sort((a,b)=>b.score-a.score);
                    const first=arr[0];
                    if(first)selected.push(first);

                    // Prefer a genuine low/central mass as the second obstacle when
                    // available. This makes some slices require an actual lateral
                    // move instead of letting the player hold x=0 indefinitely.
                    const centreCandidate=arr.find(c=>c!==first&&c.blocksCentre&&Math.abs(c.laneY)<175);
                    const diverseCandidate=arr.find(c=>c!==first&&(
                        Math.sign(c.laneX)!==Math.sign(first.laneX)||
                        Math.abs(c.laneY-first.laneY)>130
                    ));
                    const second=centreCandidate||diverseCandidate;
                    if(second)selected.push(second);
                }
                selected.sort((a,b)=>a.routeProgress-b.routeProgress);

                const physical=[];
                for(const c of selected){
                    const obstacle={
                        routeProgress:c.routeProgress,
                        laneX:c.laneX,laneY:c.laneY,
                        halfX:c.halfX,halfY:c.halfY,halfDepth:c.halfDepth,
                        radius:Math.hypot(c.halfX,c.halfY,c.halfDepth),
                        mesh:c.mesh,
                        type:'WRECK_BOX',moveType:'STATIC',active:true,
                        touchingShips:new Set(),hitTimes:new Map(),
                        map2BuildingDerived:true,
                        sourceRoot:c.root.name,
                        passageX:c.passageX,passageY:c.passageY
                    };
                    map2Obstacles.push(obstacle);
                    physical.push(obstacle);
                    c.mesh.userData.map2PhysicalBuilding=true;
                    c.mesh.userData.map2BuildingCollider=true;
                }
                window.starbladeMap2BuildingColliders=physical;
                const centre=physical.filter(o=>Math.abs(o.laneX)<=150).length;
                const overhead=physical.filter(o=>o.laneY>110).length;
                map2VisualStageStats.map4BuildingColliders=physical.length;
                map2VisualStageStats.map4BuildingColliderBins=bins.size;
                map2VisualStageStats.map4BuildingCenterBlocks=centre;
                map2VisualStageStats.map4BuildingSideBlocks=physical.length-centre;
                map2VisualStageStats.map4BuildingOverheads=overhead;
                map2VisualStageStats.throughBuildingLegacySafetyRejects=legacySafetyRejects;
                return physical;
            };

            // MAP2-08: build an actual industrial district around the physical gates.
            // These meshes are visual context only. The obstacle list below remains the
            // sole authority for collision, so FAST lanes stay physically clear.
            const map2VisualMats={
                floor:H4_MATERIALS.wall.clone(),
                shell:H4_MATERIALS.wall.clone(),
                steel:H4_MATERIALS.steel.clone(),
                dark:H4_MATERIALS.wreck.clone(),
                warm:H4_MATERIALS.steel.clone(),
                pipe:H4_MATERIALS.steel.clone(),
                tank:H4_MATERIALS.wall.clone(),
                service:H4_MATERIALS.wreck.clone(),
                signal:new THREE.MeshBasicMaterial({color:0x74d4dc}),
                signalWarm:new THREE.MeshBasicMaterial({color:0xe59a62})
            };
            map2VisualMats.floor.color.setHex(0x20292f);map2VisualMats.floor.roughness=.88;
            map2VisualMats.shell.color.setHex(0x2c3b43);map2VisualMats.shell.roughness=.78;
            map2VisualMats.steel.color.setHex(0x496573);map2VisualMats.steel.roughness=.64;
            map2VisualMats.dark.color.setHex(0x172126);map2VisualMats.dark.roughness=.86;
            map2VisualMats.warm.color.setHex(0x76584a);map2VisualMats.warm.roughness=.74;
            map2VisualMats.pipe.color.setHex(0x68818b);map2VisualMats.pipe.roughness=.48;map2VisualMats.pipe.metalness=.66;
            map2VisualMats.tank.color.setHex(0x53636a);map2VisualMats.tank.roughness=.68;map2VisualMats.tank.metalness=.38;
            map2VisualMats.service.color.setHex(0x111a1e);map2VisualMats.service.roughness=.84;
            const map2DetailGeos={
                pipe:new THREE.CylinderGeometry(1,1,1,8),
                tank:new THREE.CylinderGeometry(1,1,1,12),
                lamp:new THREE.SphereGeometry(1,6,4)
            };
            const addVisualBlock=(d,x,y,w,h,depth,mat,name)=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(H4_MESHES.structure,mat);
                mesh.scale.set(w,h,depth);mesh.castShadow=false;mesh.receiveShadow=false;
                mesh.userData.map2VisualOnly=true;g.userData.map2VisualOnly=true;g.userData.map2Distance=d;g.name=name;
                g.add(mesh);sectionAt(d).add(g);return g;
            };
            const addVisualStack=(d,x,y,r,h,mat,name)=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(H4_MESHES.tower,mat);
                mesh.scale.set(r,h,r);mesh.userData.map2VisualOnly=true;
                g.userData.map2VisualOnly=true;g.userData.map2Distance=d;g.name=name;g.add(mesh);sectionAt(d).add(g);return g;
            };
            const addVisualPipe=(d,x,y,r,length,mat,name,axis='route')=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(map2DetailGeos.pipe,mat);
                mesh.scale.set(r,length,r);
                if(axis==='route')mesh.rotation.x=Math.PI/2;
                else if(axis==='side')mesh.rotation.z=Math.PI/2;
                mesh.userData.map2VisualOnly=true;g.userData.map2VisualOnly=true;g.userData.map2Distance=d;g.name=name;
                g.add(mesh);sectionAt(d).add(g);return g;
            };
            const addVisualTank=(d,x,y,r,h,mat,name)=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(map2DetailGeos.tank,mat);
                mesh.scale.set(r,h,r);mesh.userData.map2VisualOnly=true;
                g.userData.map2VisualOnly=true;g.userData.map2Distance=d;g.name=name;g.add(mesh);sectionAt(d).add(g);return g;
            };
            const addVisualLamp=(d,x,y,r,mat,name)=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(map2DetailGeos.lamp,mat);
                mesh.scale.setScalar(r);mesh.userData.map2VisualOnly=true;
                g.userData.map2VisualOnly=true;g.userData.map2Distance=d;g.name=name;g.add(mesh);sectionAt(d).add(g);return g;
            };
            for(let d=310,cell=0;d<MAP2_DISTANCE-200;d+=620,cell++){
                const kind=map2Segment(d).kind;
                const tech=kind==='TECH',fast=kind==='FAST';
                if(tech){
                    const deckThickness=58;
                    addVisualBlock(d,0,roadSurfaceY-deckThickness/2,980,deckThickness,690,map2VisualMats.floor,'MAP2_VISUAL_DECK_'+cell);
                    map2VisualStageStats.deckSlabs++;
                    for(const side of [-1,1]){
                        const stagger=((cell*73)%170)-85;
                        const x=side*(520+Math.abs(stagger)*.36);
                        // MAP2-13: no fabricated rectangular factory here.
                        // Exact Map4 station groups are placed after the cadence loop.
                        map2VisualStageStats.sideBlocks+=0;
                        if(cell%2===0){
                            addVisualStack(d-120,side*(655+(cell%3)*38),20,42+(cell%3)*8,390+(cell%4)*70,
                                map2VisualMats.steel,'MAP2_VISUAL_STACK_'+cell+'_'+side);
                            map2VisualStageStats.stacks++;
                        }
                    }
                    if(cell%3===1){
                        addVisualBlock(d,0,286,930,28,92,map2VisualMats.dark,'MAP2_VISUAL_TRUSS_'+cell);
                        addVisualBlock(d,-438,238,34,125,92,map2VisualMats.steel,'MAP2_VISUAL_TRUSS_L_'+cell);
                        addVisualBlock(d,438,238,34,125,92,map2VisualMats.steel,'MAP2_VISUAL_TRUSS_R_'+cell);
                        map2VisualStageStats.trusses++;
                    }
                    // MAP2-09: secondary industrial language. All pieces stay outside
                    // the flight aperture and are visual-only so collision remains MAP2-08 safe.
                    if(cell%2===0){
                        for(const side of [-1,1]){
                            addVisualPipe(d-80,side*(455+(cell%3)*22),105+(cell%4)*24,18,520,
                                map2VisualMats.pipe,'MAP2_PIPE_'+cell+'_'+side);
                            map2VisualStageStats.pipeRuns++;
                        }
                    }
                    if(cell%3===0){
                        for(const side of [-1,1]){
                            addVisualTank(d+125,side*(650+(cell%4)*24),-80,72+(cell%3)*8,250+(cell%5)*22,
                                cell%6===0?map2VisualMats.warm:map2VisualMats.tank,
                                'MAP2_TANK_'+cell+'_'+side);
                            map2VisualStageStats.tanks++;
                        }
                    }
                    if(cell%4===1){
                        for(const side of [-1,1]){
                            addVisualBlock(d-135,side*(505+(cell%3)*30),185,118,66,150,
                                map2VisualMats.service,'MAP2_ROOF_UNIT_'+cell+'_'+side);
                            addVisualPipe(d-135,side*(505+(cell%3)*30),225,10,120,
                                map2VisualMats.pipe,'MAP2_ROOF_VENT_'+cell+'_'+side,'vertical');
                            map2VisualStageStats.roofUnits++;
                        }
                    }
                    if(cell%5===2){
                        for(const side of [-1,1]){
                            addVisualBlock(d+60,side*420,128,82,22,410,map2VisualMats.steel,
                                'MAP2_CATWALK_'+cell+'_'+side);
                            addVisualBlock(d-110,side*420,68,22,120,24,map2VisualMats.dark,
                                'MAP2_CATWALK_SUPPORT_'+cell+'_'+side);
                            map2VisualStageStats.catwalks++;
                        }
                    }
                    if(cell%6===3){
                        for(const side of [-1,1]){
                            addVisualLamp(d-210,side*398,205,9,
                                side<0?map2VisualMats.signal:map2VisualMats.signalWarm,
                                'MAP2_SERVICE_LIGHT_'+cell+'_'+side);
                            map2VisualStageStats.signals++;
                        }
                    }
                    // MAP2: amber industrial service rails mark the roofline as scenery;
                    // cyan opening lights show the traversable architecture. No altitude punishment.
                    if(cell%2===0){
                        for(const side of [-1,1]){
                            addVisualBlock(d+145,side*418,220,76,8,250,map2VisualMats.signalWarm,
                                'MAP2_ROOFLINE_RAIL_'+cell+'_'+side);
                            map2VisualStageStats.rooflineRails++;
                        }
                    }
                }else if(fast && cell%2===0){
                    // Full-throttle zone stays open: no black silhouette placeholders.
                    map2VisualStageStats.fastMarkers+=2;
                }else if(kind==='LINK' && cell%3===0){
                    // LINK scenery is supplied by exact Map4 station clones below.
                    map2VisualStageStats.sideBlocks+=0;
                }
            }
            // MAP2-14: use the real Map4 W05 stations as the dominant road architecture.
            // Keep the two full-throttle FAST zones clear, but cover the remaining course
            // with frequent station copies so the player flies through an industrial city,
            // not past isolated decorative boxes.
            const exactCloneTargets=[8500];
            for(let d=12000;d<MAP2_DISTANCE-3200;d+=3600){
                if(map2Segment(d).kind!=='FAST')exactCloneTargets.push(d);
            }
            let exactCloneOrdinal=0;
            exactCloneTargets.forEach((d,i)=>{
                // Most primary stations sit directly on the road centreline. A minority
                // is nudged slightly left/right to avoid a mechanically repeated tunnel.
                const phase=i%5;
                const side=(i===0||phase===0||phase===2||phase===4)?0:(phase===1?-140:140);
                map2CloneExactMap4Station(exactCloneOrdinal++%6,d,side,-18);

                // Every fourth non-opening anchor gets a second genuine Map4 station.
                // These flank copies overlap the road envelope rather than sitting in
                // the far background, creating the dense "between buildings" feeling.
                if(i>0&&i%4===0){
                    const flankD=d+760;
                    if(flankD<MAP2_DISTANCE-2500&&map2Segment(flankD).kind!=='FAST'){
                        const flankSide=(i%8===0?-360:360);
                        map2CloneExactMap4Station(exactCloneOrdinal++%6,flankD,flankSide,-28);
                    }
                }
            });

            // Add full Map4 city districts between industrial stretches. Each city copy
            // spans roughly two kilometres of authored urban fabric, so keep generous
            // separation and never let its centre or shoulders overlap a FAST segment.
            const cityDistrictTargets=[];
            for(let seed=24500;seed<MAP2_DISTANCE-9000;seed+=30000){
                let d=seed;
                for(let tries=0;tries<8;tries++,d+=1800){
                    const clear=[d-1800,d,d+1800].every(x=>
                        x>4000&&x<MAP2_DISTANCE-4000&&map2Segment(x).kind!=='FAST');
                    if(clear){cityDistrictTargets.push(d);break;}
                }
            }
            cityDistrictTargets.forEach((d,i)=>{
                const side=(i%3===0?0:(i%2?-110:110));
                map2CloneExactMap4CityDistrict(d,side,-8);
            });

            // Transfer the remaining building-like Map4 landmarks once each.
            // Natural mesa/crash/wreck landmarks are intentionally excluded.
            const remainingMap4Buildings=[
                ['MAP4_STONEGATE_1950',40500,180],
                ['MAP4_OBSERVATION_10100',29500,-90],
                ['MAP4_REFINERY_17200',46500,120],
                ['MAP4_FACTORY_23800',65500,0],
                ['MAP4_POWER_31600',80500,-120],
                ['MAP4_OUTPOST_36200',101500,0],
                ['MAP4_SPACEPORT_42600',132500,110],
                ['MAP4_LAUNCH_48300',159000,0]
            ];
            remainingMap4Buildings.forEach(([name,seed,side])=>{
                const d=map2FindNonFastStructureTarget(seed,1100);
                if(d!==null)map2CloneExactMap4Landmark(name,d,side,-12);
            });

            // The final Map4 sector has a separate family of detailed corridor
            // buildings. Bring the whole authored set as one exact structural cluster.
            const finalCorridorTarget=map2FindNonFastStructureTarget(151000,2600);
            if(finalCorridorTarget!==null)
                map2CloneExactMap4FinalCorridor(finalCorridorTarget,0,-18);

            // Paste all 985 meshes from the final Map4 industrial visual group once.
            map2CloneExactMap4IndustrialVisualParts();
            const addSolid=(d,x,y,w,h,depth,mat,kind)=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(H4_MESHES.structure,mat);mesh.scale.set(w,h,depth);
                g.add(mesh);g.name='MAP2_'+kind;
                sectionAt(d).add(g);
                map2Obstacles.push({routeProgress:d,laneX:x,laneY:y,halfX:w/2,halfY:h/2,halfDepth:depth/2,
                    radius:Math.hypot(w,h)/2,mesh:g,type:'WRECK_BOX',moveType:'STATIC',active:true,
                    touchingShips:new Set(),hitTimes:Object.create(null)});
                return mesh;
            };
            // MAP2-06: low-key physical corner cues, mounted only in Map2's own course.
            // No luminous rectangle, no HUD panel, no collision geometry.
            const apertureCueMat=new THREE.LineBasicMaterial({
                color:0x94b9bf,transparent:true,opacity:.66,depthTest:true,depthWrite:false
            });
            let apertureGuideCount=0;
            function addApertureCue(d,depth,opening,index){
                const halfX=Math.max(0,opening.hx-7),halfY=Math.max(0,opening.hy-7);
                const tip=Math.min(22,halfX*.26,halfY*.26);
                const points=[];
                for(const sx of [-1,1])for(const sy of [-1,1]){
                    points.push(new THREE.Vector3(sx*halfX,sy*halfY,0),
                        new THREE.Vector3(sx*(halfX-tip),sy*halfY,0),
                        new THREE.Vector3(sx*halfX,sy*halfY,0),
                        new THREE.Vector3(sx*halfX,sy*(halfY-tip),0));
                }
                const guide=makeCourseLocalGroup(d-depth/2-6,opening.x,opening.y);
                const lines=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),apertureCueMat);
                lines.name='MAP2_APERTURE_CORNERS';
                lines.userData={visualOnly:true,nonColliding:true,openingIndex:index,routeProgress:d};
                guide.add(lines);sectionAt(d).add(guide);
                // Two low cyan lamps make the safe underside legible without drawing
                // a giant ring or rectangle around the opening.
                const safeD=d-depth/2-12;
                for(const sx of [-1,1]){
                    addVisualLamp(safeD,opening.x+sx*Math.max(12,halfX-10),
                        opening.y-Math.max(12,halfY-10),7,map2VisualMats.signal,
                        'MAP2_SAFE_APERTURE_'+index+'_'+apertureGuideCount+'_'+sx);
                    map2VisualStageStats.safeApertureLights++;
                }
                apertureGuideCount++;
            }
            const detailMat=H4_MATERIALS.steel;
            const gateKinds=['HANGAR','GANTRY','DUAL_FACTORY','MACHINE_SLOT'];
            const kitCounts=[0,0,0,0];
            const kitBounds=h4Vis02Kits.map(geo=>{
                const b=new THREE.Box3().setFromBufferAttribute(geo.attributes.position);
                return {size:b.getSize(new THREE.Vector3()),center:b.getCenter(new THREE.Vector3())};
            });
            // Read-only Map4 VIS02 meshes: fit machinery into the front fifth of each solid pier.
            // Solid backing is visible, and the collision envelope remains conservative.
            function mountKit(mesh,style){
                const bounds=kitBounds[style];
                const detail=new THREE.Mesh(h4Vis02Kits[style],h4Vis02Mat);
                detail.scale.set(.82/bounds.size.x,.84/bounds.size.y,.20/bounds.size.z);
                detail.position.set(-bounds.center.x*detail.scale.x,-bounds.center.y*detail.scale.y,.40-bounds.center.z*detail.scale.z);
                detail.name='MAP2_REUSED_H4_KIT_'+style;detail.userData.map2KitStyle=style;
                mesh.material=mesh.material.clone();mesh.material.visible=false;
                mesh.add(detail);kitCounts[style]++;
            }
