        function spawnEnemyWave(count = 6) {
            for (let i = 0; i < count; i++) {
                const isElite = Math.random() < 0.25;
                const mesh = createEnemyFighterMesh(isElite, false);

                // Görünmez boru (tünel) sınırları içinde önde doğuş
                const angle = Math.random() * Math.PI * 2;
                const r = Math.random() * (state.tubeRadius * 0.78);
                mesh.position.set(
                    Math.cos(angle) * r,
                    Math.sin(angle) * r,
                    state.pos.z - 320 - Math.random() * 420
                );
                scene.add(mesh);

                enemies.push({
                    mesh,
                    hp: isElite ? 40 : 20,
                    maxHp: isElite ? 40 : 20,
                    isElite,
                    radius: isElite ? 13.5 : 10.5,
                    // Yavaşlatılmış düşman hızı (vurması daha keyifli ve dengeli)
                    vel: new THREE.Vector3(0, 0, -(95 + Math.random() * 30)),
                    weavePhase: Math.random() * Math.PI * 2,
                    weaveSpeed: 0.75 + Math.random() * 0.65,
                    fireTimer: 2.0 + Math.random() * 2.5
                });
            }
        }

        function spawnBossCruiser() {
            if (!state.combatEnabled || state.bossActive) return;
            state.bossActive = true;
            showCenterAnnouncement("WARNING // CAPITAL SHIP DETECTED", "COMMAND CRUISER 'RED EYE'");
            document.getElementById('boss-hud').classList.remove('hidden');

            const bossGroup = new THREE.Group();
            const hull = new THREE.Mesh(
                new THREE.BoxGeometry(95, 28, 220),
                new THREE.MeshStandardMaterial({ color: 0x3a1824, metalness: 0.75, roughness: 0.3, flatShading: true })
            );
            const bridge = new THREE.Mesh(
                new THREE.BoxGeometry(36, 32, 55),
                new THREE.MeshStandardMaterial({ color: 0x661122, flatShading: true })
            );
            bridge.position.set(0, 24, -20);

            const coreGlow = new THREE.Mesh(
                new THREE.OctahedronGeometry(14, 1),
                new THREE.MeshBasicMaterial({ color: 0xff2244 })
            );
            coreGlow.position.set(0, 0, 95);

            bossGroup.add(hull, bridge, coreGlow);

            const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(playerRig.quaternion);
            bossGroup.position.copy(state.pos).add(forward.multiplyScalar(680));
            scene.add(bossGroup);

            state.boss = {
                mesh: bossGroup,
                core: coreGlow,
                hp: 900,
                maxHp: 900,
                radius: 75,
                fireTimer: 1.2,
                angle: 0
            };
        }

