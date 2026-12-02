        // GFX04: Three purpose-built warfront silhouettes, each built once.
        // Original W04 decorative meshes stay as hidden fallback groups. None
        // of these parts registers collision volumes, damage or a new hunter.
        const h4Gfx04Stats={sites:0,parts:0,partsByPocket:{CENTER:0,WRECK:0,DEFENSE:0},
            hiddenOldPockets:0,hiddenOldLandmarks:0,
            customHullFaces:0,materials:9};
        function h4Gfx04CarrierGeometry(){
            // Custom fractured spacecraft footprint; not a scaled primitive.
            const shape=new THREE.Shape();
            shape.moveTo(-.54,-.20);shape.lineTo(-.39,.16);
            shape.lineTo(-.21,.43);shape.lineTo(-.10,.31);
            shape.lineTo(.10,.34);shape.lineTo(.34,.22);
            shape.lineTo(.47,.31);shape.lineTo(.55,-.17);
            shape.lineTo(.35,-.39);shape.lineTo(.14,-.28);
            shape.lineTo(-.06,-.43);shape.lineTo(-.30,-.27);
            shape.closePath();
            const geometry=new THREE.ExtrudeGeometry(shape,{
                steps:1,depth:.22,bevelEnabled:true,
                bevelThickness:.018,bevelSize:.026,bevelSegments:2,curveSegments:1
            });
            geometry.translate(0,0,-.11);
            geometry.computeVertexNormals();
            return geometry;
        }
        function h4Gfx04JaggedPlateGeometry(){
            const shape=new THREE.Shape();
            shape.moveTo(-.50,-.20);shape.lineTo(-.46,.19);
            shape.lineTo(-.21,.42);shape.lineTo(.11,.34);
            shape.lineTo(.28,.12);shape.lineTo(.5,-.16);
            shape.lineTo(.21,-.32);shape.lineTo(-.10,-.27);
            shape.closePath();
            const geo=new THREE.ExtrudeGeometry(shape,{
                depth:.10,steps:1,bevelEnabled:true,
                bevelThickness:.013,bevelSize:.013,bevelSegments:1
            });
            geo.translate(0,0,-.05);geo.computeVertexNormals();
            return geo;
        }
        const H4_GFX04_GEO=Object.freeze({
            fracturedCarrier:h4Gfx04CarrierGeometry(),
            brokenPlate:h4Gfx04JaggedPlateGeometry(),
            deck:new THREE.BoxGeometry(1,1,1),
            support:new THREE.CylinderGeometry(.08,.11,1,6,1),
            cannon:new THREE.CylinderGeometry(.2,.31,1,10,2),
            engine:new THREE.TorusGeometry(.50,.10,9,24),
            charredCore:new THREE.IcosahedronGeometry(.50,1),
            radar:new THREE.SphereGeometry(.5,20,12,0,Math.PI*2,0,Math.PI*.43),
            beacon:new THREE.SphereGeometry(.5,10,8)
        });
        const H4_GFX04_MAT=Object.freeze({
            armor:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.darkSteel,normalMap:h4MicroMaps.metal.normal,
                roughnessMap:h4MicroMaps.metal.roughness,color:0x788895,
                roughness:.72,metalness:.48,flatShading:true}),
            exposed:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.steel,normalMap:h4MicroMaps.metal.normal,
                color:0xa7a69c,roughness:.66,metalness:.60}),
            soot:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.armor,color:0x363941,roughness:.95,
                metalness:.14,flatShading:true}),
            rock:new THREE.MeshStandardMaterial({
                map:h4NaturalRockMap,normalMap:h4MicroMaps.rock.normal,
                color:0x938173,roughness:1,flatShading:true}),
            copper:new THREE.MeshStandardMaterial({
                color:0xb28b6c,metalness:.71,roughness:.48}),
            defense:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.armor,normalMap:h4MicroMaps.metal.normal,
                color:0x8397a6,roughness:.50,metalness:.58}),
            ember:new THREE.MeshBasicMaterial({color:0xe88551}),
            red:new THREE.MeshBasicMaterial({color:0xf0524d}),
            blue:new THREE.MeshBasicMaterial({color:0x91cfe6})
        });

