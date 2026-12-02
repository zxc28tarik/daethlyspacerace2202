        // NEXT11B / QA-VIS-ARENA: purposeful warfront skyline in stage 2.
        // The NEXT03 decision stays: NO future-stage refinery/factory models
        // during the 60-second arena. Never reactivate gfx04IndustrialVisuals.
        // Native jagged carrier, battered defensive tower and wing geometry
        // is drawn in four shared instanced batches, all visual only.
        // NEXT-22J: reusable original mechanical silhouettes in four old
        // batches; replace anonymous cylinder pylons and identical wings.
        function h4Next22jDefenseTowerGeometry(){
            const profile=[
                [0,-.50],[.32,-.50],[.34,-.41],[.24,-.35],
                [.205,-.16],[.255,-.10],[.23,-.035],
                [.18,.04],[.18,.23],[.27,.29],
                [.29,.355],[.20,.385],[.14,.46],[0,.46]
            ];
            const points=profile.map(([r,y])=>new THREE.Vector2(r,y));
            const geo=new THREE.LatheGeometry(points,10,0,Math.PI*2);
            geo.computeVertexNormals();
            return geo;
        }
        function h4Next22jFracturedOuterWingGeometry(){
            const p=new THREE.Shape();
            p.moveTo(-.54,-.13);
            p.lineTo(-.41,.15);
            p.lineTo(-.21,.37);
            p.lineTo(-.13,.23);
            p.lineTo(.055,.37);
            p.lineTo(.20,.21);
            p.lineTo(.49,.13);
            p.lineTo(.54,-.25);
            p.lineTo(.34,-.34);
            p.lineTo(.17,-.21);
            p.lineTo(-.05,-.38);
            p.lineTo(-.28,-.25);
            p.lineTo(-.43,-.33);
            p.closePath();
            const g=new THREE.ExtrudeGeometry(p,{
                depth:.12,steps:1,curveSegments:1,
                bevelEnabled:true,bevelSize:.011,
                bevelThickness:.012,bevelSegments:1
            });
            g.translate(0,0,-.06);
            g.computeVertexNormals();
            return g;
        }
        const H4_NEXT22J_SKYLINE_GEO=Object.freeze({
            defenseTower:h4Next22jDefenseTowerGeometry(),
            fracturedWing:h4Next22jFracturedOuterWingGeometry()
        });
        // NEXT-22L: battlefield distance carrier wreck with a punched-through
        // reactor cavity and a broken, asymmetrical aft wing.
        // Only GFX11B's 16 distant carrier shells use this new shared model.
        function h4Next22lCarrierSilhouetteGeometry(){
            const shape=new THREE.Shape();
            shape.moveTo(-.58,-.38);
            shape.lineTo(-.47,-.18);
            shape.lineTo(-.56,.17);
            shape.lineTo(-.36,.37);
            shape.lineTo(-.22,.32);
            shape.lineTo(-.13,.49);
            shape.lineTo(.03,.36);
            shape.lineTo(.21,.43);
            shape.lineTo(.41,.20);
            shape.lineTo(.56,.15);
            shape.lineTo(.42,-.12);
            shape.lineTo(.49,-.29);
            shape.lineTo(.23,-.32);
            shape.lineTo(.12,-.18);
            shape.lineTo(-.09,-.36);
            shape.lineTo(-.32,-.29);
            shape.lineTo(-.49,-.49);
            shape.closePath();
            const cavity=new THREE.Path();
            cavity.moveTo(-.11,-.06);
            cavity.lineTo(-.04,.19);
            cavity.lineTo(.15,.17);
            cavity.lineTo(.26,.02);
            cavity.lineTo(.08,-.13);
            cavity.closePath();
            shape.holes.push(cavity);
            const geo=new THREE.ExtrudeGeometry(shape,{
                depth:.24,steps:1,curveSegments:1,
                bevelEnabled:true,bevelSize:.012,
                bevelThickness:.014,bevelSegments:1
            });
            geo.translate(0,0,-.12);
            geo.computeVertexNormals();
            return geo;
        }
        const H4_NEXT22L_CARRIER_GEO=h4Next22lCarrierSilhouetteGeometry();
        const H4_NEXT22L_CARRIER_MAT=new THREE.MeshStandardMaterial({
            name:'MAP4_NEXT22L_HOLLOW_DAMAGED_CARRIER_STEEL',
            map:h4SurfaceMaps.darkSteel,
            normalMap:h4MicroMaps.metal.normal,
            normalScale:new THREE.Vector2(.13,.13),
            roughnessMap:h4MicroMaps.metal.roughness,
            color:0xa8ada9,roughness:.79,metalness:.33,
            flatShading:true,side:THREE.DoubleSide
        });
        // NEXT-22M: curated material hierarchy. Metallic wrecks are matte and
        // dusty, defensive structures retain lighter cool steel, and broken
        // wings remain dark without becoming featureless silhouettes.
        // Reuses existing texture atlases, no extra lights or draw batches.
        const H4_NEXT22M_MATERIALS=Object.freeze({
            defense:new THREE.MeshStandardMaterial({
                name:'MAP4_NEXT22M_DEFENSE_COOL_STEEL',
                map:h4SurfaceMaps.steel,
                normalMap:h4MicroMaps.metal.normal,
                normalScale:new THREE.Vector2(.18,.18),
                roughnessMap:h4MicroMaps.metal.roughness,
                color:0x99b3c0,roughness:.70,metalness:.36,
                flatShading:true
            }),
            brokenWing:new THREE.MeshStandardMaterial({
                name:'MAP4_NEXT22M_FRACTURED_WING_CHAR_STEEL',
                map:h4SurfaceMaps.darkSteel,
                normalMap:h4MicroMaps.metal.normal,
                normalScale:new THREE.Vector2(.17,.17),
                roughnessMap:h4MicroMaps.metal.roughness,
                color:0x89979b,roughness:.89,metalness:.21,
                flatShading:true,side:THREE.DoubleSide
            })
        });
        const h4Gfx11bArenaStats={batches:0,instances:0,addedColliders:0,
            expectedInstances:74,visualOnly:true};
        let h4Gfx11bArenaSkylineGroup=null;
        let h4Next22kArenaWreckGroup=null;
        const h4Next22kPhaseVisibility={updates:0,culledOutsideArena:0,lastVisible:false};
        function h4Gfx11bBuildArenaSkyline(zone){
            if(zone.userData.h4Gfx11bArenaBuilt)return;
            const group=new THREE.Group();
            group.name='MAP4_GFX11B_ARENA_SKYLINE';
            group.userData.visualOnly=true;
            const specs=[
                {name:'FRACTURED_CARRIERS',count:16,geo:H4_NEXT22L_CARRIER_GEO,
                    mat:H4_NEXT22L_CARRIER_MAT},
                {name:'BATTERED_DEFENSE_SPIRES',count:26,geo:H4_NEXT22J_SKYLINE_GEO.defenseTower,
                    mat:H4_NEXT22M_MATERIALS.defense},
                {name:'SHATTERED_OUTER_WINGS',count:22,geo:H4_NEXT22J_SKYLINE_GEO.fracturedWing,
                    mat:H4_NEXT22M_MATERIALS.brokenWing},
                {name:'POCKET_SIGNAL_FIRES',count:10,geo:H4_GFX04_GEO.beacon,
                    mat:H4_GFX04_MAT.ember}
            ];
            const dummy=new THREE.Object3D();
            for(const spec of specs){
                const batch=new THREE.InstancedMesh(spec.geo,spec.mat,spec.count);
                batch.name='MAP4_GFX11B_'+spec.name;
                batch.userData.visualOnly=true;
                batch.userData.h4Gfx11bArenaVisualOnly=true;
                batch.frustumCulled=false;
                for(let i=0;i<spec.count;i++){
                    const sign=i%2?-1:1;
                    let progress,side,alt,width,height,depth;
                    // Previous silhouette rows reached beyond arenaEnd=14000.
                    // Every old instance now occupies the actual combat phase.
                    const pocket=i%3; // centre, west wreck, east battery
                    const pocketSide=pocket===0?
                        sign*(710+(i*53)%370):
                        pocket===1?-(1300+(i*73)%520):
                        1320+(i*71)%520;
                    if(spec.name==='FRACTURED_CARRIERS'){
                        progress=12740+(i%8)*119+Math.floor(i/8)*53;
                        side=pocketSide;
                        alt=-305+(i%4)*50;
                        width=480+(i%3)*130;height=320+(i%4)*75;
                        depth=420+(i%3)*90;
                    }else if(spec.name==='BATTERED_DEFENSE_SPIRES'){
                        progress=12690+(i%13)*83+Math.floor(i/13)*41;
                        side=pocketSide;
                        height=420+(i*67)%510;
                        alt=-430+height*.50;
                        width=180+(i%4)*26;depth=165+(i%3)*25;
                    }else if(spec.name==='SHATTERED_OUTER_WINGS'){
                        progress=12780+(i%11)*88+Math.floor(i/11)*47;
                        side=pocketSide;
                        alt=-365+(i%3)*90;
                        width=410+(i%4)*80;height=95+(i%3)*35;
                        depth=530+(i%4)*75;
                    }else{
                        progress=12850+(i%5)*140+Math.floor(i/5)*29;
                        side=pocketSide;
                        alt=190+(i%3)*110;
                        width=35;height=35;depth=35;
                    }
                    dummy.position.copy(h4WorldPosition(progress,side,alt));
                    dummy.quaternion.setFromUnitVectors(
                        H4_UP,getRaceFrameAtDistance(progress).up);
                    dummy.rotateY((i%7-3)*.13);
                    dummy.scale.set(width,height,depth);
                    dummy.updateMatrix();
                    batch.setMatrixAt(i,dummy.matrix);
                }
                // NEXT11C: per-instance weathering/tint breaks identical,
                // monochrome pylons without extra geometry or draw calls.
                for(let i=0;i<spec.count;i++){
                    const tone=spec.name==='POCKET_SIGNAL_FIRES'?
                        (i%3===0?0xffb065:i%3===1?0xe87b51:0x91cfe6):
                        spec.name==='BATTERED_DEFENSE_SPIRES'?
                        (i%4===0?0xa0afb4:i%4===1?0xa09b8d:0x8da4b1):
                        spec.name==='FRACTURED_CARRIERS'?
                        (i%3===0?0xb9a69b:i%3===1?0x6c8291:0x8d8c89):
                        (i%2?0x8d8785:0x7e929d);
                    batch.setColorAt(i,new THREE.Color(tone));
                }
                batch.instanceMatrix.setUsage(THREE.StaticDrawUsage);
                batch.instanceMatrix.needsUpdate=true;
                if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
                group.add(batch);
                h4Gfx11bArenaStats.batches++;
                h4Gfx11bArenaStats.instances+=spec.count;
            }
            zone.add(group);
            h4Next22eWarfrontDress(zone);
            h4Gfx11bArenaSkylineGroup=group;
            zone.userData.h4Gfx11bArenaBuilt=true;
        }

