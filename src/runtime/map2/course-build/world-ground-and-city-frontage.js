            // MAP2-41: continuous world terrain and real Map4 city frontage.
            // World surface is not a race road. All architecture remains above it.
            const map2BuildWorldCity=()=>{
                const padMeshes=[];
                map2CourseGroup.updateMatrixWorld(true);
                map2CourseGroup.traverse(o=>{
                    if(o.userData?.map2GroundPad){
                        const m=o.children.find(c=>c.isMesh);
                        if(m)padMeshes.push({m,box:new THREE.Box3().setFromObject(m)});
                    }
                });
                const floorY=Math.min(-470,...padMeshes.map(p=>p.box.min.y-12));
                const bounds=new THREE.Box3().setFromPoints(map2RouteCurve.getPoints(320));
                const margin=11000;
                const width=bounds.max.x-bounds.min.x+2*margin;
                const depth=bounds.max.z-bounds.min.z+2*margin;
                const geo=new THREE.PlaneGeometry(width,depth,96,96);
                geo.rotateX(-Math.PI/2);
                const colors=[],positions=geo.attributes.position;
                const c=new THREE.Color();
                for(let i=0;i<positions.count;i++){
                    const x=positions.getX(i),z=positions.getZ(i);
                    const t=.5+.22*Math.sin(x*.0008+z*.00035)+.18*Math.sin(z*.0011-x*.0005);
                    c.setRGB(.135+t*.035,.158+t*.036,.165+t*.034);
                    colors.push(c.r,c.g,c.b);
                }
                geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
                const ground=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
                    vertexColors:true,roughness:1,metalness:0
                }));
                ground.name='MAP2_CONTINUOUS_WORLD_TERRAIN';
                ground.position.set((bounds.min.x+bounds.max.x)/2,floorY,(bounds.min.z+bounds.max.z)/2);
                ground.userData.map2WorldTerrain=true;
                map2CourseGroup.add(ground);
                // Extend existing measured foundations down to the shared world datum.
                // Preserve their upper faces and every authored flyable aperture.
                for(const {m,box} of padMeshes){
                    const top=box.max.y,oldH=box.max.y-box.min.y;
                    if(oldH<=0||top<=floorY)continue;
                    const newH=top-floorY;
                    m.scale.y*=newH/oldH;
                    m.position.y-=(newH-oldH)*.5;
                    m.updateMatrix();m.updateMatrixWorld(true);
                }
                // Keep the approved frontage footprints and use them to scale the two
                // new visual building families. The dimensions also drive turn clearance.
                const footprints=(map2IndependentLibrary.city).children
                    .filter(m=>m.isMesh&&/^H4_CITY02_PHYSICAL_BUILDING_/.test(m.name))
                    .map(m=>m.scale);
                if(!footprints.length)throw new Error('Map2 city frontage requires building footprints');
                const spacing=420,frontage=[],dummy=new THREE.Object3D();
                const batches=new Map();
                const enqueue=(section,part,position,rotation,scale,tint)=>{
                    const key=section.uuid+':'+part.geometry.uuid+':'+part.material.uuid;
                    let batch=batches.get(key);
                    if(!batch){batch={section,part,entries:[]};batches.set(key,batch);}
                    dummy.position.copy(position);dummy.quaternion.copy(rotation);dummy.scale.copy(scale);
                    dummy.updateMatrix();
                    batch.entries.push({matrix:dummy.matrix.clone(),tint});
                };
                // MAP2-43: a continuous street silhouette, following the actual
                // offset street chord rather than independent track-normal towers.
                // Keep the open-sector architectural wings beyond the hard flight
                // envelope; no new invisible barriers or FAST obstacles.
                const wrapD=d=>((d%MAP2_DISTANCE)+MAP2_DISTANCE)%MAP2_DISTANCE;
                const offsetAt=(d,x)=>{
                    const f=getRaceFrameAtDistance(wrapD(d));
                    return f.center.clone().addScaledVector(f.right,x);
                };
                const naturalRead=[];
                const flightEnvelope=2*285*COURSE_WIDTH_SCALE+30;
                const architecture=map2MetropolisFrontage(architectureSurfaces,facilities);
                const mirrored=part=>({...part,geometry:part.geometry.clone().rotateY(Math.PI)});
                const civicAndWorks={...architecture.civic,...architecture.works};
                const civicAndWorksOpposite=Object.fromEntries(Object.entries(civicAndWorks).map(([kind,part])=>[
                    kind,mirrored(part)
                ]));
                const stadium=architecture.finale.stadium;
                const stadiumOpposite=mirrored(stadium);
                const districtTints=Object.fromEntries(Object.entries({
                    arrival:0xfff7ef,quarry:0xfff3e7,cargo:0xf3f7ff,cooling:0xe9fffa,
                    forge:0xffeee4,locks:0xeef7ff,power:0xf0edff,speedway:0xeef8ff,
                    viaduct:0xf0fbff,archive:0xeff2ff,terrace:0xeffff2,
                    observatory:0xeef0ff,stadium:0xfff7ee
                }).map(([kind,color])=>[kind,new THREE.Color(color)]));
                const sideRows=[{side:-1,row:0},{side:1,row:0},{side:-1,row:1},{side:1,row:1}];
                for(const {side,row} of sideRows){
                    for(let i=0;i<Math.ceil(MAP2_DISTANCE/spacing);i++){
                        const offset=row?spacing*.5:0;
                        const d=(i*spacing+offset)%MAP2_DISTANCE;
                        const footprint=footprints[(i*7+row*13+(side>0?19:0))%footprints.length];
                        const f=getRaceFrameAtDistance(d);
                        const sx=footprint.x*(row?3.8:2.55);
                        let sz=Math.max(spacing*.86,footprint.z*(row?4.0:3.35));
                        let sy=Math.max(row?850:640,footprint.y*(row?1.8:1.35));
                        const open=map2SpeedwayWidth(d);
                        const speedway=d>=MAP2_SPEEDWAY.from&&d<MAP2_SPEEDWAY.to;
                        const tower=row===1&&i%4===1;
                        const setback=open*(row?840:760);
                        if(row){
                            sy*=speedway?(tower?(side<0?1.72:1.23):.91):
                                side<0?(i%4===1?1.94:1.18):.79;
                            sy*=1-.17*open;
                        }
                        let inner=(row?1450:830)+(i%5)*17+setback;
                        let x=side*(inner+sx*.5);
                        let pos=f.center.clone().addScaledVector(f.right,x);
                        let rotation=new THREE.Quaternion().setFromRotationMatrix(
                            new THREE.Matrix4().makeBasis(f.right,f.up,f.tangent.clone().negate()));
                        if(!row){
                            const seg=map2Segment(d);
                            const before=getRaceFrameAtDistance(wrapD(d-650));
                            const after=getRaceFrameAtDistance(wrapD(d+650));
                            const turn=Math.atan2(after.tangent.dot(before.right),
                                after.tangent.dot(before.tangent));
                            const bend=Math.min(1,Math.abs(turn)/.24);
                            const innerTurn=side*turn>0;
                            const edgeDistance=Math.min(d-seg.from*MAP2_DISTANCE,
                                seg.to*MAP2_DISTANCE-d);
                            const approach=1-THREE.MathUtils.smoothstep(edgeDistance,0,2100);
                            // A lower inside silhouette exposes the next street; the
                            // outside corner stays tall enough to read as a turn.
                            sy=Math.round(THREE.MathUtils.clamp(sy*(1+(innerTurn?-.27:.32)*bend)
                                +approach*(seg.kind==='TECH'?140:90),580,1510));
                            sy*=1-(speedway?.57:.53)*open;
                            inner=Math.max(830,flightEnvelope+16)+setback+(i%5)*9
                                +(innerTurn?Math.round(60*bend):0);
                            const baseDepth=sz;
                            let clearance=0,attempts=0;
                            for(;attempts<12;attempts++){
                                x=side*(inner+sx*.5);
                                const a=offsetAt(d-spacing*.5,x),b=offsetAt(d+spacing*.5,x);
                                const forward=b.clone().sub(a).normalize();
                                const right=new THREE.Vector3().crossVectors(forward,WORLD_UP_VECTOR).normalize();
                                pos=offsetAt(d,x);
                                rotation.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
                                    right,WORLD_UP_VECTOR,forward.clone().negate()));
                                // Overlap adjacent offset-street chords so the
                                // outer side of a corner does not open into sky.
                                sz=Math.max(baseDepth,a.distanceTo(b)*1.12,spacing*1.08);
                                clearance=Infinity;
                                for(let dd=-650;dd<=650;dd+=130){
                                    const q=getRaceFrameAtDistance(wrapD(d+dd));
                                    for(const wx of [-1,1])for(const wz of [-1,1]){
                                        const corner=pos.clone().addScaledVector(right,wx*sx*.5)
                                            .addScaledVector(forward,wz*sz*.5);
                                        const delta=corner.sub(q.center);
                                        if(Math.abs(delta.dot(q.tangent))>sz+400)continue;
                                        clearance=Math.min(clearance,side*delta.dot(q.right));
                                    }
                                }
                                const required=flightEnvelope+open*BOUNDARY_RULES.maxRadius;
                                if(clearance>=required)break;
                                inner+=Math.max(25,required-clearance+10);
                            }
                            naturalRead.push({d,side,kind:seg.kind,turn,bend,innerTurn,approach,
                                clearance,inner,width:sx,depth:sz,height:sy,
                                yaw:2*Math.acos(Math.min(1,Math.abs(rotation.dot(
                                    new THREE.Quaternion().setFromRotationMatrix(
                                        new THREE.Matrix4().makeBasis(f.right,f.up,f.tangent.clone().negate()))))))});
                        }
                        pos.y=floorY+sy*.5;
                        const section=sectionAt(d);
                        const district=Math.floor(section.userData.from/2500);
                        const bank=side<0?'left':'right';
                        // Stagger district handoffs across both banks and depths, while
                        // keeping every footprint at its original clearance sample.
                        const handoffOffset=(row?270:-140)+side*145+(i%2?210:-210);
                        const kind=map2FrontageDistrictAt(d,handoffOffset);
                        const approach=map2FrontageDistrictAt(d,-730);
                        const departure=map2FrontageDistrictAt(d,730);
                        const boundary=MAP2_FRONTAGE_DISTRICTS.find(([end,name])=>name===approach)[0];
                        const wrappedD=boundary===MAP2_DISTANCE&&d<730?d+MAP2_DISTANCE:d;
                        const blend=THREE.MathUtils.smoothstep(wrappedD,boundary-730,boundary+730);
                        const tint=districtTints[approach].clone().lerp(districtTints[departure],blend);
                        if(MAP2_VISUAL_POLISH){
                            // A/B-compatible deterministic block variation; same geometry,
                            // same material, same instance count and same collision data.
                            const step=(i*13+row*5+(side>0?3:0))%7;
                            tint.multiplyScalar(1+(step-3)*.013);
                        }
                        let facade;
                        if(kind==='arrival'){
                            const variation=i%7===0?2:Number(i%4===1);
                            const index=(district*7+(district>>>2)+(row?2+i%2:variation))%2;
                            facade=architecture.arrival[bank][index];
                        }else if(kind==='speedway'){
                            facade=architecture.speedway[bank][Number(tower)];
                        }else if(kind==='observatory'){
                            facade=architecture.finale.observatory[Number(side>0)];
                        }else if(kind==='stadium'){
                            facade=side<0?stadiumOpposite:stadium;
                        }else{
                            facade=(side<0?civicAndWorks:civicAndWorksOpposite)[kind];
                        }
                        enqueue(section,facade,pos,rotation,new THREE.Vector3(sx,sy,sz),tint);
                        frontage.push({d,side,row,inner,width:sx,depth:sz,height:sy,source:facade.name});
                    }
                }
                for(const {section,part,entries} of batches.values()){
                    const geometry=map2StaticBatchGeometry(part.geometry,entries.map(entry=>entry.matrix));
                    const mesh=new THREE.InstancedMesh(geometry,part.material,entries.length);
                    entries.forEach(({matrix,tint},i)=>{
                        mesh.setMatrixAt(i,matrix);
                        mesh.setColorAt(i,tint);
                    });
                    mesh.instanceMatrix.needsUpdate=true;
                    mesh.instanceColor.needsUpdate=true;
                    mesh.frustumCulled=true;
                    mesh.name='MAP2_WORLD_CITY_'+part.name;
                    mesh.userData.map2WorldCity=true;
                    mesh.userData.map2VisualOnly=true;
                    section.add(mesh);
                }
                let retiredGuides=0;
                for(const section of map2Sections)for(const o of section.children.slice()){
                    if(o.userData?.map2OpenSectorGuide){section.remove(o);retiredGuides++;}
                }
                window.starbladeMap2WorldCity={floorY,width,depth,foundations:padMeshes.length,
                    spacing,frontage,batches:batches.size,retiredGuides,lateralScale:2,
                    naturalRead:{records:naturalRead,flightEnvelope,
                        minClearance:Math.min(...naturalRead.map(r=>r.clearance)),
                        openSectorRecords:naturalRead.filter(r=>r.kind!=='TECH').length,
                        bendRecords:naturalRead.filter(r=>r.bend>.15).length}};
            };
            map2BuildWorldCity();

