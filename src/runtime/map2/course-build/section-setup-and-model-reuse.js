        function map2BuildCourse(){
            if(map2Sections.length)return;
            buildMap2CityPanorama();
            const roadSurfaceY=-BOUNDARY_RULES.maxRadius-34;
            const firstTechnicalStart=MAP2_SEGMENTS[2].from*MAP2_DISTANCE;
            const architectureSurfaces=map2ArchitectureSurfaces();
            const facilities=map2FacilityDesigns();
            const equipmentShell=new THREE.MeshStandardMaterial({
                color:0x798590,map:architectureSurfaces.metal,metalness:.38,roughness:.64
            });
            const guideMat=new THREE.LineBasicMaterial({color:0x95b4b5,transparent:true,opacity:.55});
            const deckMat=H4_MATERIALS.wall;
            for(let from=0;from<MAP2_DISTANCE;from+=2500){
                const section=new THREE.Group();const to=Math.min(MAP2_DISTANCE,from+2500);
                section.userData.from=from;section.userData.to=to;
                // MAP2-27: the real buildings define TECH, not continuous painted rails.
                // Retain the original rails only in non-TECH sectors, split exactly at boundaries.
                for(const seg of MAP2_SEGMENTS){
                    if(seg.kind==='TECH')continue;
                    const start=Math.max(from,seg.from*MAP2_DISTANCE);
                    const end=Math.min(to,seg.to*MAP2_DISTANCE);
                    if(end-start<1)continue;
                    for(const side of [-1,1]){
                        const pts=[];
                        const append=d=>{
                            const f=getRaceFrameAtDistance(d);
                            pts.push(f.center.clone().addScaledVector(f.right,side*355).addScaledVector(f.up,-205));
                        };
                        for(let d=start;d<end;d+=125)append(d);
                        append(end);
                        const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),guideMat);
                        line.name='MAP2_OPEN_SECTOR_GUIDE';
                        line.userData={map2OpenSectorGuide:true,from:start,to:end,kind:seg.kind};
                        section.add(line);
                    }
                }
                map2Sections.push(section);map2CourseGroup.add(section);
            }
            const sectionAt=d=>map2Sections[Math.min(map2Sections.length-1,Math.floor(d/2500))];

            // MAP2-13: exact copies of the FINAL Map4 W05 industrial stations.
            // h4IndustrialGroups are built by Map4 itself, then clone(true) preserves
            // their complete child tree, geometry and material references.
            const map2ExactMap4Sources=map2IndependentLibrary.stations.slice(0,6);
            if(map2ExactMap4Sources.length!==6)
                throw new Error('MAP2-13 requires six final Map4 industrial station groups');
            const map2FrameMatrix=(d,side=0,up=0)=>{
                const f=getRaceFrameAtDistance(d);
                const pos=f.center.clone().addScaledVector(f.right,side).addScaledVector(f.up,up);
                const m=new THREE.Matrix4().makeBasis(f.right,f.up,f.tangent.clone().negate());
                m.setPosition(pos);return m;
            };
            const map4SourceFrameMatrix=(d)=>{
                // The original source uses the shared Map1/Map4 curve and current nominal scale.
                const f=sampleRaceFrame(raceRouteCurve,RACE_ROUTE_NOMINAL_DISTANCE,d);
                const pos=f.center.clone().addScaledVector(f.right,0).addScaledVector(f.up,0);
                const m=new THREE.Matrix4().makeBasis(f.right,f.up,f.tangent.clone().negate());
                m.setPosition(pos);
                return m;
            };
            const map2CloneExactMap4Station=(sourceIndex,d,side=0,up=0)=>{
                const source=map2ExactMap4Sources[sourceIndex%map2ExactMap4Sources.length];
                const sourceAt=source.userData.progress;
                // Map4 collider metadata contains self-references (collider.mesh -> Mesh).
                // Temporarily detach ONLY that metadata so Three.js clone(true) can
                // copy the complete visual hierarchy without recursive JSON overflow.
                const colliderMetadata=[];
                source.traverse(obj=>{
                    if(obj.userData&&obj.userData.h4Collider){
                        colliderMetadata.push([obj,obj.userData.h4Collider]);
                        delete obj.userData.h4Collider;
                    }
                });
                let clone;
                try{clone=source.clone(true)}
                finally{
                    for(const [obj,collider] of colliderMetadata)
                        obj.userData.h4Collider=collider;
                }
                clone.name='MAP2_EXACT_MAP4_'+source.name+'_AT_'+Math.round(d);
                clone.userData.map2ExactMap4Clone=true;
                clone.userData.sourceMap4Station=source.name;
                clone.userData.sourceProgress=sourceAt;
                clone.userData.map2TargetDistance=d;
                clone.userData.map2TargetSide=side;
                clone.userData.map2TargetUp=up;
                const transform=map2FrameMatrix(d,side,up)
                    .multiply(map4SourceFrameMatrix(sourceAt).invert());
                clone.applyMatrix4(transform);
                let meshes=0;
                clone.traverse(obj=>{
                    obj.userData.map2ExactMap4Clone=true;
                    if(obj.isMesh||obj.isInstancedMesh){
                        meshes++;
                        obj.userData.map2VisualOnly=true;
                        // Source collider metadata must never register this visual copy
                        // as a second gameplay collider.
                        if(obj.userData.h4Collider)obj.userData.h4Collider=null;
                    }
                });
                sectionAt(d).add(clone);
                map2VisualStageStats.exactMap4StationClones++;
                map2VisualStageStats.exactMap4Meshes+=meshes;
                return clone;
            };

            // MAP2-15: reuse the FINAL visible Map4 urban combat district as another
            // authoritative source. This includes the real city towers, crowns,
            // stepped tops, antenna silhouettes, facade ribs/windows and street-level
            // architectural detail. We clone the complete group, then strip only its
            // Map4 collision metadata so Map2 gameplay remains controlled by Map2.
            const map2CloneExactMap4CityDistrict=(d,side=0,up=0)=>{
                const source=map2IndependentLibrary.city;
                if(!source||source.name!=='MAP4_CITY02_REAL_URBAN_DISTRICT')
                    throw new Error('MAP2-15 requires final Map4 urban district source');
                const sourceAt=MAP4_CITY_ARENA.centerProgress;
                const clone=source.clone(true);
                clone.name='MAP2_EXACT_MAP4_CITY_DISTRICT_AT_'+Math.round(d);
                clone.visible=true;
                clone.userData.map2ExactMap4CityClone=true;
                clone.userData.sourceMap4District=source.name;
                clone.userData.sourceProgress=sourceAt;
                clone.userData.map2TargetDistance=d;
                clone.userData.map2TargetSide=side;
                clone.userData.map2TargetUp=up;
                const transform=map2FrameMatrix(d,side,up)
                    .multiply(map4SourceFrameMatrix(sourceAt).invert());
                clone.applyMatrix4(transform);
                let meshes=0;
                clone.traverse(obj=>{
                    obj.userData.map2ExactMap4CityClone=true;
                    if(obj.isMesh||obj.isInstancedMesh){
                        meshes++;
                        obj.userData.map2VisualOnly=true;
                        obj.userData.visualOnly=true;
                        if(obj.userData.h4Collider)obj.userData.h4Collider=null;
                        if(obj.userData.h4CityPhysical)obj.userData.h4CityPhysical=false;
                    }
                });
                sectionAt(d).add(clone);
                map2VisualStageStats.exactMap4CityDistrictClones++;
                map2VisualStageStats.exactMap4CityMeshes+=meshes;
                return clone;
            };

            // MAP2-16: remaining FINAL Map4 authored structures. These are not
            // fabricated Map2 blocks: every source comes from the live Map4 world.
            const map2StripMap4Collision=(root,flagName)=>{
                let meshes=0;
                root.traverse(obj=>{
                    obj.userData[flagName]=true;
                    if(obj.isMesh||obj.isInstancedMesh){
                        meshes++;
                        obj.userData.map2VisualOnly=true;
                        obj.userData.visualOnly=true;
                        if(obj.userData.h4Collider)obj.userData.h4Collider=null;
                        if(obj.userData.h4CityPhysical)obj.userData.h4CityPhysical=false;
                    }
                });
                return meshes;
            };
            const map2CloneExactMap4Landmark=(sourceName,d,side=0,up=0)=>{
                const entry=map2IndependentLibrary.landmarks.find(x=>x.group&&x.group.name===sourceName);
                if(!entry)throw new Error('MAP2-16 missing Map4 landmark '+sourceName);
                const clone=entry.group.clone(true);
                clone.name='MAP2_EXACT_MAP4_LANDMARK_'+sourceName+'_AT_'+Math.round(d);
                clone.visible=true;
                clone.userData.map2ExactMap4LandmarkClone=true;
                clone.userData.sourceMap4Landmark=sourceName;
                clone.userData.sourceProgress=entry.at;
                clone.userData.map2TargetDistance=d;
                clone.userData.map2TargetSide=side;
                const transform=map2FrameMatrix(d,side,up)
                    .multiply(map4SourceFrameMatrix(entry.at).invert());
                clone.applyMatrix4(transform);
                const meshes=map2StripMap4Collision(clone,'map2ExactMap4LandmarkClone');
                sectionAt(d).add(clone);
                map2VisualStageStats.exactMap4LandmarkClones++;
                map2VisualStageStats.exactMap4LandmarkMeshes+=meshes;
                return clone;
            };
            const map2CloneExactMap4FinalCorridor=(d,side=0,up=0)=>{
                const sources=map2IndependentLibrary.finalCorridors.filter(o=>
                    o.name==='MAP4_GFX07_CORRIDOR_STRUCTURE');
                if(sources.length<20)
                    throw new Error('MAP2-16 requires final Map4 corridor structures');
                const clone=new THREE.Group();
                clone.name='MAP2_EXACT_MAP4_FINAL_CORRIDOR_AT_'+Math.round(d);
                clone.userData.map2ExactMap4CorridorClone=true;
                clone.userData.map2TargetDistance=d;
                clone.userData.sourceProgress=42000;
                for(const source of sources)clone.add(source.clone(true));
                const transform=map2FrameMatrix(d,side,up)
                    .multiply(map4SourceFrameMatrix(42000).invert());
                clone.applyMatrix4(transform);
                const meshes=map2StripMap4Collision(clone,'map2ExactMap4CorridorClone');
                sectionAt(d).add(clone);
                map2VisualStageStats.exactMap4CorridorClusters++;
                map2VisualStageStats.exactMap4CorridorMeshes+=meshes;
                return clone;
            };
            const map2FindNonFastStructureTarget=(seed,pad=1000)=>{
                let d=seed;
                for(let tries=0;tries<14;tries++,d+=1400){
                    const probes=[d-pad,d,d+pad];
                    if(probes.every(x=>x>3500&&x<MAP2_DISTANCE-3500&&map2Segment(x).kind!=='FAST'))
                        return d;
                }
                return null;
            };

            // MAP2-17: paste every drawable from the large final Map4 industrial
            // visual group. Three.js clone(true) drops descendants on several of
            // its special batched nodes, so use an explicit visual deep-clone that
            // preserves the exact source geometry/material references and instance
            // matrices while avoiding circular userData.
            const map2ClonePrimitiveUserData=(src)=>{
                const out={};
                for(const [k,v] of Object.entries(src||{})){
                    if(v===null||['string','number','boolean'].includes(typeof v))out[k]=v;
                }
                return out;
            };
            const map2DeepCloneVisualNode=(node)=>{
                let out;
                if(node.isInstancedMesh){
                    out=new THREE.InstancedMesh(node.geometry,node.material,node.count);
                    out.count=node.count;
                    out.instanceMatrix.copy(node.instanceMatrix);
                    out.instanceMatrix.needsUpdate=true;
                    if(node.instanceColor)out.instanceColor=node.instanceColor.clone();
                }else if(node.isMesh){
                    out=new THREE.Mesh(node.geometry,node.material);
                }else if(node.isLineSegments){
                    out=new THREE.LineSegments(node.geometry,node.material);
                }else if(node.isLine){
                    out=new THREE.Line(node.geometry,node.material);
                }else if(node.isPoints){
                    out=new THREE.Points(node.geometry,node.material);
                }else if(node.isGroup){
                    out=new THREE.Group();
                }else{
                    out=new THREE.Object3D();
                }
                out.name=node.name;
                out.position.copy(node.position);
                out.quaternion.copy(node.quaternion);
                out.scale.copy(node.scale);
                out.matrix.copy(node.matrix);
                out.matrixAutoUpdate=node.matrixAutoUpdate;
                out.visible=node.visible;
                out.frustumCulled=node.frustumCulled;
                out.renderOrder=node.renderOrder;
                out.castShadow=!!node.castShadow;
                out.receiveShadow=!!node.receiveShadow;
                out.userData=map2ClonePrimitiveUserData(node.userData);
                for(const child of node.children)out.add(map2DeepCloneVisualNode(child));
                return out;
            };
            const map2FindClearTechWindow=(preferred,halfSpan=2500,used=[])=>{
                const candidates=[];
                for(let d=halfSpan+4500;d<MAP2_DISTANCE-halfSpan-4500;d+=500){
                    let clear=true;
                    for(let x=-halfSpan;x<=halfSpan;x+=500){
                        if(map2Segment(d+x).kind==='FAST'){clear=false;break;}
                    }
                    if(clear&&used.every(u=>Math.abs(u-d)>6500))candidates.push(d);
                }
                if(!candidates.length)return null;
                candidates.sort((a,b)=>Math.abs(a-preferred)-Math.abs(b-preferred));
                return candidates[0];
            };
            const map2CloneExactMap4IndustrialVisualParts=()=>{
                const source=[map2IndependentLibrary.industrialVisuals].find(o=>
                    o.name==='MAP4_GFX04_INDUSTRIAL_STRUCTURE_VISUALS');
                if(!source)throw new Error('MAP2-17 missing 985-mesh Map4 industrial visual source');

                const sourceChildren=source.children.filter(child=>{
                    let n=0;child.traverse(o=>{if(o.isMesh||o.isInstancedMesh)n++;});return n>0;
                });
                const chunkCount=5;
                const preferred=[26000,56000,86000,121000,153000];
                const targets=[],used=[];
                for(let i=0;i<chunkCount;i++){
                    const target=map2FindClearTechWindow(preferred[i],2500,used);
                    if(target===null)throw new Error('MAP2-17 no clear TECH window for industrial chunk '+i);
                    targets.push(target);used.push(target);
                }

                source.updateMatrixWorld(true);
                const sourceParentWorld=source.matrixWorld.clone();
                const sourceAnchor=(PLANETARY_REGIONS[2].from+PLANETARY_REGIONS[2].to)*.5;
                const sourceAnchorInv=map4SourceFrameMatrix(sourceAnchor).invert();
                let totalMeshes=0,totalParts=0;

                sourceChildren.forEach((child,index)=>{
                    let sourceMeshCount=0;
                    child.traverse(o=>{if(o.isMesh||o.isInstancedMesh)sourceMeshCount++;});
                    const chunk=Math.min(chunkCount-1,
                        Math.floor(index*chunkCount/sourceChildren.length));
                    const first=Math.floor(chunk*sourceChildren.length/chunkCount);
                    const last=Math.floor((chunk+1)*sourceChildren.length/chunkCount);
                    const localCount=Math.max(1,last-first);
                    const localIndex=index-first;
                    const longitudinal=localCount<=1?0:
                        -1800+(localIndex/(localCount-1))*3600;
                    const targetAt=targets[chunk]+longitudinal;
                    const side=((localIndex%3)-1)*260;

                    const clone=map2DeepCloneVisualNode(child);
                    clone.name='MAP2_EXACT_MAP4_INDUSTRIAL_PART_'+chunk+'_'+index;
                    clone.userData.map2ExactMap4IndustrialVisualPart=true;
                    clone.userData.sourceMap4IndustrialVisual=source.name;
                    clone.userData.sourceChildName=child.name||null;
                    clone.userData.sourceChildIndex=index;
                    clone.userData.sourceChunk=chunk;
                    clone.userData.map2TargetDistance=targetAt;
                    clone.userData.map2ChunkCenter=targets[chunk];

                    // Preserve each complete authored child composition, then align
                    // and center that composition on its assigned Map2 road slot.
                    clone.applyMatrix4(sourceParentWorld);
                    const orient=map2FrameMatrix(targetAt,side,-20)
                        .multiply(sourceAnchorInv.clone());
                    clone.applyMatrix4(orient);
                    clone.updateMatrixWorld(true);
                    const box=new THREE.Box3().setFromObject(clone);
                    if(!box.isEmpty()){
                        const actual=box.getCenter(new THREE.Vector3());
                        const frame=getRaceFrameAtDistance(targetAt);
                        const desired=frame.center.clone()
                            .addScaledVector(frame.right,side)
                            .addScaledVector(frame.up,-20);
                        clone.position.add(desired.sub(actual));
                        clone.updateMatrix();
                    }

                    let cloneMeshCount=0;
                    clone.traverse(obj=>{
                        obj.userData.map2ExactMap4IndustrialVisualPart=true;
                        if(obj.isMesh||obj.isInstancedMesh){
                            cloneMeshCount++;
                            obj.userData.map2VisualOnly=true;
                            obj.userData.visualOnly=true;
                            if(obj.userData.h4Collider)obj.userData.h4Collider=null;
                            if(obj.userData.h4CityPhysical)obj.userData.h4CityPhysical=false;
                        }
                    });
                    if(cloneMeshCount!==sourceMeshCount)
                        throw new Error('MAP2-17 deep clone mismatch '+index+': '+sourceMeshCount+' -> '+cloneMeshCount);
                    sectionAt(targetAt).add(clone);
                    totalMeshes+=cloneMeshCount;
                    totalParts++;
                });

                map2VisualStageStats.exactMap4IndustrialVisualParts+=totalParts;
                map2VisualStageStats.exactMap4IndustrialVisualMeshes+=totalMeshes;
                if(totalMeshes!==985)
                    throw new Error('MAP2-17 expected 985 industrial meshes, got '+totalMeshes);
                return {targets,totalParts,totalMeshes};
            };

