            // MAP2-28: turn the longest real Map4 building chains into authored
            // architectural chicanes. The established MAP2-19 building-road groups
            // remain the authoritative backbone; we relocate whole real complexes,
            // then propagate the same smooth displacement into every through-building
            // and bridge module between them. No placeholder road/building is created.
            const map2AuthorArchitecturalChicaneChains=()=>{
                const route=window.starbladeMap2ThroughRoute;
                const chains=window.starbladeMap2LongBuildingChains;
                const road=window.starbladeMap2BuildingRoad;
                if(!route?.modules?.length||!chains?.chains?.length||!road?.groups?.length||!road?.knots?.length)return null;

                const roots=map2ExactBuildingRoots();
                const rootByName=new Map(roots.map(r=>[r.name,r]));
                const selectedChains=chains.chains
                    .filter(c=>c.span>=10000)
                    .slice(0,6);
                const movedRootNames=new Set();
                const movedModuleIds=new Set();
                const groupShiftByRoot=new Map();
                const chainShiftRows=[];
                const moved=[];
                const chainRows=[];
                let maxLateralShift=0,maxVerticalShift=0;

                const gateClearance=d=>map2Gates.length
                    ?Math.min(...map2Gates.map(g=>Math.abs(g.distance-d)))
                    :99999;
                const techEdgeClearance=d=>{
                    const seg=MAP2_SEGMENTS.find(s=>
                        s.kind==='TECH'&&d>=s.from*MAP2_DISTANCE&&d<=s.to*MAP2_DISTANCE
                    );
                    if(!seg)return 0;
                    return Math.min(d-seg.from*MAP2_DISTANCE,seg.to*MAP2_DISTANCE-d);
                };
                const shiftPoint=(p,dx,dy)=>{
                    if(!p)return;
                    p.x+=dx;p.y+=dy;
                };
                const clampTarget=(desired,base,prev,continuity,maxMove,lo,hi)=>{
                    let min=Math.max(lo,base-maxMove);
                    let max=Math.min(hi,base+maxMove);
                    if(Number.isFinite(prev)){
                        min=Math.max(min,prev-continuity);
                        max=Math.min(max,prev+continuity);
                    }
                    if(min>max){
                        const fallback=Number.isFinite(prev)
                            ?THREE.MathUtils.clamp(base,prev-continuity,prev+continuity)
                            :base;
                        return THREE.MathUtils.clamp(fallback,lo,hi);
                    }
                    return THREE.MathUtils.clamp(desired,min,max);
                };

                // 1) Author a continuous macro path on the existing real building
                // groups. Adjacent groups inside 2.5 km are explicitly constrained to
                // <=66 lateral / <=51 vertical separation, preserving MAP2-25 handoffs.
                selectedChains.forEach((chain,chainIndex)=>{
                    const groups=(road.groups||[])
                        .filter(g=>g.open&&g.d>=chain.from&&g.d<=chain.to&&map2Segment(g.d).kind==='TECH')
                        .sort((a,b)=>a.d-b.d);
                    if(groups.length<2)return;

                    let prev=null;
                    const shifts=[];
                    for(let i=0;i<groups.length;i++){
                        const g=groups[i];
                        const t=groups.length<=1?.5:i/(groups.length-1);
                        const edgeEnvelope=Math.pow(Math.max(0,Math.sin(Math.PI*t)),.78);
                        const gateBlend=THREE.MathUtils.clamp((gateClearance(g.d)-180)/520,0,1);
                        const techBlend=THREE.MathUtils.clamp((techEdgeClearance(g.d)-120)/620,0,1);
                        const envelope=(i===0||i===groups.length-1)?0:edgeEnvelope*gateBlend*techBlend;

                        const phase=chainIndex*.173;
                        const desiredX=THREE.MathUtils.lerp(
                            g.x,
                            178*Math.sin((t*2.25+phase)*Math.PI*2),
                            envelope*.86
                        );
                        const desiredY=THREE.MathUtils.lerp(
                            g.y,
                            -68+72*Math.sin((t*2.70+phase*.73)*Math.PI*2),
                            envelope*.76
                        );
                        const linked=prev&&g.d-prev.d<=2500;
                        const targetX=clampTarget(
                            desiredX,g.x,linked?prev.x:NaN,66,145,-220,220
                        );
                        const targetY=clampTarget(
                            desiredY,g.y,linked?prev.y:NaN,51,64,-170,85
                        );
                        const dx=targetX-g.x,dy=targetY-g.y;

                        const groupRoots=(g.rootNames||[]).map(n=>rootByName.get(n)).filter(Boolean);
                        if(groupRoots.length&&(Math.abs(dx)>1||Math.abs(dy)>1)){
                            map2MoveRouteBuildingGroup(groupRoots,g.d,dx,dy);
                            for(const r of groupRoots){
                                movedRootNames.add(r.name);
                                groupShiftByRoot.set(r.name,{dx,dy,d:g.d,chainIndex});
                                r.userData.map2ArchitecturalChicane=true;
                                r.userData.map2ArchitecturalChicaneChain=chainIndex;
                                r.userData.map2ArchitecturalChicaneShiftX=dx;
                                r.userData.map2ArchitecturalChicaneShiftY=dy;
                                if(Number.isFinite(r.userData.map2SequenceLaneX))r.userData.map2SequenceLaneX+=dx;
                                if(Number.isFinite(r.userData.map2SequenceLaneY))r.userData.map2SequenceLaneY+=dy;
                            }
                        }else{
                            for(const r of groupRoots)groupShiftByRoot.set(r.name,{dx,dy,d:g.d,chainIndex});
                        }

                        g.x=targetX;g.y=targetY;
                        g.map2ArchitecturalChicane=true;
                        g.chicaneChain=chainIndex;

                        // The centre building knot is the MAP2-19 authoritative
                        // passage and must move exactly with the real complex.
                        for(const k of road.knots){
                            if(k.source==='THROUGH_BUILDING')continue;
                            if(Math.abs(k.distance-g.d)>1)continue;
                            k.x=targetX;k.y=targetY;
                            k.map2ArchitecturalChicane=true;
                            k.chicaneChain=chainIndex;
                        }

                        shifts.push({d:g.d,dx,dy,x:targetX,y:targetY});
                        prev={d:g.d,x:targetX,y:targetY};
                        maxLateralShift=Math.max(maxLateralShift,Math.abs(dx));
                        maxVerticalShift=Math.max(maxVerticalShift,Math.abs(dy));
                    }
                    chainShiftRows.push({chainIndex,from:chain.from,to:chain.to,span:chain.span,shifts});
                });

                const interpolatedShiftAt=(d,chainRow)=>{
                    const s=chainRow?.shifts||[];
                    if(!s.length)return {dx:0,dy:0};
                    if(d<=s[0].d)return {dx:s[0].dx,dy:s[0].dy};
                    if(d>=s[s.length-1].d)return {dx:s[s.length-1].dx,dy:s[s.length-1].dy};
                    let lo=0,hi=s.length-1;
                    while(lo+1<hi){
                        const mid=(lo+hi)>>1;
                        if(s[mid].d<=d)lo=mid;else hi=mid;
                    }
                    const a=s[lo],b=s[hi];
                    const t=THREE.MathUtils.clamp((d-a.d)/Math.max(1,b.d-a.d),0,1);
                    return {
                        dx:THREE.MathUtils.lerp(a.dx,b.dx,t),
                        dy:THREE.MathUtils.lerp(a.dy,b.dy,t)
                    };
                };

                // 2) Propagate the macro displacement into every through-building
                // module. Base modules inherit their own complex shift; inserted exact
                // bridge modules interpolate between neighbouring real complexes.
                const modules=route.modules.slice().sort((a,b)=>a.centerDistance-b.centerDistance);
                for(const module of modules){
                    const chainRow=chainShiftRows.find(c=>module.centerDistance>=c.from&&module.centerDistance<=c.to);
                    if(!chainRow)continue;

                    const direct=(module.rootNames||[])
                        .map(n=>groupShiftByRoot.get(n))
                        .filter(Boolean);
                    let dx,dy;
                    if(direct.length){
                        dx=direct.reduce((n,q)=>n+q.dx,0)/direct.length;
                        dy=direct.reduce((n,q)=>n+q.dy,0)/direct.length;
                    }else{
                        ({dx,dy}=interpolatedShiftAt(module.centerDistance,chainRow));
                    }
                    if(Math.abs(dx)<1&&Math.abs(dy)<1)continue;

                    const moduleRoots=(module.rootNames||[]).map(n=>rootByName.get(n)).filter(Boolean);
                    const rootsToMove=moduleRoots.filter(r=>!movedRootNames.has(r.name));
                    if(rootsToMove.length){
                        map2MoveRouteBuildingGroup(rootsToMove,module.centerDistance,dx,dy);
                        for(const r of rootsToMove){
                            movedRootNames.add(r.name);
                            r.userData.map2ArchitecturalChicane=true;
                            r.userData.map2ArchitecturalChicaneChain=chainRow.chainIndex;
                            r.userData.map2ArchitecturalChicaneShiftX=dx;
                            r.userData.map2ArchitecturalChicaneShiftY=dy;
                            if(Number.isFinite(r.userData.map2SequenceLaneX))r.userData.map2SequenceLaneX+=dx;
                            if(Number.isFinite(r.userData.map2SequenceLaneY))r.userData.map2SequenceLaneY+=dy;
                        }
                    }

                    shiftPoint(module.entrance,dx,dy);
                    shiftPoint(module.core,dx,dy);
                    shiftPoint(module.exit,dx,dy);
                    module.points.forEach(p=>shiftPoint(p,dx,dy));
                    module.chicane=true;
                    module.chicaneChain=chainRow.chainIndex;
                    module.chicaneShiftX=dx;
                    module.chicaneShiftY=dy;
                    movedModuleIds.add(module.id);

                    for(const k of road.knots){
                        if(k.moduleId!==module.id)continue;
                        k.x+=dx;k.y+=dy;
                        k.map2ArchitecturalChicane=true;
                        k.chicaneChain=chainRow.chainIndex;
                    }
                    for(const k of route.moduleAnchors){
                        if(k.moduleId!==module.id)continue;
                        k.x+=dx;k.y+=dy;
                        k.map2ArchitecturalChicane=true;
                        k.chicaneChain=chainRow.chainIndex;
                    }

                    maxLateralShift=Math.max(maxLateralShift,Math.abs(dx));
                    maxVerticalShift=Math.max(maxVerticalShift,Math.abs(dy));
                    moved.push({
                        id:module.id,chainIndex:chainRow.chainIndex,d:module.centerDistance,
                        dx,dy,x:module.core.x,y:module.core.y,
                        roots:moduleRoots.map(r=>r.name)
                    });
                }

                // 3) Summarize the actual flown module path after all moves.
                for(const chainRow of chainShiftRows){
                    const mm=moved.filter(m=>m.chainIndex===chainRow.chainIndex).sort((a,b)=>a.d-b.d);
                    if(!mm.length)continue;
                    let priorSign=0,directionChanges=0,left=0,right=0;
                    for(const m of mm){
                        const sign=m.x<-55?-1:m.x>55?1:0;
                        if(sign<0)left++;
                        if(sign>0)right++;
                        if(sign&&priorSign&&sign!==priorSign)directionChanges++;
                        if(sign)priorSign=sign;
                    }
                    chainRows.push({
                        chainIndex:chainRow.chainIndex,from:chainRow.from,to:chainRow.to,span:chainRow.span,
                        candidates:mm.length,moved:mm.length,left,right,directionChanges,
                        firstMoved:mm[0].d,lastMoved:mm[mm.length-1].d
                    });
                }

                road.knots.sort((a,b)=>a.distance-b.distance);
                route.routeAnchors=road.knots;
                road.map2ArchitecturalChicaneFlow=true;
                route.map2ArchitecturalChicaneFlow=true;

                const summary={
                    philosophy:'REAL_MAP4_BUILDINGS_FORM_LONG_CHICANES',
                    selectedChains:selectedChains.length,
                    activeChains:chainRows.length,
                    movedModules:movedModuleIds.size,
                    movedRoots:movedRootNames.size,
                    maxLateralShift,maxVerticalShift,
                    leftModules:moved.filter(m=>m.x<-55).length,
                    rightModules:moved.filter(m=>m.x>55).length,
                    directionChanges:chainRows.reduce((n,r)=>n+r.directionChanges,0),
                    longestMovedSpan:chainRows.reduce((mx,r)=>
                        Math.max(mx,(r.lastMoved??r.from)-(r.firstMoved??r.from)),0),
                    chains:chainRows,
                    moved
                };
                window.starbladeMap2ArchitecturalChicanes=summary;
                Object.assign(map2VisualStageStats,{
                    architecturalChicaneChains:summary.activeChains,
                    architecturalChicaneModules:summary.movedModules,
                    architecturalChicaneRoots:summary.movedRoots,
                    architecturalChicaneMaxLateralShift:summary.maxLateralShift,
                    architecturalChicaneMaxVerticalShift:summary.maxVerticalShift,
                    architecturalChicaneDirectionChanges:summary.directionChanges,
                    architecturalChicaneLongestSpan:summary.longestMovedSpan
                });
                return summary;
            };
            map2AuthorArchitecturalChicaneChains();

            // MAP2-29B: modular structural ground
            // MAP2-29: grounded architectural route.
            // The copied Map4 buildings are no longer allowed to hover around a
            // straight visual road. Their own local structural bases define a
            // smoothed ground profile; small vertical corrections seat each complex
            // onto that profile, while short industrial foundation/connector slabs
            // fill only the architecture-to-architecture handoffs. This is NOT a
            // replacement asphalt ribbon: the buildings remain the route.
            const map2GroundArchitecturalRoute=()=>{
                const road=window.starbladeMap2BuildingRoad;
                const route=window.starbladeMap2ThroughRoute;
                if(!road?.groups?.length||!road?.knots?.length||!route?.modules?.length)return null;

                const roots=map2ExactBuildingRoots();
                const rootByName=new Map(roots.map(r=>[r.name,r]));
                const rows=[];
                const median=arr=>{
                    if(!arr.length)return NaN;
                    const a=arr.slice().sort((x,y)=>x-y);
                    const m=(a.length-1)/2,lo=Math.floor(m),hi=Math.ceil(m);
                    return (a[lo]+a[hi])*.5;
                };
                const percentile=(arr,p)=>{
                    if(!arr.length)return NaN;
                    const a=arr.slice().sort((x,y)=>x-y);
                    return a[Math.min(a.length-1,Math.max(0,Math.round((a.length-1)*p)))];
                };

                // 1) Measure the REAL copied building mass instead of trusting the
                // clone origin. A low percentile ignores one-off hanging pipes,
                // antennae and deep decorative fragments.
                for(const g of road.groups.slice().sort((a,b)=>a.d-b.d)){
                    if(!g.open||map2Segment(g.d).kind!=='TECH')continue;
                    const groupRoots=(g.rootNames||[]).map(n=>rootByName.get(n)).filter(Boolean);
                    if(!groupRoots.length)continue;
                    const solids=map2CollectRouteSolids(groupRoots,g.d);
                    if(!solids.length)continue;
                    const lows=solids.map(q=>q.minY).filter(Number.isFinite);
                    const minXs=solids.map(q=>q.minX).filter(Number.isFinite);
                    const maxXs=solids.map(q=>q.maxX).filter(Number.isFinite);
                    const minZs=solids.map(q=>q.minZ).filter(Number.isFinite);
                    const maxZs=solids.map(q=>q.maxZ).filter(Number.isFinite);
                    const baseBefore=percentile(lows,.18);
                    if(!Number.isFinite(baseBefore))continue;
                    rows.push({
                        g,roots:groupRoots,d:g.d,x:g.x,y:g.y,baseBefore,
                        minX:Math.min(...minXs),maxX:Math.max(...maxXs),
                        minZ:Math.min(...minZs),maxZ:Math.max(...maxZs)
                    });
                }
                if(rows.length<2)return null;

                // 2) Derive a local SUPPORT datum from neighbouring real building
                // bases, but DO NOT move the copied building shell or the flight tube.
                // MAP2-25/28 already authored a flyable entrance/interior/exit path.
                // Grounding is visual/structural: foundations rise to the existing
                // architecture instead of dragging architecture up/down to a road.
                let grounded=0,movedGroups=0,maxVerticalCorrection=0,maxRawFloatGap=0,maxResidualSupport=0;
                for(const row of rows){
                    const neighbours=rows.filter(q=>
                        map2Segment(q.d).kind==='TECH'&&Math.abs(q.d-row.d)<=2600
                    );
                    const localMedian=median(neighbours.map(q=>q.baseBefore));
                    const neighbourFloor=Number.isFinite(localMedian)?localMedian:row.baseBefore;

                    // Always keep support below the building. Limit its depth so an
                    // isolated source fragment never creates a kilometre-high plinth.
                    let target=Math.min(
                        row.baseBefore-24,
                        neighbourFloor-12,
                        row.y-96
                    );
                    target=Math.max(target,row.baseBefore-170);

                    row.rawGround=target;
                    row.targetGround=target;
                    row.dy=0;
                    row.baseAfter=row.baseBefore;
                    row.supportGap=Math.max(24,row.baseAfter-row.targetGround);
                    grounded++;
                    maxRawFloatGap=Math.max(maxRawFloatGap,row.supportGap);

                    for(const root of row.roots){
                        root.userData.map2GroundedArchitecture=true;
                        root.userData.map2GroundShiftY=0;
                        root.userData.map2GroundBaseY=row.baseAfter;
                        root.userData.map2GroundTargetY=row.targetGround;
                    }
                }

                // Deliberately no route/root Y mutation here. This keeps the exact
                // MAP2-25 building handoffs, MAP2-28 chicane tube and AI navigation
                // unchanged while the new structural bases remove the floating look.

                // 3) Kill any remaining straight TECH road surface helper. MAP2-27
                // already removed the known deck class; this catches older aliases.
                const legacySurface=/(?:VISUAL_DECK|ROAD_SURFACE|ASPHALT|PAVEMENT|TRACK_SURFACE|LANE_STRIP|CENTER_STRIP)/i;
                let extraStraightSurfacesRemoved=0;
                for(const section of map2Sections){
                    for(const root of section.children.slice()){
                        if(!root.userData?.map2VisualOnly)continue;
                        if(root.name?.startsWith('MAP2_ARCH_'))continue;
                        const d=Number(root.userData?.map2Distance??root.userData?.map2TargetDistance??root.userData?.routeProgress);
                        if(!Number.isFinite(d)||map2Segment(d).kind!=='TECH')continue;
                        if(!legacySurface.test(root.name||''))continue;
                        section.remove(root);
                        extraStraightSurfacesRemoved++;
                    }
                }

                // 4) Structural ground comes from the architecture footprint, not
                // from a road ribbon. Each complex gets a local foundation touching
                // its measured base. Short staggered plates bridge only nearby
                // building handoffs and follow the actual chicane x/y.
                // MAP2-29B: modular structural ground.
                // A single giant slab under every complex read like a replacement road.
                // Split the support into compact pads positioned under the measured
                // architectural footprint, and keep inter-building links narrow.
                let foundations=0,foundationPads=0,connectors=0;
                const foundationRows=[];
                rows.forEach((row,i)=>{
                    const rawW=THREE.MathUtils.clamp(row.maxX-row.minX,220,900);
                    const rawD=THREE.MathUtils.clamp(row.maxZ-row.minZ,260,900);
                    const cols=THREE.MathUtils.clamp(Math.ceil(rawW/520),1,2);
                    const depthRows=THREE.MathUtils.clamp(Math.ceil(rawD/650),1,2);
                    const padW=THREE.MathUtils.clamp((rawW/cols)*.64,180,330);
                    const padD=THREE.MathUtils.clamp((rawD/depthRows)*.64,220,360);
                    const minX=THREE.MathUtils.clamp(row.minX,-620,620);
                    const maxX=THREE.MathUtils.clamp(row.maxX,-620,620);
                    const minZ=THREE.MathUtils.clamp(row.minZ,-360,360);
                    const maxZ=THREE.MathUtils.clamp(row.maxZ,-360,360);
                    const supportH=THREE.MathUtils.clamp(Math.max(28,row.supportGap+24),28,190);
                    const supportY=row.baseAfter-supportH*.50;
                    let pads=0;

                    for(let rz=0;rz<depthRows;rz++){
                        const localZ=depthRows===1?(minZ+maxZ)*.5:
                            THREE.MathUtils.lerp(minZ+padD*.42,maxZ-padD*.42,rz);
                        let d=row.d+localZ;
                        if(d<0||d>MAP2_DISTANCE||map2Segment(d).kind!=='TECH')d=row.d;

                        for(let cx=0;cx<cols;cx++){
                            const x=cols===1?(minX+maxX)*.5:
                                THREE.MathUtils.lerp(minX+padW*.42,maxX-padW*.42,cx);
                            const g=addVisualBlock(
                                d,x,supportY,
                                padW,supportH,padD,
                                ((i+cx+rz)%4===0)?map2VisualMats.shell:map2VisualMats.dark,
                                'MAP2_ARCH_FOUNDATION_'+i+'_'+rz+'_'+cx
                            );
                            g.userData.map2ArchitecturalGround=true;
                            g.userData.map2GroundPad=true;
                            g.userData.map2GroundGroup=i;
                            g.userData.map2GroundTop=row.baseAfter;
                            g.userData.map2GroundTarget=row.targetGround;
                            g.userData.map2Distance=d;
                            foundationPads++;pads++;
                        }
                    }

                    foundationRows.push({
                        d:row.d,x:row.x,base:row.baseAfter,target:row.targetGround,
                        width:rawW,depth:rawD,height:supportH,pads
                    });
                    foundations++;
                });

                for(let i=0;i<rows.length-1;i++){
                    const a=rows[i],b=rows[i+1];
                    const gap=b.d-a.d;
                    if(gap<520||gap>1750)continue;
                    if(map2Segment((a.d+b.d)*.5).kind!=='TECH')continue;

                    // One or two short service bridges, never a continuous road strip.
                    const count=1;
                    for(let j=1;j<=count;j++){
                        const t=j/(count+1);
                        const d=THREE.MathUtils.lerp(a.d,b.d,t);
                        if(map2Segment(d).kind!=='TECH')continue;
                        const q=map2BuildingPassageAt(d);
                        const ground=THREE.MathUtils.lerp(a.baseAfter,b.baseAfter,t);
                        const w=THREE.MathUtils.clamp(170+Math.abs(b.x-a.x)*.20,170,250);
                        const depth=THREE.MathUtils.clamp(gap/(count+1)*.34,170,300);
                        const g=addVisualBlock(
                            d,q.x,ground-14,
                            w,20,depth,
                            ((i+j)%3===0)?map2VisualMats.shell:map2VisualMats.dark,
                            'MAP2_ARCH_CONNECTOR_'+i+'_'+j
                        );
                        g.userData.map2ArchitecturalGround=true;
                        g.userData.map2BuildingConnector=true;
                        g.userData.map2Distance=d;
                        connectors++;
                    }
                }

                // Re-scan after additions: no legacy straight TECH road surface may
                // survive. Foundations/connectors are intentionally excluded.
                const remainingStraight=[];
                for(const section of map2Sections){
                    for(const root of section.children){
                        if(root.name?.startsWith('MAP2_ARCH_'))continue;
                        const d=Number(root.userData?.map2Distance??root.userData?.map2TargetDistance??root.userData?.routeProgress);
                        if(!Number.isFinite(d)||map2Segment(d).kind!=='TECH')continue;
                        if(root.userData?.map2VisualOnly&&legacySurface.test(root.name||''))
                            remainingStraight.push({name:root.name,d});
                    }
                }

                // Connection quality is measured on the actual building route knots,
                // after grounding, not on the old centre spline.
                const techKnots=road.knots.filter(k=>map2Segment(k.distance).kind==='TECH')
                    .slice().sort((a,b)=>a.distance-b.distance);
                let maxVerticalHandoff=0,badVerticalHandoffs=0;
                for(let i=1;i<techKnots.length;i++){
                    const a=techKnots[i-1],b=techKnots[i];
                    if(b.distance-a.distance>2500)continue;
                    const dy=Math.abs(b.y-a.y);
                    maxVerticalHandoff=Math.max(maxVerticalHandoff,dy);
                    if(dy>92)badVerticalHandoffs++;
                }

                const summary={
                    philosophy:'BUILDING_BASES_DEFINE_GROUND_NO_ASPHALT_RIBBON',
                    measuredGroups:rows.length,groundedGroups:grounded,movedGroups,
                    foundations,foundationPads,connectors,
                    maxVerticalCorrection,maxRawFloatGap,maxResidualSupport,
                    extraStraightSurfacesRemoved,
                    remainingStraightSurfaces:remainingStraight.length,
                    remainingStraight,
                    maxVerticalHandoff,badVerticalHandoffs,
                    foundationsData:foundationRows,
                    groups:rows.map(r=>({
                        d:r.d,x:r.x,y:r.y,baseBefore:r.baseBefore,baseAfter:r.baseAfter,
                        targetGround:r.targetGround,dy:r.dy,supportGap:r.supportGap,
                        roots:r.roots.map(x=>x.name)
                    }))
                };
                window.starbladeMap2GroundedArchitecture=summary;
                Object.assign(map2VisualStageStats,{
                    groundedArchitectureGroups:grounded,
                    architectureMovedGroups:movedGroups,
                    architectureFoundations:foundations,
                    architectureFoundationPads:foundationPads,
                    architectureConnectors:connectors,
                    architectureMaxVerticalCorrection:maxVerticalCorrection,
                    architectureMaxRawFloatGap:maxRawFloatGap,
                    architectureMaxResidualSupport:maxResidualSupport,
                    architectureStraightSurfacesRemoved:extraStraightSurfacesRemoved,
                    architectureStraightSurfacesRemaining:remainingStraight.length,
                    architectureMaxVerticalHandoff:maxVerticalHandoff,
                    architectureBadVerticalHandoffs:badVerticalHandoffs
                });
                return summary;
            };
            map2GroundArchitecturalRoute();


