        function disposeRacerMesh(r) {
            scene.remove(r.mesh);
            const geometries = new Set();
            r.mesh.traverse(child => {
                if (child.geometry && !geometries.has(child.geometry) &&
                        !h4Gfx05SharedGeometries.has(child.geometry)) {
                    geometries.add(child.geometry);
                    child.geometry.dispose();
                }
            });
            // Each pilot's exhaust material is private; shared hull materials remain.
            if (r.speedTrailGroup && r.speedTrailGroup.children.length) {
                const exhaustMat = r.speedTrailGroup.children[0].material;
                if (exhaustMat && exhaustMat.dispose) exhaustMat.dispose();
            }
        }
        function spawnRacerFleet() {
            racers.forEach(disposeRacerMesh);
            racers.length = 0;
            const racerNames = ["VIPER-01", "NOVA-X", "CYBER-7", "BLAZE-9", "ZERO-G"];
            // Map4-specific pilot behavior; Map1 racing profiles stay unchanged.
            const map4Styles=['SPRINTER','HUNTER','BALANCED','ELITE','CAUTIOUS'];
            // B — Dört Pilot Karakter Profili Dağılımı: 1 SPEED, 2 BALANCED, 1 CAUTIOUS, 1 AGGRESSIVE
            const racerProfiles = ["SPEED", "BALANCED", "CAUTIOUS", "AGGRESSIVE", "BALANCED"];
            const startFrame = getRaceFrameAtDistance(0);
            for (let i = 0; i < 5; i++) {
                const mesh = createEnemyFighterMesh(false, true, i);
                const angle = (i / 5) * Math.PI * 2;
                const rad = state.activeMap===MAP_MODES.MAP4 ?
                    240+i*68 : 50+Math.random()*110;
                const startLaneX = Math.cos(angle) * rad;
                const startLaneY = Math.sin(angle) * rad;

                mesh.position.copy(startFrame.center)
                    .addScaledVector(startFrame.right, startLaneX)
                    .addScaledVector(startFrame.up, startLaneY);

                // Başlangıç noktasından makul ölçüde farklı ve koridor sınırları içinde hedef koordinat belirle
                const targetAngle = angle + (0.65 + Math.random() * 1.1) * (i % 2 === 0 ? 1 : -1);
                const targetRad = state.activeMap===MAP_MODES.MAP4 ?
                    580+i*95 :
                    Math.min(state.tubeRadius * 0.78, Math.max(45, 75 + ((i * 37) % 115)));
                const targetX = Math.cos(targetAngle) * targetRad;
                const targetY = Math.sin(targetAngle) * targetRad;

                // Ölçeği değiştirmeden rakiplerin gerçek hızını görselleştiren çift egzoz izi.
                const speedTrailGroup = new THREE.Group();
                const trailColors = [0x00f3ff, 0x80e7ff, 0x00ffc8, 0xffad6c, 0x9c9bff];
                const speedTrailMaterial = new THREE.MeshBasicMaterial({ color: trailColors[i], transparent: true, opacity: 0.74, blending: THREE.AdditiveBlending, depthWrite: false });
                for (const side of [-1, 1]) {
                    const streak = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 17), speedTrailMaterial);
                    streak.position.set(side * 1.6, 0, -14.5);
                    speedTrailGroup.add(streak);
                }
                mesh.add(speedTrailGroup);
                scene.add(mesh);
                racers.push({
                    speedTrailGroup,
                    name: racerNames[i],
                    profile: racerProfiles[i],
                    mesh,
                    hp: 38,
                    maxHp: 38,
                    shield: 100,
                    lastCourseImpactAt: -Infinity,
                    boundaryLevel: 0,
                    boundaryFactor: 1,
                    boundaryDamageRate: 0,
                    boundarySide: 'NONE',
                    boundaryDamageTotal: 0,
                    isRacer: true,
                    radius: 12.5,
                    baseSpeed: state.baseSpeed,
                    currentSpeed: state.baseSpeed,
                    energy: 100,
                    isBoosting: false,
                    isBraking: false,
                    boostDecisionTimer: 0.25 + (i * 0.12),
                    draftStrength: 0,
                    draftEnergyEarned: 0,
                    aiStats: {boostSeconds:0, brakeSeconds:0, laneChanges:0, obstacleHits:0, wreckHits:0, contacts:0, distance:0},
                    itemTurboTimer: 0,
                    powerShieldTimer: 0,
                    routeProgress: 0,
                    finished: false,
                    finishTime: null,
                    dnf: false,
                    laneX: startLaneX,
                    laneY: startLaneY,
                    weavePhase: Math.random() * Math.PI * 2,
                    weaveSpeed: 0.9 + Math.random() * 0.8,
                    targetX,
                    targetY,
                    avoidAsteroid: null,
                    avoidTargetX: targetX,
                    avoidTargetY: targetY,
                    overtakeTarget: null,
                    overtakeTargetX: targetX,
                    overtakeTargetY: targetY,
                    overtakeHoldTimer: 0,
                    vx: 0,
                    vy: 0,
                    bankAngle: 0,
                    fireTimer: 2.2 + Math.random() * 2.5,
                    hunterPilotIndex: i,
                    hunterStrategy: map4Styles[i],
                    hunterFireCooldown: (i + 1) * 0.06,
                    hunterAimTargetId: null,
                    hunterKills: 0,
                    hunterScore: 0,
                    hunterPocketKills:{CENTER:0,WRECK:0,DEFENSE:0},
                    hunterHits: 0,
                    hunterShots: 0
                });
            }
        }

