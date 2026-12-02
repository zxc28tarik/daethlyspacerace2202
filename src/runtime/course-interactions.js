        function resetItemAndBarrierCourse() {
            if(map2Active()){
                map2ContactIndex=null;map2ContactPrevious.clear();
                for(const key of Object.keys(map2ContactStats))map2ContactStats[key]=0;
            }
            activeCourseObstacles().forEach(o=>{
                o.touchingShips.clear();o.hitTimes=Object.create(null);
                o.active=true; o.durability=o.maxDurability===undefined?Infinity:o.maxDurability;
                if(o.mesh && o.mesh.visible!==undefined)o.mesh.visible=true;
            });
            activeCourseItems().forEach(b=>b.claimed.clear());
        }

        function animateItemBoxes(dt) {
            activeCourseItems().forEach((box,i)=>{
                if(!box.mesh.visible)return; // original distant-object culling
                // Original rotation, softer breathing pulse, no orbital art.
                box.spin.rotation.x+=dt*.67;
                box.spin.rotation.y+=dt*1.15;
                const pulse=1+.042*Math.sin(state.raceTime*3+i*.6);
                box.mesh.scale.setScalar(pulse);
                box.core.scale.setScalar(
                    1+.065*Math.sin(state.raceTime*3.8+i*.7)
                );
            });
        }

        // AI-33: Süpürmeli çarpışma, yüksek hızda tek kare içinde geçilen nesneleri
        // algılar. Kutu köşelerinde eksenlere genişletilmiş AABB yerine gerçek
        // "küre merkezinin kutuya en yakın uzaklığı" kullanılır.
        function courseSegmentSphereImpact(o, previous, current, shipRadius) {
            const x0=previous.routeProgress-o.routeProgress;
            const y0=previous.laneX-o.laneX, z0=previous.laneY-o.laneY;
            const dx=current.routeProgress-previous.routeProgress;
            const dy=current.laneX-previous.laneX, dz=current.laneY-previous.laneY;
            const len2=dx*dx+dy*dy+dz*dz;
            const t=len2>1e-10?THREE.MathUtils.clamp(-(x0*dx+y0*dy+z0*dz)/len2,0,1):0;
            const x=x0+dx*t,y=y0+dy*t,z=z0+dz*t;
            return x*x+y*y+z*z <= (o.radius+shipRadius)**2 ? t : null;
        }
        function movingCourseTouch(rock, prevShip, nowShip, shipRadius) {
            const prevRock = rock.prevCourse || rock;
            const x0=prevShip.routeProgress-prevRock.routeProgress;
            const y0=prevShip.laneX-prevRock.laneX;
            const z0=prevShip.laneY-prevRock.laneY;
            const x1=nowShip.routeProgress-rock.routeProgress;
            const y1=nowShip.laneX-rock.laneX;
            const z1=nowShip.laneY-rock.laneY;
            const dx=x1-x0,dy=y1-y0,dz=z1-z0;
            const lenSq=dx*dx+dy*dy+dz*dz;
            const t=lenSq>1e-10?THREE.MathUtils.clamp(-(x0*dx+y0*dy+z0*dz)/lenSq,0,1):0;
            const cx=x0+dx*t,cy=y0+dy*t,cz=z0+dz*t;
            return cx*cx+cy*cy+cz*cz <= (rock.radius+shipRadius)**2;
        }
        function courseSegmentBoxImpact(o, previous, current, shipRadius) {
            // 3B çizgi parçası ile gerçek AABB arasındaki en küçük kare uzaklık.
            // Her eksenin kutu yüzeyini kestiği t değerlerinde parçaladığımız
            // fonksiyon konveks ve parça-parça ikinci derecedir: köşe hayalet
            // çarpışmalarını ve hızlı tünellemeyi birlikte ortadan kaldırır.
            const dims=[
                [previous.routeProgress-o.routeProgress,current.routeProgress-o.routeProgress,o.halfDepth],
                [previous.laneX-o.laneX,current.laneX-o.laneX,o.halfX],
                [previous.laneY-o.laneY,current.laneY-o.laneY,o.halfY]
            ];
            const cuts=[0,1];
            for(const [a,b,h] of dims){
                const delta=b-a;
                if(Math.abs(delta)<1e-10)continue;
                for(const edge of [-h,h]){
                    const t=(edge-a)/delta;
                    if(t>0 && t<1) cuts.push(t);
                }
            }
            cuts.sort((a,b)=>a-b);
            let bestDistSq=Infinity, bestT=0;
            const evalDist=(t)=>{
                let sum=0;
                for(const [a,b,h] of dims){
                    const v=a+(b-a)*t;
                    const outside=Math.max(0,Math.abs(v)-h);
                    sum+=outside*outside;
                }
                if(sum<bestDistSq){bestDistSq=sum;bestT=t;}
            };
            evalDist(0);evalDist(1);
            for(let i=0;i<cuts.length-1;i++){
                const lo=cuts[i],hi=cuts[i+1];
                if(hi-lo<1e-10)continue;
                const mid=(lo+hi)*0.5;
                let quadratic=0,linear=0;
                for(const [a,b,h] of dims){
                    const slope=b-a, v=a+slope*mid;
                    const offset=v>h?a-h:v< -h?a+h:null;
                    if(offset===null)continue;
                    quadratic+=slope*slope;
                    linear+=offset*slope;
                }
                const t=quadratic>1e-10?THREE.MathUtils.clamp(-linear/quadratic,lo,hi):lo;
                evalDist(t);
            }
            return bestDistSq <= shipRadius*shipRadius+1e-7 ? bestT : null;
        }
        function courseSegmentImpact(o, previous, current, shipRadius) {
            return o.type==='WRECK_BOX' ? courseSegmentBoxImpact(o,previous,current,shipRadius) :
                courseSegmentSphereImpact(o,previous,current,shipRadius);
        }
        function courseSegmentTouch(o, prev, current, shipRadius) {
            return courseSegmentImpact(o,prev,current,shipRadius)!==null;
        }
        // Aynı geçidin iki farklı paneli veya panel + asteroit, tek karede
        // art arda kalkanı tüketmesin. Oyuncu ve bütün AI için aynı 0.65 sn.
        const COURSE_IMPACT_GRACE = 0.65;
        function registerCourseImpact(ship) {
            const last = ship.lastCourseImpactAt === undefined ? -Infinity : ship.lastCourseImpactAt;
            if (state.raceTime-last < COURSE_IMPACT_GRACE) return false;
            ship.lastCourseImpactAt=state.raceTime;
            return true;
        }
        function chooseBalancedRaceItem(ship, roll = Math.random()) {
            // Oyuncu ve AI aynı algoritmaya tabidir; gizli hız/enerji avantajı yok.
            // Standart durumda eski 45/27/28 oranlarına döner.
            const energy = THREE.MathUtils.clamp(ship.energy || 0, 0, 100);
            const turboWeight = (ship.itemTurboTimer || 0) > 0.35 ? 10 : 45;
            const shieldWeight = (ship.powerShieldTimer || 0) > 1.0 ? 7 :
                (Number.isFinite(ship.shield) && ship.shield < 45 ? 48 : 27);
            const energyWeight = energy >= RACE_ITEM_BALANCE.fullEnergy ? 3 :
                energy < RACE_ITEM_BALANCE.lowEnergy ? 80 :
                energy < RACE_ITEM_BALANCE.mediumEnergy ? 55 : 28;
            const total = turboWeight + shieldWeight + energyWeight;
            const pick = THREE.MathUtils.clamp(Number.isFinite(roll) ? roll : 0.5, 0, 0.999999) * total;
            return pick < turboWeight ? 'HYPER_TURBO' :
                pick < turboWeight + shieldWeight ? 'SHIELD' : 'ENERGY';
        }
        function grantRandomItem(box, ship, isPlayer) {
            const item=chooseBalancedRaceItem(ship);
            let energyGained = 0;
            if(item==='HYPER_TURBO') ship.itemTurboTimer=Math.max(ship.itemTurboTimer||0,RACE_ITEM_BALANCE.hyperSeconds);
            if(item==='SHIELD') ship.powerShieldTimer=Math.max(ship.powerShieldTimer||0,RACE_ITEM_BALANCE.shieldSeconds);
            if(item==='ENERGY') {
                const before=ship.energy;
                ship.energy=Math.min(100,ship.energy+RACE_ITEM_BALANCE.energyAmount);
                energyGained=Math.max(0,ship.energy-before);
            }
            if(isPlayer) {
                // Kullanıcının kararı korunur: HER mor kutu lazeri 12 sn için açar.
                // Her kutu oyuncu/bot başına tek defa toplanabilir (claimed koruması).
                state.obstacleLaserTimer=map2Active()?0:OBSTACLE_LASER_PICKUP_SECONDS;
                if(!map2Active())state.laserPickups++;
                state.powerUpsCollected++;
                state.itemCounts[item]=(state.itemCounts[item]||0)+1;
                if(item==='ENERGY') {
                    state.itemEnergyGained+=energyGained;
                    state.itemEnergyWasted+=RACE_ITEM_BALANCE.energyAmount-energyGained;
                }
                state.lastPowerUp=item;
                state.lastPowerUpTimer=2.4;
                state.score+=350;
                const name=item==='HYPER_TURBO'?'HYPER TURBO 1.25s':item==='SHIELD'?'ENERGY SHIELD 5s':`ENERGY +${Math.round(energyGained)}`;
                spawnFloatingText(box.mesh.position,map2Active()?`${name} / +350`:`${name} / LASER ${OBSTACLE_LASER_PICKUP_SECONDS}s / +350`,'#ffb8ff');
            }
            return item;
        }
        function collectItemBoxesForShip(shipId, ship, previousState, isPlayer) {
            if(ship.dnf || (isPlayer && (state.playerDNF || state.finished && previousState.routeProgress>=RACE_ROUTE_NOMINAL_DISTANCE)))return;
            for(const b of activeCourseItems()){
                if(b.claimed.has(shipId))continue;
                if(previousState.routeProgress > b.routeProgress + b.radius || ship.routeProgress < b.routeProgress - b.radius)continue;
                if(courseSegmentTouch(b,previousState,ship,isPlayer?10:(ship.radius||12.5))){
                    b.claimed.add(shipId);grantRandomItem(b,ship,isPlayer);
                }else if(ship.routeProgress>b.routeProgress+b.radius){
                    b.claimed.add(shipId); // İkinci kez geri dönüp kutu alınamaz.
                }
            }
        }
        function applyStaticObstacleContact(shipId,ship,previousState,isPlayer) {
            if(ship.finished||ship.dnf||(isPlayer&&state.playerDNF))return;
            const shipRadius=isPlayer?10:(ship.radius||12.5);
            const indexed=map2Active();
            const obstacles=indexed?map2ContactCandidates(previousState,ship,shipRadius,shipId):activeCourseObstacles();
            const previousContacts=indexed?new Set():null;
            if(indexed)map2ContactPrevious.set(shipId,previousContacts);
            for(const o of obstacles){
                if(!o.active){if(previousContacts&&o.touchingShips.has(shipId))previousContacts.add(o);continue;}
                // AI-34: önce ucuz rota aralığı; sweep hesaplaması yalnızca adaylarda.
                const pad = o.type === 'WRECK_BOX' ? o.halfDepth + shipRadius + 8 : o.radius + shipRadius + 8;
                if (Math.max(previousState.routeProgress, ship.routeProgress) < o.routeProgress - pad ||
                    Math.min(previousState.routeProgress, ship.routeProgress) > o.routeProgress + pad) {
                    o.touchingShips.delete(shipId);
                    continue;
                }
                const touching=courseSegmentTouch(o,previousState,ship,shipRadius);
                if(!touching){o.touchingShips.delete(shipId);continue;}
                if(previousContacts)previousContacts.add(o);
                if(o.touchingShips.has(shipId))continue;
                o.touchingShips.add(shipId);
                const last=o.hitTimes[shipId];
                if(last!==undefined&&state.raceTime-last<1.2)continue;
                o.hitTimes[shipId]=state.raceTime;
                if(!registerCourseImpact(ship)) continue;
                if(isPlayer)triggerMap1ContactCue(
                    ship.powerShieldTimer>0?'SHIELD':'BARRIER',o.laneX
                );
                if(ship.powerShieldTimer>0){if(isPlayer)spawnFloatingText(o.mesh.position,'SHIELD DEFLECTED','#5bfffa');continue;}
                if(isPlayer){
                    applyPlayerDamage(13);
                    if(!state.running) return;
                    if(!state.playerDNF){ship.currentSpeed*=0.55;state.shake=Math.max(state.shake,0.85);}
                    state.barrierHits++;
                }else{
                    ship.currentSpeed*=0.55;
                    ship.shield=Math.max(0,ship.shield-13);
                    ship.aiStats && (ship.aiStats.wreckHits++);
                    if(ship.shield<=0){ship.dnf=true;ship.currentSpeed=0;}
                }
                if (o.mesh.visible) createExplosion(o.mesh.position,0xff9344,10,0.8);
            }
        }

        // Harita 1 — görünür fakat uçuşu engellemeyen neon koridor sınırları.
        // Gerçek sınır yarıçapı ile birebir eşleşir (tubeRadius = 360).
        const corridorGuideGroup = new THREE.Group();
        scene.add(corridorGuideGroup);
        // Top-level immutable palette: shared with browser visual QA,
        // while the original geometry/shader creation remains unchanged.
        const MAP1_C21N_MINOR_RING_GRADE=Object.freeze({
            tint:0x557fc4,opacity:.26,near:600,far:3000,floor:.08,
            pulseBase:.24,pulseAmplitude:.08
        });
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

        function formatRaceTime(seconds) {
            if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) {
                return '00:00.00';
            }
            const mins = Math.floor(seconds / 60);
            const secs = Math.floor(seconds % 60);
            const hundredths = Math.floor((seconds - Math.floor(seconds)) * 100);
            return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
        }

        function computeLiveRaceStandings() {
            const entries = [
                {
                    id: 'PLAYER',
                    name: 'YOU',
                    profile: 'PLAYER',
                    isPlayer: true,
                    finished: state.finished,
                    finishTime: state.finishTime,
                    dnf: state.playerDNF,
                    routeProgress: state.routeProgress
                },
                ...racers.map(r => ({
                    id: r.name,
                    name: r.name,
                    profile: r.profile,
                    isPlayer: false,
                    finished: !!r.finished,
                    finishTime: r.finishTime,
                    dnf: !!r.dnf,
                    routeProgress: r.routeProgress
                }))
            ];

            entries.sort((a, b) => {
                // 1. Bitirmiş olanlar her zaman bitirmemişlerden öndedir ve kendi aralarında finishTime'a göre sıralanır
                if (a.finished && b.finished) {
                    if (a.finishTime !== b.finishTime) return a.finishTime - b.finishTime;
                    return a.isPlayer !== b.isPlayer ? (a.isPlayer ? -1 : 1) : a.id.localeCompare(b.id);
                }
                if (a.finished !== b.finished) {
                    return a.finished ? -1 : 1;
                }
                // 2. DNF olanlar aktif yarışanların gerisinde yer alır
                if (a.dnf !== b.dnf) {
                    return a.dnf ? 1 : -1;
                }
                // 3. İkisi de yarışa devam ediyorsa (veya ikisi de DNF ise) routeProgress'e göre sıralanır (Eşitlikte oyuncu önde sayılır)
                if (b.routeProgress !== a.routeProgress) {
                    return b.routeProgress - a.routeProgress;
                }
                return a.isPlayer !== b.isPlayer ? (a.isPlayer ? -1 : 1) : a.id.localeCompare(b.id);
            });

            return entries;
        }

        function updateAsteroidMotion(a, dt) {
            if (!a.active) return;
            const safe = getCorridorRadiusAt(a.routeProgress) - a.radius - 12;
            if (a.moveType !== 'STATIC') {
                a.motionPhase += a.motionRate * dt;
                const offset = Math.sin(a.motionPhase) * a.motionAmplitude;
                a.laneX = a.baseLaneX + a.motionAxisX * offset;
                a.laneY = a.baseLaneY + a.motionAxisY * offset;
                a.driftVx = a.motionAxisX * Math.cos(a.motionPhase) * a.motionAmplitude * a.motionRate;
                a.driftVy = a.motionAxisY * Math.cos(a.motionPhase) * a.motionAmplitude * a.motionRate;
                const mag = Math.hypot(a.laneX, a.laneY);
                if (mag > safe) {
                    a.laneX *= safe / mag;
                    a.laneY *= safe / mag;
                }
                if (a.moveType === 'APPROACH' && dt > 0) {
                    let nextProgress = Math.max(120, a.routeProgress - a.approachSpeed * dt);
                    for (const [gateDistance] of chokepointPlan) {
                        const stop = gateDistance + 440;
                        if (a.routeProgress >= stop && nextProgress < stop) {
                            nextProgress = stop;
                            a.approachSpeed = 0;
                            break;
                        }
                    }
                    a.routeProgress = nextProgress;
                }
            }
            // Nesne uzaktayken hareketin rota/lane fiziği güncel kalır, fakat
            // maliyetli dünya matrisi ve çizgi geometri güncellemesi atlanır.
            if (!a.mesh.visible) {
                if (a.movementTail) a.movementTail.visible = false;
                return;
            }
            const f = getRaceFrameAtDistance(a.routeProgress);
            a.mesh.position.copy(f.center).addScaledVector(f.right, a.laneX).addScaledVector(f.up, a.laneY);
            if (a.movementTail) {
                a.movementTail.visible = a.active && a.moveType !== 'STATIC';
                a.movementTail.material = a.moveType === 'APPROACH' ? approachTailMat : driftTailMat;
                const end = a.mesh.position.clone()
                    .addScaledVector(f.tangent, a.moveType === 'APPROACH' ? 90 : 0)
                    .addScaledVector(f.right, -a.driftVx * 0.75)
                    .addScaledVector(f.up, -a.driftVy * 0.75);
                const p = a.movementTail.geometry.attributes.position;
                p.setXYZ(0, a.mesh.position.x, a.mesh.position.y, a.mesh.position.z);
                p.setXYZ(1, end.x, end.y, end.z);
                p.needsUpdate = true;
            }
        }

        function resetAsteroidField() {
            if(map2Active())return;
            const count = asteroids.length;
            const minDist = 230;
            const maxDist = RACE_ROUTE_NOMINAL_DISTANCE - 250;
            const step = (maxDist - minDist) / count;
            const goldenAngle = 2.399963229728653;
            const basePhase = Math.random() * Math.PI * 2;
            for (let i = 0; i < count; i++) {
                const a = asteroids[i];
                const jitter = (Math.random() - 0.5) * step * 0.62;
                a.routeProgress = THREE.MathUtils.clamp(minDist + (i + 0.5) * step + jitter, minDist, maxDist);
                for (const [gateDistance] of chokepointPlan) {
                    if (Math.abs(a.routeProgress-gateDistance)<430) {
                        a.routeProgress=gateDistance+(a.routeProgress<gateDistance?-485:485);
                    }
                }
                const angle = basePhase + i * goldenAngle + (Math.random() - 0.5) * 0.35;
                const safeRadius = getCorridorRadiusAt(a.routeProgress) - a.radius - 12;
                // Merkezde %20, orta kuşakta %35, dış kuşakta %45: merkeze yığılmayı önler.
                const band = i % 20;
                let radialFraction;
                if (band < 4) radialFraction = 0.18 + Math.random() * 0.24;
                else if (band < 11) radialFraction = 0.48 + Math.random() * 0.20;
                else radialFraction = 0.75 + Math.random() * 0.20;
                const radial = safeRadius * radialFraction;
                a.baseLaneX = Math.cos(angle) * radial;
                a.baseLaneY = Math.sin(angle) * radial;
                a.laneX = a.baseLaneX;
                a.laneY = a.baseLaneY;
                // Asteroitlerin çoğu hareketli; her birinin hareketi gözle görülebilir.
                const mode = i % 9;
                a.moveType = mode < 2 ? 'STATIC' : (mode < 6 ? 'DRIFT' : 'APPROACH');
                a.motionAxisX = -Math.sin(angle);
                a.motionAxisY = Math.cos(angle);
                a.motionAmplitude = a.moveType === 'STATIC' ? 0 : (a.moveType === 'DRIFT' ? 40 + Math.random() * 35 : 55 + Math.random() * 45) * COURSE_WIDTH_SCALE;
                a.motionRate = a.moveType === 'STATIC' ? 0 : 0.85 + Math.random() * 0.85;
                a.motionPhase = Math.random() * Math.PI * 2;
                a.approachSpeed = a.moveType === 'APPROACH' ? 90 + Math.random() * 170 : 0;
                a.active = true;
                a.durability = a.maxDurability;
                a.mesh.visible = true;
                if (a.movementTail) a.movementTail.visible = false;
                a.touchingShips.clear();
                a.hitTimes = Object.create(null);
                a.nearMissClaimed = false;
                updateAsteroidMotion(a, 0);
            }
        }
        resetAsteroidField();

