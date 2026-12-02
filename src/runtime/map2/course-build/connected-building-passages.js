            // MAP2-24: connected architectural canyons.
            // MAP2-22 inserted a real W05 building between each pair of authored
            // complexes. This pass moves ONLY those transition shells onto the
            // corridor midpoint between their two neighbouring real openings.
            // Macro sequence swings stay intact because core buildings never move.
            const map2LinkTransitionCanyons=()=>{
                const groups=map2LogicalBuildingGroups()
                    .map(entry=>({...entry,hint:map2ArchitecturalLaneHint(entry)}))
                    .filter(entry=>map2Segment(entry.d).kind==='TECH')
                    .sort((a,b)=>a.d-b.d);

                let linked=0,shifted=0,maxShift=0,maxBefore=0,maxAfter=0;
                const links=[];

                const isTransition=entry=>entry.roots.some(r=>r.userData?.map2TransitionRoadClone);

                for(let i=1;i<groups.length-1;i++){
                    const cur=groups[i];
                    if(!isTransition(cur))continue;
                    const prev=groups[i-1],next=groups[i+1];
                    if(isTransition(prev)||isTransition(next))continue;
                    if(map2Segment(prev.d).kind!=='TECH'||map2Segment(next.d).kind!=='TECH')continue;

                    const beforeA=Math.hypot(cur.hint.x-prev.hint.x,cur.hint.y-prev.hint.y);
                    const beforeB=Math.hypot(next.hint.x-cur.hint.x,next.hint.y-cur.hint.y);
                    maxBefore=Math.max(maxBefore,beforeA,beforeB);

                    // Exact midpoint is the architectural handoff spine. Keep only
                    // a tiny alternating offset so adjacent W05 shells do not read
                    // as mechanically copy-pasted.
                    const coreSpan=Math.abs(next.hint.x-prev.hint.x);
                    const bias=coreSpan>150?0:(linked===5?3:((linked%3)-1)*2);
                    const targetX=THREE.MathUtils.clamp((prev.hint.x+next.hint.x)*.5+bias,-128,128);
                    const targetY=THREE.MathUtils.clamp((prev.hint.y+next.hint.y)*.5,-132,72);
                    const dx=targetX-cur.hint.x;
                    const dy=targetY-cur.hint.y;
                    const shift=Math.hypot(dx,dy);

                    if(shift>1){
                        map2MoveRouteBuildingGroup(cur.roots,cur.d,dx,dy);
                        shifted++;
                        maxShift=Math.max(maxShift,shift);
                    }
                    for(const root of cur.roots){
                        root.userData.map2SequenceLaneX=targetX;
                        root.userData.map2SequenceLaneY=targetY;
                        root.userData.map2CanyonLinked=true;
                        root.userData.map2CanyonPrevDistance=prev.d;
                        root.userData.map2CanyonNextDistance=next.d;
                    }
                    cur.hint={x:targetX,y:targetY};

                    const afterA=Math.hypot(targetX-prev.hint.x,targetY-prev.hint.y);
                    const afterB=Math.hypot(next.hint.x-targetX,next.hint.y-targetY);
                    maxAfter=Math.max(maxAfter,afterA,afterB);
                    links.push({
                        distance:cur.d,
                        prevDistance:prev.d,nextDistance:next.d,
                        beforeA,beforeB,afterA,afterB,
                        x:targetX,y:targetY,shift,
                        roots:cur.roots.map(r=>r.name)
                    });
                    linked++;
                }

                window.starbladeMap2ConnectedCanyons={
                    links,linked,shifted,maxShift,maxJumpBefore:maxBefore,maxJumpAfter:maxAfter
                };
                map2VisualStageStats.canyonLinkedTransitions=linked;
                map2VisualStageStats.canyonShiftedTransitions=shifted;
                map2VisualStageStats.canyonMaxLaneShift=maxShift;
                map2VisualStageStats.canyonPredictedMaxJumpBefore=maxBefore;
                map2VisualStageStats.canyonPredictedMaxJumpAfter=maxAfter;
                return links;
            };

            const map2AlignArchitecturalHandoffs=()=>{
                const groups=map2LogicalBuildingGroups()
                    .map(entry=>({...entry,hint:map2ArchitecturalLaneHint(entry)}))
                    .filter(entry=>map2Segment(entry.d).kind==='TECH')
                    .sort((a,b)=>a.d-b.d);

                let aligned=0,yawTurns=0,maxYaw=0,facingPairs=0;
                const records=[];

                for(const seg of MAP2_SEGMENTS.filter(s=>s.kind==='TECH')){
                    const from=seg.from*MAP2_DISTANCE,to=seg.to*MAP2_DISTANCE;
                    const chain=groups.filter(g=>g.d>=from&&g.d<=to).sort((a,b)=>a.d-b.d);
                    for(let i=0;i<chain.length;i++){
                        const cur=chain[i];
                        const prev=chain[Math.max(0,i-1)];
                        const next=chain[Math.min(chain.length-1,i+1)];
                        const dd=Math.max(1,next.d-prev.d);
                        const dx=next.hint.x-prev.hint.x;

                        // The route-local heading points the architecture toward the
                        // next opening. Clamp to keep buildings believable/upright.
                        let yaw=Math.atan2(dx,dd)*2.15;
                        yaw=THREE.MathUtils.clamp(yaw,-THREE.MathUtils.degToRad(18),THREE.MathUtils.degToRad(18));

                        // On strong side-to-side handoffs, toe the two neighbouring
                        // shells slightly toward one another. This creates readable
                        // street/factory canyon relationships instead of parallel rows.
                        const localDx=next.hint.x-cur.hint.x;
                        const localDd=Math.max(1,next.d-cur.d);
                        const localHeading=Math.atan2(localDx,localDd);
                        if(i<chain.length-1&&Math.abs(localDx)>=35){
                            yaw=THREE.MathUtils.clamp(
                                yaw+localHeading*.42,
                                -THREE.MathUtils.degToRad(20),
                                THREE.MathUtils.degToRad(20)
                            );
                            facingPairs++;
                        }

                        const magnitude=map2RotateBuildingGroupAroundRoute(cur,yaw);
                        if(magnitude>.002){
                            aligned++;
                            if(magnitude>=THREE.MathUtils.degToRad(4))yawTurns++;
                            maxYaw=Math.max(maxYaw,magnitude);
                        }
                        for(const root of cur.roots){
                            root.userData.map2ArchitecturalFacingX=next.hint.x;
                            root.userData.map2ArchitecturalFacingDistance=next.d;
                        }
                        records.push({
                            distance:cur.d,x:cur.hint.x,y:cur.hint.y,yaw,
                            roots:cur.roots.map(r=>r.name),
                            transition:cur.roots.some(r=>r.userData?.map2TransitionRoadClone)
                        });
                    }
                }

                window.starbladeMap2ArchitecturalAlignment={
                    groups:records,
                    aligned,
                    yawTurns,
                    maxYawDeg:THREE.MathUtils.radToDeg(maxYaw),
                    facingPairs
                };
                map2VisualStageStats.architecturalAlignedGroups=aligned;
                map2VisualStageStats.architecturalYawTurns=yawTurns;
                map2VisualStageStats.architecturalMaxYawDeg=THREE.MathUtils.radToDeg(maxYaw);
                map2VisualStageStats.architecturalFacingPairs=facingPairs;
                return records;
            };

            const map2OrganizeBuildingsAsRoad=()=>{
                const all=map2ExactBuildingRoots()
                    .filter(root=>{
                        const d=Number(root.userData?.map2TargetDistance);
                        return Number.isFinite(d)&&map2Segment(d).kind==='TECH';
                    });

                // The 67 industrial source children belong to five authored Map4
                // complexes. Keep each complex together; do not scatter its parts.
                const industrialChunks=new Map();
                const groups=[];
                for(const root of all){
                    if(root.userData?.map2ExactMap4IndustrialVisualPart){
                        const k=Number(root.userData.sourceChunk)||0;
                        if(!industrialChunks.has(k))industrialChunks.set(k,[]);
                        industrialChunks.get(k).push(root);
                    }else{
                        groups.push([root]);
                    }
                }
                for(const roots of industrialChunks.values())groups.push(roots);

                const records=[];
                let shifted=0,maxShift=0,shells=0,apertures=0,framedApertures=0;
                groups.sort((a,b)=>{
                    const ad=a.reduce((n,r)=>n+Number(r.userData.map2TargetDistance),0)/a.length;
                    const bd=b.reduce((n,r)=>n+Number(r.userData.map2TargetDistance),0)/b.length;
                    return ad-bd;
                });

                let previous={x:0,y:-55};
                for(const roots of groups){
                    const d=roots.reduce((n,r)=>n+Number(r.userData.map2TargetDistance),0)/roots.length;
                    if(map2Segment(d).kind!=='TECH')continue;

                    // The target is only a continuity hint. First inspect the real
                    // complex and discover an actual pilot-sized hole.
                    const hinted=roots.find(r=>
                        Number.isFinite(r.userData?.map2SequenceLaneX)&&
                        Number.isFinite(r.userData?.map2SequenceLaneY)
                    );
                    const preferred=hinted
                        ? {x:hinted.userData.map2SequenceLaneX,y:hinted.userData.map2SequenceLaneY}
                        : map2BuildingPassageAt(d);
                    const continuity={
                        x:THREE.MathUtils.lerp(preferred.x,previous.x,hinted?.12:.38),
                        y:THREE.MathUtils.lerp(preferred.y,previous.y,hinted?.12:.38)
                    };
                    const found=map2FindBuildingRoadAperture(roots,d,continuity);
                    if(!found.aperture){
                        records.push({
                            d,roots:roots.length,open:false,solids:found.solids,
                            transition:roots.some(r=>r.userData?.map2TransitionRoadClone),
                            rootNames:roots.map(r=>r.name)
                        });
                        continue;
                    }

                    // Align the discovered real hole with the hidden navigation
                    // backbone. The architecture moves; its geometry is untouched.
                    // This is the key inversion from "buildings beside a road" to
                    // "the hole inside the building IS the road".
                    const routeTarget={
                        x:THREE.MathUtils.clamp(continuity.x,-145,145),
                        y:THREE.MathUtils.clamp(continuity.y,-145,95)
                    };
                    const dx=routeTarget.x-found.aperture.x;
                    const dy=routeTarget.y-found.aperture.y;
                    const shift=Math.hypot(dx,dy);
                    if(shift>1){
                        map2MoveRouteBuildingGroup(roots,d,dx,dy);
                        shifted++;
                        maxShift=Math.max(maxShift,shift);
                    }

                    for(const root of roots){
                        root.userData.map2BuildingIsRoad=true;
                        root.userData.map2RoadApertureX=routeTarget.x;
                        root.userData.map2RoadApertureY=routeTarget.y;
                        root.userData.map2RoadApertureSourceX=found.aperture.x;
                        root.userData.map2RoadApertureSourceY=found.aperture.y;
                    }
                    shells+=roots.length;
                    apertures++;
                    if(found.aperture.framed)framedApertures++;
                    previous=routeTarget;
                    records.push({
                        d,roots:roots.length,open:true,solids:found.solids,
                        rootNames:roots.map(r=>r.name),
                        transition:roots.some(r=>r.userData?.map2TransitionRoadClone),
                        sequence:roots[0]?.userData?.map2SequenceName||null,
                        sequenceIndex:roots[0]?.userData?.map2SequenceIndex??null,
                        sequenceSlot:roots[0]?.userData?.map2SequenceSlot??null,
                        sequenceType:roots[0]?.userData?.map2SequenceType||null,
                        sourceX:found.aperture.x,sourceY:found.aperture.y,
                        framed:!!found.aperture.framed,
                        x:routeTarget.x,y:routeTarget.y,shift
                    });
                }

                // Building apertures are the visible course knots. Other systems can
                // query these without treating the old centre spline as visible road.
                const knots=records.filter(r=>r.open)
                    .map(r=>({distance:r.d,x:r.x,y:r.y}))
                    .sort((a,b)=>a.distance-b.distance);
                const coreKnots=records.filter(r=>r.open&&!r.transition)
                    .map(r=>({distance:r.d,x:r.x,y:r.y}))
                    .sort((a,b)=>a.distance-b.distance);
                const transitionKnots=records.filter(r=>r.open&&r.transition)
                    .map(r=>({distance:r.d,x:r.x,y:r.y}))
                    .sort((a,b)=>a.distance-b.distance);

                window.starbladeMap2BuildingRoad={
                    groups:records,
                    knots,
                    coreKnots,
                    transitionKnots,
                    techOnly:true,
                    philosophy:'BUILDINGS_ARE_THE_ROAD'
                };

                let transitionMaxGapAfter=0;
                for(const seg of MAP2_SEGMENTS.filter(s=>s.kind==='TECH')){
                    const from=seg.from*MAP2_DISTANCE,to=seg.to*MAP2_DISTANCE;
                    const ks=knots.filter(k=>k.distance>=from&&k.distance<=to);
                    let prev=from;
                    for(const k of ks){transitionMaxGapAfter=Math.max(transitionMaxGapAfter,k.distance-prev);prev=k.distance;}
                    transitionMaxGapAfter=Math.max(transitionMaxGapAfter,to-prev);
                }

                map2VisualStageStats.transitionBuildingKnots=transitionKnots.length;
                map2VisualStageStats.transitionMaxGapAfter=transitionMaxGapAfter;
                map2VisualStageStats.routeBuildingGroups=records.length;
                map2VisualStageStats.routeBuildingShells=shells;
                map2VisualStageStats.routeBuildingApertures=apertures;
                map2VisualStageStats.routeBuildingShifted=shifted;
                map2VisualStageStats.routeBuildingMaxShift=maxShift;
                map2VisualStageStats.routeBuildingFramedApertures=framedApertures;
                return records;
            };

            // MAP2-25: through-building route modules.
            // A real complex is no longer represented by one centre aperture only.
            // We slice its visible Map4 mass along route depth and keep pilot-sized
            // real openings as entrance / interior / exit anchors. No geometry is
            // generated here: every anchor comes from an existing copied building.
            const map2ThroughApertureKind=a=>{
                if(!a)return 'OPENING';
                if(a.above&&a.below)return 'INTERIOR';
                if(a.above&&(a.left||a.right))return 'UNDERPASS';
                if(a.left&&a.right)return 'ALLEY';
                if((a.left||a.right)&&(a.below||a.above))return 'CANYON';
                return 'OPENING';
            };

            const map2BuildThroughBuildingRouteModules=()=>{
                const road=window.starbladeMap2BuildingRoad;
                if(!road?.groups?.length)return [];

                const logical=map2LogicalBuildingGroups()
                    .filter(g=>map2Segment(g.d).kind==='TECH')
                    .sort((a,b)=>a.d-b.d);
                const records=road.groups.filter(r=>r.open).sort((a,b)=>a.d-b.d);
                const modules=[];
                const moduleAnchors=[];
                let framedAnchors=0,deepModules=0,maxDepth=0;

                const recordAt=d=>records.reduce((best,r)=>
                    Math.abs(r.d-d)<Math.abs(best.d-d)?r:best,records[0]);

                logical.forEach((entry,index)=>{
                    const d=entry.d;
                    const rec=recordAt(d);
                    if(!rec||Math.abs(rec.d-d)>8)return;

                    const prevGap=index?d-logical[index-1].d:1500;
                    const nextGap=index<logical.length-1?logical[index+1].d-d:1500;
                    // Never let one complex own the neighbouring complex's approach.
                    const reach=THREE.MathUtils.clamp(Math.min(prevGap,nextGap)*.34,180,720);
                    const rawOffsets=[-1,-.72,-.42,0,.42,.72,1]
                        .map(v=>Math.round(v*reach));
                    const offsets=[...new Set(rawOffsets)].sort((a,b)=>a-b);
                    const samples=[];

                    for(const off of offsets){
                        const sd=d+off;
                        if(sd<0||sd>MAP2_DISTANCE||map2Segment(sd).kind!=='TECH')continue;
                        const preferred=map2BuildingPassageAt(sd);
                        const found=map2FindBuildingRoadAperture(entry.roots,sd,preferred);
                        if(!found.aperture||found.solids<1)continue;
                        const a=found.aperture;
                        samples.push({
                            distance:sd,offset:off,x:a.x,y:a.y,
                            framed:!!a.framed,directional:a.directional,
                            left:!!a.left,right:!!a.right,above:!!a.above,below:!!a.below,
                            solids:found.solids,kind:map2ThroughApertureKind(a)
                        });
                    }

                    const center=samples.reduce((best,q)=>
                        !best||Math.abs(q.offset)<Math.abs(best.offset)?q:best,null);
                    const neg=samples.filter(q=>q.offset<0).sort((a,b)=>a.offset-b.offset);
                    const pos=samples.filter(q=>q.offset>0).sort((a,b)=>b.offset-a.offset);
                    const entrance=neg.find(q=>q.framed)||neg[0]||null;
                    const exit=pos.find(q=>q.framed)||pos[0]||null;
                    if(!center||!entrance||!exit)return;

                    const depth=exit.distance-entrance.distance;
                    const framedCount=[entrance,center,exit].filter(q=>q.framed).length;
                    if(depth<300||framedCount<2)return;

                    const innerNeg=samples.filter(q=>q.offset<0&&q!==entrance&&q.framed)
                        .sort((a,b)=>Math.abs(a.offset)-Math.abs(b.offset))[0];
                    const innerPos=samples.filter(q=>q.offset>0&&q!==exit&&q.framed)
                        .sort((a,b)=>Math.abs(a.offset)-Math.abs(b.offset))[0];
                    const points=[entrance,innerNeg,center,innerPos,exit]
                        .filter(Boolean)
                        .sort((a,b)=>a.distance-b.distance)
                        .filter((q,i,arr)=>!i||q.distance-arr[i-1].distance>55);

                    const id='MAP2_THROUGH_'+modules.length;
                    points.forEach((q,pointIndex)=>{
                        q.moduleId=id;
                        q.role=pointIndex===0?'ENTRY':
                            pointIndex===points.length-1?'EXIT':
                            Math.abs(q.offset)<80?'CORE':'INTERIOR';
                        q.rootNames=entry.roots.map(r=>r.name);
                        if(q.framed)framedAnchors++;
                        if(Math.abs(q.offset)>70)moduleAnchors.push({...q});
                    });

                    for(const root of entry.roots){
                        root.userData.map2ThroughBuildingModule=id;
                        root.userData.map2ThroughEntrance=entrance.distance;
                        root.userData.map2ThroughExit=exit.distance;
                        root.userData.map2ThroughDepth=depth;
                    }

                    const module={
                        id,centerDistance:d,transition:entry.roots.some(r=>r.userData?.map2TransitionRoadClone),
                        rootNames:entry.roots.map(r=>r.name),
                        entrance:{...entrance},core:{...center},exit:{...exit},
                        points:points.map(q=>({...q})),
                        depth,
                        framedPoints:points.filter(q=>q.framed).length,
                        kind:map2ThroughApertureKind(center)
                    };
                    modules.push(module);
                    if(depth>=700)deepModules++;
                    maxDepth=Math.max(maxDepth,depth);
                });

                // Existing centre apertures stay authoritative at each complex centre.
                // Extra depth anchors bend the road through the real opening tube.
                const enriched=road.knots.map(k=>({...k,source:k.source||'BUILDING_CENTER'}));
                for(const a of moduleAnchors){
                    if(enriched.some(k=>Math.abs(k.distance-a.distance)<55))continue;
                    enriched.push({
                        distance:a.distance,x:a.x,y:a.y,
                        source:'THROUGH_BUILDING',moduleId:a.moduleId,role:a.role,
                        framed:a.framed,kind:a.kind
                    });
                }
                enriched.sort((a,b)=>a.distance-b.distance);
                road.knots=enriched;
                road.throughModules=modules;

                window.starbladeMap2ThroughRoute={
                    philosophy:'BUILDINGS_HAVE_ENTRANCE_INTERIOR_EXIT',
                    modules,
                    moduleAnchors,
                    routeAnchors:enriched,
                    techOnly:true
                };

                map2VisualStageStats.throughBuildingModules=modules.length;
                map2VisualStageStats.throughBuildingAnchors=moduleAnchors.length;
                map2VisualStageStats.throughBuildingFramedAnchors=framedAnchors;
                map2VisualStageStats.throughBuildingDeepModules=deepModules;
                map2VisualStageStats.throughBuildingMaxDepth=maxDepth;
                map2VisualStageStats.throughBuildingRouteKnots=enriched.length;
                return modules;
            };

            // MAP2-25: the copied Map4 architecture is now the real route.
            // Retire old generic Map2 obstacle meshes that physically cross that
            // real entrance/interior/exit tube. Both the obsolete legacy collider
            // and its visible generic mesh leave play; authored gate walls remain.
            // MAP2-26: long industrial building chains.
            // MAP2-25 proved that existing complexes have real entry/interior/exit
            // tubes. This pass fills the remaining open handoff distance ONLY with
            // additional exact Map4 W05 station shells. No procedural road box or
            // placeholder is introduced.
            const map2BridgeSafeDistance=(from,to,target,seed=0)=>{
                let best=target,bestScore=-Infinity;
                const span=Math.max(1,to-from);
                for(const delta of [0,-70,70,-140,140,-210,210]){
                    const d=THREE.MathUtils.clamp(target+delta,from+Math.min(110,span*.12),to-Math.min(110,span*.12));
                    if(map2Segment(d).kind!=='TECH')continue;
                    const gateClear=map2Gates.length?Math.min(...map2Gates.map(g=>Math.abs(g.distance-d))):99999;
                    const edgeClear=Math.min(d-from,to-d);
                    const score=Math.min(gateClear,850)+edgeClear*.18-Math.abs(delta)*.10+(seed%7)*.001;
                    if(score>bestScore){bestScore=score;best=d;}
                }
                return best;
            };

            const map2BridgeModuleFromRoot=(clone,d,targetX,targetY,leftModule,rightModule,ordinal)=>{
                const headingDx=rightModule.entrance.x-leftModule.exit.x;
                const headingDd=Math.max(1,rightModule.entrance.distance-leftModule.exit.distance);
                const yaw=THREE.MathUtils.clamp(
                    Math.atan2(headingDx,headingDd)*1.35,
                    -THREE.MathUtils.degToRad(14),
                    THREE.MathUtils.degToRad(14)
                );
                map2RotateBuildingGroupAroundRoute({d,roots:[clone]},yaw);

                let found=map2FindBuildingRoadAperture([clone],d,{x:targetX,y:targetY});
                if(!found.aperture)return null;
                map2MoveRouteBuildingGroup(
                    [clone],d,
                    targetX-found.aperture.x,
                    targetY-found.aperture.y
                );
                found=map2FindBuildingRoadAperture([clone],d,{x:targetX,y:targetY});
                if(!found.aperture)return null;

                const reach=230;
                const offsets=[-reach,-155,0,155,reach];
                const samples=[];
                for(const off of offsets){
                    const sd=d+off;
                    if(map2Segment(sd).kind!=='TECH')continue;
                    const t=THREE.MathUtils.clamp(
                        (sd-leftModule.exit.distance)/
                        Math.max(1,rightModule.entrance.distance-leftModule.exit.distance),
                        0,1
                    );
                    const preferred={
                        x:THREE.MathUtils.lerp(leftModule.exit.x,rightModule.entrance.x,t),
                        y:THREE.MathUtils.lerp(leftModule.exit.y,rightModule.entrance.y,t)
                    };
                    const q=map2FindBuildingRoadAperture([clone],sd,preferred);
                    if(!q.aperture||q.solids<1)continue;
                    samples.push({
                        distance:sd,offset:off,x:q.aperture.x,y:q.aperture.y,
                        framed:!!q.aperture.framed,
                        directional:q.aperture.directional,
                        left:!!q.aperture.left,right:!!q.aperture.right,
                        above:!!q.aperture.above,below:!!q.aperture.below,
                        solids:q.solids,kind:map2ThroughApertureKind(q.aperture)
                    });
                }

                const center=samples.reduce((best,q)=>
                    !best||Math.abs(q.offset)<Math.abs(best.offset)?q:best,null);
                const neg=samples.filter(q=>q.offset<0).sort((a,b)=>a.offset-b.offset);
                const pos=samples.filter(q=>q.offset>0).sort((a,b)=>b.offset-a.offset);
                const entry=neg.find(q=>q.framed)||neg[0]||null;
                const exit=pos.find(q=>q.framed)||pos[0]||null;
                if(!center||!entry||!exit)return null;
                const depth=exit.distance-entry.distance;
                if(depth<280)return null;

                const points=[entry,center,exit]
                    .sort((a,b)=>a.distance-b.distance)
                    .filter((q,i,arr)=>!i||q.distance-arr[i-1].distance>55);
                if(points.length<3)return null;

                const id='MAP2_CHAIN_BRIDGE_'+ordinal;
                points.forEach((q,i)=>{
                    q.moduleId=id;
                    q.role=i===0?'ENTRY':i===points.length-1?'EXIT':'INTERIOR';
                    q.rootNames=[clone.name];
                    q.source='THROUGH_BUILDING';
                    q.bridge=true;
                });
                clone.userData.map2LongChainBridge=true;
                clone.userData.map2LongChainBridgeOrdinal=ordinal;
                clone.userData.map2ThroughBuildingModule=id;
                clone.userData.map2ThroughEntrance=entry.distance;
                clone.userData.map2ThroughExit=exit.distance;
                clone.userData.map2ThroughDepth=depth;
                clone.userData.map2SequenceLaneX=center.x;
                clone.userData.map2SequenceLaneY=center.y;
                clone.traverse(o=>{
                    o.userData.map2LongChainBridge=true;
                    o.userData.map2LongChainBridgeOrdinal=ordinal;
                });

                return {
                    id,centerDistance:d,transition:false,bridge:true,
                    rootNames:[clone.name],
                    entrance:{...entry},core:{...center},exit:{...exit},
                    points:points.map(q=>({...q})),
                    depth,
                    framedPoints:points.filter(q=>q.framed).length,
                    kind:map2ThroughApertureKind(center)
                };
            };

            const map2SummarizeLongBuildingChains=(route,bridges)=>{
                const modules=route.modules.slice().sort((a,b)=>a.entrance.distance-b.entrance.distance);
                const pairs=[];
                for(let i=0;i<modules.length-1;i++){
                    const a=modules[i],b=modules[i+1];
                    const mid=(a.exit.distance+b.entrance.distance)/2;
                    if(map2Segment(a.exit.distance).kind!=='TECH'||
                       map2Segment(b.entrance.distance).kind!=='TECH'||
                       map2Segment(mid).kind!=='TECH')continue;
                    pairs.push({
                        a:a.id,b:b.id,
                        gap:Math.max(0,b.entrance.distance-a.exit.distance),
                        lateral:Math.abs(b.entrance.x-a.exit.x),
                        vertical:Math.abs(b.entrance.y-a.exit.y)
                    });
                }

                const chains=[];let current=[];
                const flush=()=>{if(current.length){chains.push(current);current=[];}};
                for(const m of modules){
                    if(map2Segment(m.centerDistance).kind!=='TECH'){flush();continue;}
                    if(!current.length){current=[m];continue;}
                    const prev=current[current.length-1];
                    const link=pairs.find(p=>p.a===prev.id&&p.b===m.id);
                    if(link&&link.gap<=700&&link.lateral<=115&&link.vertical<=95)current.push(m);
                    else{flush();current=[m];}
                }
                flush();

                const chainRows=chains.map(c=>({
                    count:c.length,
                    from:c[0].entrance.distance,
                    to:c[c.length-1].exit.distance,
                    span:c[c.length-1].exit.distance-c[0].entrance.distance,
                    bridgeCount:c.filter(m=>m.bridge).length
                })).sort((a,b)=>b.span-a.span);

                const techRanges=MAP2_SEGMENTS.filter(s=>s.kind==='TECH')
                    .map(s=>({from:s.from*MAP2_DISTANCE,to:s.to*MAP2_DISTANCE}));
                let covered=0,total=0;
                for(const range of techRanges){
                    total+=range.to-range.from;
                    const intervals=modules
                        .map(m=>[
                            Math.max(range.from,m.entrance.distance),
                            Math.min(range.to,m.exit.distance)
                        ])
                        .filter(([a,b])=>b>a)
                        .sort((a,b)=>a[0]-b[0]);
                    const merged=[];
                    for(const iv of intervals){
                        const last=merged[merged.length-1];
                        if(last&&iv[0]<=last[1])last[1]=Math.max(last[1],iv[1]);
                        else merged.push([...iv]);
                    }
                    covered+=merged.reduce((n,[a,b])=>n+b-a,0);
                }
                const coveragePct=total?covered/total*100:0;
                const maxGap=pairs.length?Math.max(...pairs.map(p=>p.gap)):0;
                const badLinks=pairs.filter(p=>p.gap>700||p.lateral>115||p.vertical>95).length;
                return {
                    bridges:bridges.length,
                    modules:modules.length,
                    pairs,
                    chains:chainRows,
                    longest:chainRows[0]||null,
                    coveragePct,maxGap,badLinks
                };
            };

            const map2AddLongIndustrialBuildingBridges=()=>{
                const route=window.starbladeMap2ThroughRoute;
                const road=window.starbladeMap2BuildingRoad;
                if(!route?.modules?.length||!road?.knots?.length)return [];

                const base=route.modules.slice().sort((a,b)=>a.entrance.distance-b.entrance.distance);
                const bridgeRequests=[];
                for(let i=0;i<base.length-1;i++){
                    const a=base[i],b=base[i+1];
                    const mid=(a.exit.distance+b.entrance.distance)/2;
                    if(map2Segment(a.exit.distance).kind!=='TECH'||
                       map2Segment(b.entrance.distance).kind!=='TECH'||
                       map2Segment(mid).kind!=='TECH')continue;

                    const gap=Math.max(0,b.entrance.distance-a.exit.distance);
                    const lateral=Math.abs(b.entrance.x-a.exit.x);
                    const vertical=Math.abs(b.entrance.y-a.exit.y);
                    let count=Math.max(
                        Math.max(0,Math.ceil(gap/700)-1),
                        Math.max(0,Math.ceil(lateral/115)-1),
                        Math.max(0,Math.ceil(vertical/95)-1)
                    );
                    if(gap>700&&count===0)count=1;
                    if((lateral>115||vertical>95)&&count===0)count=1;
                    count=Math.min(3,count);
                    if(!count)continue;
                    bridgeRequests.push({a,b,gap,lateral,vertical,count});
                }

                const bridges=[];
                let ordinal=0;
                for(const req of bridgeRequests){
                    for(let j=0;j<req.count;j++){
                        const t=(j+1)/(req.count+1);
                        const rawD=THREE.MathUtils.lerp(req.a.exit.distance,req.b.entrance.distance,t);
                        const d=map2BridgeSafeDistance(
                            req.a.exit.distance,req.b.entrance.distance,rawD,ordinal
                        );
                        if(map2Segment(d).kind!=='TECH')continue;
                        const x=THREE.MathUtils.lerp(req.a.exit.x,req.b.entrance.x,t);
                        const y=THREE.MathUtils.lerp(req.a.exit.y,req.b.entrance.y,t);
                        const sourceIndex=(ordinal*5+j*3)%6;
                        const clone=map2CloneExactMap4Station(sourceIndex,d,x,y);
                        clone.name=clone.name+'_CHAINBRIDGE_'+ordinal;
                        clone.userData.map2LongChainBridge=true;
                        clone.userData.map2LongChainBridgeFrom=req.a.id;
                        clone.userData.map2LongChainBridgeTo=req.b.id;

                        const module=map2BridgeModuleFromRoot(
                            clone,d,x,y,req.a,req.b,ordinal
                        );
                        if(!module){
                            clone.parent?.remove(clone);
                            ordinal++;
                            continue;
                        }
                        bridges.push(module);
                        ordinal++;
                    }
                }

                // All bridge modules are exact copied Map4 stations. Their real
                // aperture points become navigation anchors, but they do not alter
                // the historical 118 MAP2-19/22 base group accounting.
                for(const module of bridges){
                    route.modules.push(module);
                    for(const q of module.points){
                        const knot={
                            distance:q.distance,x:q.x,y:q.y,
                            source:'THROUGH_BUILDING',
                            moduleId:module.id,role:q.role,
                            framed:q.framed,kind:q.kind,bridge:true
                        };
                        route.moduleAnchors.push({...knot});
                        road.knots.push(knot);
                    }
                }
                route.modules.sort((a,b)=>a.entrance.distance-b.entrance.distance);
                road.knots.sort((a,b)=>a.distance-b.distance);
                route.routeAnchors=road.knots;

                const summary=map2SummarizeLongBuildingChains(route,bridges);
                window.starbladeMap2LongBuildingChains=summary;
                window.starbladeMap2ChainBridgeModules=bridges;

                map2VisualStageStats.longChainBridgeClones=bridges.length;
                map2VisualStageStats.longChainBridgeModules=bridges.length;
                map2VisualStageStats.longChainBridgeAnchors=bridges.reduce((n,m)=>n+m.points.length,0);
                map2VisualStageStats.longChainCoveragePct=summary.coveragePct;
                map2VisualStageStats.longChainLongestSpan=summary.longest?.span||0;
                map2VisualStageStats.longChainMaxGapAfter=summary.maxGap;
                map2VisualStageStats.longChainBadLinksAfter=summary.badLinks;

                // Refresh MAP2-25 aggregate telemetry after adding real bridge modules.
                map2VisualStageStats.throughBuildingModules=route.modules.length;
                map2VisualStageStats.throughBuildingAnchors=route.moduleAnchors.length;
                map2VisualStageStats.throughBuildingFramedAnchors=
                    route.modules.reduce((n,m)=>n+m.points.filter(q=>q.framed).length,0);
                map2VisualStageStats.throughBuildingDeepModules=
                    route.modules.filter(m=>m.depth>=700).length;
                map2VisualStageStats.throughBuildingMaxDepth=
                    Math.max(...route.modules.map(m=>m.depth));
                map2VisualStageStats.throughBuildingRouteKnots=road.knots.length;
                return bridges;
            };

