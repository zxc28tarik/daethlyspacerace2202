        const map2AddSolid=(d,x,y,w,h,depth,mat,kind)=>{
            const g=makeCourseLocalGroup(d,x,y);
            const mesh=new THREE.Mesh(H4_MESHES.structure,mat);mesh.scale.set(w,h,depth);
            g.add(mesh);g.name='MAP2_'+kind;
            map2CourseSectionAt(d).add(g);
            map2Obstacles.push({routeProgress:d,laneX:x,laneY:y,halfX:w/2,halfY:h/2,halfDepth:depth/2,
                radius:Math.hypot(w,h)/2,mesh:g,type:'WRECK_BOX',moveType:'STATIC',active:true,
                touchingShips:new Set(),hitTimes:Object.create(null)});
            return mesh;
        };

        function createMap2DistrictSolid(architectureSurfaces) {
            const districtCladding=new Map();
            const claddingFaces=/^(?:TRANSFER_HALL|TRANSFER_WING|SERVICE_GALLERY|YARD_FLANK|CITY_CORNER_WING|FREIGHT_STACK|COOLING_BASIN|PRESS_ABUTMENT|LOCK_CHAMBER|SWITCH_HOUSE|ARCHIVE_READING_ROOM|SKYBRIDGE|GARDEN_WALK|TRANSFER_MEZZANINE|[a-z]+_(?:FACADE|FOUNDATION))$/;
            function districtSolid(at,left,right,bottom,top,depth,material,label){
                if(claddingFaces.test(label)){
                    if(!districtCladding.has(material)){
                        const color=material.color.clone().lerp(new THREE.Color(0x53556d),.45);
                        districtCladding.set(material,new THREE.MeshStandardMaterial({
                            color,map:architectureSurfaces.metal,roughness:.71,metalness:.19
                        }));
                    }
                    material=districtCladding.get(material);
                }
                const mesh=map2AddSolid(at,(left+right)/2,(bottom+top)/2,right-left,top-bottom,
                    depth*map2RouteCurve.getLength()/MAP2_DISTANCE,material,label);
                const obstacle=map2Obstacles[map2Obstacles.length-1];
                obstacle.halfDepth=depth/2;
                obstacle.map2BuildingDerived=true;
                window.starbladeMap2BuildingColliders.push(obstacle);
                return mesh;
            }
            return districtSolid;
        }

