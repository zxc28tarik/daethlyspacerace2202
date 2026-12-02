            // MAP2-18: turn the real Map4 architecture already placed on Map2 into
            // actual course obstacles. Colliders are derived from visible building
            // mesh volumes, shrunk inward so contact occurs inside the rendered mass.
            // We keep one deliberately narrow, gate-aware passage through every TECH
            // stretch and never register building colliders inside FAST sections.
            const map2PreferredGateOpening=(gate,index)=>{
                if(!gate||!gate.openings?.length)return {x:0,y:-60};
                if(gate.openings.length===1)return gate.openings[0];
                // Alternate the two-option gates to create a readable slalom rather
                // than allowing the player to hold one side for the entire district.
                return gate.openings[(Math.floor(index/2)+index)%gate.openings.length];
            };
            const map2BuildingPassageAt=(d)=>{
                // MAP2-19: once building apertures have been organized, THEY are
                // the route. The old centre spline remains progress math only.
                const road=window.starbladeMap2BuildingRoad;
                if(road?.knots?.length){
                    const knots=road.knots;
                    if(d<=knots[0].distance)return {x:knots[0].x,y:knots[0].y};
                    if(d>=knots[knots.length-1].distance){
                        const k=knots[knots.length-1];
                        return {x:k.x,y:k.y};
                    }
                    let hi=1;
                    while(hi<knots.length&&knots[hi].distance<d)hi++;
                    const a=knots[hi-1],b=knots[hi];
                    const t=THREE.MathUtils.clamp((d-a.distance)/Math.max(1,b.distance-a.distance),0,1);
                    const smooth=t*t*(3-2*t);
                    return {
                        x:THREE.MathUtils.lerp(a.x,b.x,smooth),
                        y:THREE.MathUtils.lerp(a.y,b.y,smooth)
                    };
                }
                if(!map2Gates.length)return {x:0,y:-60};

                let next=map2Gates.findIndex(g=>g.distance>=d);
                if(next<0)next=map2Gates.length-1;
                const prev=Math.max(0,next-1);
                const a=map2Gates[prev],b=map2Gates[next];
                const pa=map2PreferredGateOpening(a,prev);
                const pb=map2PreferredGateOpening(b,next);
                if(a===b)return {x:pa.x,y:pa.y};

                const span=Math.max(1,b.distance-a.distance);
                const t=THREE.MathUtils.clamp((d-a.distance)/span,0,1);
                const baseX=THREE.MathUtils.lerp(pa.x,pb.x,t);
                const baseY=THREE.MathUtils.lerp(pa.y,pb.y,t);

                // Keep exact authored openings at both ends, but bend the middle
                // of each run left/right. Alternating bow direction turns the real
                // Map4 buildings into a readable S-course instead of a straight lane.
                const dir=((prev+Math.floor(prev/3))%2)?1:-1;
                const bow=Math.sin(Math.PI*t);
                const lateralBow=dir*118*bow;
                const verticalBow=28*Math.sin(Math.PI*2*t);
                return {
                    x:THREE.MathUtils.clamp(baseX+lateralBow,-205,205),
                    y:THREE.MathUtils.clamp(baseY+verticalBow,-190,135)
                };
            };
            // Expose the authored obstacle passage for QA and rival planning.
            // It is a read-only route function; the obstacles remain the actual
            // visible Map4 building meshes.
            window.starbladeMap2BuildingPassageAt=map2BuildingPassageAt;

            const map2ProjectedBoxAt=(box,d)=>{
                const frame=getRaceFrameAtDistance(d);
                const min=box.min,max=box.max;
                const corners=[
                    [min.x,min.y,min.z],[min.x,min.y,max.z],
                    [min.x,max.y,min.z],[min.x,max.y,max.z],
                    [max.x,min.y,min.z],[max.x,min.y,max.z],
                    [max.x,max.y,min.z],[max.x,max.y,max.z]
                ];
                let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;
                const p=new THREE.Vector3(),r=new THREE.Vector3();
                for(const c of corners){
                    p.set(c[0],c[1],c[2]);
                    r.copy(p).sub(frame.center);
                    const x=r.dot(frame.right),y=r.dot(frame.up),z=r.dot(frame.tangent);
                    minX=Math.min(minX,x);maxX=Math.max(maxX,x);
                    minY=Math.min(minY,y);maxY=Math.max(maxY,y);
                    minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
                }
                return {minX,maxX,minY,maxY,minZ,maxZ};
            };
            const map2ExactBuildingRoots=()=>{
                const roots=[];
                map2CourseGroup.traverse(o=>{
                    if(o.userData?.map2ExactMap4Clone&&o.name?.startsWith('MAP2_EXACT_MAP4_'))roots.push(o);
                    else if(o.userData?.map2ExactMap4CityClone&&o.name?.startsWith('MAP2_EXACT_MAP4_CITY_DISTRICT_AT_'))roots.push(o);
                    else if(o.userData?.map2ExactMap4LandmarkClone&&o.name?.startsWith('MAP2_EXACT_MAP4_LANDMARK_'))roots.push(o);
                    else if(o.userData?.map2ExactMap4CorridorClone&&o.name?.startsWith('MAP2_EXACT_MAP4_FINAL_CORRIDOR_AT_'))roots.push(o);
                    else if(o.userData?.map2ExactMap4IndustrialVisualPart&&o.name?.startsWith('MAP2_EXACT_MAP4_INDUSTRIAL_PART_'))roots.push(o);
                });
                return roots;
            };
            // MAP2-19: BUILDINGS ARE THE ROAD.
            // The hidden route spline is now only a technical progress backbone.
            // In TECH sectors the visible/traversable course is defined by real
            // openings inside the copied Map4 architecture itself.
            const map2BuildingRoadSampleXs=Array.from({length:21},(_,i)=>-700+i*70);
            const map2BuildingRoadSampleYs=Array.from({length:11},(_,i)=>-250+i*47);

            const map2CollectRouteSolids=(roots,d)=>{
                const solids=[];
                for(const root of roots){
                    root.updateMatrixWorld(true);
                    root.traverse(mesh=>{
                        if(!mesh.isMesh||mesh.isInstancedMesh||!mesh.visible)return;
                        const box=new THREE.Box3().setFromObject(mesh);
                        if(box.isEmpty())return;
                        const q=map2ProjectedBoxAt(box,d);
                        const hx=(q.maxX-q.minX)*.5;
                        const hy=(q.maxY-q.minY)*.5;
                        const hd=(q.maxZ-q.minZ)*.5;
                        // Ignore antennae, lights and facade trim. Route apertures
                        // are determined only by masses that can read as architecture.
                        if(hx<25||hy<24||hd<10)return;
                        if(q.maxZ<-420||q.minZ>420)return;
                        solids.push(q);
                    });
                }
                return solids;
            };

            const map2FindBuildingRoadAperture=(roots,d,preferred)=>{
                const solids=map2CollectRouteSolids(roots,d);
                const candidates=[];
                for(const x of map2BuildingRoadSampleXs){
                    for(const y of map2BuildingRoadSampleYs){
                        let blocked=false;
                        for(const q of solids){
                            const zOverlap=q.maxZ>=-255&&q.minZ<=255;
                            const xyOverlap=
                                x+42>=q.minX&&x-42<=q.maxX&&
                                y+36>=q.minY&&y-36<=q.maxY;
                            if(zOverlap&&xyOverlap){blocked=true;break;}
                        }
                        if(blocked)continue;

                        // An empty point is not enough. Prefer holes that are visibly
                        // framed by architecture: opposing walls, floor+ceiling, or a
                        // wall combined with overhead/underpass mass. This is what
                        // makes the building itself read as the road.
                        const zSolids=solids.filter(q=>q.maxZ>=-320&&q.minZ<=320);
                        const left=zSolids.some(q=>
                            q.maxX<=x-42&&x-q.maxX<360&&
                            q.maxY>=y-170&&q.minY<=y+170);
                        const right=zSolids.some(q=>
                            q.minX>=x+42&&q.minX-x<360&&
                            q.maxY>=y-170&&q.minY<=y+170);
                        const above=zSolids.some(q=>
                            q.minY>=y+36&&q.minY-y<300&&
                            q.maxX>=x-240&&q.minX<=x+240);
                        const below=zSolids.some(q=>
                            q.maxY<=y-36&&y-q.maxY<300&&
                            q.maxX>=x-240&&q.minX<=x+240);
                        const framed=(left&&right)||(above&&below)||((left||right)&&(above||below));
                        const directional=(left?1:0)+(right?1:0)+(above?1:0)+(below?1:0);

                        // The preferred point only controls continuity between
                        // complexes. Framing dominates the score so a wide empty
                        // courtyard never beats a real hangar/canyon/underpass.
                        const dx=x-preferred.x,dy=y-preferred.y;
                        const centreBias=Math.abs(x)*.035+Math.abs(y+55)*.02;
                        const framePenalty=framed?0:(directional>=2?110:directional===1?230:420);
                        candidates.push({x,y,left,right,above,below,framed,directional,
                            score:framePenalty+Math.hypot(dx,dy*.72)+centreBias});
                    }
                }
                candidates.sort((a,b)=>a.score-b.score);
                return {aperture:candidates[0]||null,solids:solids.length,choices:candidates.length};
            };

            const map2MoveRouteBuildingGroup=(roots,d,dx,dy)=>{
                const frame=getRaceFrameAtDistance(d);
                const worldDelta=frame.right.clone().multiplyScalar(dx)
                    .addScaledVector(frame.up,dy);
                for(const root of roots){
                    if(!root.parent)continue;
                    root.parent.updateMatrixWorld(true);
                    root.updateMatrixWorld(true);
                    const worldPos=root.getWorldPosition(new THREE.Vector3()).add(worldDelta);
                    root.position.copy(root.parent.worldToLocal(worldPos));
                    root.updateMatrix();
                    root.updateMatrixWorld(true);
                    root.userData.map2BuildingIsRoad=true;
                    root.userData.map2RoadShiftX=(root.userData.map2RoadShiftX||0)+dx;
                    root.userData.map2RoadShiftY=(root.userData.map2RoadShiftY||0)+dy;
                }
            };

            // MAP2-20: compact existing real building groups into continuous TECH chains.
            // No new geometry is created. We re-space the already copied Map4
            // complexes longitudinally so one building opening hands the player
            // directly to the next instead of leaving multi-kilometre empty flights.
            const map2LogicalBuildingGroups=()=>{
                const all=map2ExactBuildingRoots()
                    .filter(root=>{
                        const d=Number(root.userData?.map2TargetDistance);
                        return Number.isFinite(d)&&map2Segment(d).kind==='TECH';
                    });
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
                return groups.map(roots=>({
                    roots,
                    d:roots.reduce((n,r)=>n+Number(r.userData.map2TargetDistance),0)/roots.length
                })).sort((a,b)=>a.d-b.d);
            };

            const map2MoveBuildingGroupAlongRoute=(entry,newD)=>{
                const oldD=entry.d;
                const shift=newD-oldD;
                if(Math.abs(shift)<1)return 0;

                // Transform the complete authored composition from its old route
                // frame into the new one. This rotates it with the curve instead of
                // merely sliding it through world space.
                const delta=map2FrameMatrix(newD,0,0)
                    .multiply(map2FrameMatrix(oldD,0,0).invert());

                for(const root of entry.roots){
                    root.parent?.updateMatrixWorld(true);
                    root.updateMatrixWorld(true);
                    const newWorld=delta.clone().multiply(root.matrixWorld);
                    const oldRootD=Number(root.userData.map2TargetDistance);
                    const newRootD=oldRootD+shift;
                    const newParent=sectionAt(newRootD);
                    newParent.updateMatrixWorld(true);
                    newParent.add(root);
                    const local=newParent.matrixWorld.clone().invert().multiply(newWorld);
                    local.decompose(root.position,root.quaternion,root.scale);
                    root.matrixAutoUpdate=true;
                    root.updateMatrix();
                    root.updateMatrixWorld(true);

                    root.userData.map2ChainCompacted=true;
                    root.userData.map2ChainOriginalDistance=
                        Number.isFinite(root.userData.map2ChainOriginalDistance)
                            ? root.userData.map2ChainOriginalDistance
                            : oldRootD;
                    root.userData.map2TargetDistance=newRootD;
                    if(Number.isFinite(root.userData.map2ChunkCenter))
                        root.userData.map2ChunkCenter+=shift;
                }
                entry.d=newD;
                return Math.abs(shift);
            };

            const map2RouteGroupGapStats=(groups,ranges)=>{
                let maxGap=0;
                const details=[];
                for(const range of ranges){
                    const inside=groups.filter(g=>g.d>=range.from&&g.d<=range.to)
                        .sort((a,b)=>a.d-b.d);
                    let prev=range.from;
                    for(const g of inside){
                        const gap=g.d-prev;
                        maxGap=Math.max(maxGap,gap);
                        details.push(gap);
                        prev=g.d;
                    }
                    const tail=range.to-prev;
                    maxGap=Math.max(maxGap,tail);
                    details.push(tail);
                }
                return {maxGap,details};
            };

            const map2CompactBuildingRoadChains=()=>{
                const groups=map2LogicalBuildingGroups();
                const ranges=MAP2_SEGMENTS.filter(s=>s.kind==='TECH').map(s=>({
                    from:s.from*MAP2_DISTANCE,
                    to:s.to*MAP2_DISTANCE
                }));
                const before=map2RouteGroupGapStats(groups,ranges);
                let moved=0,maxShift=0;

                for(const range of ranges){
                    const inside=groups.filter(g=>g.d>=range.from&&g.d<=range.to)
                        .sort((a,b)=>a.d-b.d);
                    if(!inside.length)continue;

                    // Keep a short readable entry/exit breath, then distribute every
                    // existing complex evenly. This produces ~1.9-2.2 km aperture
                    // cadence without duplicating a single building.
                    const margin=900;
                    const first=range.from+margin;
                    const last=range.to-margin;
                    inside.forEach((entry,i)=>{
                        const t=inside.length<=1?.5:i/(inside.length-1);
                        const target=THREE.MathUtils.lerp(first,last,t);
                        const shift=map2MoveBuildingGroupAlongRoute(entry,target);
                        if(shift>1){moved++;maxShift=Math.max(maxShift,shift);}
                    });
                }

                groups.sort((a,b)=>a.d-b.d);
                const after=map2RouteGroupGapStats(groups,ranges);
                window.starbladeMap2BuildingChainCompaction={
                    groups:groups.length,
                    moved,
                    maxShift,
                    maxGapBefore:before.maxGap,
                    maxGapAfter:after.maxGap,
                    ranges:ranges.map(r=>{
                        const inside=groups.filter(g=>g.d>=r.from&&g.d<=r.to).sort((a,b)=>a.d-b.d);
                        return {
                            from:r.from,to:r.to,count:inside.length,
                            distances:inside.map(g=>g.d)
                        };
                    })
                };
                map2VisualStageStats.chainCompactedGroups=groups.length;
                map2VisualStageStats.chainLongitudinalMoves=moved;
                map2VisualStageStats.chainMaxShift=maxShift;
                map2VisualStageStats.chainMaxGapBefore=before.maxGap;
                map2VisualStageStats.chainMaxGapAfter=after.maxGap;
                return groups;
            };

            // MAP2-21: authored building sequences.
            // MAP2-20 gave us continuous cadence. This pass gives that cadence
            // gameplay grammar: city canyon, factory slalom, low plant run,
            // spaceport run, corridor knife and launch exit.
            const map2SequenceTypeOf=(entry)=>{
                const names=entry.roots.map(r=>r.name).join('|');
                if(/CITY_DISTRICT/i.test(names))return 'CITY';
                if(/FINAL_CORRIDOR/i.test(names))return 'CORRIDOR';
                if(/INDUSTRIAL_PART/i.test(names))return 'INDUSTRIAL';
                if(/SPACEPORT|LAUNCH/i.test(names))return 'SPACEPORT';
                if(/REFINERY|FACTORY|POWER/i.test(names))return 'PLANT';
                if(/STONEGATE|OBSERVATION|OUTPOST/i.test(names))return 'LANDMARK';
                if(/W05_INDUSTRY_STATION/i.test(names))return 'STATION';
                return 'OTHER';
            };

            const map2AuthoredSequenceDefs=[
                [
                    {
                        name:'CITY_GATE',
                        types:['LANDMARK','CITY','STATION','INDUSTRIAL','LANDMARK','STATION','STATION','STATION'],
                        x:[-70,-105,-35,80,105,35,-70,-20],
                        y:[-35,-96,-42,-116,-54,-104,-44,-88]
                    },
                    {
                        name:'REFINERY_SLALOM',
                        types:['PLANT','STATION','STATION','INDUSTRIAL','STATION','PLANT','STATION','STATION'],
                        x:[85,112,35,-90,-118,-30,75,105],
                        y:[-24,-88,-36,-108,-52,-20,-94,-42]
                    },
                    {
                        name:'LOW_FACTORY_RUN',
                        types:['CITY','STATION','STATION','PLANT','STATION','INDUSTRIAL','STATION','STATION'],
                        x:[-45,45,105,42,-65,-115,-48,25],
                        y:[-126,-82,-132,-76,-122,-68,-116,-86]
                    },
                    {
                        name:'CITY_EXIT_CANYON',
                        types:['CITY','STATION','STATION','STATION','STATION','STATION','STATION','STATION'],
                        x:[72,22,-82,-108,-38,62,108,18],
                        y:[-42,-94,-48,-108,-54,-28,-88,-46]
                    }
                ],
                [
                    {
                        name:'OUTPOST_ENTRY',
                        types:['LANDMARK','STATION','CITY','STATION','INDUSTRIAL','STATION','STATION'],
                        x:[20,-72,-108,-42,58,102,28],
                        y:[-42,-96,-48,-110,-56,-92,-44]
                    },
                    {
                        name:'SPACEPORT_RUN',
                        types:['SPACEPORT','STATION','STATION','STATION','CITY','STATION','STATION'],
                        x:[-98,-48,22,88,112,52,-32],
                        y:[-28,-82,-38,-102,-24,-88,-44]
                    },
                    {
                        name:'CORRIDOR_KNIFE',
                        types:['CORRIDOR','STATION','INDUSTRIAL','STATION','STATION','STATION','STATION'],
                        x:[92,42,-72,-112,-62,38,92],
                        y:[-58,-112,-66,-124,-72,-34,-92]
                    },
                    {
                        name:'LAUNCH_EXIT',
                        types:['SPACEPORT','STATION','STATION','STATION','STATION','STATION','STATION'],
                        x:[-82,-22,62,108,48,-42,-98],
                        y:[-30,-86,-38,-104,-46,-94,-48]
                    }
                ]
            ];

            const map2ArrangeAuthoredBuildingSequences=()=>{
                const groups=map2LogicalBuildingGroups();
                const ranges=MAP2_SEGMENTS.filter(s=>s.kind==='TECH').map(s=>({
                    from:s.from*MAP2_DISTANCE,
                    to:s.to*MAP2_DISTANCE
                }));
                const plan=[];
                let reordered=0,laneSwings=0,verticalSwings=0;

                ranges.forEach((range,rangeIndex)=>{
                    const inside=groups.filter(g=>g.d>=range.from&&g.d<=range.to)
                        .sort((a,b)=>a.d-b.d);
                    const defs=map2AuthoredSequenceDefs[rangeIndex];
                    const expected=defs.flatMap(def=>def.types);
                    if(expected.length!==inside.length){
                        console.warn('MAP2-21 sequence/group mismatch',rangeIndex,expected.length,inside.length);
                        return;
                    }

                    const buckets=new Map();
                    for(const entry of inside){
                        const type=map2SequenceTypeOf(entry);
                        if(!buckets.has(type))buckets.set(type,[]);
                        buckets.get(type).push(entry);
                    }

                    const slots=[];
                    let slotIndex=0;
                    let stationTake=0;
                    const margin=900;
                    const first=range.from+margin;
                    const last=range.to-margin;
                    defs.forEach((def,sequenceIndex)=>{
                        def.types.forEach((type,localIndex)=>{
                            const bucket=buckets.get(type)||[];
                            const entry=(type==='STATION'&&bucket.length>1)
                                ? ((stationTake++%2===0)?bucket.shift():bucket.pop())
                                : bucket.shift();
                            if(!entry){
                                console.warn('MAP2-21 missing type',type,'for',def.name);
                                return;
                            }
                            const t=inside.length<=1?.5:slotIndex/(inside.length-1);
                            const target=THREE.MathUtils.lerp(first,last,t);
                            const oldD=entry.d;
                            map2MoveBuildingGroupAlongRoute(entry,target);
                            if(Math.abs(oldD-target)>50)reordered++;

                            const laneX=def.x[localIndex];
                            const laneY=def.y[localIndex];
                            for(const root of entry.roots){
                                root.userData.map2SequenceName=def.name;
                                root.userData.map2SequenceIndex=sequenceIndex;
                                root.userData.map2SequenceSlot=localIndex;
                                root.userData.map2SequenceLaneX=laneX;
                                root.userData.map2SequenceLaneY=laneY;
                                root.userData.map2SequenceType=type;
                            }

                            const prev=slots[slots.length-1];
                            if(prev){
                                if(Math.sign(prev.x)!==Math.sign(laneX)&&Math.abs(prev.x-laneX)>=90)laneSwings++;
                                if(Math.abs(prev.y-laneY)>=38)verticalSwings++;
                            }
                            slots.push({
                                distance:target,type,sequence:def.name,
                                sequenceIndex,slot:localIndex,x:laneX,y:laneY,
                                roots:entry.roots.map(r=>r.name)
                            });
                            slotIndex++;
                        });
                    });
                    plan.push({rangeIndex,from:range.from,to:range.to,slots});
                });

                window.starbladeMap2AuthoredSequences={
                    plan,
                    sequenceCount:plan.reduce((n,p)=>n+new Set(p.slots.map(s=>s.sequence)).size,0),
                    reordered,
                    laneSwings,
                    verticalSwings
                };
                map2VisualStageStats.authoredSequences=window.starbladeMap2AuthoredSequences.sequenceCount;
                map2VisualStageStats.sequenceReorderedGroups=reordered;
                map2VisualStageStats.sequenceLaneSwings=laneSwings;
                map2VisualStageStats.sequenceVerticalSwings=verticalSwings;
                return plan;
            };

            // MAP2-22: transition building handoffs.
            // The authored MAP2-21 complexes remain the major beats, but one extra
            // genuine Map4 W05 station is inserted between adjacent beats inside
            // each sequence. This halves the empty flight between real buildings.
            const map2TransitionSafeDistance=(a,b,seed=0)=>{
                const lo=a+(b-a)*.32,hi=a+(b-a)*.68;
                let best=(a+b)*.5,bestClear=-Infinity;
                for(let i=0;i<=8;i++){
                    const t=i/8;
                    const d=THREE.MathUtils.lerp(lo,hi,t);
                    if(map2Segment(d).kind!=='TECH')continue;
                    const gateClear=map2Gates.length
                        ? Math.min(...map2Gates.map(g=>Math.abs(g.distance-d)))
                        : 99999;
                    const edgeClear=Math.min(d-a,b-d);
                    // Prefer positions away from existing authored gate collision,
                    // then favour the midpoint for even visual cadence.
                    const score=Math.min(gateClear,900)+edgeClear*.20-Math.abs(t-.5)*35+(seed%3)*.01;
                    if(score>bestClear){bestClear=score;best=d;}
                }
                return best;
            };

            const map2AddTransitionBuildingHandoffs=()=>{
                const authored=window.starbladeMap2AuthoredSequences;
                if(!authored?.plan?.length)return [];
                const transitions=[];
                let ordinal=0,maxBefore=0;

                for(const range of authored.plan){
                    const slots=range.slots.slice().sort((a,b)=>a.distance-b.distance);
                    for(let i=0;i<slots.length-1;i++){
                        const a=slots[i],b=slots[i+1];
                        // Bridge sequence boundaries too: TECH should feel like one
                        // continuous built environment. Only the actual FAST sectors
                        // are allowed to break the building chain.
                        const gap=b.distance-a.distance;
                        maxBefore=Math.max(maxBefore,gap);
                        const d=map2TransitionSafeDistance(a.distance,b.distance,ordinal);
                        if(map2Segment(d).kind!=='TECH')continue;

                        const midpointX=(a.x+b.x)*.5;
                        const midpointY=(a.y+b.y)*.5;
                        const lateralKick=((ordinal+range.rangeIndex)%2?1:-1)*24;
                        const verticalKick=(ordinal%3===1?-14:(ordinal%3===2?12:0));
                        const x=THREE.MathUtils.clamp(midpointX+lateralKick,-132,132);
                        const y=THREE.MathUtils.clamp(midpointY+verticalKick,-138,72);

                        // This is an actual final Map4 W05 station clone, not a box
                        // or procedural obstacle. The existing source geometry and
                        // materials are reused exactly.
                        const sourceIndex=(ordinal*5+range.rangeIndex*2)%6;
                        const clone=map2CloneExactMap4Station(sourceIndex,d,x,y);
                        clone.name=clone.name+'_HANDOFF_'+ordinal;
                        clone.userData.map2TransitionRoadClone=true;
                        clone.userData.map2TransitionFrom=a.sequence;
                        clone.userData.map2TransitionTo=b.sequence;
                        clone.userData.map2TransitionBoundary=a.sequence!==b.sequence;
                        clone.userData.map2TransitionOrdinal=ordinal;
                        clone.userData.map2SequenceLaneX=x;
                        clone.userData.map2SequenceLaneY=y;
                        clone.traverse(o=>{
                            o.userData.map2TransitionRoadClone=true;
                            o.userData.map2TransitionOrdinal=ordinal;
                        });
                        transitions.push({
                            distance:d,x,y,sourceIndex,
                            sequence:a.sequence,toSequence:b.sequence,
                            boundary:a.sequence!==b.sequence,
                            name:clone.name
                        });
                        ordinal++;
                    }
                }

                window.starbladeMap2TransitionBuildings=transitions;
                map2VisualStageStats.transitionBuildingClones=transitions.length;
                map2VisualStageStats.transitionMaxGapBefore=maxBefore;
                return transitions;
            };

            // MAP2-23: architectural handoff alignment.
            // Buildings no longer only occupy the correct route positions; their
            // complete authored shells are yawed toward the next real opening so
            // entrances, canyons and underpasses visually hand the player forward.
            const map2RotateBuildingGroupAroundRoute=(entry,yaw)=>{
                if(Math.abs(yaw)<.002)return 0;
                const pivot=map2FrameMatrix(entry.d,0,0);
                const delta=pivot.clone()
                    .multiply(new THREE.Matrix4().makeRotationY(yaw))
                    .multiply(pivot.clone().invert());

                for(const root of entry.roots){
                    root.parent?.updateMatrixWorld(true);
                    root.updateMatrixWorld(true);
                    const newWorld=delta.clone().multiply(root.matrixWorld);
                    const parent=root.parent;
                    const local=parent.matrixWorld.clone().invert().multiply(newWorld);
                    local.decompose(root.position,root.quaternion,root.scale);
                    root.matrixAutoUpdate=true;
                    root.updateMatrix();
                    root.updateMatrixWorld(true);
                    root.userData.map2ArchitecturalAligned=true;
                    root.userData.map2ArchitecturalYaw=yaw;
                }
                return Math.abs(yaw);
            };

            const map2ArchitecturalLaneHint=(entry)=>{
                const root=entry.roots.find(r=>
                    Number.isFinite(r.userData?.map2SequenceLaneX)&&
                    Number.isFinite(r.userData?.map2SequenceLaneY)
                );
                return {
                    x:root?.userData?.map2SequenceLaneX||0,
                    y:root?.userData?.map2SequenceLaneY??-55
                };
            };

