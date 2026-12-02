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

