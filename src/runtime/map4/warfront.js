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

        // NEXT-22F: a genuine broken ship-frame arch replaces 22E's plain pole.
        // Constructed once; one InstancedMesh reuses the result for 28 ribs.
        function h4Next22fBrokenRibGeometry(){
            const shape=new THREE.Shape();
            shape.moveTo(-.53,-.50);
            shape.lineTo(-.51,.12);
            shape.lineTo(-.39,.35);
            shape.lineTo(-.13,.48);
            shape.lineTo(.17,.42);
            shape.lineTo(.36,.17);
            shape.lineTo(.42,-.13);
            shape.lineTo(.26,-.16);
            shape.lineTo(.20,.10);
            shape.lineTo(.09,.23);
            shape.lineTo(-.12,.28);
            shape.lineTo(-.28,.19);
            shape.lineTo(-.33,-.04);
            shape.lineTo(-.34,-.50);
            shape.closePath();
            const g=new THREE.ExtrudeGeometry(shape,{
                depth:.19,steps:1,curveSegments:1,
                bevelEnabled:true,bevelSegments:1,
                bevelThickness:.016,bevelSize:.019
            });
            g.translate(0,0,-.095);
            g.computeVertexNormals();
            return g;
        }
        // NEXT-22H: original fractured deck with a true structural opening.
        // Cut-through geometry replaces the solid rectangular/wedge impression.
        function h4Next22hFracturedDeckGeometry(){
            const outline=new THREE.Shape();
            outline.moveTo(-.55,-.44);
            outline.lineTo(-.33,-.51);
            outline.lineTo(-.12,-.43);
            outline.lineTo(.14,-.49);
            outline.lineTo(.49,-.31);
            outline.lineTo(.43,-.13);
            outline.lineTo(.56,.10);
            outline.lineTo(.28,.32);
            outline.lineTo(.08,.47);
            outline.lineTo(-.19,.40);
            outline.lineTo(-.48,.52);
            outline.lineTo(-.42,.15);
            outline.closePath();
            // A real opening, not painted-on black. Its jagged edge is visible.
            const gap=new THREE.Path();
            gap.moveTo(-.17,-.14);
            gap.lineTo(.07,-.28);
            gap.lineTo(.27,-.09);
            gap.lineTo(.18,.15);
            gap.lineTo(-.10,.21);
            gap.closePath();
            outline.holes.push(gap);
            const g=new THREE.ExtrudeGeometry(outline,{
                depth:.105,steps:1,curveSegments:1,
                bevelEnabled:true,bevelThickness:.009,
                bevelSize:.012,bevelSegments:1
            });
            g.translate(0,0,-.0525);
            // The opening lies on the deck's horizontal XZ plane.
            g.rotateX(Math.PI*.5);
            g.computeVertexNormals();
            return g;
        }
        // NEXT-22I: follow the ACTUAL cut-out contour with a thin rim.
        // Unlike the old solid box, this mesh has no face across the hole.
        function h4Next22iDeckOpeningRimGeometry(){
            const outline=[
                [-.17,-.14],[.07,-.28],[.27,-.09],
                [.18,.15],[-.10,.21]
            ];
            const pts=outline.map(([x,z])=>new THREE.Vector3(x,0,z));
            pts.push(pts[0].clone());
            const curve=new THREE.CatmullRomCurve3(pts,true,'centripetal');
            const g=new THREE.TubeGeometry(curve,40,.009,5,true);
            g.computeVertexNormals();
            return g;
        }
        const H4_NEXT22F_SCULPT=Object.freeze({
            shipRib:h4Next22fBrokenRibGeometry(),
            fracturedDeck:h4Next22hFracturedDeckGeometry(),
            weatheredTrim:h4Next22iDeckOpeningRimGeometry(),
            warningHalo:new THREE.TorusGeometry(.50,.045,6,28)
        });
        // Dedicated arena steel: not shared with either map's other objects.
        // Soft angular normals and darker cavities retain 3D rib readability.
        const H4_NEXT22G_RIB_MATERIAL=new THREE.MeshStandardMaterial({
            name:'MAP4_NEXT22G_WARFRONT_RIB_STEEL',
            map:h4SurfaceMaps.steel,
            normalMap:h4MicroMaps.metal.normal,
            normalScale:new THREE.Vector2(.13,.13),
            roughnessMap:h4MicroMaps.metal.roughness,
            color:0xb2b7b6,metalness:.38,roughness:.74,
            flatShading:true
        });
        const H4_NEXT22H_DECK_MATERIAL=new THREE.MeshStandardMaterial({
            name:'MAP4_NEXT22H_FRACTURED_SERVICE_METAL',
            map:h4SurfaceMaps.darkSteel,
            normalMap:h4MicroMaps.metal.normal,
            normalScale:new THREE.Vector2(.12,.12),
            roughnessMap:h4MicroMaps.metal.roughness,
            color:0xa3afb1,metalness:.37,roughness:.79,
            side:THREE.DoubleSide,flatShading:true
        });
        const H4_NEXT22F_MAT=Object.freeze({
            deckEdge:new THREE.MeshBasicMaterial({
                color:0x899da7,transparent:true,opacity:.26,
                depthWrite:false,side:THREE.DoubleSide}),
            warningHalo:new THREE.MeshBasicMaterial({
                color:0xf0a37f,transparent:true,opacity:.47,
                blending:THREE.AdditiveBlending,depthWrite:false,
                side:THREE.DoubleSide})
        });
        // NEXT-22E: visually distinct battlefield silhouettes in pooled batches.
        // No collision boxes, enemies, route changes or per-frame allocations.
        const h4Next22eStats={batches:0,instances:0,collidersAdded:0,
            byType:{ribs:0,brokenDecks:0,warningLamps:0,deckEdges:0,beaconHalos:0}};
        function h4Next22eWarfrontDress(zone){
            if(zone.userData.h4Next22eDressed)return;
            const root=new THREE.Group();
            root.name='MAP4_NEXT22E_WARFRONT_COMPOSITION';
            root.userData.visualOnly=true;
            root.userData.noCollider=true;
            const specs=[
                {name:'CARRIER_SPINE_RIBS',geometry:H4_NEXT22F_SCULPT.shipRib,
                    material:H4_NEXT22G_RIB_MATERIAL,count:28,type:'ribs'},
                {name:'SHATTERED_SERVICE_DECKS',geometry:H4_NEXT22F_SCULPT.fracturedDeck,
                    material:H4_NEXT22H_DECK_MATERIAL,count:24,type:'brokenDecks'},
                {name:'DISTANT_WARNING_BEACONS',geometry:H4_GFX04_GEO.beacon,
                    material:H4_GFX04_MAT.ember,count:18,type:'warningLamps'},
                {name:'SHATTERED_DECK_EDGES',geometry:H4_NEXT22F_SCULPT.weatheredTrim,
                    material:H4_NEXT22F_MAT.deckEdge,count:24,type:'deckEdges'},
                {name:'DISTANT_BEACON_HALOS',geometry:H4_NEXT22F_SCULPT.warningHalo,
                    material:H4_NEXT22F_MAT.warningHalo,count:18,type:'beaconHalos'}
            ];
            const dummy=new THREE.Object3D();
            for(let family=0;family<specs.length;family++){
                const spec=specs[family];
                const mesh=new THREE.InstancedMesh(
                    spec.geometry,spec.material,spec.count);
                mesh.name='MAP4_NEXT22E_'+spec.name;
                mesh.userData.visualOnly=true;
                mesh.userData.noCollider=true;
                mesh.frustumCulled=false;
                for(let i=0;i<spec.count;i++){
                    const sector=i%3;
                    const sign=i%2===0?-1:1;
                    // Curated pocket composition, not evenly repeated clutter:
                    // sparse central markers, dense west carrier wreckage,
                    // ordered but damaged east defensive infrastructure.
                    const pocketOffset=[-120,-50,85][sector];
                    const progress=MAP4_PHASES.introEnd+
                        [360,575,810][sector]+Math.floor(i/3)*35+
                        (i%4-1.5)*pocketOffset*.22;
                    const side=sector===0?
                        sign*(850+(i%4)*105):
                        sector===1?
                        -(1210+(i%5)*117):
                        1250+(i%5)*135;
                    const altitude=(family===2||family===4)?120+(i%4)*80:
                        (family===1||family===3)?-405+(i%3)*35:
                        -240+(i%4)*34;
                    dummy.position.copy(h4WorldPosition(progress,side,altitude));
                    dummy.quaternion.setFromUnitVectors(H4_UP,
                        getRaceFrameAtDistance(progress).up);
                    dummy.rotateZ((i%5-2)*.10+(sector===1?-.09:sector===2?.08:0));
                    dummy.rotateY((i%7-3)*.09+(sector===1?-.13:sector===2?.10:0));
                    // Rim belongs to the same cut-out as its deck. Translate
                    // along the route's up direction, not global world Y.
                    if(family===3)dummy.position.addScaledVector(
                        getRaceFrameAtDistance(progress).up,14+(i%3)*5);
                    // Vertical plane is the orientation of the shared torus geometry.
                    if(family===4)dummy.rotateY((i%3-1)*.15);
                    if(family===0)dummy.scale.set(
                        180+(i%4)*38,225+(i%5)*38,62+(i%3)*16);
                    else if(family===1)dummy.scale.set(
                        240+(i%4)*46,28+(i%3)*10,270+(i%5)*45);
                    else if(family===2)dummy.scale.set(
                        24+(i%3)*8,24+(i%3)*8,24+(i%3)*8);
                    else if(family===3)dummy.scale.set(
                        240+(i%4)*46,6,270+(i%5)*45);
                    else dummy.scale.set(
                        43+(i%3)*5,43+(i%3)*5,8);
                    dummy.updateMatrix();
                    mesh.setMatrixAt(i,dummy.matrix);
                    const tint=family===0?
                        [0x9ba6ab,0xb5a08f,0x85969c][i%3]:
                        (family===1||family===3)?
                        [0x909795,0x7695a1,0xa28875][i%3]:
                        [0xffbd87,0xf69579,0x93cad9][i%3];
                    mesh.setColorAt(i,new THREE.Color(tint));
                }
                mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
                mesh.instanceMatrix.needsUpdate=true;
                if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
                root.add(mesh);
                h4Next22eStats.batches++;
                h4Next22eStats.instances+=spec.count;
                h4Next22eStats.byType[spec.type]+=spec.count;
            }
            zone.add(root);
            h4Next22kArenaWreckGroup=root;
            zone.userData.h4Next22eDressed=true;
        }

        // H4-CITY02: replace the old floating wreck wall with an accessible
        // urban district. All building positions use the SAME route frame as
        // ships, so the main avenue is physically navigable on entry.
        const h4CityArenaColliders=[];
        const h4CityArenaBuildings=[];
        let h4City02DistrictGroup=null;
        const H4_CITY02_BOX=new THREE.BoxGeometry(1,1,1);
        const H4_CITY02_MATERIALS=[
            0x283e53,0x3c5261,0x223c4f,0x424c5a,0x26384c,0x3b4855
        ].map(color=>new THREE.MeshStandardMaterial({
            color,metalness:.24,roughness:.82,flatShading:true}));
        const H4_CITY02_ROOF=new THREE.MeshStandardMaterial({
            color:0x263b4e,metalness:.53,roughness:.57});
        const H4_CITY02_ROAD=new THREE.MeshStandardMaterial({
            color:0x26313d,metalness:.08,roughness:.94});
        const H4_CITY02_WINDOW=new THREE.MeshBasicMaterial({
            color:0x79d2e6,transparent:true,opacity:.74,
            depthWrite:false,side:THREE.DoubleSide});
        const H4_CITY02_STREETLIGHT=new THREE.MeshBasicMaterial({
            color:0x66daf4});
        function h4BuildArenaCity(zone){
            if(h4CityArenaBuildings.length)return;
            const district=new THREE.Group();
            district.name='MAP4_CITY02_REAL_URBAN_DISTRICT';
            district.userData.h4CityDistrict=true;
            district.userData.realCollision=true;
            zone.add(district);
            h4City02DistrictGroup=district;
            // CITY05: restrained cyan guidance lights and paired roadside pylons.
            // Their geometry is visual only, leaving the main flight corridor open.
            const curbGuides=[],streetPylons=[],streetLanterns=[];
            // Segmented road follows the curved planetary route; unlike one
            // giant plane it cannot turn into a vertical wall at a bend.
            for(let row=0;row<10;row++){
                const progress=MAP4_PHASES.introEnd+55+row*148;
                const avenue=h4PlaceStructure(district,progress,0,-436,
                    H4_CITY02_BOX,H4_CITY02_ROAD,[1060,7,155]);
                avenue.name='H4_CITY02_DRIVABLE_MAIN_AVENUE_'+row;
                avenue.userData.visualOnly=true;
                for(const sign of [-1,1]){
                    // Guidance strips sit just inside the road's outer edge.
                    curbGuides.push({progress,side:sign*496,y:-428,
                        sx:7,sy:3,sz:125});
                    // Slim pylons give stable distance cues at street junctions.
                    streetPylons.push({progress,side:sign*557,y:-404,
                        sx:6,sy:70,sz:6});
                    streetLanterns.push({progress,side:sign*557,y:-362,
                        sx:19,sy:7,sz:19});
                }
                if(row===2||row===5||row===8){
                    const cross=h4PlaceStructure(district,progress,0,-433,
                        H4_CITY02_BOX,H4_CITY02_ROAD,[2740,5,80]);
                    cross.name='H4_CITY02_CROSS_STREET_'+row;
                    cross.userData.visualOnly=true;
                }
            }
            // The 600m+ central corridor is open. Towers are close enough to
            // frame the player, with transversal gaps for genuine dogfighting.
            const columns=[-1390,-1010,-650,650,1010,1390];
            const windows=[];
            // CITY03: decorative details are instanced, not physical obstacles.
            const roofMachines=[],facadeRibs=[],setbackTiers=[],antennaMasts=[],streetTrims=[];
            for(let row=0;row<9;row++)for(let col=0;col<columns.length;col++){
                // Open real side streets: no tower blocks across the two
                // inner corners of the three east/west intersections.
                if((row===2||row===5||row===8)&&(col===2||col===3))continue;
                const index=row*columns.length+col;
                const progress=MAP4_PHASES.introEnd+135+row*165+(col%2)*12;
                const side=columns[col]+(row%2?23:-23);
                const width=120+(index*17)%64;
                const depth=108+(index*21)%53;
                const height=280+(row*59+col*69)%480;
                const altitude=-440+height*.5;
                const base=h4PlaceStructure(district,progress,side,altitude,
                    H4_CITY02_BOX,H4_CITY02_MATERIALS[index%H4_CITY02_MATERIALS.length],
                    [width,height,depth]);
                base.name='H4_CITY02_PHYSICAL_BUILDING_'+index;
                const collider={progress,side,altitude,
                    halfSide:width*.5,halfUp:height*.5,halfDepth:depth*.5};
                base.userData.h4Collider=collider;
                base.userData.h4CityPhysical=true;
                h4CityArenaColliders.push(collider);
                h4CityArenaBuildings.push(base);
                const crown=h4PlaceStructure(district,progress,side,
                    -440+height+13,H4_CITY02_BOX,H4_CITY02_ROOF,
                    [width*.78,23,depth*.83]);
                crown.name='H4_CITY02_TOWER_CROWN_'+index;
                crown.userData.visualOnly=true;
                // Vertical facade ribs and variable rooftop silhouettes.
                const faceSide=side>0?side-width*.5-3:side+width*.5+3;
                for(const offset of [-.29,.29]){
                    facadeRibs.push({progress:progress+depth*offset,
                        side:faceSide,y:-440+height*.46,
                        sx:5,sy:height*.76,sz:5});
                }
                // Three distinct silhouettes: stepped tower, antenna tower,
                // and streamlined slab. Decorative crowns do not affect hitboxes.
                if(index%3===0){
                    setbackTiers.push({progress,side,y:-440+height+42,
                        sx:width*.59,sy:45,sz:depth*.62});
                    setbackTiers.push({progress,side,y:-440+height+75,
                        sx:width*.34,sy:24,sz:depth*.4});
                }else if(index%3===1){
                    antennaMasts.push({progress,side,y:-440+height+69,
                        sx:5,sy:99,sz:5});
                    antennaMasts.push({progress,side,y:-440+height+120,
                        sx:24,sy:4,sz:24});
                }
                // Slim contrasting horizontal strips improve depth cues as
                // the ship travels through street-level buildings.
                for(const fraction of [.19,.57,.84]){
                    streetTrims.push({progress,side:faceSide,
                        y:-440+height*fraction,sx:4,sy:5,sz:depth*.8});
                }
                roofMachines.push({progress:progress+depth*.19,
                    side:side+width*.12,y:-440+height+24,
                    sx:width*.21,sy:20+(index%4)*7,sz:depth*.28});
                if(index%7===0){
                    const light=h4PlaceStructure(district,progress,side,
                        -440+height+32,H4_CITY02_BOX,H4_CITY02_STREETLIGHT,
                        [22,5,22]);
                    light.userData.visualOnly=true;
                }
                // Emissive windows, all buildings batched into one draw call.
                // Lighted inner facades make the navigable city street legible.
                const face=side>0?side-width*.5-1.8:side+width*.5+1.8;
                for(let y=0;y<3;y++)for(let z=-1;z<=1;z++){
                    const floor=-440+height*(.25+.22*y);
                    windows.push({progress:progress+z*depth*.26,
                        face,y:floor,seed:index+y*17+z});
                }
            }
            function h4City02DetailBatch(name,material,items){
                const mesh=new THREE.InstancedMesh(H4_CITY02_BOX,material,items.length);
                const dummy=new THREE.Object3D();
                items.forEach((item,i)=>{
                    const frame=getRaceFrameAtDistance(item.progress);
                    dummy.position.copy(h4WorldPosition(item.progress,item.side,item.y));
                    dummy.quaternion.setFromUnitVectors(H4_UP,frame.up);
                    dummy.scale.set(item.sx,item.sy,item.sz);
                    dummy.updateMatrix();
                    mesh.setMatrixAt(i,dummy.matrix);
                });
                mesh.instanceMatrix.needsUpdate=true;
                mesh.frustumCulled=false;
                mesh.name=name;
                mesh.userData.visualOnly=true;
                district.add(mesh);
            }
            h4City02DetailBatch('H4_CITY03_BATCHED_ROOFTOP_MACHINERY',
                H4_CITY02_ROOF,roofMachines);
            h4City02DetailBatch('H4_CITY03_BATCHED_FACADE_RIBS',
                H4_CITY02_ROOF,facadeRibs);
            h4City02DetailBatch('H4_CITY05_ROADSIDE_PYLONS',
                H4_CITY02_ROOF,streetPylons);
            h4City02DetailBatch('H4_CITY05_LIT_PYLON_HEADS',
                H4_CITY02_STREETLIGHT,streetLanterns);
            h4City02DetailBatch('H4_CITY05_AVENUE_EDGE_GUIDES',
                H4_CITY02_STREETLIGHT,curbGuides);
            h4City02DetailBatch('H4_CITY04_STEPPED_TOWER_TOPS',
                H4_CITY02_MATERIALS[1],setbackTiers);
            h4City02DetailBatch('H4_CITY04_ANTENNA_TOWER_MASTS',
                H4_CITY02_ROOF,antennaMasts);
            h4City02DetailBatch('H4_CITY04_HORIZONTAL_FACADE_TRIMS',
                H4_CITY02_MATERIALS[3],streetTrims);
            const batch=new THREE.InstancedMesh(H4_CITY02_BOX,
                H4_CITY02_WINDOW,windows.length);
            const dummy=new THREE.Object3D();
            windows.forEach((w,i)=>{
                const frame=getRaceFrameAtDistance(w.progress);
                dummy.position.copy(h4WorldPosition(w.progress,w.face,w.y));
                dummy.quaternion.setFromUnitVectors(H4_UP,frame.up);
                dummy.scale.set(3.5,15+(w.seed%3)*5,19);
                dummy.updateMatrix();
                batch.setMatrixAt(i,dummy.matrix);
            });
            batch.instanceMatrix.needsUpdate=true;
            batch.frustumCulled=false;
            batch.name='H4_CITY02_INSTANCED_STREET_WINDOWS';
            batch.userData.visualOnly=true;
            district.add(batch);
        }
        function h4CitySegmentBlocked(from,to){
            if(!map4CityArenaActive()||!h4CityArenaColliders.length)return false;
            // Local route/right/up projection is a consistent approximation for
            // the short 1.5 km urban section; projectile collision remains swept.
            const frame=getRaceFrameAtDistance(MAP4_CITY_ARENA.centerProgress);
            const project=w=>{
                const delta=w.clone().sub(frame.center);
                return {routeProgress:MAP4_CITY_ARENA.centerProgress+delta.dot(frame.tangent),
                    laneX:delta.dot(frame.right),laneY:delta.dot(frame.up)};
            };
            const a=project(from),b=project(to);
            return h4CityArenaColliders.some(c=>h4SegmentBoxHit(a,b,c,0));
        }
        function h4BuildArenaWarfront(zone){
            if(h4ArenaWarfrontGroups.length)return;
            // Each pocket has its own readable silhouettes, ground-level cover
            // and colored navigation. W04 set pieces are visual, not hitboxes.
            for(let index=0;index<H4_ARENA_POCKETS.length;index++){
                const pocket=H4_ARENA_POCKETS[index];
                const group=new THREE.Group();
                group.name='W04_'+pocket.id+'_WARFRONT';
                group.userData.pocketId=pocket.id;
                zone.add(group);
                const add=(d,side,altitude,geometry,material,scale)=>{
                    const obj=h4PlaceStructure(group,MAP4_PHASES.introEnd+d,
                        pocket.side+side,altitude,geometry,material,scale);
                    obj.userData.w04VisualOnly=true;
                    h4ArenaWarfrontStats.geometryCount++;
                    h4ArenaWarfrontStats.byPocket[index]++;
                    return obj;
                };
                const signal=index===0?H4_DETAIL_MAT.cyan:
                    index===1?H4_DETAIL_MAT.warning:H4_DETAIL_MAT.hazard;
                // A three-dimensional guidance silhouette above each pocket.
                const ring=add(280,0,pocket.altitude+50,H4_DETAIL_GEO.ring,
                    signal,[118,118,118]);
                ring.rotateX(Math.PI*0.5);
                const beacon=add(340,0,pocket.altitude+80,H4_DETAIL_GEO.hull,
                    signal,[27,27,27]);
                beacon.userData.w04Signal=true;
                if(index===0){
                    // Open central airspace remains unobstructed.
                    for(let k=0;k<6;k++){
                        const side=(k%2?-1:1)*(540+(k%3)*145);
                        const h=70+(k*29)%95;
                        add(260+k*155,side,-440+h/2,H4_MESHES.structure,
                            k%2?H4_MATERIALS.sand:H4_DETAIL_MAT.oxidized,
                            [115,h,115]);
                        if(k%2===0)
                            add(260+k*155,side,-355+h,H4_DETAIL_GEO.mast,
                                signal,[17,55,17]);
                    }
                }else if(index===1){
                    // Wreck zone: broken carrier fuselage, fractured wings and
                    // engine pods; flies above cover toward normal fighters.
                    add(720,0,-240,H4_MESHES.structure,H4_DETAIL_MAT.armor,
                        [420,155,245]);
                    for(let k=0;k<8;k++){
                        const side=(k%2?-1:1)*(150+(k%4)*95);
                        const length=115+(k*21)%120;
                        add(280+k*105,side,-405+length*0.35,
                            k%3?H4_DETAIL_GEO.wedge:H4_DETAIL_GEO.hull,
                            k%2?H4_DETAIL_MAT.oxidized:H4_MATERIALS.wreck,
                            [78+(k%3)*30,length,68+(k%2)*45]);
                    }
                    for(const side of [-1,1]){
                        add(680,side*340,-290,H4_MESHES.tower,
                            H4_DETAIL_MAT.armor,[115,215,115]);
                        add(680,side*340,-145,H4_DETAIL_GEO.ring,
                            signal,[57,57,57]);
                    }
                }else{
                    // Defense line: armored positions and two elite signal towers.
                    add(750,0,-390,H4_MESHES.structure,H4_MATERIALS.wall,
                        [620,100,135]);
                    for(const side of [-1,1]){
                        add(470,side*300,-250,H4_MESHES.structure,
                            H4_DETAIL_MAT.armor,[155,380,175]);
                        add(470,side*300,10,H4_MESHES.tower,
                            H4_MATERIALS.steel,[64,180,64]);
                        add(470,side*300,130,H4_DETAIL_GEO.sphere,
                            signal,[52,52,52]);
                    }
                    for(let k=0;k<5;k++){
                        const side=(k-2)*172;
                        add(890,side,-310,H4_MESHES.structure,
                            H4_MATERIALS.wall,[145,225,120]);
                    }
                }
                // Replace repetitive W04 boxes with bespoke visible art,
                // keeping old meshes as hidden, deterministic fallback data.
                const oldChildren=group.children.slice();
                oldChildren.forEach(obj=>{obj.visible=false;});
                h4Gfx04Stats.hiddenOldPockets+=oldChildren.length;
                h4BuildGfx04Pocket(group,pocket,index);
                h4ArenaWarfrontGroups.push(group);
                h4ArenaWarfrontStats.groups++;
            }
            h4Gfx11bBuildArenaSkyline(zone);
        }

        // GFX-04D: four authored wreck/fortification smoke columns as ONE
        // shared Points draw call and one bounded, pooled hunter-hit spark mesh.
        // No smoke/spark sprites, textures or buffers allocated per render frame.
        const H4_GFX04D_PLUMES=Object.freeze([
            {progress:13140,side:-1580,alt:-195,seed:1},
            {progress:13350,side:-980,alt:-240,seed:2},
            {progress:13070,side:1700,alt:-140,seed:3},
            {progress:13290,side:790,alt:-310,seed:4}
        ]);
        // GFX04E visual-only diagnostic budget, reused across restarts.
        const h4Gfx04EStats={shaderSmokeFields:0,smokeUniforms:0,
            scorchDecals:0,warmLights:0,coreGlows:0,lightUpdates:0,
            smokeShadeUpdates:0,activeLights:0,decorativeOnly:true};
        const h4Gfx04EState={lights:[],glows:[]};
        const H4_GFX04D_SPARK_CAP=96;
        const h4Gfx04DStats={plumes:0,smokePoints:0,smokeFields:0,
            sparkCapacity:H4_GFX04D_SPARK_CAP,sparkDrawCalls:0,
            sparkEvents:0,sparksEmitted:0,sparksActive:0,
            resets:0,updates:0,smokeUpdates:0,decorativeOnly:true};
        const h4Gfx04DState={smoke:null,spark:null,anchors:[],
            sparkVel:new Float32Array(H4_GFX04D_SPARK_CAP*3),
            sparkLife:new Float32Array(H4_GFX04D_SPARK_CAP),
            sparkCursor:0};
        function h4BuildGfx04DAtmosphere(zone){
            if(h4Gfx04DState.smoke)return;
            const count=H4_GFX04D_PLUMES.length*18;
            const xyz=new Float32Array(count*3);
            const sizes=new Float32Array(count);
            const fades=new Float32Array(count);
            const tints=new Float32Array(count*3);
            const positions=new THREE.BufferGeometry();
            positions.setAttribute('position',new THREE.BufferAttribute(xyz,3)
                .setUsage(THREE.DynamicDrawUsage));
            positions.setAttribute('aSize',new THREE.BufferAttribute(sizes,1)
                .setUsage(THREE.DynamicDrawUsage));
            positions.setAttribute('aFade',new THREE.BufferAttribute(fades,1)
                .setUsage(THREE.DynamicDrawUsage));
            positions.setAttribute('aTint',new THREE.BufferAttribute(tints,3));
            // Soft, layered billboard point sprites with actual per-point
            // sizes/opacity/tones. One draw call, no per-frame allocations.
            // Three r128 ShaderMaterial: no post-processing dependency.
            const smokeUniforms={
                uAtlas:{value:h4SmokeAtlas},
                uViewportHeight:{value:renderer.domElement.height||900}
            };
            const material=new THREE.ShaderMaterial({
                uniforms:smokeUniforms,transparent:true,
                depthWrite:false,depthTest:true,
                vertexShader:`
                    attribute float aSize;
                    attribute float aFade;
                    attribute vec3 aTint;
                    varying float vFade;
                    varying vec3 vTint;
                    uniform float uViewportHeight;
                    void main(){
                        vec4 mv=modelViewMatrix*vec4(position,1.0);
                        gl_Position=projectionMatrix*mv;
                        gl_PointSize=clamp(uViewportHeight*aSize/
                            max(1.0,-mv.z),2.0,128.0);
                        vFade=aFade;
                        vTint=aTint;
                    }
                `,
                fragmentShader:`
                    precision mediump float;
                    uniform sampler2D uAtlas;
                    varying float vFade;
                    varying vec3 vTint;
                    void main(){
                        vec4 cloud=texture2D(uAtlas,gl_PointCoord);
                        float radius=length(gl_PointCoord-vec2(.5));
                        float edge=1.0-smoothstep(.34,.50,radius);
                        float alpha=cloud.a*vFade*edge*.90;
                        if(alpha<.008)discard;
                        gl_FragColor=vec4(vTint*cloud.rgb*1.45,alpha);
                    }
                `
            });
            const smoke=new THREE.Points(positions,material);
            smoke.name='MAP4_GFX04D_BATTLE_SMOKE_FIELD';
            smoke.frustumCulled=false;
            smoke.userData.visualOnly=true;
            zone.add(smoke);
            h4Gfx04DState.smoke=smoke;
            H4_GFX04D_PLUMES.forEach(def=>{
                const frame=getRaceFrameAtDistance(def.progress);
                h4Gfx04DState.anchors.push({
                    world:h4WorldPosition(def.progress,def.side,def.alt),
                    up:frame.up.clone(),right:frame.right.clone(),
                    tangent:frame.tangent.clone(),seed:def.seed
                });
            });
            h4Gfx04DStats.plumes=H4_GFX04D_PLUMES.length;
            h4Gfx04DStats.smokePoints=count;
            h4Gfx04DStats.smokeFields=1;
            h4Gfx04EStats.shaderSmokeFields=1;
            h4Gfx04EStats.smokeUniforms=2;
            // GFX04E warfront contact art: three burnt pads and two tiny
            // heat sources illuminate real GLB armour without casting an
            // expensive full-scene shadow map or obstructing target visibility.
            for(const setting of [
                {progress:13150,side:-1440,width:1060,depth:1220,turn:.18},
                {progress:13345,side:-915,width:850,depth:1010,turn:-.31},
                {progress:12990,side:155,width:700,depth:960,turn:.09}
            ]){
                const burn=new THREE.Mesh(h4ShadowPlane,h4Gfx04BurnMaterial);
                burn.name='MAP4_GFX04E_BATTLE_SCORCH';
                burn.userData.visualOnly=true;
                burn.position.copy(h4WorldPosition(setting.progress,
                    setting.side,-434));
                burn.quaternion.setFromUnitVectors(H4_DECAL_UP,
                    getRaceFrameAtDistance(setting.progress).up);
                burn.scale.set(setting.width,setting.depth,1);
                burn.rotateZ(setting.turn);
                zone.add(burn);
                h4Gfx04EStats.scorchDecals++;
            }
            const fires=[
                {progress:13142,side:-1460,alt:-176,color:0xff9251,
                    strength:1.36,range:1750},
                {progress:13070,side:1690,alt:-137,color:0xff6151,
                    strength:1.12,range:1350}
            ];
            fires.forEach((def,index)=>{
                const light=new THREE.PointLight(def.color,0,def.range,2);
                light.name='MAP4_GFX04E_LOCAL_HEAT_LIGHT_'+index;
                light.position.copy(h4WorldPosition(def.progress,
                    def.side,def.alt));
                light.userData.visualOnly=true;
                zone.add(light);
                h4Gfx04EState.lights.push({light,strength:def.strength});
                const glow=new THREE.Sprite(new THREE.SpriteMaterial({
                    map:h4DustTex,color:def.color,transparent:true,
                    opacity:.26,depthWrite:false,depthTest:true,
                    blending:THREE.AdditiveBlending,fog:true
                }));
                glow.name='MAP4_GFX04E_HOT_CORE_'+index;
                glow.position.copy(light.position);
                glow.scale.set(145,145,1);
                glow.userData.visualOnly=true;
                glow.visible=false;
                zone.add(glow);
                h4Gfx04EState.glows.push(glow);
                h4Gfx04EStats.warmLights++;
                h4Gfx04EStats.coreGlows++;
            });
            const sparkGeo=new THREE.BufferGeometry();
            const sparkPositions=new Float32Array(H4_GFX04D_SPARK_CAP*3);
            const sparkColors=new Float32Array(H4_GFX04D_SPARK_CAP*3);
            for(let i=0;i<H4_GFX04D_SPARK_CAP;i++){
                sparkPositions[i*3]=sparkPositions[i*3+1]=
                    sparkPositions[i*3+2]=10000000;
                sparkColors[i*3]=1;sparkColors[i*3+1]=.72;sparkColors[i*3+2]=.32;
            }
            sparkGeo.setAttribute('position',new THREE.BufferAttribute(
                sparkPositions,3).setUsage(THREE.DynamicDrawUsage));
            sparkGeo.setAttribute('color',new THREE.BufferAttribute(
                sparkColors,3).setUsage(THREE.DynamicDrawUsage));
            const spark=new THREE.Points(sparkGeo,new THREE.PointsMaterial({
                map:h4DustTex,size:10,color:0xffffff,
                vertexColors:true,transparent:true,opacity:.90,
                blending:THREE.AdditiveBlending,depthWrite:false,
                sizeAttenuation:true,fog:true
            }));
            spark.name='MAP4_GFX04D_HIT_SPARK_POOL';
            spark.userData.visualOnly=true;
            spark.frustumCulled=false;
            spark.visible=false;
            planetaryWorldGroup.add(spark);
            h4Gfx04DState.spark=spark;
            h4Gfx04DStats.sparkDrawCalls=1;
            h4UpdateGfx04D(0,0);
        }
        function h4EmitGfx04DSparks(point,isElite){
            if(state.activeMap!==MAP_MODES.MAP4||!state.running||
                !h4Gfx04DState.spark)return;
            const geom=h4Gfx04DState.spark.geometry;
            const a=geom.attributes.position,b=geom.attributes.color;
            const total=isElite?9:6;
            const offset=h4Gfx04DStats.sparkEvents++;
            for(let n=0;n<total;n++){
                const i=h4Gfx04DState.sparkCursor;
                h4Gfx04DState.sparkCursor=(i+1)%H4_GFX04D_SPARK_CAP;
                const theta=(n*.6180339887+offset*.417)*Math.PI*2;
                const vx=Math.cos(theta)*(75+n*13),vz=Math.sin(theta)*(85+n*10);
                const vy=(n%3-1)*64+(isElite?35:10);
                const index=i*3;
                h4Gfx04DState.sparkVel[index]=vx;
                h4Gfx04DState.sparkVel[index+1]=vy;
                h4Gfx04DState.sparkVel[index+2]=vz;
                h4Gfx04DState.sparkLife[i]=.22+(n%4)*.055;
                a.setXYZ(i,point.x,point.y,point.z);
                b.setXYZ(i,isElite?1:.36,isElite?.70:.83,isElite?.24:1);
                h4Gfx04DStats.sparksEmitted++;
            }
            a.needsUpdate=true;b.needsUpdate=true;
            h4Gfx04DState.spark.visible=true;
        }
        function h4ResetGfx04D(){
            const mesh=h4Gfx04DState.spark;
            h4Gfx04DState.sparkCursor=0;
            h4Gfx04DState.sparkLife.fill(0);
            h4Gfx04DState.sparkVel.fill(0);
            if(mesh){
                const attr=mesh.geometry.attributes.position;
                for(let i=0;i<H4_GFX04D_SPARK_CAP;i++)
                    attr.setXYZ(i,10000000,10000000,10000000);
                attr.needsUpdate=true;mesh.visible=false;
            }
            h4Gfx04DStats.sparksActive=0;
            for(let i=0;i<h4Gfx04EState.lights.length;i++){
                h4Gfx04EState.lights[i].light.intensity=0;
                h4Gfx04EState.glows[i].visible=false;
            }
            h4Gfx04EStats.activeLights=0;
            h4Gfx04DStats.resets++;
        }
        function h4UpdateGfx04D(dt,time){
            if(state.activeMap!==MAP_MODES.MAP4)return;
            const smoke=h4Gfx04DState.smoke;
            if(smoke){
                const attr=smoke.geometry.attributes.position;
                const aSize=smoke.geometry.attributes.aSize;
                const aFade=smoke.geometry.attributes.aFade;
                const aTint=smoke.geometry.attributes.aTint;
                smoke.material.uniforms.uViewportHeight.value=
                    renderer.domElement.height||900;
                for(let p=0;p<h4Gfx04DState.anchors.length;p++){
                    const src=h4Gfx04DState.anchors[p];
                    for(let n=0;n<18;n++){
                        const i=p*18+n;
                        const t=((time*.115+n/18+p*.271)%1+1)%1;
                        const rise=95+t*730;
                        const swirl=Math.sin(t*8.8+p*2.19+n*.77)*(
                            20+t*125);
                        const drift=Math.cos(t*5.3+n*.31+p*.71)*(
                            15+t*85);
                        attr.setXYZ(i,
                            src.world.x+src.up.x*rise+src.right.x*swirl+
                                src.tangent.x*drift,
                            src.world.y+src.up.y*rise+src.right.y*swirl+
                                src.tangent.y*drift,
                            src.world.z+src.up.z*rise+src.right.z*swirl+
                                src.tangent.z*drift);
                        // A thicker, amber-lit source becomes a cooler,
                        // irregular, translucent crest. Layer widths differ.
                        const density=.75+.20*Math.sin(n*2.31+p*.83);
                        aSize.setX(i,(150+320*t)*density);
                        aFade.setX(i,Math.max(.08,
                            (.53*(1-t)+.12*t)*(p===0?.87:1)));
                        const soot=THREE.MathUtils.clamp(t*1.18,0,1);
                        aTint.setXYZ(i,
                            (p<2?.82:.90)*(1-soot)+.70*soot,
                            (p<2?.53:.55)*(1-soot)+.75*soot,
                            (p<2?.37:.45)*(1-soot)+.80*soot);
                    }
                }
                attr.needsUpdate=true;
                aSize.needsUpdate=true;
                aFade.needsUpdate=true;
                aTint.needsUpdate=true;
                h4Gfx04DStats.smokeUpdates++;
                h4Gfx04EStats.smokeShadeUpdates++;
            }
            const spark=h4Gfx04DState.spark;
            if(spark){
                const attr=spark.geometry.attributes.position;
                let count=0,changed=false;
                for(let i=0;i<H4_GFX04D_SPARK_CAP;i++){
                    if(h4Gfx04DState.sparkLife[i]<=0)continue;
                    changed=true;
                    h4Gfx04DState.sparkLife[i]-=dt;
                    if(h4Gfx04DState.sparkLife[i]<=0){
                        attr.setXYZ(i,10000000,10000000,10000000);
                    }else{
                        const k=i*3;
                        attr.setXYZ(i,
                            attr.getX(i)+h4Gfx04DState.sparkVel[k]*dt,
                            attr.getY(i)+h4Gfx04DState.sparkVel[k+1]*dt,
                            attr.getZ(i)+h4Gfx04DState.sparkVel[k+2]*dt);
                        count++;
                    }
                }
                if(changed)attr.needsUpdate=true;
                spark.visible=count>0;
                h4Gfx04DStats.sparksActive=count;
            }
            const active=state.map4Phase===2;
            for(let i=0;i<h4Gfx04EState.lights.length;i++){
                const source=h4Gfx04EState.lights[i];
                const pulse=.90+.10*Math.sin(time*6.5+i*2.71)+
                    .055*Math.sin(time*13.7+i*.93);
                source.light.intensity=active?Math.max(.2,
                    source.strength*pulse):0;
                const glow=h4Gfx04EState.glows[i];
                glow.visible=active;
                glow.material.opacity=active ?
                    .20+.055*Math.sin(time*7+i) : 0;
                if(active)glow.scale.setScalar(135+17*Math.sin(time*4+i));
            }
            h4Gfx04EStats.activeLights=active?
                h4Gfx04EState.lights.length:0;
            h4Gfx04EStats.lightUpdates++;
            h4Gfx04DStats.updates++;
        }

        function h4RefreshArenaHunters(){
            if(state.activeMap!==MAP_MODES.MAP4 || !state.map4ArenaStarted)return;
            // Reassign the EXISTING 8 targets; no leaks and no phantom kills.
            for(let i=0;i<hunterTargets.length;i++)spawnHunterTarget(hunterTargets[i],i);
        }
        function buildPlanetaryWorld() {
            if(planetaryWorldRegions.length) return;
            for(let zoneIndex=0;zoneIndex<PLANETARY_REGIONS.length;zoneIndex++){
                const def=PLANETARY_REGIONS[zoneIndex], zone=new THREE.Group();
                zone.userData.from=def.from;
                zone.userData.to=def.to;
                zone.userData.name=def.name;
                zone.add(h4GroundStrip(def));
                if(def.type==='canyon')h4AddCanyonEscarpments(zone,def);
                // Distinct skyline silhouettes, off the main flight axis.
                const count=def.type==='industrial'?34:28;
                for(let n=0;n<count;n++){
                    const d=def.from+300+(n+0.5)*(def.to-def.from-600)/count;
                    const sideSign=n%2?1:-1;
                    const spread=def.type==='battlefield'?770:650;
                    const side=sideSign*(spread+(n*103)%560);
                    if(def.type==='canyon'){
                        const height=230+(n*73)%510;
                        h4PlaceStructure(zone,d,side,-440+height*0.5,
                            h4Gfx02RockVariants[(n*3)%8],
                            h4Gfx02RockMaterial,
                            [135+(n%4)*26,height,125+(n%3)*32]);
                        h4CanyonSurfaceStats.replacedSilhouettes++;
                    }else if(def.type==='battlefield'){
                        // GFX04: replace the old corridor of 28 uniform
                        // rectangular towers with sparse, low wreck contours.
                        // The three distinct hero pockets now define the stage.
                        if(n%3===0){
                            const h=35+(n*23)%100;
                            const wreck=h4PlaceStructure(zone,d,side,-438+h*.45,
                                n%2?H4_GFX04_GEO.brokenPlate:H4_GFX04_GEO.fracturedCarrier,
                                n%2?H4_GFX04_MAT.soot:H4_GFX04_MAT.armor,
                                [190+(n%4)*48,h,215+(n%3)*46]);
                            wreck.userData.w04VisualOnly=true;
                            wreck.name='MAP4_GFX04_MIDFIELD_RUIN';
                        }
                    }else if(def.type==='industrial'){
                        const height=370+(n*53)%690;
                        h4PlaceStructure(zone,d,side,-440+height/2,
                            n%3===0?H4_MESHES.tower:H4_MESHES.structure,
                            H4_MATERIALS.steel,[85+(n%5)*15,height,90+(n%4)*20]);
                        if(n%5===0)h4PlaceStructure(zone,d,side+sideSign*170,-55,
                            H4_MESHES.structure,H4_MATERIALS.core,[28,18,30]);
                    }else{
                        const height=210+(n*39)%350;
                        h4PlaceStructure(zone,d,side,-440+height/2,H4_MESHES.structure,
                            H4_MATERIALS.wall,[135,height,170]);
                        if(n%5===0)h4PlaceStructure(zone,d,side+sideSign*155,-260,
                            H4_MESHES.tower,H4_MATERIALS.core,[30,160,30]);
                    }
                }
                // Large navigational altitude beacons, not collision hoops.
                for(let k=1;k<=3;k++){
                    if(zoneIndex===1&&k!==2)continue; // center navigation only
                    const d=def.from+(def.to-def.from)*k/4;
                    const beacon=h4PlaceStructure(zone,d,(k%2?1:-1)*315,90,
                        H4_MESHES.beacon,H4_MATERIALS.marker,[70,70,70]);
                    beacon.rotateX(Math.PI*0.5);
                }
                h4PopulateRegion(zone,zoneIndex);
                h4PopulateWideScenery(zone,zoneIndex,def);
                if(zoneIndex===3)h4Gfx07DressFinalSector(zone);
                h4AddCloudLayer(zone,zoneIndex,def);
                h4AddAtmosphericField(zone,zoneIndex,def);
                if(zoneIndex===0)h4PopulateCanyonRoutes(zone);
                if(zoneIndex===1){
                    h4BuildArenaCity(zone);
                    h4BuildArenaWarfront(zone);
                    h4BuildGfx04DAtmosphere(zone);
                    // Old W01 and VQ02 crash/defense/wreck silhouettes overlap
                    // new GFX04 set pieces. Keep the HUD landmark identities.
                    for(const lm of h4WorldLandmarks.filter(l=>l.zone===1)){
                        for(const child of lm.group.children){
                            if(child.userData.landmark || child.name==='MAP4_VQ04_CONTACT_SHADOW')continue;
                            if(child.name.startsWith('MAP4_LEGACY_W01_') ||
                                child.userData.signature){
                                child.visible=false;
                                h4Gfx04Stats.hiddenOldLandmarks++;
                            }
                        }
                    }
                }
                if(zoneIndex===2){
                    h4BuildIndustrialGauntlet(zone);
                    h4Gfx06mApplyIndustrialMaterials(zone);
                    h4Vis02DressIndustry(zone);
                    h4Gfx11bFinalizeCameraMask();
                    h4Gfx06dInitializeLod(zone);
                    h4Gfx06dcAddStationDecals();
                    h4Gfx11cBuildIndustryIdentities(zone);
                    h4Gfx11c2CurateIndustry();
                    h4Gfx11c3BuildComposition(zone);
                    h4Gfx11c4BuildHeroArchitecture(zone);
                    h4Gfx11c5BuildLook(zone);
                    h4Gfx11c6BuildSkyline(zone);
                    h4Gfx11c7BuildCuration(zone);
                    h4Gfx11c8BuildFacades(zone);
                    h4Gfx11c9BuildFunctionalIndustry(zone);
                    h4Gfx11c10BuildDistricts(zone);
                    h4Gfx11c11BuildRelief(zone);
                    h4Gfx11c12BuildDepth(zone);
                    h4Gfx11c17BuildDensity(zone);
                    // GFX04: visually gate next-stage factories, not the
                    // continuous terrain. Otherwise the arena revealed a
                    // literal hole in the planet behind the three warfronts.
                    const models=new THREE.Group();
                    models.name='MAP4_GFX04_INDUSTRIAL_STRUCTURE_VISUALS';
                    const factoryChildren=zone.children.slice(1);
                    for(const child of factoryChildren)models.add(child);
                    zone.add(models);
                    zone.userData.gfx04IndustrialVisuals=models;
                }
                planetaryWorldGroup.add(zone);
                planetaryWorldRegions.push(zone);
            }
        }

