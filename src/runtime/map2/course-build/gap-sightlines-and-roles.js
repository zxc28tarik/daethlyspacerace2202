            // MAP2-35: architectural decision sightlines.
            // Multi-route choices must read from the architecture itself, not from
            // floating arrows or a painted road. After the full course exists, toe
            // the real Map4 shells framing SPLIT_GATE / MULTI_HUB complexes slightly
            // outward. Every accepted change must preserve ALL validated branches.
            const map2ShapeDecisionSightlines=()=>{
                const play=window.starbladeMap2PlayablePassages;
                const physical=window.starbladeMap2BuildingColliders||[];
                const gap=window.starbladeMap2GapBlockSystem;
                if(!play?.complexes?.length||!gap?.blocks?.length||!physical.length)return null;

                const roots=map2ExactBuildingRoots();
                const rootByName=new Map(roots.map(r=>[r.name,r]));
                let shapedRoots=0,rejectedRoots=0,maxYaw=0;
                const rows=[];

                const refreshCollider=o=>{
                    const root=rootByName.get(o.sourceRoot);
                    if(!root||!o.mesh)return;
                    root.updateMatrixWorld(true);
                    const box=new THREE.Box3().setFromObject(o.mesh);
                    if(box.isEmpty())return;
                    const d=Number(o.routeProgress);
                    if(!Number.isFinite(d))return;
                    const q=map2ProjectedBoxAt(box,d);
                    o.laneX=(q.minX+q.maxX)*.5;
                    o.laneY=(q.minY+q.maxY)*.5;
                    o.halfX=Math.min(215,Math.max(22,(q.maxX-q.minX)*.5*.78));
                    o.halfY=Math.min(205,Math.max(22,(q.maxY-q.minY)*.5*.78));
                    o.halfDepth=Math.min(230,Math.max(10,(q.maxZ-q.minZ)*.5*.72));
                    o.radius=Math.hypot(o.halfX,o.halfY,o.halfDepth);
                };
                const refreshRoot=name=>{
                    physical.filter(o=>o.sourceRoot===name).forEach(refreshCollider);
                };
                const routeBlocked=complex=>{
                    for(const passage of complex.passages){
                        const nodes=passage.nodes;
                        for(let i=1;i<nodes.length;i++){
                            if(physical.some(o=>o.active!==false&&
                                courseSegmentTouch(o,nodes[i-1],nodes[i],10.5)))
                                return true;
                        }
                    }
                    return false;
                };

                // MAP2-38: guard the primary through-building route as well as
                // alternate branches. Match the independent MAP2-28 audit,
                // including all colliders (not just those tagged active).
                const primarySegments=[];
                for(const m of (window.starbladeMap2ThroughRoute?.modules||[]).filter(m=>m.chicane)){
                    let prev=null;
                    for(let d=m.entrance.distance;d<=m.exit.distance+1;d+=70){
                        const dd=Math.min(d,m.exit.distance);
                        const q=map2BuildingPassageAt(dd);
                        const node={routeProgress:dd,laneX:q.x,laneY:q.y};
                        if(prev)primarySegments.push({id:m.id,a:prev,b:node});
                        prev=node;
                    }
                }
                const primaryBlocked=()=>new Set(primarySegments.filter(v=>
                    physical.some(o=>courseSegmentTouch(o,v.a,v.b,12.5))).map(v=>v.id));
                const preexistingPrimary=primaryBlocked();
                let primaryRejected=0;
                const primaryRejections=[];
                for(const complex of play.complexes){
                    const block=gap.blocks.find(b=>b.id===complex.id);
                    if(!block)continue;
                    const blockRoots=block.rootNames.map(n=>rootByName.get(n)).filter(Boolean);
                    const accepted=[];
                    blockRoots.forEach((root,ri)=>{
                        // MULTI_HUB gets a little more visual fan than SPLIT_GATE.
                        const base=complex.passages.length>=3?5.2:3.8;
                        const laneHint=Number(root.userData?.map2SequenceLaneX ??
                                              root.userData?.map2RoadApertureX ?? 0);
                        // If both roots share a near-zero hint, alternate signs.
                        const sign=Math.abs(laneHint)>22?Math.sign(laneHint):(ri%2?1:-1);
                        // Outward toe: left mass opens left, right mass opens right.
                        const old=root.quaternion.clone();
                        const colliderState=physical.filter(o=>o.sourceRoot===root.name).map(o=>({
                            o,fields:Object.fromEntries(['laneX','laneY','halfX','halfY','halfDepth','radius'].map(k=>[k,o[k]]))
                        }));
                        const restore=()=>{
                            root.quaternion.copy(old);
                            root.updateMatrix();root.updateMatrixWorld(true);
                            colliderState.forEach(({o,fields})=>Object.assign(o,fields));
                        };
                        let deg=0;
                        for(const factor of [1,.5,.25]){
                            restore();
                            const candidate=sign*base*factor;
                            root.rotateY(THREE.MathUtils.degToRad(candidate));
                            root.updateMatrix();root.updateMatrixWorld(true);
                            refreshRoot(root.name);
                            const mainHits=[...primaryBlocked()].filter(id=>!preexistingPrimary.has(id));
                            if(mainHits.length){
                                primaryRejected++;
                                primaryRejections.push({root:root.name,yaw:candidate,modules:mainHits});
                                continue;
                            }
                            if(play.complexes.some(routeBlocked))continue;
                            deg=candidate;
                            break;
                        }
                        if(!deg){
                            restore();
                            rejectedRoots++;
                            return;
                        }
                        root.userData.map2DecisionSightline=true;
                        root.userData.map2DecisionSightlineYawDeg=deg;
                        root.userData.map2DecisionComplex=complex.id;
                        accepted.push({name:root.name,yawDeg:deg});
                        shapedRoots++;
                        maxYaw=Math.max(maxYaw,Math.abs(deg));
                    });

                    const focus=complex.focusDistance;
                    const branchCenters=complex.passages.map(p=>p.nodes[
                        Math.floor(p.nodes.length/2)
                    ]);
                    let minSeparation=Infinity;
                    for(let i=0;i<branchCenters.length;i++)
                        for(let j=i+1;j<branchCenters.length;j++)
                            minSeparation=Math.min(minSeparation,Math.hypot(
                                branchCenters[i].laneX-branchCenters[j].laneX,
                                branchCenters[i].laneY-branchCenters[j].laneY
                            ));
                    if(!Number.isFinite(minSeparation))minSeparation=0;
                    // Decision lead is deliberately not identical everywhere.
                    const lead=complex.passages.length>=3?
                        THREE.MathUtils.clamp(block.span*.31,240,520):
                        THREE.MathUtils.clamp(block.span*.26,190,430);
                    complex.decisionLeadDistance=Math.max(block.from,focus-lead);
                    complex.minBranchSeparation=minSeparation;
                    const revealDistance=focus-complex.decisionLeadDistance;
                    complex.sightlineClass=
                        revealDistance>=340?'WIDE_READ':
                        revealDistance>=220?'CLEAR_SPLIT':'LATE_REVEAL';
                    complex.revealDistance=revealDistance;
                    complex.sightlineRoots=accepted;
                    rows.push({
                        id:complex.id,passages:complex.passages.length,
                        roots:blockRoots.length,accepted:accepted.length,
                        minBranchSeparation:minSeparation,sightlineClass:complex.sightlineClass,
                        decisionLeadDistance:complex.decisionLeadDistance,revealDistance:complex.revealDistance,
                        yaws:accepted.map(x=>x.yawDeg)
                    });
                }

                // Measure actual architectural visibility independently from authored
                // lead distances. This runs once at course construction, not per frame.
                // World-space rays are tested against the original Map4 shell meshes.
                const rootBounds=roots.map(root=>{
                    root.updateMatrixWorld(true);
                    return {root,box:new THREE.Box3().setFromObject(root)};
                }).filter(x=>!x.box.isEmpty());
                const raycaster=new THREE.Raycaster();
                const worldAt=(d,x,y)=>{
                    const f=getRaceFrameAtDistance(d);
                    return f.center.clone().addScaledVector(f.right,x).addScaledVector(f.up,y);
                };
                const visible=(origin,target)=>{
                    const direction=target.clone().sub(origin);
                    const length=direction.length();
                    if(length<1)return true;
                    raycaster.set(origin,direction.multiplyScalar(1/length));
                    raycaster.near=0.5;
                    raycaster.far=Math.max(.5,length-6);
                    for(const entry of rootBounds){
                        if(!raycaster.ray.intersectsBox(entry.box))continue;
                        const hits=raycaster.intersectObject(entry.root,true);
                        if(hits.some(h=>h.distance<raycaster.far))return false;
                    }
                    return true;
                };
                for(const complex of play.complexes){
                    const row=rows.find(r=>r.id===complex.id);
                    if(!row)continue;
                    const focus=complex.focusDistance;
                    const available=Math.min(720,Math.max(0,focus-complex.from));
                    const distances=Array.from(new Set([40,80,120,160,220,280,340,430,520,620,720,available]
                        .filter(d=>d>0&&d<=available))).sort((a,b)=>a-b);
                    const probes=distances.map(distance=>{
                        const d=focus-distance;
                        const q=map2BuildingPassageAt(d);
                        const f=getRaceFrameAtDistance(d);
                        const origin=worldAt(d,q.x,q.y+5.1).addScaledVector(f.tangent,-18.2);
                        const visibleIds=[];
                        for(const passage of complex.passages){
                            const center=passage.nodes.reduce((a,b)=>
                                Math.abs(b.routeProgress-focus)<Math.abs(a.routeProgress-focus)?b:a);
                            // Center plus two lateral samples: a tiny slit alone is
                            // not enough to count the opening as visually readable.
                            const offset=Math.min(36,Math.max(8,Number(passage.width||0)*.15));
                            const targets=[-offset,0,offset].map(dx=>
                                worldAt(center.routeProgress,center.laneX+dx,center.laneY));
                            const inView=targets.map(target=>{
                                const v=target.clone().sub(origin);
                                const forward=v.dot(f.tangent);
                                return forward>0&&Math.abs(v.dot(f.right))<=forward*1.2&&
                                    Math.abs(v.dot(f.up))<=forward*.67&&visible(origin,target);
                            });
                            if(inView[1]&&(inView[0]||inView[2]))visibleIds.push(passage.id);
                        }
                        return {distance,visibleIds,allVisible:visibleIds.length===complex.passages.length};
                    });
                    const branches=complex.passages.map(p=>{
                        const seen=probes.filter(q=>q.visibleIds.includes(p.id));
                        return {id:p.id,maxVisibleDistance:Math.max(0,...seen.map(q=>q.distance))};
                    });
                    const all=probes.filter(q=>q.allVisible);
                    const measuredAllVisibleDistance=Math.max(0,...all.map(q=>q.distance));
                    const observedClass=measuredAllVisibleDistance>=340?'WIDE_READ':
                        measuredAllVisibleDistance>=220?'CLEAR_SPLIT':
                        measuredAllVisibleDistance>0?'LATE_REVEAL':'OCCLUDED';
                    // Distinguish visibility of the deep opening from visibility
                    // of an already-separated branch approach. A bend can hide
                    // the deep aperture even when a pilot sees where to turn.
                    const at=(p,d)=>{
                        const n=p.nodes;
                        if(d<n[0].routeProgress||d>n[n.length-1].routeProgress)return null;
                        let i=1;
                        while(i<n.length-1&&n[i].routeProgress<d)i++;
                        const a=n[i-1],b=n[i];
                        const t=THREE.MathUtils.clamp((d-a.routeProgress)/Math.max(1,b.routeProgress-a.routeProgress),0,1);
                        return {x:THREE.MathUtils.lerp(a.laneX,b.laneX,t),y:THREE.MathUtils.lerp(a.laneY,b.laneY,t)};
                    };
                    const commonStart=Math.max(...complex.passages.map(p=>p.start));
                    const splitSamples=[];
                    for(let d=commonStart;d<focus;d+=25){
                        const points=complex.passages.map(p=>at(p,d));
                        if(points.some(p=>!p))continue;
                        let sep=Infinity;
                        for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)
                            sep=Math.min(sep,Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y));
                        if(sep>=75)splitSamples.push({d,points,sep});
                    }
                    const split=splitSamples[0]||null;
                    const approachProbes=[];
                    if(split){
                        // Sample before the first visible spatial separation, not
                        // after the pilot is already committed to an opening.
                        for(const lead of [60,120,220,340,480]){
                            const d=split.d-lead;
                            if(d<0||map2Segment(d).kind!=='TECH')continue;
                            const q=map2BuildingPassageAt(d),f=getRaceFrameAtDistance(d);
                            const origin=worldAt(d,q.x-1.45,q.y+5.1).addScaledVector(f.tangent,-18.2);
                            const ids=[];
                            split.points.forEach((p,i)=>{
                                const target=worldAt(split.d,p.x,p.y),v=target.clone().sub(origin);
                                const z=v.dot(f.tangent);
                                if(z>0&&Math.abs(v.dot(f.right))<=z*1.2&&Math.abs(v.dot(f.up))<=z*.67&&visible(origin,target))
                                    ids.push(complex.passages[i].id);
                            });
                            approachProbes.push({lead,visibleIds:ids,allVisible:ids.length===complex.passages.length});
                        }
                    }
                    const evidence={method:'WORLD_SPACE_MAP4_MESH_RAYS',probes,branches,
                        measuredAllVisibleDistance,observedClass,
                        approach:{splitDistance:split?.d??null,minSeparation:split?.sep??null,
                            probes:approachProbes,allVisibleLead:Math.max(0,...approachProbes.filter(p=>p.allVisible).map(p=>p.lead))}};
                    complex.visibilityEvidence=evidence;
                    row.visibilityEvidence=evidence;
                }
                const classCounts={};
                rows.forEach(r=>classCounts[r.sightlineClass]=(classCounts[r.sightlineClass]||0)+1);
                const observedClassCounts={};
                rows.forEach(r=>{
                    const cls=r.visibilityEvidence?.observedClass||'UNMEASURED';
                    observedClassCounts[cls]=(observedClassCounts[cls]||0)+1;
                });
                const summary={
                    observedClassCounts,
                    primarySafety:{checkedSegments:primarySegments.length,
                        blockedBefore:[...preexistingPrimary],blockedAfter:[...primaryBlocked()],
                        rejectedAttempts:primaryRejected,rejections:primaryRejections},
                    philosophy:'REAL_BUILDINGS_FRAME_ROUTE_CHOICES_NO_FLOATING_ARROWS',
                    complexes:rows,
                    complexCount:rows.length,
                    shapedRoots,rejectedRoots,maxYaw,classCounts
                };
                window.starbladeMap2DecisionSightlines=summary;
                const sightStats={
                    decisionSightlineComplexes:rows.length,
                    decisionSightlineRoots:shapedRoots,
                    decisionSightlineRejected:rejectedRoots,
                    decisionSightlineMaxYawDeg:maxYaw
                };
                Object.assign(map2VisualStageStats,sightStats);
                if(window.starbladeMap2Layout?.visualStage)
                    Object.assign(window.starbladeMap2Layout.visualStage,sightStats);
                return summary;
            };

            // MAP2-34: controlled architectural chaos
            // MAP2-32/33: building roles and playable multi-passage complexes
            // MAP2-30/31: systematic building blocks and real gap classification.
            // The first long TECH chain is the golden sector. We segment its REAL Map4
            // architecture into irregular 600–1600-ish metre design blocks, then scan
            // the actual copied geometry for distinct pilot-sized openings. Systematic
            // structure protects playability; authored CHAOS blocks deliberately break
            // cadence/symmetry so the industrial city never becomes a sterile pattern.
            const map2BuildBuildingGapBlockSystem=(override=null)=>{
                const road=window.starbladeMap2BuildingRoad;
                const chains=window.starbladeMap2LongBuildingChains;
                if(!road?.groups?.length||!chains?.chains?.length)return null;

                const chain=override?.chain || (chains.chains
                    .filter(c=>c.span>=30000&&c.span<=45000)
                    .slice()
                    .sort((a,b)=>a.from-b.from)[0]
                    || chains.chains.slice().sort((a,b)=>b.span-a.span)[0]);
                if(!chain)return null;

                const groups=override?.groups || road.groups
                    .filter(g=>g.open&&g.d>=chain.from&&g.d<=chain.to&&map2Segment(g.d).kind==='TECH')
                    .slice().sort((a,b)=>a.d-b.d);
                if(groups.length<(override?1:12))return null;

                const roots=map2ExactBuildingRoots();
                const rootByName=new Map(roots.map(r=>[r.name,r]));

                const scanOpenings=g=>{
                    const groupRoots=(g.rootNames||[]).map(n=>rootByName.get(n)).filter(Boolean);
                    if(!groupRoots.length)return {distance:g.d,openings:[],solids:0};
                    const solids=map2CollectRouteSolids(groupRoots,g.d);
                    const xs=map2BuildingRoadSampleXs;
                    const ys=map2BuildingRoadSampleYs;
                    const valid=new Map();

                    for(let ix=0;ix<xs.length;ix++){
                        const x=xs[ix];
                        for(let iy=0;iy<ys.length;iy++){
                            const y=ys[iy];
                            let blocked=false;
                            for(const q of solids){
                                const zOverlap=q.maxZ>=-255&&q.minZ<=255;
                                const xyOverlap=
                                    x+42>=q.minX&&x-42<=q.maxX&&
                                    y+36>=q.minY&&y-36<=q.maxY;
                                if(zOverlap&&xyOverlap){blocked=true;break;}
                            }
                            if(blocked)continue;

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
                            const directional=(left?1:0)+(right?1:0)+(above?1:0)+(below?1:0);
                            if(directional<2)continue;
                            const framed=(left&&right)||(above&&below)||((left||right)&&(above||below));
                            valid.set(ix+':'+iy,{ix,iy,x,y,left,right,above,below,framed,directional});
                        }
                    }

                    const components=[];
                    const seen=new Set();
                    for(const [key,start] of valid){
                        if(seen.has(key))continue;
                        const queue=[start],cells=[];
                        seen.add(key);
                        while(queue.length){
                            const cur=queue.pop();cells.push(cur);
                            for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
                                const nk=(cur.ix+dx)+':'+(cur.iy+dy);
                                if(seen.has(nk)||!valid.has(nk))continue;
                                seen.add(nk);queue.push(valid.get(nk));
                            }
                        }
                        if(cells.length<2)continue;
                        const framedCount=cells.filter(c=>c.framed).length;
                        if(!framedCount&&cells.length<4)continue;
                        const cx=cells.reduce((n,c)=>n+c.x,0)/cells.length;
                        const cy=cells.reduce((n,c)=>n+c.y,0)/cells.length;
                        const minX=Math.min(...cells.map(c=>c.x)),maxX=Math.max(...cells.map(c=>c.x));
                        const minY=Math.min(...cells.map(c=>c.y)),maxY=Math.max(...cells.map(c=>c.y));
                        components.push({
                            x:cx,y:cy,
                            width:(maxX-minX)+84,
                            height:(maxY-minY)+72,
                            cells:cells.length,
                            framedRatio:framedCount/cells.length,
                            score:cells.length*18+framedCount*34-Math.hypot(cx-g.x,(cy-g.y)*.72)*.10
                        });
                    }
                    components.sort((a,b)=>b.score-a.score);

                    const merged=[];
                    for(const c of components){
                        const near=merged.find(m=>Math.hypot(m.x-c.x,m.y-c.y)<155);
                        if(!near)merged.push(c);
                        else if(c.score>near.score)Object.assign(near,c);
                    }
                    return {distance:g.d,openings:merged.slice(0,4),solids:solids.length};
                };

                // Deliberately irregular counts: systematized blocks without metronomic repetition.
                const countPattern=[2,2,1,3,2,1,2,3,1,2,2,3,1,2,1,3,2,2,1,3,2,1,2,2,3,1,2,3];
                const rawBlocks=[];
                let gi=0,bi=0;
                while(gi<groups.length){
                    let take=countPattern[(bi+(override?.phase||0))%countPattern.length];
                    let end=Math.min(groups.length,gi+take);
                    while(end>gi+1&&groups[end-1].d-groups[gi].d>2200)end--;
                    if(end<=gi)end=gi+1;
                    const members=groups.slice(gi,end);
                    const scans=members.map(scanOpenings);
                    scans.sort((a,b)=>
                        b.openings.length-a.openings.length||
                        (b.openings[0]?.score||0)-(a.openings[0]?.score||0)
                    );
                    const focus=scans[0];
                    const prevD=rawBlocks.length?rawBlocks[rawBlocks.length-1].to:chain.from;
                    const from=Math.max(chain.from,groups[gi].d-Math.min(320,(groups[gi].d-prevD)*.25));
                    const nextD=end<groups.length?groups[end].d:chain.to;
                    const to=Math.min(chain.to,groups[end-1].d+Math.min(360,(nextD-groups[end-1].d)*.25));
                    rawBlocks.push({
                        id:(override?'MAP2_GAP_'+override.id+'_BLOCK_':'MAP2_GAP_BLOCK_')+rawBlocks.length,
                        index:rawBlocks.length,
                        from,to,span:to-from,
                        groupCount:members.length,
                        groupDistances:members.map(g=>g.d),
                        rootNames:[...new Set(members.flatMap(g=>g.rootNames||[]))],
                        focusDistance:focus.distance,
                        passageCapacity:Math.min(3,focus.openings.length),
                        candidateOpenings:focus.openings
                    });
                    gi=end;bi++;
                }

                // Multi-passage designation is capacity-driven: we never label a fake
                // second/third route where real copied geometry does not expose one.
                const byCapacity=rawBlocks.slice().sort((a,b)=>
                    b.passageCapacity-a.passageCapacity||
                    b.candidateOpenings.reduce((n,q)=>n+q.score,0)-a.candidateOpenings.reduce((n,q)=>n+q.score,0)
                );
                const tripleSet=new Set(byCapacity.filter(b=>b.passageCapacity>=3).slice(0,override?Math.max(0,Math.round(rawBlocks.length*.12)):3).map(b=>b.id));
                const dualSet=new Set(byCapacity.filter(b=>b.passageCapacity>=2&&!tripleSet.has(b.id)).slice(0,override?Math.max(1,Math.round(rawBlocks.length*.24)):6).map(b=>b.id));

                // Non-multi styles intentionally include irregular CHAOS and BREATHER
                // nodes. Reserve them AFTER multi-passage capacity is assigned so a
                // valuable 2/3-way junction never silently consumes every breath node.
                const baseStyle=['CORRIDOR','NARROW','CHICANE','CORRIDOR','NARROW','CHICANE','CORRIDOR'];
                const nonMulti=rawBlocks.filter(b=>!tripleSet.has(b.id)&&!dualSet.has(b.id));
                const breatherSet=new Set(nonMulti.slice().sort((a,b)=>
                    b.span-a.span||a.index-b.index
                ).slice(0,override?Math.round(rawBlocks.length*.15):3).map(b=>b.id));
                const chaosSet=new Set(nonMulti.filter(b=>!breatherSet.has(b.id))
                    .slice().sort((a,b)=>
                        ((a.index*17)%29)-((b.index*17)%29)||b.passageCapacity-a.passageCapacity
                    ).slice(0,override?Math.round(rawBlocks.length*.20):4).map(b=>b.id));

                const blocks=rawBlocks.map((b,i)=>{
                    let style=baseStyle[(i*7+i*i+(override?.phase||0))%baseStyle.length];
                    let targetPassages=1;
                    if(tripleSet.has(b.id)){style='TRIPLE';targetPassages=3;}
                    else if(dualSet.has(b.id)){style='DUAL';targetPassages=2;}
                    else if(breatherSet.has(b.id)){style='BREATHER';}
                    else if(chaosSet.has(b.id)){style='CHAOS';}
                    const passages=b.candidateOpenings.slice(0,targetPassages).map((q,pi)=>{
                        const widthClass=q.width<180?'NARROW':q.width>320?'WIDE':'MEDIUM';
                        const altitudeClass=q.y>20?'HIGH':q.y<-95?'LOW':'MID';
                        return {
                            id:b.id+'_PASSAGE_'+pi,
                            x:q.x,y:q.y,width:q.width,height:q.height,
                            widthClass,altitudeClass,
                            framedRatio:q.framedRatio,
                            role:altitudeClass==='HIGH'?'FAST_HIGH_RISK':
                                widthClass==='NARROW'?'SHORT_TECHNICAL':'SAFE_STANDARD'
                        };
                    });
                    const block={...b,style,targetPassages,actualPassages:passages.length,passages,
                        chaos:style==='CHAOS',breather:style==='BREATHER'};
                    delete block.candidateOpenings;

                    for(const name of block.rootNames){
                        const root=rootByName.get(name);
                        if(!root)continue;
                        root.userData.map2GapBlockId=block.id;
                        root.userData.map2GapBlockStyle=style;
                        root.userData.map2GapBlockPassages=block.actualPassages;
                        root.userData.map2GapBlockChaos=block.chaos;
                    }
                    return block;
                });

                const passageCounts={single:0,dual:0,triple:0};
                for(const b of blocks){
                    if(b.actualPassages>=3)passageCounts.triple++;
                    else if(b.actualPassages===2)passageCounts.dual++;
                    else passageCounts.single++;
                }
                const groupCounts=[...new Set(blocks.map(b=>b.groupCount))];
                const spans=blocks.map(b=>b.span);
                const styleCounts={};
                blocks.forEach(b=>styleCounts[b.style]=(styleCounts[b.style]||0)+1);

                const summary={
                    philosophy:'BUILDING_COMPLEX_FIRST_GAPS_SECOND_ROUTE_THIRD',
                    sector:override?.id||'GOLDEN_TECH_01',
                    from:chain.from,to:chain.to,span:chain.span,
                    groups:groups.length,
                    blocks,
                    blockCount:blocks.length,
                    irregularGroupCounts:groupCounts,
                    minBlockSpan:Math.min(...spans),
                    maxBlockSpan:Math.max(...spans),
                    passageCounts,
                    chaosBlocks:blocks.filter(b=>b.chaos).length,
                    breatherBlocks:blocks.filter(b=>b.breather).length,
                    styleCounts
                };
                if(override)return summary;
                window.starbladeMap2FullGapSystem=null;
                window.starbladeMap2GapBlockSystem=summary;
                Object.assign(map2VisualStageStats,{
                    gapSystemBlocks:summary.blockCount,
                    gapSystemDual:passageCounts.dual,
                    gapSystemTriple:passageCounts.triple,
                    gapSystemChaos:summary.chaosBlocks,
                    gapSystemBreathers:summary.breatherBlocks,
                    gapSystemGoldenSpan:summary.span
                });
                return summary;
            };
            map2BuildBuildingGapBlockSystem();

