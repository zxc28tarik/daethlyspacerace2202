        // VQ02: visually continuous refinery pipes, crane arms and exposed
        // structure across six W05 buildings. Not gameplay hitboxes.
        const h4IndustrialArtStats={stations:0,parts:0};
        // NEXT11B / QA-VIS-09: the stage-3, sixth-station central gantry
        // column surrounds the fixed camera at route 31600 / Y 450.
        // Fade ONLY that mesh when it is extremely close to the camera.
        // Keep the exact original mesh, geometry and physical AABB.
        const h4Gfx11bCameraMask={
            mesh:null,original:null,faded:null,
            bounds:new THREE.Box3(),active:false,updates:0,
            changedColliders:0
        };
        function h4Gfx11bFinalizeCameraMask(){
            const target=h4Gfx11bCameraMask;
            if(!target.mesh)return;
            // GFX06m/VIS02 modify the final material AFTER station placement.
            // Capture the authoritative material only after those passes.
            target.original=target.mesh.material;
            target.faded=target.original.clone();
            target.faded.name='MAP4_GFX11B_CAMERA_NEAR_FADE';
            target.faded.transparent=true;
            target.faded.opacity=.075;
            target.faded.depthWrite=false;
            target.mesh.updateWorldMatrix(true,false);
            target.bounds.setFromObject(target.mesh);
        }
        function h4Gfx11bUpdateCameraMask(){
            const target=h4Gfx11bCameraMask;
            if(!target.mesh)return;
            const close=state.activeMap===MAP_MODES.MAP4 &&
                state.map4Phase===3 && planetaryWorldGroup.visible &&
                target.bounds.distanceToPoint(camera.position)<100;
            if(close!==target.active){
                target.mesh.material=close?target.faded:target.original;
                target.active=close;
            }
            target.updates++;
        }
        function h4IndustrialModelDetail(group,at,serial){
            const geo=H4_HERO_GEOMETRY,mat=H4_HERO_MATERIAL;
            const add=(delta,x,y,geometry,material,scale)=>{
                const mesh=h4PlaceStructure(group,at+delta,x,y,geometry,material,scale);
                mesh.userData.vq02IndustrialDetail=true;
                // This decorator used h4PlaceStructure, which also registers
                // a real industrial collider. Correct metadata, not physics.
                mesh.userData.w05VisualOnly=!mesh.userData.h4Collider;
                if(mesh.userData.h4Collider)
                    mesh.userData.vis02PhysicalDetail=true;
                else mesh.userData.visualOnly=true;
                h4IndustrialArtStats.parts++;
                return mesh;
            };
            const pipe=(delta,x,y,span,thickness)=>{
                const mesh=add(delta,x,y,geo.column,mat.copper,[thickness,span,thickness]);
                mesh.rotateZ(Math.PI/2);
                return mesh;
            };
            // Separate all six silhouettes with different gantry heights.
            const gantryY=390+(serial%3)*85;
            for(const x of [-1570,0,1700]){
                const support=add(90,x,gantryY*.5,geo.column,
                    mat.shadowSteel,[52,gantryY,65]);
                if(serial===5&&x===0){
                    // The diagnosed near-camera support is also a PHYSICAL
                    // structure. Never move, delete or de-collide it.
                    const target=h4Gfx11bCameraMask;
                    target.mesh=support;
                    support.userData.h4Gfx11bCameraOccluder=true;
                }
                add(90,x,gantryY,geo.mesaShelf,
                    mat.paintedSteel,[156,24,140]);
            }
            pipe(90,0,gantryY+46,1510,54);
            pipe(105,0,gantryY+96,1430,22);
            for(const x of [-500,500]){
                const platform=add(-70,x,530,geo.mesaShelf,
                    mat.shadowSteel,[230,35,300]);
                platform.userData.vq02Platform=true;
                add(-70,x,660,geo.dish,mat.atmosphereGlass,[135,44,140]);
                const glow=add(-70,x,680,geo.turbine,
                    mat.cyanLight,[148,148,148]);
                glow.rotateX(Math.PI/2);
            }
            // Wall panels / light columns direct flight without extra collisions.
            for(const sign of [-1,1]){
                add(300,sign*1350,365,geo.column,
                    mat.paintedSteel,[65,650,65]);
                add(300,sign*1350,710,geo.dome,
                    mat.amberLight,[105,35,105]);
            }
            h4IndustrialArtStats.stations++;
        }

        // GFX-06A / IN-01 + IN-02. Two authored industrial hero signatures.
        // These are visual-only outer-skyline landmarks, NOT replacement hitboxes.
        // Original 36 W05 physics volumes and the three open flight routes remain.
        const h4Gfx06aStats={
            stations:0,refinery:0,transfer:0,visibleParts:0,
            hiddenLegacy:0,addedColliders:0,restarts:0
        };
