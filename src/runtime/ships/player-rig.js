        const playerRig = new THREE.Group();
        scene.add(playerRig);

        // 1. Şahıs Köşe Lazer Taretleri (Görseldeki Sol/Sağ Alt Silahlar)
        const turretGroup = new THREE.Group();
        const gunMetalMat = new THREE.MeshStandardMaterial({ color: 0x3a465e, metalness: 0.8, roughness: 0.3, flatShading: true });
        const gunGlowMat = new THREE.MeshBasicMaterial({ color: 0x00f3ff });

        function createCornerTurret(isLeft) {
            const t = new THREE.Group();
            const housing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 6.5), gunMetalMat);
            const barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 6.5, 8), gunMetalMat);
            barrel1.rotation.x = Math.PI / 2;
            barrel1.position.set(isLeft ? 0.5 : -0.5, 0.3, -3.5);
            const barrel2 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 6.5, 8), gunMetalMat);
            barrel2.rotation.x = Math.PI / 2;
            barrel2.position.set(isLeft ? -0.5 : 0.5, -0.2, -3.5);

            const tip = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 2.2), gunGlowMat);
            tip.position.set(0, 0.65, -2.5);
            t.add(housing, barrel1, barrel2, tip);
            t.position.set(isLeft ? -5.8 : 5.8, -3.9, -6.2);
            return t;
        }
        const leftTurret = createCornerTurret(true);
        const rightTurret = createCornerTurret(false);
        turretGroup.add(leftTurret, rightTurret);
        playerRig.add(turretGroup);

        // 3. Şahıs FX-01 GeoSword Uzay Gemisi
        const geoSwordMesh = new THREE.Group();
        const shipHullMat = new THREE.MeshStandardMaterial({ color: 0xe6f0ff, metalness: 0.6, roughness: 0.3, flatShading: true });
        const shipAccentMat = new THREE.MeshStandardMaterial({ color: 0x0066ff, metalness: 0.5, roughness: 0.4, flatShading: true });
        const cockpitMat = new THREE.MeshBasicMaterial({ color: 0x00ffcc });

        const noseCone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9, 4), shipHullMat);
        noseCone.rotation.x = -Math.PI / 2;
        noseCone.rotation.y = Math.PI / 4;
        const cockpit = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 0), cockpitMat);
        cockpit.scale.set(0.8, 0.55, 2.1);
        cockpit.position.set(0, 0.65, 1.2);

        const mainWings = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.3, 4.2), shipAccentMat);
        mainWings.position.set(0, 0, 2.6);

        const wingTipL = new THREE.Mesh(new THREE.ConeGeometry(0.6, 5, 3), shipHullMat);
        wingTipL.rotation.x = -Math.PI / 2;
        wingTipL.position.set(-6.2, 0, 2.0);
        const wingTipR = wingTipL.clone();
        wingTipR.position.x = 6.2;

        const thrusterGlow = new THREE.Mesh(
            new THREE.SphereGeometry(1.15, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0x00ffff })
        );
        thrusterGlow.position.set(0, 0, 4.8);

        geoSwordMesh.add(noseCone, cockpit, mainWings, wingTipL, wingTipR, thrusterGlow);
        geoSwordMesh.position.set(0, -1.8, -9.2);
        geoSwordMesh.visible = false;
        playerRig.add(geoSwordMesh);


        // VQ03: a true swept-forward ship hull + fins. No change to
        // hit radius, pilot AI, coordinates or normal Map1 craft.
        const h4CraftArtStats={sweptWings:0,ventralFins:0};
        function h4SweptWingGeometry(span,depth){
            const outline=new THREE.Shape();
            outline.moveTo(0,-depth*.45);
            outline.lineTo(span*.22,-depth*.67);
            outline.lineTo(span*.82,-depth*.22);
            outline.lineTo(span,depth*.10);
            outline.lineTo(span*.73,depth*.47);
            outline.lineTo(span*.34,depth*.20);
            outline.lineTo(0,depth*.42);
            outline.closePath();
            const geo=new THREE.ExtrudeGeometry(outline,{
                depth:.18,steps:1,bevelEnabled:true,
                bevelSize:.065,bevelThickness:.08,bevelSegments:1
            });
            geo.translate(0,0,-.09);
            geo.rotateX(Math.PI/2);
            geo.computeVertexNormals();
            return geo;
        }
        function h4AddSweptFins(group,materials,span=7,depth=5){
            for(const side of [-1,1]){
                const geo=h4SweptWingGeometry(span,depth);
                if(side<0)geo.scale(-1,1,1);
                const wing=new THREE.Mesh(geo,materials.hull);
                wing.position.set(0,-.18,0);
                wing.rotation.y=side*.06;
                wing.name='VQ03_SCULPTED_WING';
                group.add(wing);
                const band=new THREE.Mesh(
                    new THREE.BoxGeometry(.13,.11,depth*.52),materials.trim);
                band.position.set(side*span*.78,-.04,-depth*.09);
                band.rotation.y=side*.25;
                band.name='VQ03_WING_EDGE_LIGHT';
                group.add(band);
                h4CraftArtStats.sweptWings++;
            }
            for(const side of [-1,1]){
                const fin=new THREE.Mesh(new THREE.ConeGeometry(.6,2.3,5),
                    materials.hull);
                fin.position.set(side*2.1,1.4,-3.2);
                fin.rotation.z=side*.32;
                fin.name='VQ03_VENTRAL_FIN';
                group.add(fin);
                h4CraftArtStats.ventralFins++;
            }
        }
        // Map4-specific 3D detail kit. Does not alter the approved Map1 craft.
        const h4GeoSwordArt=new THREE.Group();
        h4GeoSwordArt.name='MAP4_GEOSWORD_ART';
        h4GeoSwordArt.visible=false;
        const h4PlayerGlass=new THREE.MeshStandardMaterial({
            color:0x246083,metalness:.8,roughness:.12,
            emissive:0x0d5078,emissiveIntensity:.48});
        const h4PlayerTrim=new THREE.MeshStandardMaterial({
            map:h4SurfaceMaps.steel,color:0xd7e8f1,metalness:.7,roughness:.27});
        const h4ShipLight=new THREE.MeshBasicMaterial({color:0x6ff9ff});
        function h4PlayerDetail(geo,mat,x,y,z,sx,sy,sz){
            const part=new THREE.Mesh(geo,mat);part.position.set(x,y,z);
            part.scale.set(sx,sy,sz);h4GeoSwordArt.add(part);return part;
        }
        h4PlayerDetail(new THREE.SphereGeometry(1,14,8),h4PlayerGlass,
            0,.83,.7,1.1,.58,2.3);
        h4PlayerDetail(new THREE.BoxGeometry(1,1,1),h4PlayerTrim,
            0,-.26,1.5,3,.65,8);
        for(const side of [-1,1]){
            h4PlayerDetail(new THREE.BoxGeometry(1,1,1),h4PlayerTrim,
                side*4.9,.22,2.2,3.2,.26,2.5).rotation.z=side*.11;
            h4PlayerDetail(new THREE.BoxGeometry(1,1,1),h4ShipLight,
                side*6.1,.46,2.0,.23,.14,2.2);
            h4PlayerDetail(new THREE.TorusGeometry(.70,.12,6,14),h4ShipLight,
                side*1.5,-.20,4.5,1,1,1);
        }
        h4AddSweptFins(h4GeoSwordArt,{hull:h4PlayerTrim,trim:h4ShipLight},6.4,5.2);
        geoSwordMesh.add(h4GeoSwordArt);

