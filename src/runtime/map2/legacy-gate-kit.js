        function createMap2LegacyGateKit({map2VisualMats,addVisualLamp}) {
            const addSolid=map2AddSolid;
            // MAP2-06: low-key physical corner cues, mounted only in Map2's own course.
            // No luminous rectangle, no HUD panel, no collision geometry.
            const apertureCueMat=new THREE.LineBasicMaterial({
                color:0x94b9bf,transparent:true,opacity:.66,depthTest:true,depthWrite:false
            });
            let apertureGuideCount=0;
            function addApertureCue(d,depth,opening,index){
                const halfX=Math.max(0,opening.hx-7),halfY=Math.max(0,opening.hy-7);
                const tip=Math.min(22,halfX*.26,halfY*.26);
                const points=[];
                for(const sx of [-1,1])for(const sy of [-1,1]){
                    points.push(new THREE.Vector3(sx*halfX,sy*halfY,0),
                        new THREE.Vector3(sx*(halfX-tip),sy*halfY,0),
                        new THREE.Vector3(sx*halfX,sy*halfY,0),
                        new THREE.Vector3(sx*halfX,sy*(halfY-tip),0));
                }
                const guide=makeCourseLocalGroup(d-depth/2-6,opening.x,opening.y);
                const lines=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),apertureCueMat);
                lines.name='MAP2_APERTURE_CORNERS';
                lines.userData={visualOnly:true,nonColliding:true,openingIndex:index,routeProgress:d};
                guide.add(lines);map2CourseSectionAt(d).add(guide);
                // Two low cyan lamps make the safe underside legible without drawing
                // a giant ring or rectangle around the opening.
                const safeD=d-depth/2-12;
                for(const sx of [-1,1]){
                    addVisualLamp(safeD,opening.x+sx*Math.max(12,halfX-10),
                        opening.y-Math.max(12,halfY-10),7,map2VisualMats.signal,
                        'MAP2_SAFE_APERTURE_'+index+'_'+apertureGuideCount+'_'+sx);
                    map2VisualStageStats.safeApertureLights++;
                }
                apertureGuideCount++;
            }
            const detailMat=H4_MATERIALS.steel;
            const gateKinds=['HANGAR','GANTRY','DUAL_FACTORY','MACHINE_SLOT'];
            const kitCounts=[0,0,0,0];
            const kitBounds=h4Vis02Kits.map(geo=>{
                const b=new THREE.Box3().setFromBufferAttribute(geo.attributes.position);
                return {size:b.getSize(new THREE.Vector3()),center:b.getCenter(new THREE.Vector3())};
            });
            // Read-only Map4 VIS02 meshes: fit machinery into the front fifth of each solid pier.
            // Solid backing is visible, and the collision envelope remains conservative.
            function mountKit(mesh,style){
                const bounds=kitBounds[style];
                const detail=new THREE.Mesh(h4Vis02Kits[style],h4Vis02Mat);
                detail.scale.set(.82/bounds.size.x,.84/bounds.size.y,.20/bounds.size.z);
                detail.position.set(-bounds.center.x*detail.scale.x,-bounds.center.y*detail.scale.y,.40-bounds.center.z*detail.scale.z);
                detail.name='MAP2_REUSED_H4_KIT_'+style;detail.userData.map2KitStyle=style;
                mesh.material=mesh.material.clone();mesh.material.visible=false;
                mesh.add(detail);kitCounts[style]++;
            }
            return {addSolid,detailMat,gateKinds,kitCounts,mountKit,addApertureCue,get apertureGuideCount(){return apertureGuideCount;}};
        }

