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
