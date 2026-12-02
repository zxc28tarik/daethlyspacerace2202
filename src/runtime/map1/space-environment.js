        // NO new geometry or particles, NO new Math.random calls, identical
        // star positions, nebula shapes, camera/physics and C21L star size.
        const MAP1_C21S_ORIGINAL_SPACE_GRADE=Object.freeze({
            starPalette:Object.freeze([0xf2f6ff,0x9ec6e5,0xd1b3d9,0xe8c39b]),
            nebulaPalette:Object.freeze([
                0x75315f,0xb75178,0xc77b54,0x345b91,0x4c3492
            ]),
            primary:0.89,quiet:0.73,highlight:1.0
        });
        const starGeo = new THREE.BufferGeometry();
        const starCount = 2600;
        const starPositions = new Float32Array(starCount * 3);
        const starColors = new Float32Array(starCount * 3);
        const starPaletteBins = new Uint8Array(starCount);
        const starPalette=MAP1_C21S_ORIGINAL_SPACE_GRADE.starPalette
            .map(value=>new THREE.Color(value));
        for (let i = 0; i < starCount; i++) {
            starPositions[i * 3] = (Math.random() - 0.5) * 3600;
            starPositions[i * 3 + 1] = (Math.random() - 0.5) * 3600;
            starPositions[i * 3 + 2] = (Math.random() - 0.5) * 3600;

            // Same fourth original random draw per star, same palette bin.
            // Deterministic luminance gives depth without adding stars.
            const bin=Math.floor(Math.random()*starPalette.length);
            starPaletteBins[i]=bin;
            const c=starPalette[bin];
            const brightness=i%13===0?MAP1_C21S_ORIGINAL_SPACE_GRADE.highlight:
                i%5===0?MAP1_C21S_ORIGINAL_SPACE_GRADE.quiet:
                MAP1_C21S_ORIGINAL_SPACE_GRADE.primary;
            starColors[i * 3] = c.r*brightness;
            starColors[i * 3 + 1] = c.g*brightness;
            starColors[i * 3 + 2] = c.b*brightness;
        }
        starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
        starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
        const starField = new THREE.Points(
            starGeo,
            new THREE.PointsMaterial({ size: MAP1_C21L_LIGHT_BALANCE.starSize, vertexColors: true, transparent: true, opacity: MAP1_C21L_LIGHT_BALANCE.starOpacity })
        );
        starField.userData.map1OriginalStarPaletteBins=starPaletteBins;
        starField.userData.map1VisualGrade='NEXT11C21S';
        scene.add(starField);

        // Same 38 original nebula spheres/positions/radius/opacity.
        const nebulaGroup = new THREE.Group();
        const nebulaColors = MAP1_C21S_ORIGINAL_SPACE_GRADE.nebulaPalette;
        // NEXT11C21K: the same 38 original nebula shapes remain in the
        // same positions, but subtler opacity reduces huge overlapping
        // foreground clouds that masked the track/hazard silhouettes.
        const MAP1_C21K_NEBULA_OPACITY=0.062;
        for (let i = 0; i < 38; i++) {
            const nebMat = new THREE.MeshBasicMaterial({
                color: nebulaColors[i % nebulaColors.length],
                transparent: true,
                opacity: MAP1_C21K_NEBULA_OPACITY,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            });
            const nebMesh = new THREE.Mesh(new THREE.SphereGeometry(260 + Math.random() * 420, 12, 12), nebMat);
            nebMesh.position.set(
                (Math.random() - 0.5) * 3200,
                (Math.random() - 0.5) * 2200,
                (Math.random() - 0.5) * 3200
            );
            nebulaGroup.add(nebMesh);
        }
        scene.add(nebulaGroup);

        // Uzay İstasyonu Silüetleri ve Asteroit Kuşağı (Boru İçi Engeller)
        const asteroids = [];
        // NEXT11C21H — strictly visual meteor refinement. Keep each
        // ORIGINAL dodecahedron vertex, radius, placement and collider.
        // Stone facets use class-specific natural mineral tones instead of
        // toy-like uniform lavender and sharp cyan wire silhouettes.
        const asteroidMaterials = {
            SMALL: new THREE.MeshStandardMaterial({
                color:MAP1_C21K_DISTANCE_GRADE.smallColor,roughness:.91,metalness:.035,
                flatShading:true,vertexColors:true,emissive:0x070a10
            }),
            MEDIUM: new THREE.MeshStandardMaterial({
                color:MAP1_C21K_DISTANCE_GRADE.mediumColor,roughness:.93,metalness:.045,
                flatShading:true,vertexColors:true,emissive:0x09080d
            }),
            LARGE: new THREE.MeshStandardMaterial({
                color:MAP1_C21K_DISTANCE_GRADE.largeColor,roughness:.94,metalness:.055,
                flatShading:true,vertexColors:true,emissive:0x100907
            })
        };
        // Each variant retains a faint rock edge cue, not a neon outline.
        const asteroidEdgeMaterials={
            SMALL:new THREE.LineBasicMaterial({
                color:0xb0c2ce,transparent:true,opacity:.18,
                depthWrite:false
            }),
            MEDIUM:new THREE.LineBasicMaterial({
                color:0xb1a6b9,transparent:true,opacity:.17,
                depthWrite:false
            }),
            LARGE:new THREE.LineBasicMaterial({
                color:0xc3a799,transparent:true,opacity:.17,
                depthWrite:false
            })
        };
        // NEXT11C21P: more coherent natural rock facet relief in the
        // EXISTING non-indexed vertex pigment, NOT an outline, geometry or
        // physical bump. Static object-space face orientation avoids random
        // spotty colors and reveals the same mineral faces in the chase camera.
        const MAP1_C21P_METEOR_RELIEF=Object.freeze({
            strength:.19,normalX:.25,normalY:.89,normalZ:.38
        });
        // Stable per-face pigment: NO Math.random calls, so no change to
        // track placement, sizes, AI, damage or procedural race seeding.
        // Geometry positions are untouched. Every non-indexed triangle
        // gets one nuanced tone: shaded mineral patches with no 3D clutter.
        function tintAsteroidFacets(geometry,meteorIndex,sizeClass){
            const positions=geometry.getAttribute('position');
            const colors=new Float32Array(positions.count*3);
            const floorTone={SMALL:.79,MEDIUM:.74,LARGE:.72}[sizeClass];
            const strata={SMALL:.06,MEDIUM:.10,LARGE:.13}[sizeClass];
            const pointA=new THREE.Vector3(),pointB=new THREE.Vector3(),
                pointC=new THREE.Vector3(),faceNormal=new THREE.Vector3(),
                edgeAB=new THREE.Vector3(),edgeAC=new THREE.Vector3();
            const hash=(n)=>{
                const x=Math.sin(n*12.9898+78.233)*43758.5453;
                return x-Math.floor(x);
            };
            for(let vertex=0;vertex<positions.count;vertex+=3){
                const p=vertex*3,face=vertex/3;
                const mix=hash((meteorIndex+1)*59.3+face*1.83);
                const mineral=hash((meteorIndex+1)*11.7+face*.37);
                // Existing triangle coordinates only: the direction of a
                // natural mineral face changes pigment but NOT its normal,
                // size, position, material, collider, or rendering pass.
                pointA.fromBufferAttribute(positions,vertex);
                pointB.fromBufferAttribute(positions,vertex+1);
                pointC.fromBufferAttribute(positions,vertex+2);
                edgeAB.subVectors(pointB,pointA);
                edgeAC.subVectors(pointC,pointA);
                faceNormal.crossVectors(edgeAB,edgeAC).normalize();
                const directional=Math.max(-1,Math.min(1,
                    faceNormal.x*MAP1_C21P_METEOR_RELIEF.normalX+
                    faceNormal.y*MAP1_C21P_METEOR_RELIEF.normalY+
                    faceNormal.z*MAP1_C21P_METEOR_RELIEF.normalZ));
                const faceRelief=1+MAP1_C21P_METEOR_RELIEF.strength*directional;
                const tone=(floorTone+.31*mix)*faceRelief;
                const streak=mineral>.83?strata:0;
                const rust=sizeClass==='LARGE'?.042:0;
                for(let k=vertex;k<Math.min(vertex+3,positions.count);k++){
                    const color=k*3;
                    colors[color]=tone*(1+rust+streak*.75);
                    colors[color+1]=tone*(1-streak*.30);
                    colors[color+2]=tone*(1+streak*.65);
                }
            }
            geometry.setAttribute('color',
                new THREE.BufferAttribute(colors,3));
            geometry.userData.map1MineralSurface='C21H_FACET_TINT';
            geometry.userData.map1DirectionalFacetRelief='NEXT11C21P';
            geometry.userData.sourceVertexPositionsUnchanged=true;
        }
        const driftTailMat = new THREE.LineBasicMaterial({ color: 0x63e9ff, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false });
        const approachTailMat = new THREE.LineBasicMaterial({ color: 0xffac66, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
        for (let i = 0; i < 320; i++) {
            // Boyut sınıfları: ~%40 Küçük (10–20), ~%40 Orta (21–38), ~%20 Büyük (39–62)
            let sizeClass = 'SMALL';
            let radius = 15;
            const mod = i % 5;
            if (mod === 0 || mod === 1) {
                sizeClass = 'SMALL';
                radius = 10 + Math.random() * 10;
            } else if (mod === 2 || mod === 3) {
                sizeClass = 'MEDIUM';
                radius = 21 + Math.random() * 17;
            } else {
                sizeClass = 'LARGE';
                radius = 39 + Math.random() * 23;
            }

            radius *= ASTEROID_SIZE_SCALE;
            const rockGeometry=new THREE.DodecahedronGeometry(radius,1);
            tintAsteroidFacets(rockGeometry,i,sizeClass);
            const ast = new THREE.Mesh(rockGeometry, asteroidMaterials[sizeClass]);
            ast.name='MAP1_ORIGINAL_METEOR_REFINED';
            ast.userData.visualRefinement='NEXT11C21H';
            ast.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
            const edgeGlow = new THREE.LineSegments(
                new THREE.EdgesGeometry(ast.geometry,25),
                asteroidEdgeMaterials[sizeClass]
            );
            edgeGlow.name='MAP1_METEOR_SOFT_FACET_EDGES';
            edgeGlow.userData.visualOnly=true;
            edgeGlow.userData.noCollider=true;
            ast.add(edgeGlow);
            scene.add(ast);
            const movementTail = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), driftTailMat);
            movementTail.frustumCulled = false;
            movementTail.visible = false;
            scene.add(movementTail);
            asteroids.push({
                movementTail,
                mesh: ast,
                sizeClass,
                radius,
                rotSpeed: (Math.random() - 0.5) * 0.8,
                routeProgress: 0,
                laneX: 0,
                laneY: 0,
                moveType: 'STATIC',
                driftVx: 0,
                driftVy: 0,
                approachSpeed: 0,
                baseLaneX: 0,
                baseLaneY: 0,
                motionAxisX: 1,
                motionAxisY: 0,
                motionAmplitude: 0,
                motionPhase: 0,
                motionRate: 0,
                active: true,
                durability: sizeClass === 'SMALL' ? 1 : (sizeClass === 'MEDIUM' ? 3 : Infinity),
                maxDurability: sizeClass === 'SMALL' ? 1 : (sizeClass === 'MEDIUM' ? 3 : Infinity),
                touchingShips: new Set(),
                hitTimes: Object.create(null)
            });
        }

        // Arka Plandaki Dev Uzay Kalesi / İstasyonu (Görseldeki Silüet)
        const stationGroup = new THREE.Group();
        const stHullMat = new THREE.MeshStandardMaterial({ color: 0x1c2238, roughness: 0.5, metalness: 0.7, flatShading: true });
        const mainSpine = new THREE.Mesh(new THREE.BoxGeometry(750, 75, 110), stHullMat);
        stationGroup.add(mainSpine);
        for (let i = -3; i <= 3; i++) {
            const tower = new THREE.Mesh(new THREE.BoxGeometry(45, 220 + Math.abs(i) * 25, 65), stHullMat);
            tower.position.set(i * 95, 60, 0);
            stationGroup.add(tower);
        }
        stationGroup.position.set(-180, 120, -1350);
        stationGroup.rotation.z = 0.18;
        stationGroup.rotation.y = 0.35;
        scene.add(stationGroup);

        // Bitiş Çizgisi Neon Halkası (z = -50000)
        const finishGateGroup = new THREE.Group();
        const finishRingOuter = new THREE.Mesh(
            new THREE.TorusGeometry(state.tubeRadius * 1.05, 6, 16, 64),
            new THREE.MeshBasicMaterial({ color: 0x00f3ff })
        );
        const finishRingInner = new THREE.Mesh(
            new THREE.TorusGeometry(state.tubeRadius * 0.96, 3, 16, 64),
            new THREE.MeshBasicMaterial({ color: 0x00ff88 })
        );
        finishGateGroup.add(finishRingOuter, finishRingInner);
        finishGateGroup.position.set(0, 0, state.finishZ);
        scene.add(finishGateGroup);

        // Harita 1 Virajlı Yarış Rotası Altyapısı (AI-05)
