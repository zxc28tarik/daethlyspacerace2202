        // Independent model transforms and visual copies; the model library is the source.
        function map2CourseSectionAt(d) {
            return map2Sections[Math.min(map2Sections.length-1,Math.floor(d/2500))];
        }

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
            map2CourseSectionAt(d).add(clone);
            map2VisualStageStats.exactMap4CityDistrictClones++;
            map2VisualStageStats.exactMap4CityMeshes+=meshes;
            return clone;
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
            map2CourseSectionAt(d).add(clone);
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
            map2CourseSectionAt(d).add(clone);
            map2VisualStageStats.exactMap4CorridorClusters++;
            map2VisualStageStats.exactMap4CorridorMeshes+=meshes;
            return clone;
        };

