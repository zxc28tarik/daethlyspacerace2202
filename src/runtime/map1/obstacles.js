        // AI-20: Dairesel boost/enerji toplama halkaları, checkpoint ve tehlike
        // çemberleri kaldırıldı. Sektör ve tehlike verileri görsel halkalara bağlı değil.
        const checkpointDistances = [10000, 20000, 30000, 40000];
        const dangerBands = Array.from({length:5}, (_, sector) =>
            [[2050, 2850], [5600, 6550], [8100, 8850]]
                .map(([a,b])=>[a+sector*10000,b+sector*10000])).flat();

        // NEXT11C21J — restrained directional danger accents, only on the
        // EXISTING Map1 2D fx canvas. No collectible rings, new 3D meshes,
        // particle emissions, collision/radius/timing/reward changes.
        const map1ContactCue={
            kind:'',side:0,at:-100,duration:0,
            count:{NEAR:0,ASTEROID:0,BARRIER:0,SHIELD:0},
            lastNearAt:-100
        };
        function triggerMap1ContactCue(kind,hazardLaneX=state.laneX){
            if(state.activeMap!==MAP_MODES.MAP1||
                !state.running||state.finished||state.playerDNF)return false;
            if(!Object.prototype.hasOwnProperty.call(
                map1ContactCue.count,kind))return false;
            if(kind==='NEAR'&&state.raceTime-map1ContactCue.lastNearAt<.22)
                return false;
            if(kind==='NEAR')map1ContactCue.lastNearAt=state.raceTime;
            // The strongest recent collision wins over an incidental near miss.
            if(kind==='NEAR'&&map1ContactCue.kind!=='NEAR'&&
                state.raceTime-map1ContactCue.at<.17)return false;
            const relative=hazardLaneX-state.laneX;
            map1ContactCue.side=relative>9?1:relative< -9?-1:0;
            map1ContactCue.kind=kind;
            map1ContactCue.at=state.raceTime;
            map1ContactCue.duration=kind==='NEAR'?.36:
                kind==='SHIELD'?.30:.32;
            map1ContactCue.count[kind]++;
            return true;
        }
        function paintMap1ContactCue(){
            if(!fxCtx||!state.running||state.finished||
                state.activeMap!==MAP_MODES.MAP1)return;
            const cue=map1ContactCue;
            const age=state.raceTime-cue.at;
            if(age<0||age>=cue.duration)return;
            const progress=THREE.MathUtils.clamp(age/cue.duration,0,1);
            const fade=(1-progress)*(1-progress);
            const color=cue.kind==='NEAR'?[255,207,122]:
                cue.kind==='SHIELD'?[107,224,218]:
                cue.kind==='ASTEROID'?[255,153,95]:
                [255,180,103];
            const impact=cue.kind!=='NEAR';
            // Stay peripheral: no full-screen red flash or aiming occlusion.
            // Side selection follows the ACTUAL obstacle lane, not random FX.
            const sides=cue.side===0?[-1,1]:[cue.side];
            fxCtx.save();
            for(const side of sides){
                const edge=side<0?0:W;
                const span=Math.max(28,Math.min(106,W*.10));
                const inner=edge-side*span;
                const gradient=fxCtx.createLinearGradient(inner,0,edge,0);
                gradient.addColorStop(0,'rgba(0,0,0,0)');
                gradient.addColorStop(1,'rgba('+color.join(',')+','+
                    (fade*(impact?.16:.09)).toFixed(3)+')');
                fxCtx.fillStyle=gradient;
                fxCtx.fillRect(Math.min(inner,edge),H*.19,span,H*.62);
                fxCtx.strokeStyle='rgba('+color.join(',')+','+
                    (fade*(impact?.66:.39)).toFixed(3)+')';
                fxCtx.lineWidth=impact?2:1.3;
                const x=edge-side*Math.max(16,Math.min(43,W*.045));
                for(let i=-1;i<=1;i++){
                    const y=H*(.53+i*.085);
                    fxCtx.beginPath();
                    fxCtx.moveTo(x-side*11,y-12);
                    fxCtx.lineTo(x,y);
                    fxCtx.lineTo(x-side*11,y+12);
                    fxCtx.stroke();
                }
            }
            fxCtx.restore();
        }

        function updatePlayerNearMisses(previousProgress) {
            if (state.finished || state.playerDNF) return;
            for (const a of asteroids) {
                if (!a.active || a.nearMissClaimed) continue;
                if (previousProgress < a.routeProgress && state.routeProgress >= a.routeProgress) {
                    a.nearMissClaimed = true;
                    if (a.hitTimes.PLAYER !== undefined) continue;
                    const clearance = Math.hypot(state.laneX - a.laneX, state.laneY - a.laneY) - a.radius - 10;
                    if (clearance >= 7 && clearance <= 46) {
                        state.nearMisses++;
                        state.score += 300;
                        state.energy = Math.min(100, state.energy + 5);
                        spawnFloatingText(a.mesh.position, 'NEAR MISS +300 / +5 ENERGY', '#ffdc61');
                        triggerMap1ContactCue('NEAR',a.laneX);
                    }
                }
            }
        }

        function updatePlayerCheckpoints(previousProgress, previousTime, dt) {
            (map2Active()?checkpointDistances.map(d=>d*MAP2_DISTANCE/50000):checkpointDistances).forEach((distance, idx) => {
                if (state.checkpointTimes[idx] !== undefined) return;
                if (previousProgress < distance && state.routeProgress >= distance) {
                    const delta = state.routeProgress - previousProgress;
                    const fraction = delta > 0 ? THREE.MathUtils.clamp((distance - previousProgress) / delta, 0, 1) : 1;
                    state.checkpointTimes[idx] = previousTime + fraction * dt;
                    state.currentSector = idx + 2;
                    state.score += 150;
                    const frame = getRaceFrameAtDistance(distance);
                    spawnFloatingText(frame.center, `SECTOR ${idx + 1} CLEAR +150`, '#b1e7ff');
                }
            });
        }

        // AI-15: Sabit tehlikeler (yerinden oynamazlar) ve özgün neon güçlendirme kutuları.
        // Sabit engeller hareketli asteroidlerden ayrıdır; AI her iki türü de önceden görür.
        const staticObstacleGroup = new THREE.Group();
        const itemBoxGroup = new THREE.Group();
        scene.add(staticObstacleGroup, itemBoxGroup);
        const staticObstacles = [];
        const itemBoxes = [];
        const baseObstacleBlueprints = [
            [510, -118, 26, 44], [1360, 128, -75, 42], [2110, -64, 28, 40],
            [3060, 24, 48, 47], [3710, 144, 13, 40], [4460, -133, -62, 43],
            [5400, 112, 118, 44], [6280, -92, 74, 42], [7110, -18, -45, 49],
            [7860, -84, -132, 39], [8750, 135, 72, 47], [9560, -143, -12, 45]
        ];
        const obstacleBlueprints = Array.from({length:5}, (_, sector) =>
            baseObstacleBlueprints.map(([distance, x, y, radius], index) => {
                const turn = sector * 0.44;
                // Farklı sektörlerde tehlikeler yalnızca kaydırılmaz, çapraz konum da değiştirir.
                const shiftX = x * Math.cos(turn) - y * Math.sin(turn);
                const shiftY = x * Math.sin(turn) + y * Math.cos(turn);
                return [distance + sector * 10000,
                    shiftX * COURSE_WIDTH_SCALE, shiftY * COURSE_WIDTH_SCALE,
                    (radius + (index % 4) * 2) * COURSE_WIDTH_SCALE, 'BARRIER'];
            })
        ).flat();
        const baseItemBlueprints = [
            [745, 8, -10], [1880, 90, 15], [2795, -80, -25], [3935, 58, 64],
            [5070, -45, 60], [6050, 20, -95], [7475, 72, 48], [8370, -92, -18],
            [9400, 5, 18], [4730, 148, -32], [9080, -128, 84]
        ];
        const itemBlueprints = Array.from({length:5},(_,sector)=>
            baseItemBlueprints.map(([dist,x,y])=>[dist+sector*10000,
                (x * Math.cos(sector * 0.35) - y * Math.sin(sector * 0.35)) * COURSE_WIDTH_SCALE,
                (x * Math.sin(sector * 0.35) + y * Math.cos(sector * 0.35)) * COURSE_WIDTH_SCALE])
        ).flat();
        // Ek dar ama geçilebilir riskli geçitler: koridorun ters kenarlarındaki çift bariyer.
        for (let sector=0; sector<5; sector++) {
            for (let p=0; p<3; p++) {
                const d=sector*10000 + 3030 + p*1840;
                const ang=(sector*3+p)*1.2;
                obstacleBlueprints.push([d, Math.cos(ang)*148*COURSE_WIDTH_SCALE, Math.sin(ang)*148*COURSE_WIDTH_SCALE, 48*COURSE_WIDTH_SCALE, 'BARRIER']);
                obstacleBlueprints.push([d+95, -Math.cos(ang)*142*COURSE_WIDTH_SCALE, -Math.sin(ang)*142*COURSE_WIDTH_SCALE, 43*COURSE_WIDTH_SCALE, 'BARRIER']);
            }
        }

        // Genişleyen kesitte yan kuşaklarda da tehdit kalsın: 5 sektörde 25 ek bariyer.
        for (let sector=0; sector<5; sector++) {
            for (let slot=0; slot<5; slot++) {
                const d=sector*10000+1140+slot*1880;
                const angle=sector*0.91+slot*2.399963;
                const laneR=(158+(slot%3)*17)*COURSE_WIDTH_SCALE;
                obstacleBlueprints.push([d,Math.cos(angle)*laneR,Math.sin(angle)*laneR,
                    (40+slot%3*5)*COURSE_WIDTH_SCALE,'BARRIER']);
            }
        }

        // AI-21: El yapımı hissi veren sekiz enkaz bölümü. Kestirme yok:
        // her bölüm tek, net ve test edilebilir bir geçiş ağzına sahiptir.
        const chokepointPlan = [
            [6840, 'CENTER_ONLY'], [12840, 'TOP_ONLY'],
            [17620, 'BOTTOM_ONLY'], [23680, 'CENTER_ONLY'],
            [28760, 'TOP_ONLY'], [34640, 'BOTTOM_ONLY'],
            [39720, 'CENTER_ONLY'], [45680, 'TOP_ONLY']
        ];
        const wreckageModules = [];
        function smoothCourseRamp(t) {
            const x = THREE.MathUtils.clamp(t, 0, 1);
            return x*x*(3-2*x);
        }
        function getCorridorRadiusAt(progress) {
            // Map 4 flies in a wide terrain airspace, not Map 1's narrow neon tube.
            if (state.activeMap===MAP_MODES.MAP4) return map4AirspaceRadius(progress);
            if(map2Active())return 360;
            // Geniş uçuş bölümleri 400-410, enkaz yaklaşımları 315-335 yarıçap.
            const broadCenters = [3600, 14650, 25500, 36600, 42600];
            let radius = 360;
            for (const d of broadCenters) {
                const blend = 1 - smoothCourseRamp(Math.abs(progress-d)/1800);
                radius = Math.max(radius, 360 + 45*blend);
            }
            for (const [d] of chokepointPlan) {
                const blend = 1 - smoothCourseRamp(Math.abs(progress-d)/1100);
                if (blend > 0) radius = Math.min(radius, 360 - 45*blend);
            }
            return radius;
        }
        function upcomingWreckGate(progress, lookAhead = 2400) {
            if(state.activeMap===MAP_MODES.MAP4) return null;
            if(map2Active())return map2Gates.find(g=>g.distance+g.depth/2+35>=progress&&g.distance-progress<=lookAhead)||null;
            for (const [distance, mode] of chokepointPlan) {
                if (distance+185 < progress) continue;
                if (distance-progress > lookAhead) return null;
                return { distance, mode, laneX:0,
                    laneY: mode === 'TOP_ONLY' ? 159 : mode === 'BOTTOM_ONLY' ? -159 : 0,
                    clearX: 116, clearY: mode === 'CENTER_ONLY' ? 98 : 78 };
            }
            return null;
        }
        // Eski parçacık bariyerleri kritik geçit ağzını kapatmasın.
        for (let i=obstacleBlueprints.length-1;i>=0;i--) {
            if (chokepointPlan.some(([d])=>Math.abs(d-obstacleBlueprints[i][0])<480)) obstacleBlueprints.splice(i,1);
        }
        for (let i=itemBlueprints.length-1;i>=0;i--) {
            if (chokepointPlan.some(([d])=>Math.abs(d-itemBlueprints[i][0])<370)) itemBlueprints.splice(i,1);
        }
        function makeCourseLocalGroup(progress, laneX, laneY) {
            const frame = getRaceFrameAtDistance(progress);
            const group = new THREE.Group();
            group.position.copy(frame.center).addScaledVector(frame.right, laneX).addScaledVector(frame.up, laneY);
            group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(frame.right, frame.up, frame.tangent.clone().negate()));
            return group;
        }
        // NEXT11C21I: original hazard geometry remains immutable. Two shared
        // lightweight 64px procedural paint maps add believable wear without
        // adding one triangle, draw call, RNG consumption or physics surface.
        function makeCourseHazardPaintMap(seed,stripes){
            const size=64,rgba=new Uint8Array(size*size*4);
            const fract=x=>x-Math.floor(x);
            const hash=(x,y)=>fract(Math.sin(
                (x+seed*17.7)*127.1+(y+seed*.51)*311.7
            )*43758.5453);
            for(let y=0;y<size;y++){
                for(let x=0;x<size;x++){
                    const coarse=hash(x>>2,y>>2),fine=hash(x,y),
                        scratch=(x%17===2||x%17===3)&&fine>.37,
                        seam=(y%27===0||y%27===1)&&fine>.30;
                    const grime=Math.max(.56,Math.min(1,
                        .70+.20*coarse+.10*fine-
                        (scratch?.19:0)-(seam?.13:0)
                    ));
                    const p=(y*size+x)*4;
                    const warning=stripes && ((x+y*2+seed*3)%43)<3;
                    const tone=grime*(warning?.92:1);
                    rgba[p]=Math.round(255*tone);
                    rgba[p+1]=Math.round(255*tone*(warning?.95:1));
                    rgba[p+2]=Math.round(255*tone*(warning?.87:1));
                    rgba[p+3]=255;
                }
            }
            const texture=new THREE.DataTexture(
                rgba,size,size,THREE.RGBAFormat,THREE.UnsignedByteType
            );
            texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
            texture.magFilter=THREE.LinearFilter;
            texture.minFilter=THREE.LinearMipmapLinearFilter;
            texture.generateMipmaps=true;
            texture.anisotropy=4;
            texture.needsUpdate=true;
            texture.name=stripes?'MAP1_C21I_HAZARD_PAINT':
                'MAP1_C21I_WEATHERED_PLATE';
            texture.userData={visualOnly:true,noCollider:true,
                c21i:true,shared:true,deterministic:true};
            return texture;
        }
        const courseHazardPaint=makeCourseHazardPaintMap(17,true);
        const courseWreckPaint=makeCourseHazardPaintMap(41,false);
        // NEXT11C21Q: immutable original-barrier palette shared by the
        // renderer and independent real-browser regression checks.
        const MAP1_C21Q_BARRIER_CORE_DEPTH=Object.freeze({
            base:.91,directional:.19,
            lightX:.18,lightY:.78,lightZ:.56,
            warmR:1.018,warmG:.996,warmB:.975
        });
        function buildItemAndBarrierCourse() {
            // NEXT11C21Q: existing 97 barrier core facets gain restrained
            // directional paint depth. No new polygons, lamps, rings or colliders.
            // The original shared C21I weathered paint and physical material
            // are untouched except for reading colors on the existing vertices.
            const obstacleHull = new THREE.MeshStandardMaterial({
                color:0x807b82,metalness:.48,roughness:.74,
                flatShading:true,map:courseHazardPaint,vertexColors:true
            });
            function tintOriginalBarrierCoreFaces(geometry){
                const pos=geometry.getAttribute('position');
                // THREE.PolyhedronGeometry detail 0 is non-indexed, three
                // existing vertices per flat triangular face. No topology edit.
                if(geometry.index||pos.count%3!==0)
                    throw new Error('C21Q original unindexed barrier core required');
                const rgb=new Float32Array(pos.count*3);
                for(let v=0;v<pos.count;v+=3){
                    const mx=(pos.getX(v)+pos.getX(v+1)+pos.getX(v+2))/3;
                    const my=(pos.getY(v)+pos.getY(v+1)+pos.getY(v+2))/3;
                    const mz=(pos.getZ(v)+pos.getZ(v+1)+pos.getZ(v+2))/3;
                    const inv=1/Math.max(1e-6,Math.hypot(mx,my,mz));
                    const facing=Math.max(-1,Math.min(1,inv*(
                        mx*MAP1_C21Q_BARRIER_CORE_DEPTH.lightX+
                        my*MAP1_C21Q_BARRIER_CORE_DEPTH.lightY+
                        mz*MAP1_C21Q_BARRIER_CORE_DEPTH.lightZ
                    )));
                    const face=MAP1_C21Q_BARRIER_CORE_DEPTH.base+
                        MAP1_C21Q_BARRIER_CORE_DEPTH.directional*facing;
                    for(let j=v;j<v+3;j++){
                        rgb[j*3]=face*MAP1_C21Q_BARRIER_CORE_DEPTH.warmR;
                        rgb[j*3+1]=face*MAP1_C21Q_BARRIER_CORE_DEPTH.warmG;
                        rgb[j*3+2]=face*MAP1_C21Q_BARRIER_CORE_DEPTH.warmB;
                    }
                }
                geometry.setAttribute('color',new THREE.BufferAttribute(rgb,3));
                geometry.userData.map1OriginalBarrierCoreDepth='NEXT11C21Q';
                geometry.userData.originalCorePositionsUnchanged=true;
            }
            const obstacleGlow = new THREE.MeshBasicMaterial({
                color:MAP1_C21L_LIGHT_BALANCE.barrierGlow,side:THREE.DoubleSide,
                transparent:true,opacity:MAP1_C21L_LIGHT_BALANCE.barrierGlowOpacity,depthWrite:false
            });
            const obstacleLine = new THREE.LineBasicMaterial({
                color:MAP1_C21L_LIGHT_BALANCE.barrierLine,transparent:true,
                opacity:MAP1_C21L_LIGHT_BALANCE.barrierLineOpacity
            });
            obstacleBlueprints.forEach(([routeProgress, laneX, laneY, radius, type = 'BARRIER'], i) => {
                const g = makeCourseLocalGroup(routeProgress, laneX, laneY);
                if (type === 'WRECK') {
                    const wreckHull = new THREE.MeshStandardMaterial({
                        color:0x81909f,metalness:.48,roughness:.76,
                        flatShading:true,map:courseWreckPaint
                    });
                    const wreckDark = new THREE.MeshStandardMaterial({
                        color:0x526070,metalness:.39,roughness:.80,
                        flatShading:true,map:courseWreckPaint
                    });
                    const glowPanelMat = new THREE.MeshBasicMaterial({
                        color:0x86d1ea,transparent:true,opacity:.73,
                        side:THREE.DoubleSide
                    });
                    const warnLineMat = new THREE.LineBasicMaterial({
                        color:0xffab70,transparent:true,opacity:.88
                    });
                    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.34, radius * 0.46, radius * 1.9, 7, 1), wreckHull);
                    fuselage.rotation.z = Math.PI * 0.5;
                    fuselage.rotation.y = (i % 3) * 0.38;
                    const wingA = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.5, radius * 0.16, radius * 0.54), wreckDark);
                    wingA.position.set(0, radius * 0.14, 0);
                    wingA.rotation.z = 0.32 + (i % 2) * 0.18;
                    const wingB = wingA.clone();
                    wingB.position.y = -radius * 0.2;
                    wingB.rotation.z = -0.58;
                    const shardA = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.56, radius * 0.12, radius * 0.22), wreckHull);
                    shardA.position.set(radius * 0.18, radius * 0.55, radius * 0.24);
                    shardA.rotation.set(0.45, 0.4, 0.8);
                    const shardB = shardA.clone();
                    shardB.position.set(-radius * 0.28, -radius * 0.5, -radius * 0.16);
                    shardB.rotation.set(-0.35, -0.55, -0.46);
                    const panel = new THREE.Mesh(new THREE.PlaneGeometry(radius * 1.6, radius * 0.24), glowPanelMat);
                    panel.position.z = radius * 0.34;
                    panel.rotation.y = Math.PI * 0.5;
                    const wire = new THREE.BufferGeometry().setFromPoints([
                        new THREE.Vector3(-radius * 0.78, 0, 0), new THREE.Vector3(radius * 0.84, 0, 0),
                        new THREE.Vector3(0, -radius * 0.68, 0), new THREE.Vector3(0, radius * 0.68, 0)
                    ]);
                    g.rotation.z += (i % 2 === 0 ? 0.18 : -0.22);
                    g.add(fuselage, wingA, wingB, shardA, shardB, panel, new THREE.LineSegments(wire, warnLineMat));
                } else {
                    // Koyu metal çekirdek + uyarıcı sarı/turuncu çerçeve: asteroidle karışmasın.
                    const coreGeometry=i % 2 === 0 ?
                        new THREE.OctahedronGeometry(radius * 0.85, 0):
                        new THREE.IcosahedronGeometry(radius * 0.82, 0);
                    tintOriginalBarrierCoreFaces(coreGeometry);
                    const core = new THREE.Mesh(coreGeometry,obstacleHull);
                    const front = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.02, 3.5, 7, 40), obstacleGlow);
                    const back = front.clone(); back.position.z = 10;
                    const spokes = new THREE.BufferGeometry().setFromPoints([
                        new THREE.Vector3(-radius * 0.5, -radius * 0.5, 4),new THREE.Vector3(radius * 0.5, radius * 0.5, 4),
                        new THREE.Vector3(radius * 0.5, -radius * 0.5, 4),new THREE.Vector3(-radius * 0.5, radius * 0.5, 4)
                    ]);
                    g.add(core, front, back, new THREE.LineSegments(spokes, obstacleLine));
                }
                staticObstacleGroup.add(g);
                staticObstacles.push({ routeProgress, laneX, laneY, radius, mesh:g, active:true, type,
                    maxDurability:type==='BARRIER'?3:Infinity, durability:type==='BARRIER'?3:Infinity,
                    moveType:'STATIC', driftVx:0, driftVy:0, approachSpeed:0,
                    touchingShips:new Set(),hitTimes:Object.create(null) });
            });
            // NEXT11C21G6: user-approved rollback to the ORIGINAL
            // box silhouette and dimensions. ONLY colors, reflectance,
            // edge/core clarity and restrained spin/pulse are polished.
            // No orbit/ring, floating crystal, extra particles or decals.
            // Three shared geometries for all 49 original pickups.
            const cubeMat=new THREE.MeshStandardMaterial({
                color:0x583895, metalness:.18,
                roughness:MAP1_C21L_LIGHT_BALANCE.rewardRoughness,
                emissive:0x28175e,
                emissiveIntensity:MAP1_C21L_LIGHT_BALANCE.rewardEmissive,
                // C21M: original 34-unit six-face box, only its existing
                // face pigment now responds subtly to the scene lighting.
                vertexColors:true,
                transparent:true, opacity:.82, depthWrite:false
            });
            const cubeEdgeMat=new THREE.LineBasicMaterial({
                color:MAP1_C21L_LIGHT_BALANCE.rewardEdge,
                transparent:true,opacity:MAP1_C21L_LIGHT_BALANCE.rewardEdgeOpacity
            });
            const coreMat=new THREE.MeshBasicMaterial({
                color:MAP1_C21L_LIGHT_BALANCE.rewardCore,
                transparent:true,opacity:MAP1_C21L_LIGHT_BALANCE.rewardCoreOpacity,
                depthTest:false,depthWrite:false
            });
            const cubeGeo=new THREE.BoxGeometry(34,34,34);
            // NEXT11C21M — tonal depth on the ORIGINAL box faces only.
            // Six original faces / 24 existing vertices; zero new geometry,
            // RNG, objects, textures, particles or extra draw calls.
            // +X, -X, +Y, -Y, +Z, -Z; muted mineral-violet reflectance.
            const MAP1_C21M_BOX_FACE_TONES=Object.freeze([
                Object.freeze([1.00,.95,1.04]),
                Object.freeze([.84,.88,.99]),
                Object.freeze([1.12,1.05,1.10]),
                Object.freeze([.78,.80,.91]),
                Object.freeze([1.04,.97,1.08]),
                Object.freeze([.89,.87,1.00])
            ]);
            const cubeFaceColors=new Float32Array(cubeGeo.getAttribute('position').count*3);
            for(let face=0;face<6;face++){
                const rgb=MAP1_C21M_BOX_FACE_TONES[face];
                for(let vertex=0;vertex<4;vertex++){
                    // A barely perceptible upper-face light falloff avoids
                    // flat uniform plastic without painting extra outlines.
                    const upper=vertex<2?1.018:.974;
                    const side=vertex%2===0?1.008:.992;
                    const at=(face*4+vertex)*3;
                    cubeFaceColors[at]=rgb[0]*upper*side;
                    cubeFaceColors[at+1]=rgb[1]*upper*side;
                    cubeFaceColors[at+2]=rgb[2]*upper*side;
                }
            }
            cubeGeo.setAttribute('color',new THREE.BufferAttribute(cubeFaceColors,3));
            cubeGeo.userData.map1OriginalCubeFacetDepth='NEXT11C21M';
            const cubeEdgeGeo=new THREE.EdgesGeometry(
                new THREE.BoxGeometry(36,36,36)
            );
            const coreGeo=new THREE.OctahedronGeometry(9,0);
            itemBlueprints.forEach(([routeProgress,laneX,laneY],i)=>{
                const g=makeCourseLocalGroup(routeProgress,laneX,laneY);
                const cube=new THREE.Mesh(cubeGeo,cubeMat);
                cube.rotation.set(.15,.15,.1);
                cube.name='MAP1_ORIGINAL_REWARD_BOX';
                const edge=new THREE.LineSegments(cubeEdgeGeo,cubeEdgeMat);
                edge.name='MAP1_ORIGINAL_REWARD_EDGES';
                const core=new THREE.Mesh(coreGeo,coreMat);
                core.name='MAP1_ORIGINAL_REWARD_CORE';
                // The central energy must remain visible through the
                // original translucent purple box; don't add geometry.
                core.renderOrder=1;
                edge.renderOrder=2;
                for(const part of [cube,edge,core]){
                    part.userData.visualOnly=true;
                    part.userData.noCollider=true;
                }
                cube.add(core);
                g.add(cube,edge);
                itemBoxGroup.add(g);
                itemBoxes.push({
                    id:`ITEM-${i}`,routeProgress,laneX,laneY,
                    radius:49,mesh:g,claimed:new Set(),spin:cube,
                    edge,core
                });
            });
        }
        buildItemAndBarrierCourse();

        // NEXT11C21R: solely a six-face pigment grade on the EXISTING
        // 8 wreck gate panel/rib/antenna BoxGeometry objects. It keeps the
        // actual opening, collider, C21I weathered paint, and 16 gate
        // children exactly unchanged; no new meshes/lights/particles.
        const MAP1_C21R_GATE_FACE_TONES=Object.freeze([
            1.04,.86,1.08,.83,.98,.90
        ]);
        function tintOriginalGatePanelFaces(geometry){
            const positions=geometry.getAttribute('position');
            if(geometry.type!=='BoxGeometry'||positions.count!==24)
                throw new Error('C21R requires the original 24-vertex gate box');
            const color=new Float32Array(positions.count*3);
            for(let face=0;face<6;face++){
                const tone=MAP1_C21R_GATE_FACE_TONES[face];
                for(let v=0;v<4;v++){
                    const at=(face*4+v)*3;
                    const vertical=v<2?1.012:.988;
                    color[at]=tone*vertical*1.008;
                    color[at+1]=tone*vertical;
                    color[at+2]=tone*vertical*.988;
                }
            }
            geometry.setAttribute('color',new THREE.BufferAttribute(color,3));
            geometry.userData.map1OriginalWreckPanelFaces='NEXT11C21R';
            geometry.userData.sourcePositionsUnchanged=true;
            return geometry;
        }
        function buildDerelictBulkheads() {
            // Same original solid gate panels and unchanged traversable
            // cutouts. Shared worn 64px paint gives the huge surfaces
            // nuanced tonality, not an additional obstacle/3D part.
            const hull = new THREE.MeshStandardMaterial({
                color:0x788797,metalness:.51,roughness:.76,
                flatShading:true,map:courseWreckPaint,vertexColors:true
            });
            const plating = new THREE.MeshStandardMaterial({
                color:0x445364,metalness:.37,roughness:.79,
                flatShading:true,map:courseWreckPaint,vertexColors:true
            });
            const accent = new THREE.MeshBasicMaterial({
                color:0xffa666,transparent:true,opacity:.83
            });
            const guidance = new THREE.LineBasicMaterial({
                color:0x8bd9e9,transparent:true,opacity:.83
            });
            for (let i=0;i<chokepointPlan.length;i++) {
                const [distance,mode] = chokepointPlan[i];
                const localRadius=getCorridorRadiusAt(distance);
                const gate=upcomingWreckGate(distance,1);
                const hx=gate.clearX, hy=gate.clearY, ox=gate.laneX, oy=gate.laneY;
                const outer=localRadius+30, depth=165;
                const g=makeCourseLocalGroup(distance,0,0);
                staticObstacleGroup.add(g);
                // Paneller açıklığın çevresindeki DÖRT ayrı katı bölgedir.
                // Sınırlayıcı kutular ile görünen metal geometrisi birebir eşleşir.
                const panels=[
                    {x:(-outer+ox-hx)/2,y:0,w:outer+ox-hx,h:2*outer},
                    {x:(ox+hx+outer)/2,y:0,w:outer-ox-hx,h:2*outer},
                    {x:ox,y:(oy+hy+outer)/2,w:2*hx,h:outer-oy-hy},
                    {x:ox,y:(-outer+oy-hy)/2,w:2*hx,h:outer+oy-hy}
                ];
                const parts=[];
                panels.forEach((a,j)=>{
                    const mesh = new THREE.Mesh(tintOriginalGatePanelFaces(new THREE.BoxGeometry(a.w,a.h,depth)),hull);
                    mesh.position.set(a.x,a.y,0);
                    g.add(mesh);
                    // Panellerin dışına çıkan çapraz zırh parçaları; geçidin içine uzanmaz.
                    const plate = new THREE.Mesh(tintOriginalGatePanelFaces(new THREE.BoxGeometry(a.w*0.82,a.h*0.73,14)),plating);
                    plate.position.set(a.x,a.y,-depth/2-8);
                    g.add(plate);
                    if(j<2){
                        const rib=new THREE.Mesh(tintOriginalGatePanelFaces(new THREE.BoxGeometry(12,a.h*0.9,depth+12)),plating);
                        rib.position.set(a.x,a.y,0);g.add(rib);
                    }
                    const pos=makeCourseLocalGroup(distance,a.x,a.y).position;
                    parts.push({routeProgress:distance,laneX:a.x,laneY:a.y,
                        halfX:a.w/2,halfY:a.h/2,halfDepth:depth/2,
                        radius:Math.hypot(a.w,a.h)/2,mesh:{position:pos},
                        type:'WRECK_BOX',moveType:'STATIC',active:true,
                        touchingShips:new Set(),hitTimes:Object.create(null)});
                });
                // Görünür geçiş çerçevesi; bonus halkası değil, parçalı geminin boş kapısı.
                const outline=new THREE.BufferGeometry().setFromPoints([
                    new THREE.Vector3(ox-hx,oy-hy,-depth/2-12),new THREE.Vector3(ox+hx,oy-hy,-depth/2-12),
                    new THREE.Vector3(ox+hx,oy-hy,-depth/2-12),new THREE.Vector3(ox+hx,oy+hy,-depth/2-12),
                    new THREE.Vector3(ox+hx,oy+hy,-depth/2-12),new THREE.Vector3(ox-hx,oy+hy,-depth/2-12),
                    new THREE.Vector3(ox-hx,oy+hy,-depth/2-12),new THREE.Vector3(ox-hx,oy-hy,-depth/2-12)
                ]);
                g.add(new THREE.LineSegments(outline,guidance));
                for(let k=0;k<4;k++) {
                    const warning = new THREE.Mesh(new THREE.BoxGeometry(16,9,30),accent);
                    warning.position.set((k%2?1:-1)*(hx+35),oy+(k<2?hy:-hy),-depth/2-5);
                    g.add(warning);
                }
                // Köprü iskeleti/hasarlı anten silueti (kolidere dahil olmayan DIŞ süs).
                const antenna=new THREE.Mesh(tintOriginalGatePanelFaces(new THREE.BoxGeometry(14,48,125)),plating);
                antenna.position.set(-outer+26,0,10);antenna.rotation.z=0.21;
                g.add(antenna);
                wreckageModules.push({distance,mode,group:g,parts,opening:{x:ox,y:oy,hx,hy}});
                staticObstacles.push(...parts);
            }
        }
        buildDerelictBulkheads();
