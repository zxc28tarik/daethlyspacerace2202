            // MAP2-42: rebuild the widened TECH course as a real urban canyon.
            // MAP2-41 doubled lateral freedom, so the old centre architecture could
            // be bypassed through empty side space. Reuse ORIGINAL Map4 city meshes
            // as a near frontage inside the new width; collision is an aggregate of
            // those continuously overlapping buildings, never an invisible guide line.
            const map2BuildWideUrbanCourse=()=>{
                const world=window.starbladeMap2WorldCity;
                if(!world)throw new Error('MAP2-42 requires MAP2-41 world city');
                const source=map2IndependentLibrary.city;
                const prototypes=source.children
                    .filter(m=>m.isMesh&&/^H4_CITY02_PHYSICAL_BUILDING_/.test(m.name))
                    .map(m=>({body:m,crown:source.getObjectByName(
                        m.name.replace('PHYSICAL_BUILDING','TOWER_CROWN'))}));
                if(!prototypes.length)throw new Error('MAP2-42 requires original Map4 building meshes');

                const floorY=world.floorY;
                const dummy=new THREE.Object3D(),batches=new Map();
                const geometrySize=(g)=>{
                    if(!g.boundingBox)g.computeBoundingBox();
                    return g.boundingBox.getSize(new THREE.Vector3());
                };
                const fittedScale=(part,w,h,d)=>{
                    const z=geometrySize(part.geometry);
                    return new THREE.Vector3(
                        w/Math.max(.001,z.x),h/Math.max(.001,z.y),d/Math.max(.001,z.z));
                };
                const enqueue=(section,part,pos,rotation,scale)=>{
                    const mk=Array.isArray(part.material)
                        ?part.material.map(m=>m.uuid).join(':'):part.material.uuid;
                    const key=section.uuid+':'+part.geometry.uuid+':'+mk;
                    let batch=batches.get(key);
                    if(!batch){batch={section,part,matrices:[]};batches.set(key,batch);}
                    dummy.position.copy(pos);dummy.quaternion.copy(rotation);dummy.scale.copy(scale);
                    dummy.updateMatrix();batch.matrices.push(dummy.matrix.clone());
                };

                // Preserve every already validated primary and alternate passage.
                // A new frontage collider is moved outward or omitted if it touches
                // any authored route segment.
                const allComplexes=[
                    ...(window.starbladeMap2PlayablePassages?.complexes||[]),
                    ...(window.starbladeMap2FullGapSystem?.extraComplexes||[])
                ];
                const obstacleHitsAuthoredRoute=(o)=>{
                    const from=Math.max(0,o.routeProgress-o.halfDepth-90);
                    const to=Math.min(MAP2_DISTANCE,o.routeProgress+o.halfDepth+90);
                    let prev=null;
                    for(let d=from;d<=to+1;d+=85){
                        const dd=Math.min(d,to);
                        if(map2Segment(dd).kind!=='TECH'){prev=null;continue;}
                        const q=map2BuildingPassageAt(dd);
                        const node={routeProgress:dd,laneX:q.x,laneY:q.y};
                        if(prev&&courseSegmentTouch(o,prev,node,14))return true;
                        prev=node;
                    }
                    for(const complex of allComplexes){
                        if(complex.to<from||complex.from>to)continue;
                        for(const passage of complex.passages||[]){
                            const nodes=passage.nodes||[];
                            for(let i=1;i<nodes.length;i++){
                                const a=nodes[i-1],b=nodes[i];
                                if(Math.max(a.routeProgress,b.routeProgress)<from||
                                   Math.min(a.routeProgress,b.routeProgress)>to)continue;
                                if(courseSegmentTouch(o,a,b,14))return true;
                            }
                        }
                    }
                    return false;
                };

                // The continuous canyon frontage picks up the architecture on each side
                // of the playable gate. Its old core and collision aggregate stay aligned.
                const armorPlate=map2ArmorPlate();
                const districtFrontages=new Map();
                const tiltAxis=new THREE.Vector3(0,0,1);
                const tilt=new THREE.Quaternion(),orientation=new THREE.Quaternion();
                const origin=new THREE.Vector3();
                function cladTower(d,side,x,laneY,width,height,depth,rotation) {
                    const sample=map2FrontageDistrictAt(d,side*165+((Math.floor(d/430)%3)-1)*135);
                    const district=sample==='speedway'?map2FrontageDistrictAt(d):sample;
                    const kind=district==='arrival'?'transfer':district;
                    const facility=facilities[kind];
                    if(!districtFrontages.has(kind)){
                        const finish=new THREE.MeshStandardMaterial({
                            color:facility.armor,map:architectureSurfaces.metal,roughness:.72,metalness:.22
                        });
                        const coreMaterial=new THREE.MeshStandardMaterial({
                            color:new THREE.Color(facility.steel).lerp(new THREE.Color(facility.core),.22),
                            map:architectureSurfaces.systems,roughness:.56,metalness:.21,
                            emissive:facility.accent,emissiveMap:architectureSurfaces.systems,emissiveIntensity:.22
                        });
                        const body=map2HullGeometry(facility.profile.map(([alt,shift,w,z,len])=>[
                            alt-.5,(shift-.5)*.48,z*.35,w,len*.36+.62
                        ]));
                        const cap=map2HullGeometry(facility.profile.map(([alt,shift,w,z,len])=>[
                            alt-.5,0,z,w,len
                        ]));
                        districtFrontages.set(kind,{
                            shell:{name:kind+'_STRUCTURAL_ARMOR',geometry:body,material:finish},
                            cap:{name:kind+'_ROOF_VOLUME',geometry:cap,material:finish},
                            service:{name:kind+'_SERVICE_BAY',geometry:armorPlate,material:coreMaterial}
                        });
                    }
                    const {shell,cap,service}=districtFrontages.get(kind);
                    const frame=getRaceFrameAtDistance(d);
                    const at=frame.center.clone().addScaledVector(frame.right,x).addScaledVector(frame.up,laneY);
                    const street=rotation.clone().multiply(new THREE.Quaternion()
                        .setFromAxisAngle(WORLD_UP_VECTOR,-side*Math.PI/2));
                    const owner=sectionAt(d);
                    function mount(part,q,dx,dy,dz,w,h,l,angle=0) {
                        tilt.setFromAxisAngle(tiltAxis,angle);
                        orientation.copy(q).multiply(tilt);
                        origin.set(dx,dy,dz).applyQuaternion(rotation).add(at);
                        enqueue(owner,part,origin,orientation,new THREE.Vector3(w,h,l));
                    }
                    const inner=-side*(width*.5+3);
                    const front=depth*.5+3;
                    const raked=kind==='viaduct'||kind==='quarry'||kind==='locks'||kind==='stadium';
                    const lean=raked?side*.079:0;
                    mount(shell,street,inner,0,0,depth*.91,height*.92,42,lean);
                    mount(shell,rotation,0,0,front,width*.91,height*.92,40,-lean);
                    if(facility.face==='tracks'||facility.face==='transfer'||kind==='cargo'||kind==='archive'){
                        for(const deck of [-.20,.12]){
                            mount(service,street,inner-side*20,deck*height,0,depth*.68,height*.17,16);
                            mount(service,rotation,0,deck*height,front+19,width*.71,height*.17,16);
                        }
                    }else{
                        const ratio=kind==='power'?.72:facility.face==='optics'?.32:.48;
                        mount(service,street,inner-side*20,height*.025,0,depth*.62,height*ratio,16);
                        mount(service,rotation,0,height*.025,front+19,width*.60,height*ratio,16);
                    }
                    const roof=laneY+height*.5,innerEdge=Math.abs(x)-width*.47-12;
                    if(roof>250&&Math.hypot(innerEdge/2.08,roof-24)>=BOUNDARY_RULES.maxRadius+25){
                        const rise=facility.rise*(.53+(Math.floor(d/430)%3)*.13);
                        mount(cap,rotation,side*width*.065,height*.5+rise*.5-9,0,width*.83,rise,depth*.89);
                        return true;
                    }
                    return false;
                }

                const techSegments=MAP2_SEGMENTS.filter(s=>s.kind==='TECH');
                const visualRecords=[],physicalRecords=[];
                let visualInstances=0,skippedForRoute=0,movedOutward=0;

                // Dense near frontage: enough overlap that the pilot never reads the
                // widened road as a floating strip. Slight asymmetric setbacks avoid
                // a sterile, perfectly repeated wall.
                for(const seg of techSegments){
                    const from=seg.from*MAP2_DISTANCE,to=seg.to*MAP2_DISTANCE;
                    let row=0;
                    for(let d=from+180;d<to-180;d+=430,row++){
                        const f=getRaceFrameAtDistance(d);
                        const rotation=new THREE.Quaternion().setFromRotationMatrix(
                            new THREE.Matrix4().makeBasis(f.right,f.up,f.tangent.clone().negate()));
                        for(const side of [-1,1]){
                            const p=prototypes[(row*11+(side>0?7:0)+Math.floor(d/2500))%prototypes.length];
                            const width=245+((row+(side>0?2:0))%4)*15;
                            const height=780+((row*3+(side>0?1:0))%5)*55;
                            const depth=470+((row+(side>0?3:0))%3)*35;
                            const setback=585+((row*17+(side>0?29:0))%68);
                            const x=side*setback;
                            const laneY=floorY+height*.5;
                            const pos=f.center.clone().addScaledVector(f.right,x).addScaledVector(f.up,laneY);
                            enqueue(sectionAt(d),p.body,pos,rotation,fittedScale(p.body,width,height,depth));
                            const facilityRoof=cladTower(d,side,x,laneY,width,height,depth,rotation);
                            if(p.crown&&!facilityRoof){
                                const crownH=72+((row+(side>0?1:0))%3)*18;
                                const cp=pos.clone().addScaledVector(f.up,height*.5+crownH*.5);
                                enqueue(sectionAt(d),p.crown,cp,rotation,
                                    fittedScale(p.crown,width*.78,crownH,depth*.72));
                            }
                            visualInstances++;
                            visualRecords.push({d,side,x,width,height,depth,source:p.body.name});
                        }
                    }
                }

                // Physics is coarser than the visual instancing for FPS. Each long box
                // corresponds to several overlapping real Map4 towers, producing a
                // continuous physical frontage while keeping collision checks bounded.
                const physical=window.starbladeMap2BuildingColliders||[];
                for(const seg of techSegments){
                    const from=seg.from*MAP2_DISTANCE,to=seg.to*MAP2_DISTANCE;
                    let block=0;
                    for(let d=from+560;d<to-560;d+=1290,block++){
                        for(const side of [-1,1]){
                            const halfX=145,halfDepth=690,height=920;
                            let accepted=null;
                            const base=side*(610+((block*23+(side>0?13:0))%42));
                            for(const push of [0,55,105]){
                                const x=base+side*push;
                                const o={
                                    routeProgress:d,laneX:x,laneY:floorY+height*.5,
                                    halfX,halfY:height*.5,halfDepth,
                                    radius:Math.hypot(halfX,height*.5,halfDepth),
                                    type:'WRECK_BOX',moveType:'STATIC',active:true,
                                    touchingShips:new Set(),hitTimes:Object.create(null),
                                    map2BuildingDerived:true,map2WideUrbanFrontage:true,
                                    sourceRoot:'MAP4_CITY02_FRONTAGE_AGGREGATE'
                                };
                                if(!obstacleHitsAuthoredRoute(o)){accepted=o;if(push)movedOutward++;break;}
                            }
                            if(!accepted){skippedForRoute++;continue;}
                            const f=getRaceFrameAtDistance(d);
                            const wp=f.center.clone().addScaledVector(f.right,accepted.laneX)
                                .addScaledVector(f.up,accepted.laneY);
                            accepted.mesh={position:wp};
                            map2Obstacles.push(accepted);
                            physical.push(accepted);
                            physicalRecords.push({
                                d,side,x:accepted.laneX,halfX:accepted.halfX,
                                halfDepth:accepted.halfDepth,height
                            });
                        }
                    }
                }
                window.starbladeMap2BuildingColliders=physical;

                for(const {section,part,matrices} of batches.values()){
                    const geometry=map2StaticBatchGeometry(part.geometry,matrices);
                    const mesh=new THREE.InstancedMesh(geometry,part.material,matrices.length);
                    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
                    mesh.instanceMatrix.needsUpdate=true;
                    mesh.frustumCulled=true;
                    const original=part.userData?.h4CityPhysical||part.userData?.visualOnly;
                    mesh.name=(original?'MAP2_WIDE_URBAN_FRONTAGE_':'MAP2_WORLD_CITY_')+part.name;
                    if(original){
                        mesh.userData.map2WideUrbanFrontage=true;
                        mesh.userData.map2UsesOriginalMap4Geometry=true;
                    }else mesh.userData.map2WorldCity=true;
                    section.add(mesh);
                }

                const summary={
                    philosophy:'WIDE_ROAD_IS_DEFINED_BY_BUILDINGS_NOT_LINES',
                    techOnly:true,visualSpacing:430,physicalSpacing:1290,
                    visualInstances,physicalColliders:physicalRecords.length,
                    skippedForRoute,movedOutward,batches:batches.size,
                    visualRecords,physicalRecords,
                    originalMap4Source:true,fastPhysical:0
                };
                window.starbladeMap2WideUrbanCourse=summary;
                Object.assign(map2VisualStageStats,{
                    wideUrbanVisualInstances:visualInstances,
                    wideUrbanPhysicalColliders:physicalRecords.length,
                    wideUrbanSkippedForRoute:skippedForRoute,
                    wideUrbanMovedOutward:movedOutward,
                    wideUrbanBatches:batches.size
                });
                return summary;
            };
            map2BuildWideUrbanCourse();

            // MAP2-42 final reconciliation. Some alternate passages are authored by
            // deferred architectural passes after the initial frontage placement.
            // Recheck against the FINAL branch graph, push a conflicting aggregate
            // collider outward when possible, otherwise remove only that collider.
            // Visual Map4 frontage remains continuous either way.
            const map2ReconcileWideUrbanPassages=()=>{
                const sys=window.starbladeMap2WideUrbanCourse;
                const physical=window.starbladeMap2BuildingColliders||[];
                if(!sys||!physical.length)return null;
                const complexes=[
                    ...(window.starbladeMap2PlayablePassages?.complexes||[]),
                    ...(window.starbladeMap2FullGapSystem?.extraComplexes||[])
                ];
                const touchesFinalRoute=(o)=>{
                    const from=Math.max(0,o.routeProgress-o.halfDepth-90);
                    const to=Math.min(MAP2_DISTANCE,o.routeProgress+o.halfDepth+90);
                    let prev=null;
                    for(let d=from;d<=to+1;d+=85){
                        const dd=Math.min(d,to);
                        if(map2Segment(dd).kind!=='TECH'){prev=null;continue;}
                        const q=map2BuildingPassageAt(dd);
                        const node={routeProgress:dd,laneX:q.x,laneY:q.y};
                        if(prev&&courseSegmentTouch(o,prev,node,14))return true;
                        prev=node;
                    }
                    for(const complex of complexes){
                        if(complex.to<from||complex.from>to)continue;
                        for(const passage of complex.passages||[]){
                            const nodes=passage.nodes||[];
                            for(let i=1;i<nodes.length;i++){
                                const a=nodes[i-1],b=nodes[i];
                                if(Math.max(a.routeProgress,b.routeProgress)<from||
                                   Math.min(a.routeProgress,b.routeProgress)>to)continue;
                                if(courseSegmentTouch(o,a,b,14))return true;
                            }
                        }
                    }
                    return false;
                };

                let moved=0,removed=0;
                const candidates=physical.filter(o=>o.map2WideUrbanFrontage).slice();
                for(const o of candidates){
                    if(!touchesFinalRoute(o))continue;
                    const side=Math.sign(o.laneX)||1,base=o.laneX;
                    let resolved=false;
                    for(const push of [45,90,135]){
                        o.laneX=base+side*push;
                        const f=getRaceFrameAtDistance(o.routeProgress);
                        o.mesh.position.copy(f.center)
                            .addScaledVector(f.right,o.laneX)
                            .addScaledVector(f.up,o.laneY);
                        if(!touchesFinalRoute(o)){
                            const rec=sys.physicalRecords.find(r=>
                                Math.abs(r.d-o.routeProgress)<1&&r.side===side&&Math.abs(r.x-base)<2);
                            if(rec){rec.x=o.laneX;rec.reconciled=true;}
                            moved++;resolved=true;break;
                        }
                    }
                    if(resolved)continue;
                    o.laneX=base;
                    const pi=physical.indexOf(o);if(pi>=0)physical.splice(pi,1);
                    const oi=map2Obstacles.indexOf(o);if(oi>=0)map2Obstacles.splice(oi,1);
                    const ri=sys.physicalRecords.findIndex(r=>
                        Math.abs(r.d-o.routeProgress)<1&&r.side===side&&Math.abs(r.x-base)<2);
                    if(ri>=0)sys.physicalRecords.splice(ri,1);
                    removed++;
                }
                sys.physicalColliders=sys.physicalRecords.length;
                sys.reconciledMoved=moved;
                sys.reconciledRemoved=removed;
                map2VisualStageStats.wideUrbanPhysicalColliders=sys.physicalColliders;
                map2VisualStageStats.wideUrbanReconciledMoved=moved;
                map2VisualStageStats.wideUrbanReconciledRemoved=removed;
                return {moved,removed,remaining:sys.physicalColliders};
            };
            queueMicrotask(()=>queueMicrotask(()=>map2ReconcileWideUrbanPassages()));

            // MAP2-44: keep the doubled-width course genuinely architectural.
            // The near Map4 frontage already defines the usable TECH corridor, but
            // its aggregate collision boxes used to stop just short of the doubled
            // soft boundary. A pilot could therefore slip around the OUTSIDE of a
            // visible building row. Preserve every inner face (so the road never
            // becomes narrow again) and extend only the outer face beyond the
            // reachable envelope. Final primary/alternate routes are checked with a
            // conservative player-sized radius before the shell is sealed.
            const map2SealWideUrbanEscapePaths=()=>{
                const sys=window.starbladeMap2WideUrbanCourse;
                const world=window.starbladeMap2WorldCity;
                const physical=window.starbladeMap2BuildingColliders||[];
                if(!sys||!world)return null;

                const shipRadius=BOUNDARY_RULES.playerWingHalfSpan+6;
                const complexes=[
                    ...(window.starbladeMap2PlayablePassages?.complexes||[]),
                    ...(window.starbladeMap2FullGapSystem?.extraComplexes||[])
                ];
                const touchesFinalRoute=(o,radius=shipRadius)=>{
                    const from=Math.max(0,o.routeProgress-o.halfDepth-110);
                    const to=Math.min(MAP2_DISTANCE,o.routeProgress+o.halfDepth+110);
                    let prev=null;
                    for(let d=from;d<=to+1;d+=72){
                        const dd=Math.min(d,to);
                        if(map2Segment(dd).kind!=='TECH'){prev=null;continue;}
                        const q=map2BuildingPassageAt(dd);
                        const node={routeProgress:dd,laneX:q.x,laneY:q.y};
                        if(prev&&courseSegmentTouch(o,prev,node,radius))return true;
                        prev=node;
                    }
                    for(const complex of complexes){
                        if(complex.to<from||complex.from>to)continue;
                        for(const passage of complex.passages||[]){
                            const nodes=passage.nodes||[];
                            for(let i=1;i<nodes.length;i++){
                                const a=nodes[i-1],b=nodes[i];
                                if(Math.max(a.routeProgress,b.routeProgress)<from||
                                   Math.min(a.routeProgress,b.routeProgress)>to)continue;
                                if(courseSegmentTouch(o,a,b,radius))return true;
                            }
                        }
                    }
                    return false;
                };
                const boundaryOuterAt=d=>2*BOUNDARY_RULES.maxRadius*
                    getCorridorRadiusAt(d)/state.tubeRadius;
                const worldEnvelope=world.naturalRead?.flightEnvelope||
                    (2*BOUNDARY_RULES.maxRadius+30);
                const updateWorldPosition=o=>{
                    const f=getRaceFrameAtDistance(o.routeProgress);
                    o.mesh.position.copy(f.center)
                        .addScaledVector(f.right,o.laneX)
                        .addScaledVector(f.up,o.laneY);
                    o.radius=Math.hypot(o.halfX,o.halfY,o.halfDepth);
                };

                let clearancePushed=0,clearanceRemoved=0,expanded=0;
                let maxSealInnerDrift=0,minOuterCoverageMargin=Infinity;
                const wide=physical.filter(o=>o.map2WideUrbanFrontage).slice();
                for(const o of wide){
                    const side=Math.sign(o.laneX)||1;
                    const rec=sys.physicalRecords.find(r=>
                        Math.abs(r.d-o.routeProgress)<1&&r.side===side&&!r.escapeShell);
                    // Player-sized route clearance: widen the route only when the
                    // old 14-unit QA radius was too optimistic for the real craft.
                    if(touchesFinalRoute(o,shipRadius)){
                        const base=o.laneX;
                        let solved=false;
                        for(const push of [14,28,44,64,86]){
                            o.laneX=base+side*push;
                            updateWorldPosition(o);
                            if(!touchesFinalRoute(o,shipRadius)){
                                clearancePushed++;
                                solved=true;
                                break;
                            }
                        }
                        if(!solved){
                            o.laneX=base;
                            const pi=physical.indexOf(o);if(pi>=0)physical.splice(pi,1);
                            const oi=map2Obstacles.indexOf(o);if(oi>=0)map2Obstacles.splice(oi,1);
                            const ri=sys.physicalRecords.indexOf(rec);if(ri>=0)sys.physicalRecords.splice(ri,1);
                            clearanceRemoved++;
                            continue;
                        }
                    }

                    const beforeInner=Math.abs(o.laneX)-o.halfX;
                    const beforeOuter=Math.abs(o.laneX)+o.halfX;
                    const targetOuter=Math.max(
                        beforeOuter,
                        boundaryOuterAt(o.routeProgress)+BOUNDARY_RULES.playerWingHalfSpan+24,
                        worldEnvelope+18
                    );
                    const extra=Math.max(0,targetOuter-beforeOuter);
                    if(extra>0){
                        o.halfX+=extra*.5;
                        o.laneX+=side*extra*.5;
                        updateWorldPosition(o);
                        expanded++;
                    }
                    const afterInner=Math.abs(o.laneX)-o.halfX;
                    const afterOuter=Math.abs(o.laneX)+o.halfX;
                    maxSealInnerDrift=Math.max(maxSealInnerDrift,Math.abs(afterInner-beforeInner));
                    minOuterCoverageMargin=Math.min(minOuterCoverageMargin,
                        afterOuter-boundaryOuterAt(o.routeProgress)-BOUNDARY_RULES.playerWingHalfSpan);
                    if(rec){
                        rec.x=o.laneX;rec.halfX=o.halfX;
                        rec.map244OuterSealed=true;
                    }
                    o.map2WideUrbanOuterSealed=true;
                }

                // If passage reconciliation removed a coarse block, keep only the
                // far OUTER escape band continuous across that longitudinal gap.
                // This never reaches the authored passage lanes.
                let stitches=0;
                const techSegments=MAP2_SEGMENTS.filter(s=>s.kind==='TECH');
                const makeStitch=(side,from,to)=>{
                    const center=(from+to)*.5;
                    const boundary=boundaryOuterAt(center);
                    const inner=Math.max(720,boundary-38);
                    const halfX=78;
                    const height=920;
                    const o={
                        routeProgress:center,
                        laneX:side*(inner+halfX),
                        laneY:world.floorY+height*.5,
                        halfX,halfY:height*.5,
                        halfDepth:(to-from)*.5+82,
                        radius:0,
                        type:'WRECK_BOX',moveType:'STATIC',active:true,
                        touchingShips:new Set(),hitTimes:Object.create(null),
                        map2BuildingDerived:true,map2WideUrbanEscapeShell:true,
                        sourceRoot:'MAP4_CITY02_OUTER_ESCAPE_SHELL'
                    };
                    const f=getRaceFrameAtDistance(center);
                    const wp=f.center.clone().addScaledVector(f.right,o.laneX)
                        .addScaledVector(f.up,o.laneY);
                    o.mesh={position:wp};
                    o.radius=Math.hypot(o.halfX,o.halfY,o.halfDepth);
                    if(touchesFinalRoute(o,shipRadius))return false;
                    map2Obstacles.push(o);physical.push(o);
                    sys.physicalRecords.push({
                        d:center,side,x:o.laneX,halfX:o.halfX,
                        halfDepth:o.halfDepth,height,escapeShell:true
                    });
                    stitches++;
                    return true;
                };

                let largestRawGap=0;
                for(const seg of techSegments){
                    const a=seg.from*MAP2_DISTANCE,b=seg.to*MAP2_DISTANCE;
                    for(const side of [-1,1]){
                        const arr=physical.filter(o=>
                            (o.map2WideUrbanFrontage||o.map2WideUrbanEscapeShell)&&
                            Math.sign(o.laneX)===side&&
                            o.routeProgress>=a&&o.routeProgress<=b
                        ).sort((x,y)=>x.routeProgress-y.routeProgress);
                        for(let i=1;i<arr.length;i++){
                            const from=arr[i-1].routeProgress+arr[i-1].halfDepth;
                            const to=arr[i].routeProgress-arr[i].halfDepth;
                            const gap=to-from;
                            largestRawGap=Math.max(largestRawGap,gap);
                            if(gap>12)makeStitch(side,from,to);
                        }
                    }
                }

                const brakeReaction=.26;
                const settleTime=Math.log(
                    (RACE_SPEEDS.BOOST-RACE_SPEEDS.BRAKE)/
                    (RACE_SPEEDS.NORMAL-RACE_SPEEDS.BRAKE)
                )/5;
                const settleDistance=RACE_SPEEDS.BRAKE*settleTime+
                    (RACE_SPEEDS.BOOST-RACE_SPEEDS.BRAKE)*
                    (1-Math.exp(-5*settleTime))/5;
                const brakingDistance=RACE_SPEEDS.BOOST*brakeReaction+settleDistance;
                const decisionBlocks=physical.filter(o=>o.map2WideUrbanFrontage);
                const minBrakeDepthMargin=Math.min(...decisionBlocks.map(o=>
                    2*o.halfDepth-2*brakingDistance
                ));

                let playerRadiusPrimaryHits=0,playerRadiusBranchHits=0,fastPhysical=0;
                for(const o of physical.filter(o=>
                    o.map2WideUrbanFrontage||o.map2WideUrbanEscapeShell)){
                    if(map2Segment(o.routeProgress).kind==='FAST')fastPhysical++;
                    const from=Math.max(0,o.routeProgress-o.halfDepth-90);
                    const to=Math.min(MAP2_DISTANCE,o.routeProgress+o.halfDepth+90);
                    let prev=null;
                    for(let d=from;d<=to+1;d+=72){
                        const dd=Math.min(d,to);
                        if(map2Segment(dd).kind!=='TECH'){prev=null;continue;}
                        const q=map2BuildingPassageAt(dd);
                        const node={routeProgress:dd,laneX:q.x,laneY:q.y};
                        if(prev&&courseSegmentTouch(o,prev,node,shipRadius))playerRadiusPrimaryHits++;
                        prev=node;
                    }
                    for(const complex of complexes){
                        if(complex.to<from||complex.from>to)continue;
                        for(const passage of complex.passages||[]){
                            const nodes=passage.nodes||[];
                            for(let i=1;i<nodes.length;i++){
                                const p=nodes[i-1],q=nodes[i];
                                if(Math.max(p.routeProgress,q.routeProgress)<from||
                                   Math.min(p.routeProgress,q.routeProgress)>to)continue;
                                if(courseSegmentTouch(o,p,q,shipRadius))playerRadiusBranchHits++;
                            }
                        }
                    }
                }

                // Final longitudinal coverage after optional outer-only stitches.
                let maxLongitudinalGap=0;
                for(const seg of techSegments){
                    const a=seg.from*MAP2_DISTANCE,b=seg.to*MAP2_DISTANCE;
                    for(const side of [-1,1]){
                        const arr=physical.filter(o=>
                            (o.map2WideUrbanFrontage||o.map2WideUrbanEscapeShell)&&
                            Math.sign(o.laneX)===side&&
                            o.routeProgress>=a&&o.routeProgress<=b
                        ).sort((x,y)=>x.routeProgress-y.routeProgress);
                        for(let i=1;i<arr.length;i++){
                            const gap=arr[i].routeProgress-arr[i].halfDepth-
                                (arr[i-1].routeProgress+arr[i-1].halfDepth);
                            maxLongitudinalGap=Math.max(maxLongitudinalGap,gap);
                        }
                    }
                }

                sys.physicalColliders=sys.physicalRecords.length;
                const result={
                    philosophy:'PRESERVE_INNER_ROAD_SEAL_ONLY_THE_OUTER_ESCAPE',
                    shipRadius,expanded,clearancePushed,clearanceRemoved,stitches,
                    largestRawGap,maxLongitudinalGap,maxSealInnerDrift,
                    minOuterCoverageMargin,brakingDistance,minBrakeDepthMargin,
                    playerRadiusPrimaryHits,playerRadiusBranchHits,fastPhysical,
                    physicalColliders:sys.physicalColliders
                };
                sys.escapeSeal=result;
                window.starbladeMap2PhysicalConsistency=result;
                Object.assign(map2VisualStageStats,{
                    wideUrbanOuterSealed:expanded,
                    wideUrbanPlayerClearancePushes:clearancePushed,
                    wideUrbanEscapeShells:stitches,
                    wideUrbanPhysicalColliders:sys.physicalColliders
                });
                return result;
            };
