        function buildVisibleCorridor() {
            corridorGuideGroup.clear();
            const r = state.tubeRadius;
            // C20P: per-pixel, progress-relative gradient (not chunk-wide opacity).
            const makeFadedGuideMat=(hex,opacity,near,far,floor)=>{
                const mat=new THREE.ShaderMaterial({
                    uniforms:{
                        uColor:{value:new THREE.Color(hex)},
                        uOpacity:{value:opacity},uProgress:{value:0},
                        uNear:{value:near},uFar:{value:far},uFloor:{value:floor}
                    },
                    vertexShader:`attribute float routeDistance; varying float vDist;
                        void main(){vDist=routeDistance;
                        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
                    fragmentShader:`precision highp float;
                        uniform vec3 uColor;
                        uniform float uOpacity,uProgress,uNear,uFar,uFloor;
                        varying float vDist;
                        void main(){
                        float clarity=1.0-smoothstep(uNear,uFar,abs(vDist-uProgress));
                        gl_FragColor=vec4(uColor,uOpacity*mix(uFloor,1.0,clarity));}`,
                    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false
                });
                mat.opacity=opacity;
                return mat;
            };
            const railMaterial=makeFadedGuideMat(0x17adcf,0.58,900,4600,0.12);
            // NEXT11C21N: same 192 ring positions, batches and fade,
            // quieter mineral-blue for the 153 noncritical minor rings.
            // Original cyan major navigation rings and amber/red edge warnings
            // are untouched, as are all geometry, collisions and course rules.
            const ringMaterial=makeFadedGuideMat(
                MAP1_C21N_MINOR_RING_GRADE.tint,
                MAP1_C21N_MINOR_RING_GRADE.opacity,
                MAP1_C21N_MINOR_RING_GRADE.near,
                MAP1_C21N_MINOR_RING_GRADE.far,
                MAP1_C21N_MINOR_RING_GRADE.floor
            );
            // C20Q: full navigation guidance nearby, selective fade at the horizon.
            const majorRingMaterial=makeFadedGuideMat(0x00e7ed,0.85,1700,5400,0.35);
            // Kanat sürtünmesinin başlayacağı ve ağırlaşacağı eşikler de görülebilir.
            // Original safety warning pulses and color stay unchanged nearby.
            const boundaryHintMat=makeFadedGuideMat(0xffba65,0.20,1400,5500,0.22);
            const boundaryDangerMat=makeFadedGuideMat(0xff6e67,0.25,1500,6200,0.24);
            corridorGuideGroup.userData = { railMaterial, ringMaterial, majorRingMaterial, boundaryHintMat, boundaryDangerMat };
            for (const [radius, material, count] of [[215*COURSE_WIDTH_SCALE,boundaryHintMat,8],[250*COURSE_WIDTH_SCALE,boundaryDangerMat,8]]) {
                for (let k=0;k<count;k++) {
                    const angle=k*2*Math.PI/count;
                    const points=[],progresses=[];
                    for(let d=0;d<=RACE_ROUTE_NOMINAL_DISTANCE;d+=235) {
                        const f=getRaceFrameAtDistance(d);
                        points.push(f.center.clone().addScaledVector(f.right,Math.cos(angle)*radius*getCorridorRadiusAt(d)/state.tubeRadius).addScaledVector(f.up,Math.sin(angle)*radius*getCorridorRadiusAt(d)/state.tubeRadius));
                        progresses.push(d);
                    }
                    const geo=new THREE.BufferGeometry().setFromPoints(points);
                    geo.setAttribute('routeDistance',new THREE.Float32BufferAttribute(progresses,1));
                    const guideLine=new THREE.Line(geo,material);
                    // Sarı/turuncu kılavuz çizgileri görünmez; kırmızı tehlike sınırı kalır.
                    // Önceden mevcut nesne sayısı, testler ve fizik aynı kalır.
                    guideLine.visible=material!==boundaryHintMat;
                    corridorGuideGroup.add(guideLine);
                }
            }
            // C20P: same 16 sampled rails, packed into 20 frustum-local batches.
            const railSectorLength=2500;
            const railSectors=Array.from({length:Math.ceil(RACE_ROUTE_NOMINAL_DISTANCE/railSectorLength)},
                (_,index)=>({index,points:[],distances:[],segmentCount:0}));
            let originalRailSegments=0;
            for(let k=0;k<16;k++){
                const theta=k*Math.PI*2/16,pts=[],ds=[];
                for(let d=0;d<=RACE_ROUTE_NOMINAL_DISTANCE;d+=115){
                    const f=getRaceFrameAtDistance(d);
                    pts.push(f.center.clone().addScaledVector(f.right,Math.cos(theta)*getCorridorRadiusAt(d))
                        .addScaledVector(f.up,Math.sin(theta)*getCorridorRadiusAt(d)));
                    ds.push(d);
                }
                const end=getRaceFrameAtDistance(RACE_ROUTE_NOMINAL_DISTANCE);
                pts.push(end.center.clone()
                    .addScaledVector(end.right,Math.cos(theta)*getCorridorRadiusAt(RACE_ROUTE_NOMINAL_DISTANCE))
                    .addScaledVector(end.up,Math.sin(theta)*getCorridorRadiusAt(RACE_ROUTE_NOMINAL_DISTANCE)));
                ds.push(RACE_ROUTE_NOMINAL_DISTANCE);
                for(let i=0;i<pts.length-1;i++){
                    const sector=railSectors[Math.min(railSectors.length-1,Math.floor(ds[i]/railSectorLength))];
                    sector.points.push(pts[i],pts[i+1]);
                    sector.distances.push(ds[i],ds[i+1]);
                    sector.segmentCount++;originalRailSegments++;
                }
            }
            for(const sector of railSectors){
                const geo=new THREE.BufferGeometry().setFromPoints(sector.points);
                geo.setAttribute('routeDistance',new THREE.Float32BufferAttribute(sector.distances,1));
                const mesh=new THREE.LineSegments(geo,railMaterial);
                mesh.name='MAP1_C20P_RAIL_SECTOR_'+sector.index;
                mesh.userData={visualOnly:true,noCollider:true,
                    railSector:sector.index,segmentCount:sector.segmentCount};
                corridorGuideGroup.add(mesh);
            }
            corridorGuideGroup.userData.railBatchCount=railSectors.length;
            corridorGuideGroup.userData.railSectorLength=railSectorLength;
            corridorGuideGroup.userData.railOriginalCount=16;
            corridorGuideGroup.userData.railOriginalSegments=originalRailSegments;
            corridorGuideGroup.userData.distanceFadeEnabled=true;
            // NEXT11C20O: the SAME exact ring coordinates and spacing,
            // but five course sectors each hold two merged line batches.
            // 192 disconnected LineLoop objects => <=10 LineSegments.
            // Sector bounds (10km) keep frustum culling local; one huge
            // 50km buffer would cause avoidable distant GPU work.
            const corridorRingSectors=Array.from({length:5},(_,sector)=>({
                sector,minor:[],major:[],minorDistances:[],majorDistances:[],minorCount:0,majorCount:0
            }));
            for (let d = 160; d < RACE_ROUTE_NOMINAL_DISTANCE; d += 260) {
                const f = getRaceFrameAtDistance(d);
                const points = [];
                const radius=getCorridorRadiusAt(d);
                for (let k = 0; k < 48; k++) {
                    const a=k*Math.PI*2/48;
                    points.push(f.center.clone()
                        .addScaledVector(f.right,Math.cos(a)*radius)
                        .addScaledVector(f.up,Math.sin(a)*radius));
                }
                const major=Math.round((d-160)/260)%5===0;
                const sector=corridorRingSectors[Math.min(4,Math.floor(d/10000))];
                const target=major?sector.major:sector.minor;
                const distances=major?sector.majorDistances:sector.minorDistances;
                for(let k=0;k<48;k++){
                    target.push(points[k],points[(k+1)%48]);
                    if(distances)distances.push(d,d);
                }
                if(major)sector.majorCount++;
                else sector.minorCount++;
            }
            let corridorRingBatchCount=0;
            for(const sector of corridorRingSectors){
                for(const [kind,material] of [
                    ['minor',ringMaterial],['major',majorRingMaterial]
                ]){
                    const pts=sector[kind];
                    if(!pts.length)continue;
                    const geo=new THREE.BufferGeometry().setFromPoints(pts);
                    geo.setAttribute('routeDistance',new THREE.Float32BufferAttribute(
                        kind==='major'?sector.majorDistances:sector.minorDistances,1));
                    const mesh=new THREE.LineSegments(geo,material);
                    mesh.name='MAP1_C20O_'+kind.toUpperCase()+
                        '_RINGS_SECTOR_'+sector.sector;
                    mesh.userData={visualOnly:true,noCollider:true,
                        sector:sector.sector,ringKind:kind,
                        ringCount:sector[kind+'Count']};
                    corridorGuideGroup.add(mesh);
                    corridorRingBatchCount++;
                }
            }
            corridorGuideGroup.userData.ringBatchCount=corridorRingBatchCount;
            corridorGuideGroup.userData.ringOriginalCount=
                corridorRingSectors.reduce((n,s)=>n+s.minorCount+s.majorCount,0);
            corridorGuideGroup.userData.ringSectorCount=5;
            corridorGuideGroup.userData.ringEdgeSegments=48;
            corridorGuideGroup.userData.ringGeometryConsolidated=true;
        }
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

        // AI-34: Görsel mesafe sınırı motoru, yarış fiziğini ve çarpışmayı değiştirmez.
        // Kameranın 4500 birimlik far plane'inden daha geniş bir alan bırakılır;
        // bu yüzden engel kamera görünümüne girmeden önce hazırlanmış olur.
        const COURSE_RENDER_BEHIND = 1650;
        const COURSE_RENDER_AHEAD = 5700;
        const COURSE_HAZARD_AI_MARGIN = 2600;
        const courseVisibility = { asteroids: 0, obstacles: 0, items: 0, sectors: 0 };
        function isCourseWithinRenderRange(progress, currentProgress) {
            return progress >= currentProgress - COURSE_RENDER_BEHIND &&
                progress <= currentProgress + COURSE_RENDER_AHEAD;
        }
        function updateCourseVisibility(playerProgress) {
            map2UpdateVisibility(playerProgress);
            if (state.activeMap===MAP_MODES.MAP4||map2Active()) {
                for(const a of asteroids){a.mesh.visible=false;if(a.movementTail)a.movementTail.visible=false;}
                for(const o of staticObstacles)o.mesh.visible=false;
                for(const m of wreckageModules)m.group.visible=false;
                for(const b of itemBoxes)b.mesh.visible=false;
                for(const s of (raceRoadGroup.userData.sectors||[]))s.visible=false;
                courseVisibility.asteroids=courseVisibility.obstacles=courseVisibility.items=courseVisibility.sectors=0;
                return;
            }
            let visibleAsteroids = 0, visibleObstacles = 0, visibleItems = 0, visibleSectors = 0;
            for (const a of asteroids) {
                a.mesh.visible = !!a.active && isCourseWithinRenderRange(a.routeProgress, playerProgress);
                if (a.mesh.visible) visibleAsteroids++;
                else if (a.movementTail) a.movementTail.visible = false;
            }
            for (const o of staticObstacles) {
                o.mesh.visible = !!o.active && isCourseWithinRenderRange(o.routeProgress, playerProgress);
                if (o.mesh.visible) visibleObstacles++;
            }
            // Enkaz kapısı dört sahte çarpışma kaydı değil, tek gerçek Three.Group içindedir.
            // Fizik kısmına dokunmadan gerçek 3D enkaz gövdesini de gizle.
            for (const module of wreckageModules) {
                module.group.visible = isCourseWithinRenderRange(module.distance, playerProgress);
            }
            for (const box of itemBoxes) {
                box.mesh.visible = isCourseWithinRenderRange(box.routeProgress, playerProgress);
                if (box.mesh.visible) visibleItems++;
            }
            for (const sector of (raceRoadGroup.userData.sectors || [])) {
                sector.visible = sector.userData.end >= playerProgress - COURSE_RENDER_BEHIND &&
                    sector.userData.start <= playerProgress + COURSE_RENDER_AHEAD;
                if (sector.visible) visibleSectors++;
            }
            courseVisibility.asteroids = visibleAsteroids;
            courseVisibility.obstacles = visibleObstacles;
            courseVisibility.items = visibleItems;
            courseVisibility.sectors = visibleSectors;
        }
        // Botların aynı karede görebileceği bütün engeller korunur. Min/max yarışçı
        // aralığı açıkça hesaplandığı için geride kalan yarışçıların tehlikeleri atlanmaz.
        const allRaceHazards = asteroids.concat(staticObstacles);
        function getRelevantRaceHazards() {
            if(state.activeMap===MAP_MODES.MAP4||map2Active()) return [];
            let minProgress = Infinity, maxProgress = -Infinity;
            if (!state.finished && !state.playerDNF) {
                minProgress = maxProgress = state.routeProgress;
            }
            for (const r of racers) {
                if (r.finished || r.dnf) continue;
                minProgress = Math.min(minProgress, r.routeProgress);
                maxProgress = Math.max(maxProgress, r.routeProgress);
            }
            if (!Number.isFinite(minProgress)) return [];
            const lower = minProgress - 260;
            const upper = maxProgress + COURSE_HAZARD_AI_MARGIN;
            return allRaceHazards.filter(h => h.active && h.type !== 'WRECK_BOX' && h.routeProgress >= lower && h.routeProgress <= upper);
        }
        function updateVisibleCorridor() {
            // Işık darbeleri sabit geometri üzerinde; rota matematiği değişmez.
            const m = corridorGuideGroup.userData;
            const pulse = 0.5 + 0.5 * Math.sin(state.raceTime * 3.2);
            const speed = THREE.MathUtils.clamp((state.currentSpeed - RACE_SPEEDS.BRAKE) / (RACE_SPEEDS.BOOST - RACE_SPEEDS.BRAKE), 0, 1);
            m.railMaterial.opacity = 0.45 + 0.18 * pulse + 0.07 * speed;
            m.railMaterial.uniforms.uOpacity.value=m.railMaterial.opacity;
            m.railMaterial.uniforms.uProgress.value=state.routeProgress;
            // NEXT11C20O: avoid blue micro-ring washout while
            // preserving emphasized primary gate and crash-boundary cues.
            // C21N: keep the original pulse and all critical guides,
            // but cap only minor-ring animation at 0.32 instead of 0.36.
            m.ringMaterial.opacity = MAP1_C21N_MINOR_RING_GRADE.pulseBase +
                MAP1_C21N_MINOR_RING_GRADE.pulseAmplitude * pulse;
            m.ringMaterial.uniforms.uOpacity.value=m.ringMaterial.opacity;
            m.ringMaterial.uniforms.uProgress.value=state.routeProgress;
            m.majorRingMaterial.opacity = 0.70 + 0.22 * pulse;
            m.boundaryHintMat.opacity = 0.12 + 0.11 * pulse;
            m.boundaryDangerMat.opacity = 0.17 + 0.14 * pulse + 0.15 * (state.boundaryLevel >= 2 ? 1 : 0);
            for(const mat of [m.majorRingMaterial,m.boundaryHintMat,m.boundaryDangerMat]){
                mat.uniforms.uOpacity.value=mat.opacity;
                mat.uniforms.uProgress.value=state.routeProgress;
            }
        }

