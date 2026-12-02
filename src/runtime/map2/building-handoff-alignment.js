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
