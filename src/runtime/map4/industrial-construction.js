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
