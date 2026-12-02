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
