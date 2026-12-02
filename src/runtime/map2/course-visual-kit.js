        function createMap2CourseVisualKit() {
            const map2VisualMats={
                floor:H4_MATERIALS.wall.clone(),
                shell:H4_MATERIALS.wall.clone(),
                steel:H4_MATERIALS.steel.clone(),
                dark:H4_MATERIALS.wreck.clone(),
                warm:H4_MATERIALS.steel.clone(),
                pipe:H4_MATERIALS.steel.clone(),
                tank:H4_MATERIALS.wall.clone(),
                service:H4_MATERIALS.wreck.clone(),
                signal:new THREE.MeshBasicMaterial({color:0x74d4dc}),
                signalWarm:new THREE.MeshBasicMaterial({color:0xe59a62})
            };
            map2VisualMats.floor.color.setHex(0x20292f);map2VisualMats.floor.roughness=.88;
            map2VisualMats.shell.color.setHex(0x2c3b43);map2VisualMats.shell.roughness=.78;
            map2VisualMats.steel.color.setHex(0x496573);map2VisualMats.steel.roughness=.64;
            map2VisualMats.dark.color.setHex(0x172126);map2VisualMats.dark.roughness=.86;
            map2VisualMats.warm.color.setHex(0x76584a);map2VisualMats.warm.roughness=.74;
            map2VisualMats.pipe.color.setHex(0x68818b);map2VisualMats.pipe.roughness=.48;map2VisualMats.pipe.metalness=.66;
            map2VisualMats.tank.color.setHex(0x53636a);map2VisualMats.tank.roughness=.68;map2VisualMats.tank.metalness=.38;
            map2VisualMats.service.color.setHex(0x111a1e);map2VisualMats.service.roughness=.84;
            const map2DetailGeos={
                pipe:new THREE.CylinderGeometry(1,1,1,8),
                tank:new THREE.CylinderGeometry(1,1,1,12),
                lamp:new THREE.SphereGeometry(1,6,4)
            };
            const addVisualBlock=(d,x,y,w,h,depth,mat,name)=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(H4_MESHES.structure,mat);
                mesh.scale.set(w,h,depth);mesh.castShadow=false;mesh.receiveShadow=false;
                mesh.userData.map2VisualOnly=true;g.userData.map2VisualOnly=true;g.userData.map2Distance=d;g.name=name;
                g.add(mesh);map2CourseSectionAt(d).add(g);return g;
            };
            const addVisualStack=(d,x,y,r,h,mat,name)=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(H4_MESHES.tower,mat);
                mesh.scale.set(r,h,r);mesh.userData.map2VisualOnly=true;
                g.userData.map2VisualOnly=true;g.userData.map2Distance=d;g.name=name;g.add(mesh);map2CourseSectionAt(d).add(g);return g;
            };
            const addVisualPipe=(d,x,y,r,length,mat,name,axis='route')=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(map2DetailGeos.pipe,mat);
                mesh.scale.set(r,length,r);
                if(axis==='route')mesh.rotation.x=Math.PI/2;
                else if(axis==='side')mesh.rotation.z=Math.PI/2;
                mesh.userData.map2VisualOnly=true;g.userData.map2VisualOnly=true;g.userData.map2Distance=d;g.name=name;
                g.add(mesh);map2CourseSectionAt(d).add(g);return g;
            };
            const addVisualTank=(d,x,y,r,h,mat,name)=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(map2DetailGeos.tank,mat);
                mesh.scale.set(r,h,r);mesh.userData.map2VisualOnly=true;
                g.userData.map2VisualOnly=true;g.userData.map2Distance=d;g.name=name;g.add(mesh);map2CourseSectionAt(d).add(g);return g;
            };
            const addVisualLamp=(d,x,y,r,mat,name)=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(map2DetailGeos.lamp,mat);
                mesh.scale.setScalar(r);mesh.userData.map2VisualOnly=true;
                g.userData.map2VisualOnly=true;g.userData.map2Distance=d;g.name=name;g.add(mesh);map2CourseSectionAt(d).add(g);return g;
            };
            return {map2VisualMats,addVisualBlock,addVisualStack,addVisualPipe,addVisualTank,addVisualLamp};
        }

