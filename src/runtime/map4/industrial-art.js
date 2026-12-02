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
        function h4Gfx06aLathe(profile){
            return new THREE.LatheGeometry(profile.map(p=>
                new THREE.Vector2(p[0],p[1])),20,0,Math.PI*2);
        }
        const H4_GFX06A_GEO=Object.freeze({
            separator:h4Gfx06aLathe([
                [0,-.5],[.40,-.5],[.46,-.41],[.35,-.28],
                [.37,.02],[.31,.29],[.25,.42],[.12,.5],[0,.5]
            ]),
            accumulator:h4Gfx06aLathe([
                [0,-.5],[.37,-.5],[.51,-.34],[.53,.17],
                [.45,.37],[.25,.48],[0,.5]
            ]),
            body:new THREE.BoxGeometry(1,1,1),
            tube:new THREE.CylinderGeometry(.065,.065,1,12,1),
            ring:new THREE.TorusGeometry(.5,.065,8,24),
            valve:new THREE.TorusGeometry(.5,.12,8,18),
            cap:new THREE.CylinderGeometry(.49,.44,.16,16,1),
            bridge:new THREE.CylinderGeometry(.10,.10,1,10,1),
            sphere:new THREE.SphereGeometry(.5,12,8)
        });
        const H4_GFX06A_MAT=Object.freeze({
            paint:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.steel,
                normalMap:h4MicroMaps.metal.normal,
                roughnessMap:h4MicroMaps.metal.roughness,
                color:0xa9bdc6,metalness:.58,roughness:.58
            }),
            dark:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.darkSteel,
                color:0x3b4e5c,metalness:.66,roughness:.66
            }),
            copper:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.steel,
                color:0xb7835e,metalness:.73,roughness:.41
            }),
            cream:new THREE.MeshStandardMaterial({
                color:0xd4c5a4,metalness:.46,roughness:.65
            }),
            hazard:new THREE.MeshBasicMaterial({color:0xffad52}),
            coolant:new THREE.MeshStandardMaterial({
                color:0x215767,metalness:.60,roughness:.29,
                emissive:0x155c76,emissiveIntensity:.27
            })
        });
        function h4BuildGfx06aStation(parent,at,index){
            if(index>1)return;
            const art=new THREE.Group();
            art.name=index===0?'MAP4_GFX06A_IN01_DISTILLATION_REFINERY':
                'MAP4_GFX06A_IN02_PRESSURE_TRANSFER';
            art.userData.h4Gfx06a=true;
            art.userData.visualOnly=true;
            art.userData.station=index+1;
            const g=H4_GFX06A_GEO,m=H4_GFX06A_MAT;
            const place=(name,dp,side,alt,geo,mat,size,turn=0)=>{
                const progress=at+dp;
                const mesh=new THREE.Mesh(geo,mat);
                mesh.name=name;
                mesh.userData.visualOnly=true;
                mesh.userData.w05VisualOnly=true;
                mesh.userData.h4Gfx06a=true;
                mesh.position.copy(h4WorldPosition(progress,side,alt));
                mesh.quaternion.setFromUnitVectors(H4_UP,
                    getRaceFrameAtDistance(progress).up);
                if(turn)mesh.rotateZ(turn);
                mesh.scale.set(...size);
                art.add(mesh);
                h4Gfx06aStats.visibleParts++;
                return mesh;
            };
            // Intentional silhouette read: vertical refinery vs horizontal
            // transfer viaduct, both outside the primary -800/0/+900 lanes.
            if(index===0){
                const towers=[
                    {dp:-280,x:-3160,h:1470,r:216},
                    {dp:85,x:-2640,h:1200,r:185},
                    {dp:385,x:-3350,h:930,r:144}
                ];
                towers.forEach((t,i)=>{
                    const top=-438+t.h;
                    place('IN01_SEPARATION_COLUMN_'+i,t.dp,t.x,
                        -438+t.h*.5,g.separator,
                        i===1?m.cream:m.paint,[t.r,t.h,t.r]);
                    place('IN01_HEAD_CAP_'+i,t.dp,t.x,top-45,
                        g.cap,m.dark,[t.r*1.12,180,t.r*1.12]);
                    place('IN01_WALKWAY_RING_'+i,t.dp,t.x,top-240,
                        g.ring,m.copper,[t.r*2.3,t.r*2.3,t.r*2.3],
                        0).rotateX(Math.PI/2);
                    place('IN01_PRESSURE_LAMP_'+i,t.dp,t.x,top+35,
                        g.sphere,m.hazard,[70,70,70]);
                });
                // The platform and two real-looking transfer headers connect
                // the tall vessels; no overlapping boxes in a flying lane.
                place('IN01_PIPE_RACK_BASE',45,-2950,-352,
                    g.body,m.dark,[1180,100,470]);
                place('IN01_COPPER_HEADER',65,-2910,365,
                    g.tube,m.copper,[55,1030,55],Math.PI/2);
                place('IN01_COOLANT_HEADER',55,-2910,485,
                    g.tube,m.coolant,[36,990,36],Math.PI/2);
                for(const x of [-3430,-2920,-2410]){
                    place('IN01_RACK_LEG',65,x,34,
                        g.body,m.dark,[65,800,70]);
                    place('IN01_RACK_CROSSBEAM',65,x,430,
                        g.body,m.paint,[175,60,160]);
                }
                h4Gfx06aStats.refinery++;
            }else{
                // Long horizontal pressure link with chunky end abutments,
                // pressurized reservoirs, bands, valves and exposed conduits.
                const pilons=[-3460,-2770];
                for(const [i,x] of pilons.entries()){
                    place('IN02_TRANSFER_PYLON_'+i,i?230:-240,x,90,
                        g.accumulator,m.dark,[300,1050,300]);
                    place('IN02_PYLON_COLLAR_'+i,i?230:-240,x,545,
                        g.ring,m.hazard,[365,365,365]).rotateX(Math.PI/2);
                    place('IN02_PYLON_CAP_'+i,i?230:-240,x,610,
                        g.cap,m.paint,[320,180,320]);
                }
                const barrels=[
                    {d:-85,y:765,r:105,material:m.copper},
                    {d:40,y:920,r:82,material:m.paint},
                    {d:155,y:1080,r:64,material:m.coolant}
                ];
                barrels.forEach((b,i)=>{
                    place('IN02_PRESSURE_MAIN_'+i,b.d,-3110,b.y,
                        g.tube,b.material,[b.r,1030,b.r],Math.PI/2);
                    place('IN02_VALVE_WHEEL_'+i,b.d,-3110,b.y+155,
                        g.valve,m.hazard,[230,230,230]);
                });
                place('IN02_MAIN_TRUSS',40,-3110,565,
                    g.body,m.dark,[1130,120,270]);
                for(const x of [-3600,-3260,-2920,-2580]){
                    place('IN02_TRUSS_SUPPORT',35,x,240,
                        g.body,m.paint,[60,650,65]);
                    place('IN02_SERVICE_LIGHT',35,x,595,
                        g.sphere,m.hazard,[44,44,44]);
                }
                for(const x of [-3400,-2770]){
                    place('IN02_PRESSURE_RESERVOIR',320,x,-170,
                        g.accumulator,m.cream,[190,580,190]);
                }
                h4Gfx06aStats.transfer++;
            }
            // Hide only OLD non-physical W05 skyline fillers at these two sites.
            // The overhead pipe, bridge, supports and hunter-side solid towers
            // remain visible and keep their exact original colliders.
            for(const obj of parent.children){
                if(obj.userData.h4Collider)continue;
                if(['SILO','BEACON','REFINERY'].includes(obj.userData.w05Kind)||
                    obj.userData.vq02IndustrialDetail){
                    obj.visible=false;
                    h4Gfx06aStats.hiddenLegacy++;
                }
            }
            parent.add(art);
            h4Gfx06aStats.stations++;
        }

        // GFX-06B / NEXT-03 / IN-03 + IN-04:
        // Two more silhouette-led plants. Entirely render-only and located
        // along the eastern skyline, beyond the three actual flight corridors.
        // All existing W05 collider-bearing geometry remains in place.
        const h4Gfx06bStats={
            stations:0,presses:0,cooling:0,artParts:0,
            hiddenCosmetic:0,addedColliders:0
        };
        function h4Gfx06bPressArch(){
            const outline=new THREE.Shape();
            outline.moveTo(-.58,-.5);
            outline.lineTo(-.62,-.38);
            outline.lineTo(-.62,.34);
            outline.lineTo(-.46,.50);
            outline.lineTo(.47,.50);
            outline.lineTo(.62,.31);
            outline.lineTo(.62,-.50);
            outline.closePath();
            const voidSpace=new THREE.Path();
            voidSpace.moveTo(-.32,-.38);
            voidSpace.lineTo(.32,-.38);
            voidSpace.lineTo(.32,.20);
            voidSpace.lineTo(.22,.31);
            voidSpace.lineTo(-.24,.31);
            voidSpace.lineTo(-.32,.18);
            voidSpace.closePath();
            outline.holes.push(voidSpace);
            const geo=new THREE.ExtrudeGeometry(outline,{
                depth:.22,steps:1,curveSegments:2,
                bevelEnabled:true,bevelThickness:.022,
                bevelSize:.018,bevelSegments:2
            });
            geo.translate(0,0,-.11);
            geo.computeVertexNormals();
            return geo;
        }
        const H4_GFX06B_GEO=Object.freeze({
            pressArch:h4Gfx06bPressArch(),
            coolingShell:new THREE.LatheGeometry([
                new THREE.Vector2(.53,-.5),
                new THREE.Vector2(.49,-.39),
                new THREE.Vector2(.39,-.21),
                new THREE.Vector2(.32,.06),
                new THREE.Vector2(.33,.23),
                new THREE.Vector2(.42,.39),
                new THREE.Vector2(.55,.50)
            ],24,0,Math.PI*2),
            block:new THREE.BoxGeometry(1,1,1),
            piston:new THREE.CylinderGeometry(.17,.25,1,16),
            turbine:new THREE.CylinderGeometry(.51,.47,1,16),
            coil:new THREE.TorusGeometry(.5,.08,8,24),
            valve:new THREE.TorusGeometry(.5,.14,8,16),
            pipe:new THREE.CylinderGeometry(.075,.075,1,12),
            vent:new THREE.CylinderGeometry(.35,.45,.18,14),
            lamp:new THREE.SphereGeometry(.5,9,7)
        });
        const H4_GFX06B_MAT=Object.freeze({
            armored:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.darkSteel,
                normalMap:h4MicroMaps.metal.normal,
                roughnessMap:h4MicroMaps.metal.roughness,
                color:0x657889,metalness:.72,roughness:.56,
                side:THREE.DoubleSide
            }),
            heatSteel:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.steel,
                normalMap:h4MicroMaps.metal.normal,
                roughnessMap:h4MicroMaps.metal.roughness,
                color:0xb9a18c,metalness:.57,roughness:.61,
                side:THREE.DoubleSide
            }),
            dark:new THREE.MeshStandardMaterial({
                color:0x253744,metalness:.66,roughness:.52
            }),
            copper:new THREE.MeshStandardMaterial({
                color:0xc98d62,metalness:.73,roughness:.39
            }),
            coolant:new THREE.MeshStandardMaterial({
                color:0x3c8795,metalness:.46,roughness:.49,
                emissive:0x0e4355,emissiveIntensity:.24
            }),
            caution:new THREE.MeshBasicMaterial({color:0xffa95c}),
            ice:new THREE.MeshStandardMaterial({
                color:0xb3cbd0,metalness:.35,roughness:.78,
                side:THREE.DoubleSide
            })
        });
        function h4BuildGfx06bStation(station,at,index){
            if(index!==2&&index!==3)return;
            const art=new THREE.Group();
            art.name=index===2?
                'MAP4_GFX06B_IN03_HEAVY_PRESS_ASSEMBLY':
                'MAP4_GFX06B_IN04_COOLING_RECLAMATION';
            art.userData.h4Gfx06b=true;
            art.userData.visualOnly=true;
            art.userData.station=index+1;
            const geo=H4_GFX06B_GEO,mat=H4_GFX06B_MAT;
            const add=(name,delta,side,alt,geometry,material,scale,rz=0)=>{
                const progress=at+delta,mesh=new THREE.Mesh(geometry,material);
                mesh.name=name;
                mesh.userData.visualOnly=true;
                mesh.userData.w05VisualOnly=true;
                mesh.userData.h4Gfx06b=true;
                mesh.position.copy(h4WorldPosition(progress,side,alt));
                mesh.quaternion.setFromUnitVectors(H4_UP,
                    getRaceFrameAtDistance(progress).up);
                if(rz)mesh.rotateZ(rz);
                mesh.scale.set(...scale);
                art.add(mesh);
                h4Gfx06bStats.artParts++;
                return mesh;
            };
            if(index===2){
                // Deep open arch shapes, not stacked solid boxes. The press
                // piston, die, gantry and crane make an industrial function read.
                for(const [i,p] of [
                    {delta:-210,x:3280,height:1470,span:1460},
                    {delta:275,x:3530,height:1180,span:1220}
                ].entries()){
                    add('IN03_OPEN_PRESS_ARCH_'+i,p.delta,p.x,
                        -438+p.height*.5,geo.pressArch,mat.armored,
                        [p.span,p.height,310]);
                    add('IN03_UPPER_MACHINE_BEAM_'+i,p.delta,p.x,
                        -438+p.height*.83,geo.block,mat.heatSteel,
                        [p.span*.92,125,270]);
                    add('IN03_HYDRAULIC_PISTON_'+i,p.delta,p.x,
                        -438+p.height*.46,geo.piston,mat.copper,
                        [145,p.height*.58,145]);
                    add('IN03_PISTON_DIE_'+i,p.delta,p.x,
                        -438+p.height*.13,geo.block,mat.dark,
                        [640,115,330]);
                    add('IN03_PRESS_COLLAR_'+i,p.delta,p.x,
                        -438+p.height*.57,geo.coil,mat.caution,
                        [190,190,190]).rotateX(Math.PI/2);
                    for(const dir of [-1,1]){
                        add('IN03_SIDE_BRACE_'+i+'_'+dir,p.delta,
                            p.x+dir*(p.span*.41),
                            -438+p.height*.43,geo.block,
                            mat.heatSteel,[85,p.height*.64,235]);
                    }
                }
                // Cargo-conveyor rolls and the overhead crane provide an
                // elongated, recognizable foundry signature between frames.
                add('IN03_ASSEMBLY_DECK',35,3340,-360,
                    geo.block,mat.dark,[1510,150,640]);
                add('IN03_MOVING_GANTRY',45,3350,1040,
                    geo.block,mat.heatSteel,[1760,110,140]);
                add('IN03_CRANE_CABLE',90,3300,655,
                    geo.pipe,mat.copper,[44,690,44]);
                add('IN03_SUSPENDED_HOOK',90,3300,302,
                    geo.valve,mat.caution,[170,170,170]);
                for(const x of [2810,3090,3370,3650]){
                    add('IN03_CONVEYOR_ROLLER',30,x,-258,
                        geo.turbine,mat.coolant,[95,90,95],
                        Math.PI/2);
                }
                for(const x of [2810,3670]){
                    add('IN03_WARNING_BEACON',-70,x,785,
                        geo.lamp,mat.caution,[74,74,74]);
                }
                h4Gfx06bStats.presses++;
            }else{
                // Two hyperboloid shell cooling towers with open tops, upper
                // rims, real-looking external belts and linked heat exchangers.
                for(const [i,t] of [
                    {x:2750,d:-260,h:1540,r:680},
                    {x:3650,d:300,h:1250,r:540}
                ].entries()){
                    add('IN04_HYPERBOLOID_COOLING_TOWER_'+i,t.d,t.x,
                        -438+t.h*.5,geo.coolingShell,
                        mat.ice,[t.r,t.h,t.r]);
                    const top=-438+t.h;
                    add('IN04_UPPER_EXHAUST_RING_'+i,t.d,t.x,top,
                        geo.coil,mat.copper,
                        [t.r*1.11,t.r*1.11,t.r*1.11])
                        .rotateX(Math.PI/2);
                    add('IN04_BASE_SERVICE_BELT_'+i,t.d,t.x,-370,
                        geo.coil,mat.armored,[t.r,t.r,t.r])
                        .rotateX(Math.PI/2);
                    for(const n of [1,2,3]){
                        add('IN04_EXTERIOR_THERMAL_BAND_'+i+'_'+n,
                            t.d,t.x,-438+t.h*(.18+n*.19),
                            geo.coil,mat.heatSteel,
                            [t.r*(n===1?.89:n===3?.76:.64),
                             t.r*(n===1?.89:n===3?.76:.64),
                             t.r*(n===1?.89:n===3?.76:.64)])
                             .rotateX(Math.PI/2);
                    }
                    add('IN04_FAN_RIM_'+i,t.d,t.x,top-100,
                        geo.valve,mat.dark,[t.r*.72,t.r*.72,t.r*.72])
                        .rotateX(Math.PI/2);
                    add('IN04_WARNING_LAMP_'+i,t.d,t.x,top+75,
                        geo.lamp,mat.caution,[62,62,62]);
                }
                // Low, long turbine hall with colored coolant pipes creates
                // a distinct horizontal counterweight to the two giant towers.
                add('IN04_TURBINE_GENERATOR_HALL',40,3150,-330,
                    geo.block,mat.armored,[1320,220,610]);
                for(const [i,delta] of [-210,0,210].entries()){
                    add('IN04_CONDENSER_CORE_'+i,delta,3080,15,
                        geo.turbine,mat.copper,[225,620,225]);
                    add('IN04_CONDENSER_COIL_'+i,delta,3080,330,
                        geo.coil,mat.coolant,[275,275,275])
                        .rotateX(Math.PI/2);
                }
                for(const y of [340,470]){
                    add('IN04_COOLANT_TRUNK',40,3170,y,
                        geo.pipe,mat.coolant,[66,1500,66],
                        Math.PI/2);
                }
                h4Gfx06bStats.cooling++;
            }
            // As in GFX-06A: hide obsolete skybox repetition, NOT solid W05
            // obstacles or the VQ02 pieces with existing collision metadata.
            for(const old of station.children){
                if(old.userData.h4Collider)continue;
                if(['SILO','BEACON','REFINERY'].includes(old.userData.w05Kind)){
                    old.visible=false;
                    h4Gfx06bStats.hiddenCosmetic++;
                }
            }
            station.add(art);
            h4Gfx06bStats.stations++;
        }

        // GFX-06M / VIS-01: evidence-driven industrial surface cleanup.
        // Real in-engine GFX06A/B screenshots proved the old checkered soil
        // and bright repeated blue-metal grid masked the authored silhouettes.
        // Only Map4 industry materials change; no vertex positions, collider
        // proxies, pilot rules, or other regions are changed.
        const h4Gfx06mStats={
            atlases:0,groundUpdated:false,mappedMeshes:0,
            visualOnly:true,addedColliders:0
        };
        function h4Gfx06mMakeAtlas(name,ground){
            const size=512,canvas=document.createElement('canvas');
            canvas.width=canvas.height=size;
            const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(size,size);
            const twoPi=Math.PI*2;
            const random=(x,y)=>{
                let n=(Math.imul(x+11,374761393)^Math.imul(y+57,668265263))|0;
                n=Math.imul(n^(n>>>13),1274126177);
                return ((n^(n>>>16))>>>0)/4294967295;
            };
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                const u=x/size,v=y/size,q=(y*size+x)*4;
                // All low-frequency frequencies are integer periodic waves,
                // so the texture is tileable and never uses checker squares.
                const ridge=Math.sin(twoPi*(2*u+.14*Math.sin(twoPi*2*v)))*
                    Math.cos(twoPi*(2*v-.11*Math.cos(twoPi*3*u)));
                const flecks=Math.sin(twoPi*(7*u+5*v))*
                    Math.cos(twoPi*(9*v-3*u));
                const coarse=(random(Math.floor(x/13),Math.floor(y/13))-.5);
                const fine=random(x,y)-.5;
                const stain=Math.max(0,
                    Math.sin(twoPi*(3*u+v))*
                    Math.cos(twoPi*(2*v-u))-.45);
                const wear=ground?
                    .90+.047*ridge+.024*flecks+.035*coarse+.018*fine-
                    .045*stain:
                    .87+.037*ridge+.010*flecks+.030*coarse+.018*fine-
                    .045*stain;
                const neutral=ground?[204,202,191]:[210,218,219];
                for(let c=0;c<3;c++)
                    pixels.data[q+c]=Math.round(THREE.MathUtils.clamp(
                        neutral[c]*wear,0,255));
                pixels.data[q+3]=255;
            }
            ctx.putImageData(pixels,0,0);
            const tex=new THREE.CanvasTexture(canvas);
            tex.name=name;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
            tex.repeat.set(ground?1.15:1,ground?1.15:1);
            tex.encoding=THREE.sRGBEncoding;
            tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
            h4Gfx06mStats.atlases++;
            return tex;
        }
        const h4Gfx06mGroundMap=h4Gfx06mMakeAtlas(
            'MAP4_GFX06M_SMOOTH_ERODED_INDUSTRY_GROUND',true);
        const h4Gfx06mSteelMap=h4Gfx06mMakeAtlas(
            'MAP4_GFX06M_DIRTY_STEEL_NO_GRID_ALBEDO',false);
        const H4_GFX06M_MAT=Object.freeze({
            oldSteel:new THREE.MeshStandardMaterial({
                map:h4Gfx06mSteelMap,
                normalMap:h4MicroMaps.metal.normal,
                normalScale:new THREE.Vector2(.08,.08),
                color:0x778992,metalness:.58,roughness:.72,
                side:THREE.DoubleSide
            }),
            armour:new THREE.MeshStandardMaterial({
                map:h4Gfx06mSteelMap,
                normalMap:h4MicroMaps.metal.normal,
                normalScale:new THREE.Vector2(.09,.09),
                color:0x89969c,metalness:.58,roughness:.64,
                side:THREE.DoubleSide
            }),
            shadow:new THREE.MeshStandardMaterial({
                map:h4Gfx06mSteelMap,
                color:0x3f4f5b,metalness:.63,roughness:.72,
                side:THREE.DoubleSide
            }),
            warm:new THREE.MeshStandardMaterial({
                map:h4Gfx06mSteelMap,
                color:0xb39e89,metalness:.54,roughness:.72,
                side:THREE.DoubleSide
            })
        });
        function h4Gfx06mApplyIndustrialMaterials(zone){
            const terrain=zone.children[0];
            // Preserve all terrain vertices and original physics separately.
            terrain.material=terrain.material.clone();
            terrain.material.map=h4Gfx06mGroundMap;
            terrain.material.normalScale.set(.10,.10);
            terrain.material.roughness=.98;
            terrain.material.needsUpdate=true;
            h4Gfx06mStats.groundUpdated=true;
            const mapping=new Map([
                [H4_MATERIALS.steel,H4_GFX06M_MAT.oldSteel],
                [H4_MATERIALS.wall,H4_GFX06M_MAT.shadow],
                [H4_DETAIL_MAT.armor,H4_GFX06M_MAT.armour],
                [H4_DETAIL_MAT.oxidized,H4_GFX06M_MAT.warm],
                [H4_HERO_MATERIAL.shadowSteel,H4_GFX06M_MAT.shadow],
                [H4_HERO_MATERIAL.paintedSteel,H4_GFX06M_MAT.oldSteel],
                [H4_GFX06A_MAT.paint,H4_GFX06M_MAT.armour],
                [H4_GFX06A_MAT.dark,H4_GFX06M_MAT.shadow],
                [H4_GFX06B_MAT.armored,H4_GFX06M_MAT.oldSteel],
                [H4_GFX06B_MAT.heatSteel,H4_GFX06M_MAT.warm]
            ]);
            zone.traverse(obj=>{
                if(!obj.isMesh||!obj.material||Array.isArray(obj.material))return;
                const replacement=mapping.get(obj.material);
                if(!replacement)return;
                obj.material=replacement;
                h4Gfx06mStats.mappedMeshes++;
            });
            zone.userData.h4Gfx06mApplied=true;
        }

        // VIS-02: proper silhouettes for the 58 W02 non-physical background
        // placeholders, + instanced cladding on the existing W02 physical
        // buildings. No new collider is registered and the physics Mesh stays.
        const h4Vis02Stats={sculpted:0,physical:0,facadeBatches:0,
            facadeInstances:0,geometryPreserved:0,addedColliders:0,
            dualTaggedPhysical:0,visualOnly:true,
            skylineCaps:0,skylineAerials:0,skylineBatches:0};
        function h4Vis02Kit(style){
            const vertices=[],colors=[];
            const tone={
                steel:new THREE.Color(0x597786),
                black:new THREE.Color(0x293b47),
                copper:new THREE.Color(0xa17e60),
                cement:new THREE.Color(0x9b9b90),
                light:new THREE.Color(0xc99c6b)
            };
            const b=new THREE.BoxGeometry(1,1,1);
            const c=new THREE.CylinderGeometry(.5,.5,1,12,1);
            const t=new THREE.CylinderGeometry(.3,.48,1,12,1);
            const r=new THREE.TorusGeometry(.5,.08,7,18);
            const add=(primitive,x,y,z,w,h,d,color,rx=0,rz=0)=>{
                const p=primitive.clone();
                p.scale(w,h,d);if(rx)p.rotateX(rx);if(rz)p.rotateZ(rz);
                p.translate(x,y,z);
                const g=p.index?p.toNonIndexed():p;
                for(let i=0;i<g.attributes.position.count;i++){
                    const a=g.attributes.position;
                    vertices.push(a.getX(i),a.getY(i),a.getZ(i));
                    const shade=tone[color];
                    colors.push(shade.r,shade.g,shade.b);
                }
                if(g!==p)g.dispose();
                p.dispose();
            };
            if(style===0){ // pressure distillation, collar and pipework
                add(b,0,-.44,0,.92,.12,.87,'black');
                add(t,-.1,-.02,0,.55,.85,.52,'steel');
                add(c,.29,-.13,.12,.24,.62,.24,'copper');
                add(c,-.32,-.20,-.11,.19,.52,.19,'black');
                for(const y of [-.27,.01,.23,.39])
                    add(r,-.1,y,0,.56,.56,.56,'copper',Math.PI/2);
                add(b,0,.41,0,.86,.065,.49,'black');
                add(c,-.1,.48,0,.15,.07,.15,'light');
            }else if(style===1){ // real open-frame assembly gantry
                for(const x of [-.35,.35]){
                    add(b,x,-.08,0,.16,.80,.36,'steel');
                    add(b,x,.38,0,.19,.13,.5,'copper');
                }
                add(b,0,.39,0,.89,.12,.54,'black');
                add(b,0,-.40,0,.91,.12,.59,'black');
                add(b,0,.13,0,.66,.10,.37,'copper');
                add(b,0,-.04,0,.13,.56,.18,'cement');
                add(b,-.22,-.08,.28,.08,.65,.055,'steel',0,-.19);
                add(b,.22,-.08,.28,.08,.65,.055,'steel',0,.19);
                add(b,0,-.33,0,.36,.10,.31,'black');
            }else if(style===2){ // twin flared cooling stacks + condenser
                add(b,0,-.43,0,.94,.13,.82,'black');
                for(const x of [-.24,.24]){
                    add(t,x,-.07,0,.43,.80,.44,'cement');
                    add(r,x,.30,0,.45,.45,.45,'copper',Math.PI/2);
                    add(r,x,-.24,0,.48,.48,.48,'steel',Math.PI/2);
                    add(c,x,.42,0,.32,.12,.32,'black');
                }
                add(b,0,-.14,.32,.79,.10,.14,'copper');
                add(b,0,.15,-.29,.80,.06,.11,'steel');
            }else{ // power substation with turbines and transformers
                add(b,0,-.42,0,.97,.12,.81,'black');
                add(b,0,.00,0,.62,.70,.65,'steel');
                add(t,0,.38,0,.68,.23,.7,'cement');
                for(const x of [-.35,.35]){
                    add(c,x,-.03,.28,.18,.60,.18,'copper');
                    add(r,x,.17,.28,.24,.24,.24,'light',Math.PI/2);
                }
                for(const y of [-.26,-.06,.18])
                    add(b,0,y,.34,.77,.055,.09,'black');
                add(r,0,.22,.34,.42,.42,.42,'copper');
                add(c,0,.49,0,.12,.055,.12,'light');
            }
            for(const p of [b,c,t,r])p.dispose();
            const g=new THREE.BufferGeometry();
            g.setAttribute('position',
                new THREE.Float32BufferAttribute(vertices,3));
            g.setAttribute('color',
                new THREE.Float32BufferAttribute(colors,3));
            g.computeVertexNormals();
            g.name='MAP4_VIS02_ONE_DRAW_KIT_'+style;
            return g;
        }
        const h4Vis02Kits=Object.freeze([0,1,2,3].map(h4Vis02Kit));
        const h4Vis02Mat=new THREE.MeshStandardMaterial({
            vertexColors:true,metalness:.54,roughness:.68,
            side:THREE.DoubleSide
        });
        const h4Vis02PanelGeo=new THREE.BoxGeometry(1,1,1);
        const h4Vis02RingGeo=new THREE.TorusGeometry(.5,.045,7,18);
        const h4Vis02LampGeo=new THREE.SphereGeometry(.5,8,6);
        const h4Vis02FacadeMats=Object.freeze([
            new THREE.MeshStandardMaterial({
                map:h4Gfx06mSteelMap,color:0x5c7582,
                metalness:.54,roughness:.70,side:THREE.DoubleSide
            }),
            new THREE.MeshStandardMaterial({
                color:0x30414e,metalness:.60,roughness:.66
            }),
            new THREE.MeshStandardMaterial({
                color:0x997255,metalness:.70,roughness:.50
            }),
            new THREE.MeshBasicMaterial({color:0xf0b46d})
        ]);
        function h4Vis02DressIndustry(zone){
            const wide=zone.children.find(g=>
                g.name==='MAP4_W02_WIDE_SCENERY_2');
            if(!wide)throw new Error('VIS02 W02 scenery missing');
            let n=0;
            wide.traverse(mesh=>{
                if(!mesh.isMesh)return;
                if(mesh.userData.h4Collider)
                    throw new Error('VIS02 may not replace physical art');
                mesh.userData.h4Vis02LegacyGeometry=mesh.geometry;
                mesh.userData.h4Vis02LegacyMaterial=mesh.material;
                mesh.geometry=h4Vis02Kits[(n*3+Math.floor(n/4))%4];
                mesh.material=h4Vis02Mat;
                mesh.name='MAP4_VIS02_AUTHORED_SKYLINE_'+n++;
                mesh.userData.h4Vis02Sculpted=true;
                mesh.userData.visualOnly=true;
                h4Vis02Stats.sculpted++;
            });
            // NEXT-22D: two pooled roof silhouettes over existing, nonphysical
            // W02 scenery. Their anchors inherit the original skyline transforms.
            // Unlike collider geometry these are purely distant visual identity.
            const skylineMeshes=[];
            wide.traverse(obj=>{
                if(obj.isMesh && obj.userData.h4Vis02Sculpted)
                    skylineMeshes.push(obj);
            });
            const skylineDetails=[
                {name:'ROOF_CAPS',geo:new THREE.CylinderGeometry(.52,.67,1,8),
                    mat:H4_GFX11C_MAT.steel,matrices:[]},
                {name:'ROOF_AERIALS',geo:new THREE.CylinderGeometry(.08,.15,1,7),
                    mat:H4_GFX11C_MAT.patina,matrices:[]}
            ];
            const skylineDummy=new THREE.Object3D();
            skylineMeshes.forEach((obj,index)=>{
                if(index%3===2)return;
                // All details remain inside distant scenic silhouettes,
                // never the central physical refinery or pilot corridor.
                for(let kind=0;kind<skylineDetails.length;kind++){
                    skylineDummy.position.copy(obj.position);
                    const height=obj.scale.y;
                    const up=new THREE.Vector3(0,height*(kind===0?.59:.78),0)
                        .applyQuaternion(obj.quaternion);
                    skylineDummy.position.add(up);
                    skylineDummy.quaternion.copy(obj.quaternion);
                    skylineDummy.scale.set(
                        kind===0?obj.scale.x*.45:obj.scale.x*.055,
                        kind===0?height*.14:height*.40,
                        kind===0?obj.scale.z*.45:obj.scale.z*.055);
                    skylineDummy.updateMatrix();
                    skylineDetails[kind].matrices.push(skylineDummy.matrix.clone());
                    if(kind===0)h4Vis02Stats.skylineCaps++;
                    else h4Vis02Stats.skylineAerials++;
                }
            });
            const skylineAccents=new THREE.Group();
            skylineAccents.name='MAP4_NEXT22D_BATCHED_DISTANT_ROOFS';
            skylineAccents.userData.visualOnly=true;
            skylineDetails.forEach(spec=>{
                if(!spec.matrices.length)return;
                const instances=new THREE.InstancedMesh(spec.geo,spec.mat,spec.matrices.length);
                instances.name='MAP4_NEXT22D_'+spec.name;
                instances.frustumCulled=false;
                instances.userData.visualOnly=true;
                instances.userData.noCollider=true;
                spec.matrices.forEach((matrix,i)=>instances.setMatrixAt(i,matrix));
                instances.instanceMatrix.needsUpdate=true;
                skylineAccents.add(instances);
                h4Vis02Stats.skylineBatches++;
            });
            wide.add(skylineAccents);
            const solids=zone.children.filter(mesh=>mesh.isMesh&&
                mesh.userData.h4Collider&&mesh.scale.y>=300&&
                (mesh.geometry===H4_MESHES.tower||
                 mesh.geometry===H4_MESHES.structure));
            // 34 historical W02 obstacles: preserve identity and dimensions.
            const protectedSolids=solids.map(m=>({
                mesh:m,collider:m.userData.h4Collider,geometry:m.geometry
            }));
            const specs=[
                {name:'PLATE',geo:h4Vis02PanelGeo,mat:h4Vis02FacadeMats[0],matrices:[]},
                {name:'BRACE',geo:h4Vis02PanelGeo,mat:h4Vis02FacadeMats[1],matrices:[]},
                {name:'COLLAR',geo:h4Vis02RingGeo,mat:h4Vis02FacadeMats[2],matrices:[]},
                {name:'LAMP',geo:h4Vis02LampGeo,mat:h4Vis02FacadeMats[3],matrices:[]}
            ];
            const local=new THREE.Matrix4(),p=new THREE.Vector3(),
                rot=new THREE.Quaternion(),sc=new THREE.Vector3();
            const pack=(kind,mesh,x,y,z,w,h,d,rx=0)=>{
                mesh.updateMatrix();
                local.compose(p.set(x,y,z),
                    rot.setFromAxisAngle(new THREE.Vector3(1,0,0),rx),
                    sc.set(w,h,d));
                specs[kind].matrices.push(new THREE.Matrix4()
                    .multiplyMatrices(mesh.matrix,local));
                h4Vis02Stats.facadeInstances++;
            };
            solids.forEach((mesh,index)=>{
                const tower=mesh.geometry===H4_MESHES.tower;
                mesh.userData.h4Vis02Protected=true;
                mesh.userData.h4Vis02LegacyMaterial=mesh.material;
                mesh.name='MAP4_VIS02_PHYSICAL_STRUCTURE_'+index;
                mesh.material=index%3===0?
                    H4_GFX06M_MAT.shadow:H4_GFX06M_MAT.oldSteel;
                if(tower){
                    // W02 tower has 7-sided unit-radius walls; preserve its
                    // existing render mesh, collar touches that same outline.
                    for(const y of [-.30,.14,.39])
                        pack(2,mesh,0,y,0,1.94,1.94,1.94,Math.PI/2);
                    pack(3,mesh,0,.49,0,.19,.03,.19);
                }else{
                    // Keep all armour within original half-extent collider,
                    // avoiding an apparently solid new invisible obstruction.
                    for(const x of [-.32,.32]){
                        pack(0,mesh,x,.05,.487,.28,.75,.022);
                        pack(1,mesh,x,-.10,-.487,.075,.66,.022);
                    }
                    pack(2,mesh,0,.38,0,.80,.80,.80,Math.PI/2);
                    pack(3,mesh,.30,.49,.42,.12,.025,.12);
                }
            });
            const facades=new THREE.Group();
            facades.name='MAP4_VIS02_BATCHED_COLLIDER_FACADES';
            facades.userData.visualOnly=true;
            for(const spec of specs){
                if(!spec.matrices.length)continue;
                const im=new THREE.InstancedMesh(
                    spec.geo,spec.mat,spec.matrices.length);
                im.name='MAP4_VIS02_'+spec.name;
                im.userData.visualOnly=true;
                im.userData.noCollider=true;
                im.frustumCulled=false;
                spec.matrices.forEach((mat,i)=>im.setMatrixAt(i,mat));
                im.instanceMatrix.needsUpdate=true;
                facades.add(im);
                h4Vis02Stats.facadeBatches++;
            }
            zone.add(facades);
            for(const item of protectedSolids){
                if(item.mesh.userData.h4Collider!==item.collider||
                   item.mesh.geometry!==item.geometry)
                    throw new Error('VIS02 has modified physics geometry');
                h4Vis02Stats.geometryPreserved++;
            }
            h4Vis02Stats.physical=solids.length;
            h4Vis02Stats.dualTaggedPhysical=h4IndustrialGroups.reduce(
                (sum,g)=>sum+g.children.filter(obj=>
                    obj.userData.vq02IndustrialDetail &&
                    !!obj.userData.h4Collider &&
                    obj.userData.w05VisualOnly===false).length,0);
            zone.userData.h4Vis02Applied=true;
            zone.userData.h4Vis02Facades=facades;
        }

        // GFX-06C / NEXT-04 / IN-05+IN-06: high silhouette contrast for the
        // final two industrial nodes. NO new physical building volumes.
        // Exterior logistics and reactor are deliberately placed outside
        // the fast low / upper safe / hunter combat center-lines.
        const h4Gfx06cStats={stations:0,logistics:0,energy:0,
            meshes:0,hiddenLegacy:0,addedColliders:0,visualOnly:true};
        function h4Gfx06cCargoCraneFrame(){
            const outer=new THREE.Shape();
            outer.moveTo(-.62,-.5);outer.lineTo(-.44,.48);
            outer.lineTo(-.33,.51);outer.lineTo(.34,.51);
            outer.lineTo(.45,.48);outer.lineTo(.62,-.5);
            outer.closePath();
            const gap=new THREE.Path();
            gap.moveTo(-.38,-.40);gap.lineTo(-.29,.32);
            gap.lineTo(.29,.32);gap.lineTo(.39,-.40);gap.closePath();
            outer.holes.push(gap);
            const geo=new THREE.ExtrudeGeometry(outer,{
                depth:.20,steps:1,curveSegments:1,
                bevelEnabled:true,bevelThickness:.022,
                bevelSize:.018,bevelSegments:2
            });
            geo.translate(0,0,-.1);geo.computeVertexNormals();
            return geo;
        }
        const H4_GFX06C_GEO=Object.freeze({
            cargoCrane:h4Gfx06cCargoCraneFrame(),
            box:new THREE.BoxGeometry(1,1,1),
            drum:new THREE.CylinderGeometry(.50,.50,1,12),
            hydraulic:new THREE.CylinderGeometry(.11,.18,1,10),
            pillar:new THREE.CylinderGeometry(.25,.46,1,10),
            ring:new THREE.TorusGeometry(.50,.065,10,32),
            powerRing:new THREE.TorusGeometry(.50,.085,12,36),
            core:new THREE.IcosahedronGeometry(.5,2),
            hook:new THREE.TorusGeometry(.50,.16,8,16),
            beacon:new THREE.SphereGeometry(.5,12,8)
        });
        const H4_GFX06C_MAT=Object.freeze({
            armor:new THREE.MeshStandardMaterial({
                map:h4Gfx06mSteelMap,
                normalMap:h4MicroMaps.metal.normal,
                color:0x657986,metalness:.67,roughness:.63,
                side:THREE.DoubleSide
            }),
            frame:new THREE.MeshStandardMaterial({
                map:h4Gfx06mSteelMap,
                color:0x354a59,metalness:.71,roughness:.57,
                side:THREE.DoubleSide
            }),
            brass:new THREE.MeshStandardMaterial({
                color:0x9e8063,metalness:.70,roughness:.47
            }),
            cargo:new THREE.MeshStandardMaterial({
                map:h4Gfx06mSteelMap,
                color:0xb59a79,metalness:.43,roughness:.72
            }),
            warning:new THREE.MeshBasicMaterial({
                color:0xffae64
            }),
            ice:new THREE.MeshStandardMaterial({
                color:0x81b3c2,metalness:.53,roughness:.36,
                emissive:0x123448,emissiveIntensity:.25
            }),
            power:new THREE.MeshStandardMaterial({
                color:0x6fb4c4,metalness:.35,roughness:.35,
                emissive:0x266b87,emissiveIntensity:.35
            }),
            insulation:new THREE.MeshStandardMaterial({
                color:0x4b5761,metalness:.28,roughness:.89
            })
        });
        function h4BuildGfx06cStation(station,at,index){
            if(index!==4&&index!==5)return;
            const art=new THREE.Group();
            art.name=index===4?
                'MAP4_GFX06C_IN05_INTERMODAL_LOGISTICS':
                'MAP4_GFX06C_IN06_REACTOR_SECURITY_POWER';
            art.userData.h4Gfx06c=true;
            art.userData.visualOnly=true;
            art.userData.station=index+1;
            const geo=H4_GFX06C_GEO,mat=H4_GFX06C_MAT;
            const add=(name,delta,x,y,geometry,material,scale,rx=0,rz=0)=>{
                const d=at+delta,mesh=new THREE.Mesh(geometry,material);
                mesh.name=name;
                mesh.userData.h4Gfx06c=true;
                mesh.userData.visualOnly=true;
                mesh.userData.w05VisualOnly=true;
                mesh.position.copy(h4WorldPosition(d,x,y));
                mesh.quaternion.setFromUnitVectors(H4_UP,
                    getRaceFrameAtDistance(d).up);
                if(rx)mesh.rotateX(rx);
                if(rz)mesh.rotateZ(rz);
                mesh.scale.set(scale[0],scale[1],scale[2]);
                art.add(mesh);h4Gfx06cStats.meshes++;
                return mesh;
            };
            if(index===4){
                // Loading yards need recognizable crane shapes, a long
                // service deck, parallel rails and suspended real containers.
                add('IN05_FREIGHT_TERMINAL_DECK',0,-3330,-379,
                    geo.box,mat.frame,[2150,100,1200]);
                for(const [i,d] of [-380,300].entries()){
                    add('IN05_OPEN_AFRAME_CRANE_'+i,d,-3330,135,
                        geo.cargoCrane,mat.armor,[1670,1150,320]);
                    add('IN05_CRANE_UPPER_SPAN_'+i,d,-3330,800,
                        geo.box,mat.frame,[1830,98,345]);
                    add('IN05_GANTRY_RAIL_PULLEY_'+i,d,
                        -3330+(i===0?-310:300),744,
                        geo.drum,mat.brass,[140,90,140],Math.PI/2);
                    add('IN05_SUSPENSION_CABLE_'+i,d,
                        -3330+(i===0?-310:300),430,
                        geo.hydraulic,mat.insulation,[48,550,48]);
                    add('IN05_SUSPENDED_CONTAINER_'+i,d,
                        -3330+(i===0?-310:300),70,
                        geo.box,i===0?mat.cargo:mat.armor,[650,250,440]);
                    add('IN05_SPREAD_BAR_'+i,d,
                        -3330+(i===0?-310:300),242,
                        geo.box,mat.brass,[690,55,155]);
                    add('IN05_SAFETY_LAMP_'+i,d,-3330,896,
                        geo.beacon,mat.warning,[76,76,76]);
                }
                for(const x of [-4060,-2730]){
                    add('IN05_LOADING_RAIL',30,x,-301,
                        geo.box,mat.brass,[40,35,1720]);
                    add('IN05_VERTICAL_RACK',0,x,20,
                        geo.box,mat.frame,[75,720,85]);
                }
                for(let i=0;i<5;i++){
                    const x=-4200+(i%3)*390;
                    const delta=620+Math.floor(i/3)*290;
                    add('IN05_STACKED_FREIGHT_'+i,delta,x,
                        -305+(i%2)*150,
                        geo.box,i%2?mat.armor:mat.cargo,
                        [560,230,300]);
                    for(const side of [-1,1]){
                        add('IN05_CONTAINER_REINFORCEMENT_'+i+'_'+side,
                            delta,x+side*265,-295+(i%2)*150,
                            geo.box,mat.frame,[24,210,310]);
                    }
                }
                h4Gfx06cStats.logistics++;
            }else{
                // The last factory is an energy and security landmark, not a
                // fake interactive hoop. Real arrival route stays at x ~0.
                const x=3460;
                add('IN06_REACTOR_FOUNDATION',20,x,-351,
                    geo.box,mat.frame,[1540,160,1010]);
                for(const [i,d] of [-225,230].entries()){
                    add('IN06_CENTRAL_POWER_TOROID_'+i,d,x,790,
                        geo.powerRing,i===0?mat.brass:mat.ice,
                        [1120,1120,1120],0,i===0?.17:-.17);
                    add('IN06_TOROID_CORE_'+i,d,x,790,
                        geo.core,mat.power,[440,440,440]);
                    for(const dir of [-1,1]){
                        add('IN06_REACTOR_SUPPORT_'+i+'_'+dir,d,
                            x+dir*570,275,
                            geo.pillar,mat.armor,[205,1220,205]);
                        add('IN06_PYLON_CAP_'+i+'_'+dir,d,
                            x+dir*570,885,
                            geo.drum,mat.brass,[210,92,210]);
                    }
                }
                // Heavy substation transformers and outgoing coolant/energy
                // conduits suggest a real plant instead of free floating rings.
                for(let i=0;i<3;i++){
                    const d=570+i*230,offset=(i-1)*340;
                    add('IN06_GRID_TRANSFORMER_'+i,d,x+offset,-42,
                        geo.box,mat.armor,[335,600,300]);
                    add('IN06_TRANSFORMER_WINDING_'+i,d,x+offset,290,
                        geo.ring,mat.brass,[340,340,340],Math.PI/2);
                    add('IN06_TRANSFORMER_WARNING_'+i,d,x+offset,440,
                        geo.beacon,mat.warning,[58,58,58]);
                }
                for(const y of [40,180,320]){
                    add('IN06_TRANSFER_CONDUIT',420,x,y,
                        geo.hydraulic,mat.insulation,[74,1860,74],0,Math.PI/2);
                }
                add('IN06_REMOTE_SECURITY_BEACON',-440,x+900,1080,
                    geo.beacon,mat.warning,[115,115,115]);
                h4Gfx06cStats.energy++;
            }
            // Hide only duplicates without physical hit boxes; no W05 solid
            // can vanish while its collision volume remains active.
            for(const child of station.children){
                if(child.userData.h4Collider)continue;
                if(['SILO','BEACON','REFINERY'].includes(child.userData.w05Kind)){
                    child.visible=false;h4Gfx06cStats.hiddenLegacy++;
                }
            }
            station.add(art);
            h4Gfx06cStats.stations++;
        }

        // GFX-06D-A / NEXT-05: one shared deterministic 512px industrial
        // normal + roughness atlas (the GFX06M steel albedo remains shared).
        // Technical procedural PBR, NOT an artist-authored baked 2K texture.
        const h4Gfx06dStats={textureSize:512,normalMaps:0,roughnessMaps:0,
            metalMaterials:0,noiseMin:1,noiseMax:0,
            lod0:0,lod1:0,lod2:0,detailHidden:0,
            detailRestored:0,addedColliders:0};
        function h4Gfx06dBuildMicroMaps(){
            const n=512,heights=new Float32Array(n*n);
            const normalCanvas=document.createElement('canvas');
            const roughCanvas=document.createElement('canvas');
            normalCanvas.width=roughCanvas.width=n;
            normalCanvas.height=roughCanvas.height=n;
            const nc=normalCanvas.getContext('2d'),
                rc=roughCanvas.getContext('2d');
            const normal=nc.createImageData(n,n),
                rough=rc.createImageData(n,n);
            const rand=(x,y)=>{
                const ax=(x+n)%n,ay=(y+n)%n;
                let seed=Math.imul(ax+31,374761393)^Math.imul(ay+79,668265263);
                seed=Math.imul(seed^(seed>>>13),1274126177);
                return ((seed^(seed>>>16))>>>0)/4294967295;
            };
            const tau=Math.PI*2;
            for(let y=0;y<n;y++)for(let x=0;x<n;x++){
                const u=x/n,v=y/n;
                const low=Math.sin(tau*(2*u+v))*.22+
                    Math.cos(tau*(u-3*v))*.16;
                const longScratch=Math.sin(tau*(51*u+7*v))*.024;
                const sporadic=(rand(x,y)-.5)*.09;
                const pitting=Math.max(0,rand((x>>2)*4,(y>>2)*4)-.74)*.28;
                heights[y*n+x]=low+longScratch+sporadic-pitting;
            }
            const at=(x,y)=>heights[((y+n)%n)*n+((x+n)%n)];
            for(let y=0;y<n;y++)for(let x=0;x<n;x++){
                const index=(y*n+x)*4;
                const gx=(at(x+1,y)-at(x-1,y))*.80;
                const gy=(at(x,y+1)-at(x,y-1))*.80;
                const length=Math.hypot(gx,gy,1);
                normal.data[index]=Math.round(127.5-(gx/length)*127);
                normal.data[index+1]=Math.round(127.5-(gy/length)*127);
                normal.data[index+2]=Math.round(127.5+127/length);
                normal.data[index+3]=255;
                const rust=Math.max(0,Math.sin(tau*(3*x/n+2*y/n))*.13);
                const r=THREE.MathUtils.clamp(
                    .77+at(x,y)*.19+rust+(rand(x+7,y+13)-.5)*.075,
                    .54,.99);
                h4Gfx06dStats.noiseMin=Math.min(h4Gfx06dStats.noiseMin,r);
                h4Gfx06dStats.noiseMax=Math.max(h4Gfx06dStats.noiseMax,r);
                const grey=Math.round(255*r);
                rough.data[index]=rough.data[index+1]=
                    rough.data[index+2]=grey;
                rough.data[index+3]=255;
            }
            nc.putImageData(normal,0,0);
            rc.putImageData(rough,0,0);
            const make=(canvas,name)=>{
                const t=new THREE.CanvasTexture(canvas);
                t.name=name;
                t.wrapS=t.wrapT=THREE.RepeatWrapping;
                t.encoding=THREE.LinearEncoding;
                t.anisotropy=Math.min(8,
                    renderer.capabilities.getMaxAnisotropy());
                t.generateMipmaps=true;
                return t;
            };
            h4Gfx06dStats.normalMaps++;
            h4Gfx06dStats.roughnessMaps++;
            return Object.freeze({
                normal:make(normalCanvas,'MAP4_GFX06D_METAL_NORMAL_512'),
                roughness:make(roughCanvas,'MAP4_GFX06D_METAL_ROUGHNESS_512')
            });
        }
        const h4Gfx06dMaps=h4Gfx06dBuildMicroMaps();
        const h4Gfx06dMetals=[
            H4_GFX06M_MAT.oldSteel,H4_GFX06M_MAT.armour,
            H4_GFX06M_MAT.shadow,H4_GFX06M_MAT.warm,
            H4_GFX06A_MAT.paint,H4_GFX06A_MAT.dark,
            H4_GFX06A_MAT.copper,H4_GFX06A_MAT.cream,
            H4_GFX06B_MAT.armored,H4_GFX06B_MAT.heatSteel,
            H4_GFX06B_MAT.dark,H4_GFX06B_MAT.copper,
            H4_GFX06C_MAT.armor,H4_GFX06C_MAT.frame,
            H4_GFX06C_MAT.brass,H4_GFX06C_MAT.cargo,
            h4Vis02FacadeMats[0],h4Vis02FacadeMats[2]
        ];
        // Do not attach UV-based maps to h4Vis02Kits: its merged
        // vertex-color BufferGeometry deliberately contains no UV attribute.
        for(const material of h4Gfx06dMetals){
            material.normalMap=h4Gfx06dMaps.normal;
            material.roughnessMap=h4Gfx06dMaps.roughness;
            material.normalScale=new THREE.Vector2(.11,.11);
            material.needsUpdate=true;
            h4Gfx06dStats.metalMaterials++;
        }

        // GFX-06D-B / NEXT-05: genuine geometry LOD for 58 nonphysical
        // W02 skyline models, plus distance-culling of tiny hero details.
        // W02 34 physical meshes + W05 36 collider solids are never swapped.
        const h4Gfx06dLodObjects=[];
        const h4Gfx06dMicroObjects=[];
        function h4Gfx06dSilhouette(kind,far){
            // Each LOD preserves broad identity rather than falling back to
            // the original checkerboard boxes.
            const points=[],colors=[];
            const steel=new THREE.Color(0x647b88),
                dark=new THREE.Color(0x304552),
                copper=new THREE.Color(0xa68a6d);
            const b=new THREE.BoxGeometry(1,1,1),
                cyl=new THREE.CylinderGeometry(.5,.5,1,far?7:9),
                taper=new THREE.CylinderGeometry(.31,.48,1,far?7:9);
            const add=(geometry,x,y,z,sx,sy,sz,color)=>{
                const mesh=geometry.clone();
                mesh.scale(sx,sy,sz);mesh.translate(x,y,z);
                const data=mesh.index?mesh.toNonIndexed():mesh;
                const a=data.attributes.position;
                for(let i=0;i<a.count;i++){
                    points.push(a.getX(i),a.getY(i),a.getZ(i));
                    colors.push(color.r,color.g,color.b);
                }
                if(data!==mesh)data.dispose();
                mesh.dispose();
            };
            if(kind===0){
                add(taper,0,0,0,.57,.98,.59,steel);
                add(cyl,.32,-.20,.05,.20,.55,.20,copper);
                if(!far){
                    add(cyl,-.34,-.14,0,.17,.65,.17,dark);
                    add(b,0,.40,0,.86,.08,.61,dark);
                }
            }else if(kind===1){
                add(b,-.36,-.04,0,.17,.89,.39,steel);
                add(b,.36,-.04,0,.17,.89,.39,steel);
                add(b,0,.40,0,.90,.12,.52,dark);
                if(!far){
                    add(b,0,-.42,0,.88,.11,.60,dark);
                    add(b,0,.10,0,.11,.59,.17,copper);
                }
            }else if(kind===2){
                add(taper,-.25,0,0,.44,.92,.45,steel);
                add(taper,.25,0,0,.44,.92,.45,steel);
                if(!far){
                    add(b,0,-.42,0,.96,.12,.84,dark);
                    add(b,0,-.15,.36,.82,.10,.13,copper);
                }
            }else{
                add(b,0,-.01,0,.70,.85,.68,steel);
                add(cyl,-.36,-.07,.31,.18,.64,.18,copper);
                add(cyl,.36,-.07,.31,.18,.64,.18,copper);
                if(!far){
                    add(b,0,-.42,0,.95,.12,.82,dark);
                    add(taper,0,.39,0,.69,.21,.72,steel);
                }
            }
            for(const g of [b,cyl,taper])g.dispose();
            const result=new THREE.BufferGeometry();
            result.setAttribute('position',
                new THREE.Float32BufferAttribute(points,3));
            result.setAttribute('color',
                new THREE.Float32BufferAttribute(colors,3));
            result.computeVertexNormals();
            result.name='MAP4_GFX06D_LOD'+(far?2:1)+'_KIT_'+kind;
            return result;
        }
        const H4_GFX06D_LOD1=Object.freeze([0,1,2,3].map(
            i=>h4Gfx06dSilhouette(i,false)));
        const H4_GFX06D_LOD2=Object.freeze([0,1,2,3].map(
            i=>h4Gfx06dSilhouette(i,true)));
        function h4Gfx06dInitializeLod(zone){
            const wide=zone.getObjectByName('MAP4_W02_WIDE_SCENERY_2');
            if(!wide)throw new Error('GFX06D cannot find W02 visuals');
            wide.traverse(mesh=>{
                if(!mesh.userData.h4Vis02Sculpted)return;
                if(mesh.userData.h4Collider)throw new Error(
                    'GFX06D may not replace physical structure LOD');
                const kind=Number(mesh.geometry.name.slice(-1));
                if(!Number.isInteger(kind)||kind<0||kind>3)
                    throw new Error('Invalid GFX06D kit identity');
                mesh.userData.h4Gfx06dLevels=[
                    mesh.geometry,H4_GFX06D_LOD1[kind],H4_GFX06D_LOD2[kind]
                ];
                mesh.userData.h4Gfx06dLod=0;
                h4Gfx06dLodObjects.push(mesh);
            });
            for(const station of h4IndustrialGroups){
                const art=station.children.find(c=>
                    c.userData.h4Gfx06a||c.userData.h4Gfx06b||
                    c.userData.h4Gfx06c);
                if(!art)continue;
                art.traverse(child=>{
                    if(!child.isMesh||child.userData.h4Collider)return;
                    // Preserve all primary towers/gantries/toroids/coolers;
                    // only subpixel accessories can disappear at range.
                    if(/_(?:LAMP|LIGHT|WARNING|BEACON|COLLAR|VALVE|REINFORCEMENT|ROLLER|COIL|BRACE|WALKWAY_RING|THERMAL_BAND|PULLEY|FAN_RIM|HEAD_CAP|SERVICE|RAIL)/.test(child.name)){
                        child.userData.h4Gfx06dFineDetail=true;
                        h4Gfx06dMicroObjects.push(child);
                    }
                });
            }
            zone.userData.h4Gfx06dInitialized=true;
            h4Gfx06dStats.lodVisuals=h4Gfx06dLodObjects.length;
            h4Gfx06dStats.microDetailParts=h4Gfx06dMicroObjects.length;
        }
        function h4Gfx06dUpdateLod(){
            const zone=planetaryWorldRegions[2];
            if(!zone||!zone.visible||state.map4Phase===2)return;
            const range=h4Gfx10CurrentProfile().lodRange;
            let lod0=0,lod1=0,lod2=0;
            for(const mesh of h4Gfx06dLodObjects){
                // Each mesh is already in world-space with identity scene
                // parents. LOD geometry swaps never alter its transform.
                const d2=mesh.position.distanceToSquared(camera.position);
                const previous=mesh.userData.h4Gfx06dLod;
                let level=previous;
                // 250-500 unit hysteresis avoids visible LOD flicker.
                if(previous===0){
                    if(d2>(6100*range)**2)level=2;
                    else if(d2>(2900*range)**2)level=1;
                }else if(previous===1){
                    if(d2<(2500*range)**2)level=0;
                    else if(d2>(6100*range)**2)level=2;
                }else if(previous===2){
                    if(d2<(2500*range)**2)level=0;
                    else if(d2<(5550*range)**2)level=1;
                }
                if(level!==previous){
                    mesh.geometry=mesh.userData.h4Gfx06dLevels[level];
                    mesh.userData.h4Gfx06dLod=level;
                }
                if(level===0)lod0++;else if(level===1)lod1++;else lod2++;
            }
            h4Gfx06dStats.lod0=lod0;
            h4Gfx06dStats.lod1=lod1;
            h4Gfx06dStats.lod2=lod2;
            h4Gfx06dcUpdateRange();
            for(const mesh of h4Gfx06dMicroObjects){
                const d2=mesh.position.distanceToSquared(camera.position);
                if(mesh.visible&&d2>(6000*range)**2){
                    mesh.visible=false;h4Gfx06dStats.detailHidden++;
                }else if(!mesh.visible&&d2<(5500*range)**2){
                    mesh.visible=true;h4Gfx06dStats.detailRestored++;
                }
            }
        }

        // GFX-06D-C / NEXT-05C. Functional stencil, soot, runoff and hazard
        // patches on actual visible industrial hero bodies, with NO collider.
        // A single atlas + nine shared UV geometries; accessories hide past
        // 5.8km and restore at 5.3km. Never replace original physics meshes.
        const h4Gfx06dcStats={
            atlasCount:0,atlasSize:1024,tileCount:9,
            stations:0,labelInstances:0,sootInstances:0,
            rustInstances:0,hazardInstances:0,drawBatches:0,
            hiddenByDistance:0,restoredByDistance:0,
            addedColliders:0
        };
        const H4_GFX06DC_META=Object.freeze([
            ['01','FRACTIONATION','15750'],
            ['02','PRESSURE TRANSFER','18750'],
            ['03','HEAVY ASSEMBLY','21850'],
            ['04','COOLING RECOVERY','24950'],
            ['05','CARGO TERMINAL','28150'],
            ['06','REACTOR GRID','31500']
        ]);
        const H4_GFX06DC_ANCHORS=Object.freeze([
            'IN01_PIPE_RACK_BASE','IN02_MAIN_TRUSS',
            'IN03_ASSEMBLY_DECK','IN04_TURBINE_GENERATOR_HALL',
            'IN05_FREIGHT_TERMINAL_DECK','IN06_REACTOR_FOUNDATION'
        ]);
        function h4Gfx06dcAtlas(){
            const size=1024,cell=256,canvas=document.createElement('canvas');
            canvas.width=canvas.height=size;
            const c=canvas.getContext('2d');
            const seeded=(index)=>{
                let x=Math.imul(index+1,2654435761)|0;
                return ()=>{
                    x^=x<<13;x^=x>>>17;x^=x<<5;
                    return (x>>>0)/4294967295;
                };
            };
            H4_GFX06DC_META.forEach(([id,name,route],index)=>{
                const x=(index%4)*cell,y=Math.floor(index/4)*cell;
                const rng=seeded(index+5);
                c.save();c.translate(x,y);
                c.fillStyle='rgba(12,23,30,0.94)';
                c.fillRect(9,46,238,163);
                c.fillStyle='#c8a477';
                c.fillRect(14,51,228,11);
                c.fillRect(14,195,228,5);
                c.fillStyle='#e0d7c1';
                c.font='bold 68px monospace';
                c.fillText(id,22,132);
                c.font='bold 19px monospace';
                c.fillText(name,20,169,222);
                c.font='15px monospace';
                c.fillStyle='#acb8b4';
                c.fillText('SRV-'+id+' / R-'+route,20,188,226);
                c.fillStyle='#b7794c';
                for(let j=0;j<75;j++){
                    const dx=15+rng()*225,dy=52+rng()*139;
                    c.globalAlpha=.05+rng()*.16;
                    c.fillRect(dx,dy,1+rng()*6,1+rng()*3);
                }
                c.globalAlpha=1;
                c.restore();
            });
            const rng=seeded(614);
            const tile=(index)=>[(index%4)*cell,Math.floor(index/4)*cell];
            // Soot blooms: center-dark but edges alpha feathered. Keep the
            // industrial surface beneath visible rather than painting a
            // large opaque black polygon in the sky.
            {
                const [x,y]=tile(6);
                c.save();c.translate(x,y);
                const g=c.createRadialGradient(128,128,5,128,128,114);
                g.addColorStop(0,'rgba(23,20,17,.70)');
                g.addColorStop(.40,'rgba(34,28,24,.38)');
                g.addColorStop(.78,'rgba(66,49,35,.12)');
                g.addColorStop(1,'rgba(66,49,35,0)');
                c.fillStyle=g;c.fillRect(0,0,256,256);
                for(let i=0;i<100;i++){
                    const angle=rng()*Math.PI*2,r=6+rng()*98;
                    c.fillStyle='rgba(55,41,31,.12)';
                    c.beginPath();c.arc(128+Math.cos(angle)*r,
                        128+Math.sin(angle)*r,1+rng()*3,0,Math.PI*2);
                    c.fill();
                }
                c.restore();
            }
            // Rain/weld corrosion streaks: multiple independent irregular
            // bands, not repeated warning bars or chessboard tiling.
            {
                const [x,y]=tile(7);
                c.save();c.translate(x,y);
                for(let k=0;k<45;k++){
                    const px=15+rng()*225,py=12+rng()*210;
                    const len=10+rng()*76;
                    c.strokeStyle=k%3===0?'rgba(31,28,24,.28)':
                        'rgba(150,87,50,.22)';
                    c.lineWidth=1+rng()*4;
                    c.beginPath();
                    c.moveTo(px,py);
                    c.bezierCurveTo(px+rng()*9-4,py+len*.3,
                        px+rng()*12-6,py+len*.8,px,py+len);
                    c.stroke();
                }
                c.restore();
            }
            // Restricted-area edge stripe: visible only on service decks,
            // with subdued amber, broken by use wear.
            {
                const [x,y]=tile(8);
                c.save();c.translate(x,y);
                c.fillStyle='rgba(21,30,35,.68)';
                c.fillRect(10,86,236,84);
                c.beginPath();c.rect(10,86,236,84);c.clip();
                c.fillStyle='rgba(203,145,62,.78)';
                for(let i=-150;i<360;i+=47){
                    c.beginPath();
                    c.moveTo(i,171);c.lineTo(i+40,171);
                    c.lineTo(i+108,84);c.lineTo(i+70,84);
                    c.closePath();c.fill();
                }
                c.fillStyle='rgba(19,30,32,.30)';
                for(let i=0;i<45;i++)
                    c.fillRect(12+rng()*235,88+rng()*80,
                        3+rng()*20,1+rng()*4);
                c.restore();
            }
            const tex=new THREE.CanvasTexture(canvas);
            tex.name='MAP4_GFX06DC_1024_FUNCTIONAL_SERVICE_DECALS';
            tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
            tex.encoding=THREE.sRGBEncoding;
            tex.anisotropy=Math.min(8,
                renderer.capabilities.getMaxAnisotropy());
            tex.generateMipmaps=true;
            h4Gfx06dcStats.atlasCount++;
            return tex;
        }
        const h4Gfx06dcTexture=h4Gfx06dcAtlas();
        const h4Gfx06dcMaterial=new THREE.MeshStandardMaterial({
            map:h4Gfx06dcTexture,
            transparent:true,depthWrite:false,alphaTest:.015,
            metalness:.14,roughness:.91,
            polygonOffset:true,polygonOffsetFactor:-1,
            side:THREE.DoubleSide
        });
        const h4Gfx06dcTiles=Object.freeze(Array.from({length:9},(_,id)=>{
            const plane=new THREE.PlaneGeometry(1,1);
            plane.name='MAP4_GFX06DC_TILE_'+id;
            const uv=plane.attributes.uv,
                col=id%4,row=Math.floor(id/4),pad=.006;
            for(let i=0;i<uv.count;i++){
                uv.setXY(i,
                    (col+pad+uv.getX(i)*(1-pad*2))/4,
                    (3-row+pad+uv.getY(i)*(1-pad*2))/4);
            }
            return plane;
        }));
        const h4Gfx06dcGroups=[];
        function h4Gfx06dcAddStationDecals(){
            if(h4Gfx06dcGroups.length)return;
            const yAxis=new THREE.Vector3(0,1,0);
            for(let index=0;index<6;index++){
                const station=h4IndustrialGroups[index];
                const art=station.children.find(child=>
                    child.userData.h4Gfx06a||child.userData.h4Gfx06b||
                    child.userData.h4Gfx06c);
                if(!art)throw new Error('GFX06DC missing station hero '+index);
                const body=art.children.find(child=>
                    child.name===H4_GFX06DC_ANCHORS[index]);
                if(!body||!body.isMesh||body.userData.h4Collider)
                    throw new Error('GFX06DC needs a nonphysical box hero '+index);
                const decals=new THREE.Group();
                decals.name='MAP4_GFX06DC_STATION_'+(index+1)+'_DECALS';
                decals.userData.visualOnly=true;
                decals.userData.h4Gfx06dc=true;
                decals.userData.station=index+1;
                decals.userData.anchor=body.position.clone();
                decals.userData.rangeVisible=true;
                const base=body.position,rot=body.quaternion,
                    half=body.scale.z*.5;
                const position=(dx,dy,front,layer)=>{
                    const local=new THREE.Vector3(dx,dy,
                        (front?1:-1)*(half+layer));
                    return base.clone().add(local.applyQuaternion(rot));
                };
                const matrix=(dx,dy,front,width,height,layer)=>{
                    const q=rot.clone();
                    if(!front)q.multiply(new THREE.Quaternion()
                        .setFromAxisAngle(yAxis,Math.PI));
                    return new THREE.Matrix4().compose(
                        position(dx,dy,front,layer),q,
                        new THREE.Vector3(width,height,1));
                };
                const make=(kind,tile,placements)=>{
                    const mesh=new THREE.InstancedMesh(
                        h4Gfx06dcTiles[tile],h4Gfx06dcMaterial,
                        placements.length);
                    mesh.name='MAP4_GFX06DC_'+kind;
                    mesh.userData.visualOnly=true;
                    mesh.userData.w05VisualOnly=true;
                    mesh.userData.h4Gfx06dc=true;
                    mesh.frustumCulled=false;
                    placements.forEach((m,i)=>mesh.setMatrixAt(i,m));
                    mesh.instanceMatrix.needsUpdate=true;
                    decals.add(mesh);
                    h4Gfx06dcStats.drawBatches++;
                };
                const h=Math.min(body.scale.y*.67,86),
                    signWidth=Math.min(body.scale.x*.36,450);
                // On two sides, physically sits just outside each visible
                // hull surface. The signs do NOT create any obstacle.
                make('IDENTITY_'+(index+1),index,[
                    matrix(0,0,true,signWidth,h,4),
                    matrix(0,0,false,signWidth,h,4)
                ]);
                h4Gfx06dcStats.labelInstances+=2;
                const edge=Math.max(100,body.scale.x*.28);
                make('SOOT_'+(index+1),6,[
                    matrix(-edge,body.scale.y*.18,true,185,100,5),
                    matrix(edge,-body.scale.y*.19,true,145,75,5),
                    matrix(-edge,-body.scale.y*.17,false,145,75,5),
                    matrix(edge,body.scale.y*.17,false,185,100,5)
                ]);
                h4Gfx06dcStats.sootInstances+=4;
                make('CORROSION_'+(index+1),7,[
                    matrix(-edge,body.scale.y*.13,true,125,95,6),
                    matrix(edge,body.scale.y*.13,false,125,95,6),
                    matrix(edge*.3,-body.scale.y*.22,true,145,62,6)
                ]);
                h4Gfx06dcStats.rustInstances+=3;
                make('CAUTION_'+(index+1),8,[
                    matrix(0,-body.scale.y*.32,true,
                        Math.min(520,body.scale.x*.45),55,7),
                    matrix(0,-body.scale.y*.32,false,
                        Math.min(520,body.scale.x*.45),55,7)
                ]);
                h4Gfx06dcStats.hazardInstances+=2;
                station.add(decals);
                h4Gfx06dcGroups.push(decals);
                h4Gfx06dcStats.stations++;
            }
        }
        function h4Gfx06dcUpdateRange(){
            for(const group of h4Gfx06dcGroups){
                const dist2=camera.position.distanceToSquared(
                    group.userData.anchor);
                const was=group.userData.rangeVisible;
                const show=was?dist2<6100*6100:dist2<5400*5400;
                if(show!==was){
                    group.visible=show;
                    group.userData.rangeVisible=show;
                    if(show)h4Gfx06dcStats.restoredByDistance++;
                    else h4Gfx06dcStats.hiddenByDistance++;
                }
            }
        }
        function h4BuildIndustrialGauntlet(zone) {
            if(h4IndustrialGroups.length)return;
            const stations=[15750,18750,21850,24950,28150,31500];
            for(let i=0;i<stations.length;i++){
                const at=stations[i],group=new THREE.Group();
                group.name='W05_INDUSTRY_STATION_'+(i+1);
                group.userData.progress=at;
                const add=(dp,x,y,geo,mat,scale,solid=false,kind='DECOR')=>{
                    const progress=at+dp;
                    const mesh=new THREE.Mesh(geo,mat);
                    mesh.position.copy(h4WorldPosition(progress,x,y));
                    mesh.quaternion.setFromUnitVectors(H4_UP,getRaceFrameAtDistance(progress).up);
                    mesh.scale.set(scale[0],scale[1],scale[2]);
                    group.add(mesh);
                    mesh.userData.w05Kind=kind;
                    if(geo===H4_MESHES.structure&&scale[1]>170)
                        h4ArchitecturalDetail(mesh,kind==='HUNTER_SIDE_TOWER'?'tower':'building');
                    h4IndustrialStats.meshes++;
                    if(solid){
                        const c={progress,side:x,altitude:y,
                            halfSide:scale[0]*0.5,halfUp:scale[1]*0.5,
                            halfDepth:scale[2]*0.5,kind,mesh};
                        mesh.userData.h4Collider=c;
                        h4IndustrialColliders.push(c);
                        h4IndustrialStats.physical++;
                    }else mesh.userData.h4VisualOnly=true;
                    return mesh;
                };
                // A tall refinery complex on the far western skyline.
                for(const side of [-1,1]){
                    const x=-2350+side*240;
                    add(-170,x,-110,H4_MESHES.tower,H4_MATERIALS.steel,
                        [110,630+(i%3)*95,130],false,'SILO');
                    add(-170,x,270,H4_DETAIL_GEO.ring,H4_DETAIL_MAT.warning,
                        [85,85,85],false,'BEACON');
                }
                add(100,-2160,-320,H4_MESHES.structure,H4_DETAIL_MAT.armor,
                    [470,200,370],false,'REFINERY');
                // Low gorge: two visible pylon supports with an overhead pipe.
                // Pilots can pass UNDER the bridge at -100 or OVER around +700.
                for(const x of [-1160,-440]){
                    add(0,x,-130,H4_MESHES.structure,H4_MATERIALS.steel,
                        [120,560,195],true,'SUPPORT');
                    add(0,x,175,H4_DETAIL_GEO.hull,H4_DETAIL_MAT.cyan,
                        [40,35,40],false,'SIGNAL');
                }
                add(0,H4_INDUSTRY.fastCenter,345,H4_MESHES.structure,
                    H4_DETAIL_MAT.oxidized,[850,105,200],true,'OVERHEAD_PIPE');
                // Midlevel cross-bridge forces meaningful altitude choices.
                const gateX=i%2?40:-40;
                add(390,gateX,290,H4_MESHES.structure,H4_MATERIALS.steel,
                    [430,85,170],true,'TRANSFER_BRIDGE');
                // East flank: tall plant pieces form dangerous but score-rich alleys.
                for(const side of [-1,1]){
                    add(250,H4_INDUSTRY.huntCenter+side*440,-60,
                        H4_MESHES.tower,H4_MATERIALS.wall,
                        [150,745,155],true,'HUNTER_SIDE_TOWER');
                    add(250,H4_INDUSTRY.huntCenter+side*440,370,
                        H4_DETAIL_GEO.sphere,H4_DETAIL_MAT.hazard,
                        [53,53,53],false,'ALARM');
                }
                // High safe flight line is conspicuous and physically open.
                for(const x of [-300,300]){
                    add(-300,x,780,H4_DETAIL_GEO.ring,H4_DETAIL_MAT.cyan,
                        [75,75,75],false,'HIGH_MARKER');
                }
                // A recognizable transit deck and energy conduits below the lanes.
                add(730,0,-360,H4_MESHES.structure,H4_DETAIL_MAT.armor,
                    [470,95,255],false,'SERVICE_DECK');
                add(780,H4_INDUSTRY.huntCenter,-210,H4_MESHES.structure,
                    H4_DETAIL_MAT.oxidized,[290,110,140],false,'CARGO_PLATFORM');
                h4IndustrialModelDetail(group,at,i);
                if(i<2)h4BuildGfx06aStation(group,at,i);
                if(i===2||i===3)h4BuildGfx06bStation(group,at,i);
                if(i===4||i===5)h4BuildGfx06cStation(group,at,i);
                zone.add(group);
                h4IndustrialGroups.push(group);
                h4IndustrialStats.stations++;
            }
        }

        // GFX11C: six distinct industrial signatures without new solid AABBs.
        // Sculpted distillation towers, cooling funnels and power accumulators
        // are batched by shape, not individually by station (<=10 draw calls).
        // The visual kit uses the existing steel surface maps, no fetches.
        const H4_GFX11C_SITES=[15750,18750,21850,24950,28150,31500];
        const H4_GFX11C_GEO=Object.freeze({
            separator:new THREE.LatheGeometry([
                [.38,-.5],[.48,-.43],[.44,-.30],[.31,-.24],
                [.33,.13],[.48,.39],[.39,.49],[.30,.5]
            ].map(p=>new THREE.Vector2(p[0],p[1])),16),
            cooling:new THREE.LatheGeometry([
                [.49,-.5],[.46,-.42],[.29,-.22],[.23,.09],
                [.32,.35],[.48,.49],[.51,.5]
            ].map(p=>new THREE.Vector2(p[0],p[1])),18),
            accumulator:new THREE.LatheGeometry([
                [.31,-.5],[.48,-.42],[.51,-.29],[.42,-.16],
                [.52,.12],[.42,.30],[.28,.43],[.23,.5]
            ].map(p=>new THREE.Vector2(p[0],p[1])),20),
            stack:new THREE.LatheGeometry([
                [.31,-.5],[.30,-.37],[.18,-.15],[.16,.31],
                [.28,.47],[.30,.5]
            ].map(p=>new THREE.Vector2(p[0],p[1])),12),
            collar:new THREE.TorusGeometry(.47,.055,7,24),
            gantry:new THREE.BoxGeometry(1,1,1),
            // This shared authored hull is initialized before GFX11C.
            // GFX04_GE0 is declared later and would crash on script startup.
            blade:H4_HERO_GEOMETRY.carvedHull,
            signal:new THREE.IcosahedronGeometry(.5,1)
        });
        const H4_GFX11C_MAT=Object.freeze({
            steel:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.darkSteel,color:0x697f90,
                roughness:.68,metalness:.59,flatShading:true}),
            patina:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.steel,color:0xa48b79,
                roughness:.69,metalness:.46,flatShading:true}),
            cobalt:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.darkSteel,color:0x587888,
                roughness:.46,metalness:.66,flatShading:true}),
            brace:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.steel,color:0x50545b,
                roughness:.83,metalness:.41,flatShading:true}),
            light:new THREE.MeshBasicMaterial({color:0x88dbeb,side:THREE.DoubleSide}),
            warning:new THREE.MeshBasicMaterial({color:0xffa25e})
        });
        const h4Gfx11cIndustrialStats={
            stations:0,heroBatches:0,detailBatches:0,instances:0,
            newColliders:0,materials:6,sculptedFamilies:3,
            crownGantryParts:0,ventStackParts:0,signalParts:0
        };
        let h4Gfx11cIndustryDetail=null;
        function h4Gfx11cBuildIndustryIdentities(zone){
            if(zone.userData.h4Gfx11cIdentityBuilt)return;
            const root=new THREE.Group();
            root.name='MAP4_GFX11C_SIX_FACTORY_IDENTITIES';
            root.userData.visualOnly=true;
            const hero=new THREE.Group();
            hero.name='MAP4_GFX11C_HERO_SILHOUETTES';
            hero.userData.visualOnly=true;
            const detail=new THREE.Group();
            detail.name='MAP4_GFX11C_FACTORY_FINE_DETAIL';
            detail.userData.visualOnly=true;
            const specs=[
                {name:'DISTILLATION',geo:H4_GFX11C_GEO.separator,mat:H4_GFX11C_MAT.patina,detail:false,entries:[]},
                {name:'COOLING_FUNNELS',geo:H4_GFX11C_GEO.cooling,mat:H4_GFX11C_MAT.steel,detail:false,entries:[]},
                {name:'POWER_ACCUMULATORS',geo:H4_GFX11C_GEO.accumulator,mat:H4_GFX11C_MAT.cobalt,detail:false,entries:[]},
                {name:'EXHAUST_STACKS',geo:H4_GFX11C_GEO.stack,mat:H4_GFX11C_MAT.brace,detail:false,entries:[]},
                {name:'HORIZONTAL_GANTRIES',geo:H4_GFX11C_GEO.gantry,mat:H4_GFX11C_MAT.steel,detail:false,entries:[]},
                {name:'SERVICE_COLLARS',geo:H4_GFX11C_GEO.collar,mat:H4_GFX11C_MAT.light,detail:true,entries:[]},
                {name:'BROKEN_HEAT_FINS',geo:H4_GFX11C_GEO.blade,mat:H4_GFX11C_MAT.brace,detail:true,entries:[]},
                {name:'SIGNAL_CORES',geo:H4_GFX11C_GEO.signal,mat:H4_GFX11C_MAT.warning,detail:true,entries:[]}
            ];
            const entry=(id,progress,side,alt,scale,rot=0,tint=null)=>{
                specs[id].entries.push({progress,side,alt,scale,rot,tint});
            };
            for(let i=0;i<H4_GFX11C_SITES.length;i++){
                const at=H4_GFX11C_SITES[i];
                const family=Math.floor(i/2); // two distinct facilities per family
                const direction=i%2?1:-1;
                const side=direction*(1050+family*120);
                const height=710+(i%3)*125;
                entry(family,at+210,side,-435+height/2,
                    [430+family*60,height,430+family*60],i*.04);
                // Visually balance the forward approach on BOTH sides;
                // the partner plant is 25% lower and farther down the road.
                const partnerHeight=Math.round(height*.76);
                entry(family,at+520,-side*.82,-435+partnerHeight/2,
                    [315+family*40,partnerHeight,340+family*35],-i*.07);
                // Thin exhaust funnels give a different long-range silhouette
                // than rectangular towers, placed well off the central lane.
                const chimney=direction*(1800+family*100);
                entry(3,at+540,chimney,-440+(890+i*25)/2,
                    [170,890+i*25,170],-.10+i*.03);
                entry(3,at+640,-chimney*.86,-440+(690+i*31)/2,
                    [132,690+i*31,132],.12-i*.03);
                entry(4,at+400,side+direction*180,255+(i%2)*70,
                    [870,46,90],(i%2?-.18:.18));
                // NEXT-22D: large readable roof crowns and paired service spans.
                // Everything is world decoration well outside the flight lanes.
                for(const flank of [-1,1]){
                    const roofY=-435+height+75+(flank+1)*33;
                    entry(4,at+220+flank*82,side+flank*210,roofY,
                        [280+family*35,32,115],flank*.12);
                    entry(3,at+175+flank*115,side+flank*(145+family*28),
                        roofY+145,[78+family*12,290,78+family*12],flank*.045);
                    h4Gfx11cIndustrialStats.crownGantryParts++;
                    h4Gfx11cIndustrialStats.ventStackParts++;
                }
                // Three small direction signals define a recognizable skyline rhythm.
                for(let light=0;light<3;light++){
                    entry(7,at+190+light*75,side+(light-1)*175,
                        -435+height+90+(light%2)*40,
                        [29,29,29],0,light===1?0xffac72:0x8bd7e6);
                    h4Gfx11cIndustrialStats.signalParts++;
                }
                // High-contrast service rings break uninterrupted vertical walls.
                for(let j=0;j<3;j++)
                    entry(5,at+210,side,
                        -435+height*(.20+j*.25),
                        [430+family*60,430+family*60,1],0,
                        j===2?0x9edbec:0x73bccb);
                for(let j=0;j<2;j++){
                    const dir=j?1:-1;
                    entry(6,at+330+j*170,side+dir*240,
                        -280+j*210,[260,135,380],dir*.35);
                    entry(7,at+510+j*60,chimney+dir*115,
                        180+(i%3)*60,[42,42,42],0,
                        j===0?0xffb15f:0x8ee0ee);
                }
                h4Gfx11cIndustrialStats.stations++;
            }
            const dummy=new THREE.Object3D();
            for(const spec of specs){
                if(spec.entries.length===0)continue;
                const mesh=new THREE.InstancedMesh(
                    spec.geo,spec.mat,spec.entries.length);
                mesh.name='MAP4_GFX11C_'+spec.name;
                mesh.frustumCulled=false; // static world-space pooled instances
                mesh.userData.visualOnly=true;
                mesh.userData.h4Gfx11cIdentity=true;
                spec.entries.forEach((e,i)=>{
                    dummy.position.copy(h4WorldPosition(
                        e.progress,e.side,e.alt));
                    dummy.quaternion.setFromUnitVectors(
                        H4_UP,getRaceFrameAtDistance(e.progress).up);
                    if(e.rot)dummy.rotateY(e.rot);
                    dummy.scale.set(...e.scale);
                    dummy.updateMatrix();
                    mesh.setMatrixAt(i,dummy.matrix);
                    if(e.tint)mesh.setColorAt(i,new THREE.Color(e.tint));
                });
                mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
                mesh.instanceMatrix.needsUpdate=true;
                if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
                (spec.detail?detail:hero).add(mesh);
                h4Gfx11cIndustrialStats.instances+=spec.entries.length;
                if(spec.detail)h4Gfx11cIndustrialStats.detailBatches++;
                else h4Gfx11cIndustrialStats.heroBatches++;
            }
            root.add(hero,detail);
            zone.add(root);
            h4Gfx11cIndustryDetail=detail;
            zone.userData.h4Gfx11cIdentityBuilt=true;
        }
        function h4Gfx11cUpdateIndustryDetail(){
            if(!h4Gfx11cIndustryDetail)return;
            // Low quality: retain large distinct silhouettes, drop fine accents.
            h4Gfx11cIndustryDetail.visible=
                state.activeMap===MAP_MODES.MAP4 &&
                state.map4Phase===3 &&
                h4Gfx10ProfileName!=='LOW';
        }


        // NEXT11C2: contrast composition, not more floating structures.
        // Re-grade only authored W05 industrial mesh materials once. Original
        // solid hitboxes, transforms, geometry, routes and industrial assets
        // are NEVER moved/rebuilt/deleted. Enables exact same-camera A/B QA.
        const H4_GFX11C2_FACTORY_COLORS=Object.freeze([
            {shell:0x805a4c,structure:0x334a56,signal:0xffa65b}, // warm distillation
            {shell:0x3e7180,structure:0x304958,signal:0x6cdbdf}, // coolant
            {shell:0x505b80,structure:0x283b51,signal:0xb5b2ff}  // energy
        ]);
        const H4_GFX11C2_MATS=H4_GFX11C2_FACTORY_COLORS.map((palette,family)=>({
            shell:new THREE.MeshStandardMaterial({
                name:'GFX11C2_'+family+'_OXIDIZED_SHELL',
                map:h4SurfaceMaps.steel,
                normalMap:h4MicroMaps.metal.normal,
                color:palette.shell,metalness:.52,roughness:.78,
                flatShading:true
            }),
            structure:new THREE.MeshStandardMaterial({
                name:'GFX11C2_'+family+'_SHADOW_STEEL',
                map:h4SurfaceMaps.darkSteel,
                normalMap:h4MicroMaps.metal.normal,
                color:palette.structure,metalness:.62,roughness:.70,
                flatShading:true
            }),
            signal:new THREE.MeshBasicMaterial({
                name:'GFX11C2_'+family+'_INDUSTRIAL_SIGNAL',
                color:palette.signal
            })
        }));
        const h4Gfx11c2Stats={
            curated:0,physicalRecolored:0,visualRecolored:0,
            paletteFamilies:3,colorsPerFamily:3,
            newMeshes:0,newColliders:0,addedDrawCalls:0,active:true
        };
        const h4Gfx11c2OriginalMaterials=[];
        function h4Gfx11c2SetPalette(enabled){
            if(h4Gfx11c2Stats.active===enabled)return;
            for(const item of h4Gfx11c2OriginalMaterials)
                item.mesh.material=enabled?item.styled:item.original;
            h4Gfx11c2Stats.active=enabled;
        }
        function h4Gfx11c2CurateIndustry(){
            if(h4Gfx11c2OriginalMaterials.length)return;
            const shellKinds=new Set([
                'SILO','REFINERY','SERVICE_DECK','CARGO_PLATFORM'
            ]);
            const structureKinds=new Set([
                'SUPPORT','OVERHEAD_PIPE','TRANSFER_BRIDGE','HUNTER_SIDE_TOWER'
            ]);
            const signalKinds=new Set([
                'BEACON','SIGNAL','ALARM','HIGH_MARKER'
            ]);
            h4IndustrialGroups.forEach((station,i)=>{
                const materials=H4_GFX11C2_MATS[Math.floor(i/2)];
                station.traverse(mesh=>{
                    if(!mesh.isMesh || typeof mesh.userData.w05Kind!=='string')return;
                    const kind=mesh.userData.w05Kind;
                    const styled=shellKinds.has(kind)?materials.shell:
                        structureKinds.has(kind)?materials.structure:
                        signalKinds.has(kind)?materials.signal:null;
                    if(!styled)return;
                    h4Gfx11c2OriginalMaterials.push({
                        mesh,original:mesh.material,styled,
                        wasCollider:mesh.userData.h4Collider||null,
                        station:i,kind
                    });
                    mesh.material=styled;
                    h4Gfx11c2Stats.curated++;
                    if(mesh.userData.h4Collider)
                        h4Gfx11c2Stats.physicalRecolored++;
                    else h4Gfx11c2Stats.visualRecolored++;
                });
            });
            h4Gfx11c2Stats.active=true;
            if(!h4Gfx11c2Stats.curated)
                throw new Error('GFX11C2: no authored W05 industrial materials curated');
        }

        // NEXT11C3 / QA-VIS-SCENE: suppress *only* 18 redundant old
        // NONPHYSICAL silo/refinery placeholders. Replace their long-range
        // profile with six open-centre authored loading gantries. Existing
        // W02 physical support meshes/colliders are preserved; only their
        // materials follow the three industrial identity palettes.
        const h4Gfx11c3FogTone=new THREE.Color(0x5a6572);
        const h4Gfx11c3Stats={
            sites:0,legacyHidden:0,solidRegraded:0,
            arches:0,archBatches:0,newColliders:0,
            originalColliderReferencesPreserved:true,
            enabled:true,humanVisualApproval:false
        };
        const h4Gfx11c3LegacyVisuals=[];
        const h4Gfx11c3PhysicalMaterials=[];
        let h4Gfx11c3ArchBatch=null;
        function h4Gfx11c3SetComposition(enabled){
            if(h4Gfx11c3Stats.enabled===enabled)return;
            for(const mesh of h4Gfx11c3LegacyVisuals)mesh.visible=!enabled;
            for(const item of h4Gfx11c3PhysicalMaterials)
                item.mesh.material=enabled?item.styled:item.original;
            if(h4Gfx11c3ArchBatch)h4Gfx11c3ArchBatch.visible=enabled;
            h4Gfx11c3Stats.enabled=enabled;
        }
        function h4Gfx11c3BuildComposition(zone){
            if(h4Gfx11c3ArchBatch)return;
            const obsolete=new Set(['SILO','REFINERY']);
            for(const station of h4IndustrialGroups){
                for(const child of station.children){
                    if(!child.isMesh||!obsolete.has(child.userData.w05Kind))
                        continue;
                    // Route markers, lamps, the upper safe-lane beacon and
                    // all physical obstacles MUST stay; never hide solids.
                    if(child.userData.h4Collider)throw new Error(
                        'NEXT11C3 attempted to suppress a physical collider');
                    h4Gfx11c3LegacyVisuals.push(child);
                    child.visible=false;
                    child.userData.h4Gfx11c3ReplacedVisual=true;
                    h4Gfx11c3Stats.legacyHidden++;
                }
            }
            // W02 protected physical buildings keep mesh identity AND exact
            // original collision AABB. Re-grade their existing materials only.
            for(const child of zone.children){
                if(!child.isMesh||!child.userData.h4Vis02Protected)continue;
                const collider=child.userData.h4Collider;
                if(!collider)throw new Error('NEXT11C3 physical shell missing AABB');
                const closest=H4_GFX11C_SITES.reduce((best,at,i)=>{
                    return Math.abs(at-collider.progress)<
                      Math.abs(H4_GFX11C_SITES[best]-collider.progress)?i:best;
                },0);
                const palette=H4_GFX11C2_MATS[Math.floor(closest/2)];
                const styled=h4Gfx11c3PhysicalMaterials.length%4===0?
                    palette.shell:palette.structure;
                h4Gfx11c3PhysicalMaterials.push({
                    mesh:child,original:child.material,styled,collider,
                    originalGeometry:child.geometry
                });
                child.material=styled;
                h4Gfx11c3Stats.solidRegraded++;
            }
            const material=new THREE.MeshStandardMaterial({
                name:'MAP4_GFX11C3_SCULPTED_OPEN_GANTRY_STEEL',
                map:h4Gfx06mSteelMap,color:0xbdc9d0,
                metalness:.65,roughness:.72,
                side:THREE.DoubleSide
            });
            // GFX06C has an explicitly sculpted extruded crane frame with
            // a true negative-space opening, unlike the old solid boxes.
            const gantries=new THREE.InstancedMesh(
                H4_GFX06C_GEO.cargoCrane,material,H4_GFX11C_SITES.length);
            gantries.name='MAP4_GFX11C3_OPEN_PROCESS_GANTRIES';
            gantries.userData.visualOnly=true;
            gantries.userData.noCollider=true;
            gantries.userData.h4Gfx11c3Architecture=true;
            gantries.frustumCulled=false;
            const dummy=new THREE.Object3D();
            for(let i=0;i<H4_GFX11C_SITES.length;i++){
                const progress=H4_GFX11C_SITES[i]+515;
                const flank=i%2===0?-1:1;
                const side=flank*(1250+(i%3)*85);
                const frame=getRaceFrameAtDistance(progress);
                dummy.position.copy(h4WorldPosition(progress,side,-75));
                dummy.quaternion.setFromUnitVectors(H4_UP,frame.up);
                dummy.rotateY(flank*.12);
                dummy.scale.set(1040+(i%3)*95,760+(i%2)*120,680);
                dummy.updateMatrix();
                gantries.setMatrixAt(i,dummy.matrix);
                gantries.setColorAt(i,new THREE.Color(
                    [0xcea78c,0x9bd7dc,0xb7add8][Math.floor(i/2)]));
                h4Gfx11c3Stats.sites++;
            }
            gantries.instanceMatrix.setUsage(THREE.StaticDrawUsage);
            gantries.instanceMatrix.needsUpdate=true;
            if(gantries.instanceColor)gantries.instanceColor.needsUpdate=true;
            zone.add(gantries);
            h4Gfx11c3ArchBatch=gantries;
            h4Gfx11c3Stats.arches=gantries.count;
            h4Gfx11c3Stats.archBatches=1;
            h4Gfx11c3Stats.enabled=true;
            if(h4Gfx11c3Stats.legacyHidden!==18)
                throw new Error('NEXT11C3 expected exactly 18 old visual props');
            if(h4Gfx11c3Stats.solidRegraded<20)
                throw new Error('NEXT11C3 missing VIS02 protected physical art');
        }


