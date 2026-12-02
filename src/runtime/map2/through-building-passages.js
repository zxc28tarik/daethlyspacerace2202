        // A real complex is no longer represented by one centre aperture only.
        // We slice its visible Map4 mass along route depth and keep pilot-sized
        // real openings as entrance / interior / exit anchors. No geometry is
        // generated here: every anchor comes from an existing copied building.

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



        const map2AddLongIndustrialBuildingBridges=(map2CloneExactMap4Station)=>{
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

