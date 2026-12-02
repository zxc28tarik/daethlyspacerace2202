            // MAP2-32/33: building roles and playable multi-passage complexes.
            // MAP2-30 found candidate gaps from real Map4 geometry. This pass turns
            // those candidates into design roles and rejects any alternative whose
            // entry->opening->exit tube is not collision-free in the actual copied
            // architecture. No fake second or third lane is manufactured.
            const map2BuildPlayableGapComplexes=(override=null)=>{
                const sys=override||window.starbladeMap2GapBlockSystem;
                const physical=window.starbladeMap2BuildingColliders||[];
                if(!sys?.blocks?.length)return null;

                const roleForStyle=style=>({
                    TRIPLE:'MULTI_HUB',
                    DUAL:'SPLIT_GATE',
                    CHAOS:'CHAOS_CLUSTER',
                    BREATHER:'OPEN_YARD',
                    CHICANE:'TURN_LOCK',
                    NARROW:'COMPRESSION',
                    CORRIDOR:'CANYON'
                })[style]||'CANYON';

                const roots=map2ExactBuildingRoots();
                const rootByName=new Map(roots.map(r=>[r.name,r]));
                const roleCounts={};
                const complexes=[];
                let playableDual=0,playableTriple=0,rejectedBranches=0,gateConflicts=0;

                const nodeAt=(d,x,y)=>({routeProgress:d,laneX:x,laneY:y});
                const blocked=nodes=>{
                    for(let i=1;i<nodes.length;i++){
                        const a=nodes[i-1],b=nodes[i];
                        if(physical.some(o=>o.active!==false&&courseSegmentTouch(o,a,b,10.5)))
                            return true;
                    }
                    return false;
                };
                const gateConflict=nodes=>{
                    for(const g of map2Gates){
                        if(g.distance<=nodes[0].routeProgress+35||
                           g.distance>=nodes[nodes.length-1].routeProgress-35)continue;
                        let hi=1;
                        while(hi<nodes.length&&nodes[hi].routeProgress<g.distance)hi++;
                        if(hi>=nodes.length)continue;
                        const a=nodes[hi-1],b=nodes[hi];
                        const t=THREE.MathUtils.clamp(
                            (g.distance-a.routeProgress)/
                            Math.max(1,b.routeProgress-a.routeProgress),0,1
                        );
                        const x=THREE.MathUtils.lerp(a.laneX,b.laneX,t);
                        const y=THREE.MathUtils.lerp(a.laneY,b.laneY,t);
                        const ok=g.openings?.some(o=>
                            Math.abs(x-o.x)<=Math.max(22,o.halfWidth-18)&&
                            Math.abs(y-o.y)<=Math.max(18,o.halfHeight-16)
                        );
                        if(!ok)return true;
                    }
                    return false;
                };

                const makeRoute=(block,passage)=>{
                    const focus=block.focusDistance;
                    // Try progressively shorter merges. Complexes near a hard gate
                    // often need a tighter branch, while open yards can fan out early.
                    for(const ratio of [.34,.27,.21,.16]){
                        const half=THREE.MathUtils.clamp(block.span*ratio,135,430);
                        const start=Math.max(block.from+20,focus-half);
                        const end=Math.min(block.to-20,focus+half);
                        if(end-start<210)continue;

                        const entry=map2BuildingPassageAt(start);
                        const exit=map2BuildingPassageAt(end);
                        const aD=THREE.MathUtils.lerp(start,focus,.56);
                        const bD=THREE.MathUtils.lerp(focus,end,.44);
                        const aBase=map2BuildingPassageAt(aD);
                        const bBase=map2BuildingPassageAt(bD);
                        const nodes=[
                            nodeAt(start,entry.x,entry.y),
                            nodeAt(aD,
                                THREE.MathUtils.lerp(aBase.x,passage.x,.68),
                                THREE.MathUtils.lerp(aBase.y,passage.y,.68)),
                            nodeAt(focus,passage.x,passage.y),
                            nodeAt(bD,
                                THREE.MathUtils.lerp(passage.x,bBase.x,.68),
                                THREE.MathUtils.lerp(passage.y,bBase.y,.68)),
                            nodeAt(end,exit.x,exit.y)
                        ];
                        const hasGateConflict=gateConflict(nodes);
                        if(hasGateConflict){gateConflicts++;continue;}
                        if(blocked(nodes))continue;
                        return {
                            id:passage.id,
                            role:passage.role,
                            widthClass:passage.widthClass,
                            altitudeClass:passage.altitudeClass,
                            width:passage.width,height:passage.height,
                            framedRatio:passage.framedRatio,
                            nodes,
                            start,end,focus,
                            collisionFree:true,
                            gateConflict:false
                        };
                    }
                    return null;
                };

                for(const block of sys.blocks){
                    block.buildingRole=roleForStyle(block.style);
                    roleCounts[block.buildingRole]=(roleCounts[block.buildingRole]||0)+1;

                    // Give the complete real Map4 shells an architectural job; for
                    // CHAOS blocks vary subroles to break the sterile wall-wall rhythm.
                    block.rootNames.forEach((name,ri)=>{
                        const root=rootByName.get(name);
                        if(!root)return;
                        let subRole=block.buildingRole;
                        if(block.buildingRole==='CHAOS_CLUSTER'){
                            subRole=['ANCHOR_MASS','OFFSET_WALL','SIGHT_BREAKER'][ri%3];
                        }else if(block.buildingRole==='MULTI_HUB'){
                            subRole=ri%2?'PASSAGE_FRAME':'HUB_MASS';
                        }else if(block.buildingRole==='SPLIT_GATE'){
                            subRole=ri%2?'SPLIT_FRAME':'SPLIT_MASS';
                        }
                        root.userData.map2BuildingRole=block.buildingRole;
                        root.userData.map2BuildingSubRole=subRole;
                    });

                    if(block.actualPassages<2)continue;
                    const routes=[];
                    for(const passage of block.passages){
                        const route=makeRoute(block,passage);
                        if(route)routes.push(route);
                        else rejectedBranches++;
                    }
                    // A DUAL/TRIPLE label only becomes playable when its real geometry
                    // still supports at least two independently validated branches.
                    if(routes.length<2)continue;
                    const playableCount=Math.min(block.targetPassages,routes.length);
                    const kept=routes.slice(0,playableCount);
                    if(playableCount>=3)playableTriple++;
                    else playableDual++;
                    block.playablePassages=kept;
                    block.playablePassageCount=playableCount;
                    block.playable=true;
                    complexes.push({
                        id:block.id,style:block.style,buildingRole:block.buildingRole,
                        from:block.from,to:block.to,focusDistance:block.focusDistance,
                        passages:kept
                    });
                }

                const summary={
                    philosophy:'REAL_MAP4_GAPS_BECOME_BRANCHING_FLIGHT_LINES',
                    complexes,
                    playableComplexes:complexes.length,
                    playableDual,playableTriple,
                    rejectedBranches,gateConflicts,
                    roleCounts,
                    sectorFrom:sys.from,sectorTo:sys.to
                };
                if(override)return summary;
                window.starbladeMap2PlayablePassages=summary;
                Object.assign(map2VisualStageStats,{
                    buildingRoleBlocks:sys.blocks.length,
                    playableGapComplexes:summary.playableComplexes,
                    playableGapDual:playableDual,
                    playableGapTriple:playableTriple,
                    playableGapRejected:rejectedBranches
                });
                return summary;
            };
            map2BuildPlayableGapComplexes();

            // MAP2-34: controlled architectural chaos.
            // Chaos means real Map4 complexes stop sitting at neat parallel angles,
            // NOT that collision/navigation becomes random. We skew complete building
            // shells around their existing grounded footprint, refresh their derived
            // physics, and automatically revert any skew that closes the real route.
            const map2AuthorControlledChaos=()=>{
                const sys=window.starbladeMap2GapBlockSystem;
                const physical=window.starbladeMap2BuildingColliders||[];
                if(!sys?.blocks?.length||!physical.length)return null;

                const roots=map2ExactBuildingRoots();
                const rootByName=new Map(roots.map(r=>[r.name,r]));
                const chaos=sys.blocks.filter(b=>b.buildingRole==='CHAOS_CLUSTER'||b.style==='CHAOS');
                const rows=[];
                let rotatedRoots=0,rejectedRoots=0,maxYaw=0;

                const refreshCollider=o=>{
                    const root=rootByName.get(o.sourceRoot);
                    if(!root||!o.mesh)return;
                    root.updateMatrixWorld(true);
                    const box=new THREE.Box3().setFromObject(o.mesh);
                    if(box.isEmpty())return;
                    // Keep the collider in its authored longitudinal section.
                    // Controlled chaos changes building angle, not course ownership.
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
                const refreshRootColliders=name=>{
                    physical.filter(o=>o.sourceRoot===name).forEach(refreshCollider);
                };
                const routeBlocked=block=>{
                    let prev=null;
                    const from=Math.max(0,block.from-70),to=Math.min(MAP2_DISTANCE,block.to+70);
                    for(let d=from;d<=to+1;d+=55){
                        const dd=Math.min(d,to);
                        const q=map2BuildingPassageAt(dd);
                        const now={routeProgress:dd,laneX:q.x,laneY:q.y};
                        if(prev&&physical.some(o=>o.active!==false&&courseSegmentTouch(o,prev,now,12.5)))
                            return true;
                        prev=now;
                    }
                    return false;
                };

                chaos.forEach((block,bi)=>{
                    const blockRoots=block.rootNames.map(n=>rootByName.get(n)).filter(Boolean);
                    const accepted=[];
                    blockRoots.forEach((root,ri)=>{
                        // Intentionally non-uniform: adjacent shells toe in/out by
                        // different amounts instead of following a repeating cadence.
                        const deg=[-8.5,5.5,-4.0,9.0,-6.5,3.5][(bi*3+ri)%6];
                        const angle=THREE.MathUtils.degToRad(deg);
                        const oldQuat=root.quaternion.clone();
                        root.rotateY(angle);
                        root.updateMatrix();root.updateMatrixWorld(true);
                        refreshRootColliders(root.name);

                        if(routeBlocked(block)){
                            root.quaternion.copy(oldQuat);
                            root.updateMatrix();root.updateMatrixWorld(true);
                            refreshRootColliders(root.name);
                            rejectedRoots++;
                            return;
                        }
                        root.userData.map2ControlledChaos=true;
                        root.userData.map2ControlledChaosYawDeg=deg;
                        accepted.push({name:root.name,yawDeg:deg});
                        rotatedRoots++;
                        maxYaw=Math.max(maxYaw,Math.abs(deg));
                    });
                    block.controlledChaosRoots=accepted;
                    block.controlledChaos=true;
                    rows.push({
                        id:block.id,from:block.from,to:block.to,
                        roots:blockRoots.length,accepted:accepted.length,
                        yaws:accepted.map(x=>x.yawDeg)
                    });
                });

                const summary={
                    philosophy:'ASYMMETRIC_REAL_BUILDINGS_WITH_ROUTE_SAFETY',
                    blocks:rows,
                    chaosBlocks:chaos.length,
                    rotatedRoots,rejectedRoots,maxYaw
                };
                window.starbladeMap2ControlledChaos=summary;
                const chaosStats={
                    controlledChaosBlocks:chaos.length,
                    controlledChaosRotatedRoots:rotatedRoots,
                    controlledChaosRejectedRoots:rejectedRoots,
                    controlledChaosMaxYawDeg:maxYaw
                };
                Object.assign(map2VisualStageStats,chaosStats);
                // MAP2-34 runs in a microtask after the layout snapshot is published.
                // Mirror the late telemetry into that public snapshot as well.
                if(window.starbladeMap2Layout?.visualStage)
                    Object.assign(window.starbladeMap2Layout.visualStage,chaosStats);
                return summary;
            };
            // Defer until map2BuildCourse finishes so all derived physics, supports
            // and route structures are guaranteed to exist.
            queueMicrotask(()=>map2AuthorControlledChaos());

            // MAP2-36/37: architectural ground rhythm and measured route costs.
            const map2RefineGapGroundAndCosts=()=>{
                const ground=window.starbladeMap2GroundedArchitecture;
                const sys=window.starbladeMap2GapBlockSystem;
                const play=window.starbladeMap2PlayablePassages;
                if(!ground||!sys?.blocks?.length||!play?.complexes?.length)return null;
                const pads=[],links=[];
                map2CourseGroup.updateMatrixWorld(true);
                map2CourseGroup.traverse(o=>{
                    if(o.userData?.map2GroundPad)
                        pads.push({o,d:Number(o.userData.map2Distance),box:new THREE.Box3().setFromObject(o)});
                    if(o.userData?.map2BuildingConnector)
                        links.push({o,d:Number(o.userData.map2Distance),box:new THREE.Box3().setFromObject(o)});
                });
                const blockAt=d=>sys.blocks.find(b=>d>=b.from&&d<=b.to);
                const decisions=[];
                let removed=0;
                const maxRemove=Math.min(10,Math.max(0,links.length-24));
                for(const link of links){
                    if(!Number.isFinite(link.d)||link.d<sys.from||link.d>sys.to)continue;
                    const block=blockAt(link.d);
                    const adjacent=pads.filter(p=>Math.abs(p.d-link.d)<380);
                    const overlaps=adjacent.filter(p=>{
                        const a=p.box,b=link.box;
                        return a.max.x>=b.min.x&&a.min.x<=b.max.x&&
                               a.max.z>=b.min.z&&a.min.z<=b.max.z&&
                               Math.abs(a.max.y-b.max.y)<70;
                    });
                    const mode=block?.buildingRole==='OPEN_YARD'?'OPEN_GAP':
                        overlaps.length>=2?'DIRECT_ARCHITECTURE':'SERVICE_LINK';
                    // A visual-only connector is not a foundation. Never remove
                    // a physical obstacle, a pad or any element outside the pilot sector.
                    const canRemove=mode!=='SERVICE_LINK'&&removed<maxRemove&&
                        link.o.userData.map2VisualOnly===true&&
                        !link.o.userData.map2GroundPad&&link.o.parent&&
                        map2Segment(link.d).kind==='TECH';
                    if(canRemove){
                        link.o.parent.remove(link.o);
                        removed++;
                    }else{
                        link.o.userData.map2GroundConnectionRole=mode==='SERVICE_LINK'?mode:'RETAINED_SUPPORT';
                    }
                    decisions.push({name:link.o.name,d:link.d,block:block?.id||null,
                        mode,removed:!!canRemove,nearbyPads:adjacent.length,overlappingPads:overlaps.length});
                }
                const total=links.length-removed;
                ground.connectors=total;
                const groundStats={architectureConnectors:total,gapGroundRemovedLinks:removed,
                    gapGroundDirect:decisions.filter(x=>x.mode==='DIRECT_ARCHITECTURE').length,
                    gapGroundOpen:decisions.filter(x=>x.mode==='OPEN_GAP').length};
                Object.assign(map2VisualStageStats,groundStats);
                if(window.starbladeMap2Layout?.visualStage)
                    Object.assign(window.starbladeMap2Layout.visualStage,groundStats);
                window.starbladeMap2GapGroundIntegration={
                    sectorFrom:sys.from,sectorTo:sys.to,padsBefore:pads.length,padsAfter:pads.length,
                    linksBefore:links.length,linksAfter:total,removed,decisions
                };

                // Precompute actual geometric branch difficulty once, after the
                // final shell transforms. No expensive route scanning per AI frame.
                const physical=window.starbladeMap2BuildingColliders||[];
                const metrics=[];
                for(const complex of play.complexes){
                    for(const passage of complex.passages){
                        const nodes=passage.nodes;
                        let length=0,turn=0,climb=0,high=0,near=0;
                        let prev=null;
                        for(let i=1;i<nodes.length;i++){
                            const a=nodes[i-1],b=nodes[i];
                            const f=getRaceFrameAtDistance(a.routeProgress);
                            const g=getRaceFrameAtDistance(b.routeProgress);
                            const A=f.center.clone().addScaledVector(f.right,a.laneX).addScaledVector(f.up,a.laneY);
                            const B=g.center.clone().addScaledVector(g.right,b.laneX).addScaledVector(g.up,b.laneY);
                            const v=B.sub(A),dist=v.length();
                            length+=dist;
                            if(dist>0){
                                v.multiplyScalar(1/dist);
                                if(prev)turn+=Math.acos(THREE.MathUtils.clamp(prev.dot(v),-1,1));
                                prev=v;
                            }
                            climb+=Math.max(0,b.laneY-a.laneY);
                            high+=Math.max(0,(a.laneY+b.laneY)*.5)*dist;
                            if(physical.some(o=>o.active!==false&&courseSegmentTouch(o,a,b,28)))near++;
                        }
                        const m={
                            length,turn,climb,highExposure:length?high/length:0,
                            nearSegments:near,
                            opening:Math.min(Number(passage.width)||84,Number(passage.height)||72),
                            visibleLead:complex.visibilityEvidence?.branches?.find(b=>b.id===passage.id)?.maxVisibleDistance??null
                        };
                        passage.routeCostMetrics=m;
                        metrics.push({complex:complex.id,passage:passage.id,...m});
                    }
                }
                window.starbladeMap2RouteCostMetrics={complexes:play.complexes.length,passages:metrics};
                return {ground:window.starbladeMap2GapGroundIntegration,metrics};
            };

            queueMicrotask(()=>map2ShapeDecisionSightlines());

            // MAP2-39: sector-by-sector architectural propagation.
            const map2PropagateArchitecturalSectors=()=>{
                const golden=window.starbladeMap2GapBlockSystem;
                const goldenPlay=window.starbladeMap2PlayablePassages;
                const road=window.starbladeMap2BuildingRoad;
                if(!golden||!goldenPlay||!road?.groups?.length)return null;
                const all=road.groups.filter(g=>g.open&&map2Segment(g.d).kind==='TECH')
                    .slice().sort((a,b)=>a.d-b.d);
                const pending=all.filter(g=>g.d<golden.from||g.d>golden.to);
                const isTechSpan=(a,b)=>{
                    if(a>b)return false;
                    const steps=Math.max(1,Math.ceil((b-a)/100));
                    for(let i=0;i<=steps;i++)
                        if(map2Segment(THREE.MathUtils.lerp(a,b,i/steps)).kind!=='TECH')return false;
                    return true;
                };
                const goldenNames=new Set(golden.blocks.flatMap(b=>b.rootNames));
                const assignedNames=new Set(goldenNames);
                const roots=map2ExactBuildingRoots();
                const rootByName=new Map(roots.map(r=>[r.name,r]));
                const physical=window.starbladeMap2BuildingColliders||[];
                const partitions=[];
                for(const g of pending){
                    const last=partitions[partitions.length-1];
                    const prev=last?.[last.length-1];
                    if(!last||g.d-prev.d>3200||g.d-last[0].d>24000||
                        (prev.d<golden.from&&g.d>golden.to)||!isTechSpan(prev.d,g.d))
                        partitions.push([g]);
                    else last.push(g);
                }
                const sectors=[],extraComplexes=[],extraBlocks=[];
                let droppedComplexes=0;
                for(let i=0;i<partitions.length;i++){
                    const members=partitions[i];
                    const id='TECH_EXT_'+String(i+1).padStart(2,'0');
                    const first=members[0].d,last=members[members.length-1].d;
                    let from=Math.max(0,first-200),to=Math.min(MAP2_DISTANCE,last+200);
                    if(first>golden.to)from=Math.max(from,golden.to+1);
                    if(last<golden.from)to=Math.min(to,golden.from-1);
                    if(i>0)from=Math.max(from,partitions[i-1].slice(-1)[0].d+1);
                    if(i+1<partitions.length)to=Math.min(to,partitions[i+1][0].d-1);
                    if(!isTechSpan(from,first))from=first;
                    if(!isTechSpan(last,to))to=last;
                    const groups=members.map(g=>({...g,rootNames:(g.rootNames||[]).filter(n=>!assignedNames.has(n))}));
                    const sys=map2BuildBuildingGapBlockSystem({id,phase:(i*5+3)%17,
                        chain:{from,to,span:to-from},groups});
                    if(!sys)continue;
                    for(const b of sys.blocks)for(const n of b.rootNames)assignedNames.add(n);
                    const play=map2BuildPlayableGapComplexes(sys);
                    // Publish only genuinely validated choices. A rejected candidate
                    // remains a single-route architectural block, never a fake junction.
                    const playableIds=new Map((play?.complexes||[]).map(c=>[c.id,c]));
                    for(const b of sys.blocks){
                        b.sectorId=id;
                        const c=playableIds.get(b.id);
                        if(b.targetPassages>1&&!c){
                            droppedComplexes++;
                            b.style='CORRIDOR';b.buildingRole='CANYON';
                            b.targetPassages=1;b.actualPassages=Math.min(1,b.passages.length);
                            b.passages=b.passages.slice(0,1);
                        }else if(c&&c.passages.length<b.targetPassages){
                            b.style='DUAL';b.buildingRole='SPLIT_GATE';
                            b.targetPassages=c.passages.length;b.actualPassages=c.passages.length;
                            const ids=new Set(c.passages.map(p=>p.id));
                            b.passages=b.passages.filter(p=>ids.has(p.id));
                            c.style=b.style;c.buildingRole=b.buildingRole;
                        }
                        for(const n of b.rootNames){
                            const root=rootByName.get(n);
                            if(!root)continue;
                            Object.assign(root.userData,{map2GapSector:id,map2GapBlockStyle:b.style,
                                map2GapBlockPassages:b.actualPassages,map2BuildingRole:b.buildingRole});
                        }
                        extraBlocks.push(b);
                    }
                    extraComplexes.push(...(play?.complexes||[]));
                    sectors.push({id,from,to,groups:members.length,groupDistances:members.map(g=>g.d),
                        blocks:sys.blocks.map(b=>b.id),complexes:(play?.complexes||[]).map(c=>c.id)});
                }
                const allComplexes=[...goldenPlay.complexes,...extraComplexes];
                const primary=[];
                for(const m of (window.starbladeMap2ThroughRoute?.modules||[])){
                    let prev=null;
                    for(let d=m.entrance.distance;d<=m.exit.distance+1;d+=70){
                        const dd=Math.min(d,m.exit.distance),q=map2BuildingPassageAt(dd);
                        const now={routeProgress:dd,laneX:q.x,laneY:q.y};
                        if(prev)primary.push([prev,now]);
                        prev=now;
                    }
                }
                // Protect the older MAP2-19 aperture contract too: a straight
                // 300 m pilot tube through every original building group.
                for(const g of all){
                    const a={routeProgress:g.d-150,laneX:g.x,laneY:g.y};
                    primary.push([a,{...a,routeProgress:g.d+150}]);
                }
                const sections=new Set(map2Sections);
                const ownerOf=o=>{while(o&&!sections.has(o))o=o.parent;return o;};
                const owned=o=>{
                    const g=ownerOf(o.mesh);
                    if(!g)return false;
                    const from=g.userData.architectureFrom??g.userData.from;
                    const to=g.userData.architectureTo??g.userData.to;
                    return from<=o.routeProgress-(o.halfDepth||0)&&to>=o.routeProgress+(o.halfDepth||0);
                };
                const safe=changed=>{
                    if(changed.some(o=>!owned(o)))return false;
                    for(const [a,b] of primary)
                        if(changed.some(o=>courseSegmentTouch(o,a,b,12.5)))return false;
                    for(const c of allComplexes)for(const p of c.passages)
                        for(let j=1;j<p.nodes.length;j++)
                            if(changed.some(o=>o.active!==false&&courseSegmentTouch(o,p.nodes[j-1],p.nodes[j],10.5)))return false;
                    return true;
                };
                const adjustments=[];
                const rotated=new Set();
                for(const b of extraBlocks.filter(x=>x.style==='CHAOS'||x.style==='DUAL'||x.style==='TRIPLE')){
                    for(const [i,n] of b.rootNames.entries()){
                        const root=rootByName.get(n);
                        if(!root||goldenNames.has(n)||rotated.has(n))continue;
                        const changed=physical.filter(o=>o.sourceRoot===n);
                        if(!changed.length||!safe(changed))continue;
                        const old=root.quaternion.clone();
                        const saved=changed.map(o=>({o,fields:Object.fromEntries(
                            ['laneX','laneY','halfX','halfY','halfDepth','radius'].map(k=>[k,o[k]]))}));
                        const restore=()=>{root.quaternion.copy(old);root.updateMatrix();root.updateMatrixWorld(true);
                            saved.forEach(({o,fields})=>Object.assign(o,fields));};
                        let accepted=0;
                        const degrees=b.style==='CHAOS'?[6,-4.5,7.5,-5.5][(b.index+i)%4]:
                            (i%2?1:-1)*(b.style==='TRIPLE'?4:3);
                        for(const factor of [1,.5,.25]){
                            restore();
                            root.rotateY(THREE.MathUtils.degToRad(degrees*factor));
                            root.updateMatrix();root.updateMatrixWorld(true);
                            for(const o of changed){
                                if(!o.mesh)continue;
                                const box=new THREE.Box3().setFromObject(o.mesh);
                                if(box.isEmpty()||!Number.isFinite(o.routeProgress))continue;
                                const q=map2ProjectedBoxAt(box,o.routeProgress);
                                o.laneX=(q.minX+q.maxX)*.5;o.laneY=(q.minY+q.maxY)*.5;
                                o.halfX=Math.min(215,Math.max(22,(q.maxX-q.minX)*.5*.78));
                                o.halfY=Math.min(205,Math.max(22,(q.maxY-q.minY)*.5*.78));
                                o.halfDepth=Math.min(230,Math.max(10,(q.maxZ-q.minZ)*.5*.72));
                                o.radius=Math.hypot(o.halfX,o.halfY,o.halfDepth);
                            }
                            if(safe(changed)){accepted=degrees*factor;break;}
                        }
                        if(!accepted){restore();continue;}
                        rotated.add(n);
                        root.userData.map2SectorArchitectureYaw=accepted;
                        adjustments.push({name:n,sector:b.sectorId,block:b.id,yaw:accepted});
                    }
                }
                // Costs are measured after the final safe transforms, once at build time.
                for(const c of extraComplexes)for(const p of c.passages){
                    let length=0,turn=0,climb=0,high=0,near=0,prev=null;
                    for(let i=1;i<p.nodes.length;i++){
                        const a=p.nodes[i-1],b=p.nodes[i],f=getRaceFrameAtDistance(a.routeProgress),
                            g=getRaceFrameAtDistance(b.routeProgress);
                        const A=f.center.clone().addScaledVector(f.right,a.laneX).addScaledVector(f.up,a.laneY);
                        const B=g.center.clone().addScaledVector(g.right,b.laneX).addScaledVector(g.up,b.laneY);
                        const v=B.sub(A),d=v.length();length+=d;
                        if(d>0){v.multiplyScalar(1/d);if(prev)turn+=Math.acos(THREE.MathUtils.clamp(prev.dot(v),-1,1));prev=v;}
                        climb+=Math.max(0,b.laneY-a.laneY);high+=Math.max(0,(a.laneY+b.laneY)*.5)*d;
                        if(physical.some(o=>o.active!==false&&courseSegmentTouch(o,a,b,28)))near++;
                    }
                    p.routeCostMetrics={length,turn,climb,highExposure:length?high/length:0,
                        nearSegments:near,opening:Math.min(p.width||84,p.height||72),visibleLead:null};
                }
                const full={goldenGroups:golden.groups,totalEligibleGroups:all.length,
                    coveredGroups:golden.groups+sectors.reduce((n,x)=>n+x.groups,0),
                    sectors,extraBlocks,extraComplexes,adjustments,droppedComplexes};
                window.starbladeMap2FullGapSystem=full;
                return full;
            };

            queueMicrotask(()=>map2RefineGapGroundAndCosts());

