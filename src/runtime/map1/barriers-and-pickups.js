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
