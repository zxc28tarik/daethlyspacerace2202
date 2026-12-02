        // Parlak kenar çizgileri ile tariflenen yarı saydam UÇUŞ YOLU: görsel yol, 3D manevrayı kısıtlamaz.
        const raceRoadGroup = new THREE.Group();
        scene.add(raceRoadGroup);
        // NEXT11C21O: same five route sectors and the exact original
        // road/ribbon/edge geometry. Only the old five sector pigments are
        // harmonized to sit behind hazards, reward boxes and warning gates.
        // Cyan, cobalt, violet, teal and amber sector identities remain.
        const MAP1_C21O_ROAD_PALETTE=Object.freeze([
            0x49bfce,0x709bc8,0xb48abf,0x6aba9e,0xcfa57e
        ]);
        function buildRaceRoad() {
            const sectorPalette = MAP1_C21O_ROAD_PALETTE;
            raceRoadGroup.userData.sectors = [];
            for(let sector=0; sector<5; sector++) {
                // AI-34: her 10 km bölüm bağımsız gizlenebilir, parkur geometrisi değişmez.
                const sectorGroup = new THREE.Group();
                sectorGroup.userData.start = sector * 10000;
                sectorGroup.userData.end = (sector + 1) * 10000;
                raceRoadGroup.add(sectorGroup);
                raceRoadGroup.userData.sectors.push(sectorGroup);
                const leftEdge=[],rightEdge=[],centerDashes=[],tris=[];
                const from=sector*10000, to=(sector+1)*10000, step=145;
                const roadMat = new THREE.MeshBasicMaterial({color:sectorPalette[sector],
                    transparent:true,opacity:0.115,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});
                const makePt=(frame,x,progress)=>frame.center.clone()
                    .addScaledVector(frame.up,-190*COURSE_WIDTH_SCALE*getCorridorRadiusAt(progress)/state.tubeRadius)
                    .addScaledVector(frame.right,x*COURSE_WIDTH_SCALE*getCorridorRadiusAt(progress)/state.tubeRadius);
                for(let d=from;d<to;d+=step){
                    const f=getRaceFrameAtDistance(d), f2=getRaceFrameAtDistance(Math.min(to,d+step));
                    const bl=makePt(f,-160,d),br=makePt(f,160,d), el=makePt(f2,-160,Math.min(to,d+step)),er=makePt(f2,160,Math.min(to,d+step));
                    tris.push(...bl.toArray(),...br.toArray(),...er.toArray(),...bl.toArray(),...er.toArray(),...el.toArray());
                    leftEdge.push(bl,el);rightEdge.push(br,er);
                    if(Math.round(d/step)%3===0){centerDashes.push(makePt(f,0,d),makePt(f2,0,Math.min(to,d+step)));}
                }
                const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(tris,3));
                const mesh=new THREE.Mesh(geo,roadMat);mesh.frustumCulled=false;sectorGroup.add(mesh);
                const edgeMat=new THREE.LineBasicMaterial({color:sectorPalette[sector],transparent:true,opacity:.74});
                for(const points of [leftEdge,rightEdge]) {
                    sectorGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),edgeMat));
                }
                sectorGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(centerDashes),
                    new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.33})));
            }
            // Sarı/turuncu viraj okları kaldırıldı; yol ve fizik korunur.
        }
        buildVisibleCorridor();
        buildRaceRoad();

