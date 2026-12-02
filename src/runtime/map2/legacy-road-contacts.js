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
