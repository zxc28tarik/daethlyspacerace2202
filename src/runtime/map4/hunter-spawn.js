        const enemies = [];
        const racers = [];
        const playerLasers = [];
        const enemyProjectiles = [];
        const particles = [];
        const floatingTexts = [];

        const enemyHullMat = new THREE.MeshStandardMaterial({ color: 0x2b2d3c, metalness: 0.7, roughness: 0.35, flatShading: true });
        const enemyWingMat = new THREE.MeshStandardMaterial({ color: 0xd9381e, metalness: 0.5, roughness: 0.4, flatShading: true });
        const racerWingMat = new THREE.MeshStandardMaterial({ color: 0x00e5ff, metalness: 0.6, roughness: 0.3, flatShading: true });
        const engineFlareMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
        const racerFlareMat = new THREE.MeshBasicMaterial({ color: 0x00ffcc });

        function createEnemyFighterMesh(isElite = false, isRacer = false, liveryIndex = 0) {
            const group = new THREE.Group();
            const fuselage = new THREE.Mesh(new THREE.ConeGeometry(2.6, 11, 4), enemyHullMat);
            fuselage.rotation.x = Math.PI / 2;
            fuselage.rotation.y = Math.PI / 4;

            let wingMat = enemyWingMat;
            if (isRacer) wingMat = racerWingMat;
            else if (isElite) wingMat = new THREE.MeshStandardMaterial({ color: 0xffaa00, flatShading: true });

            const wings = new THREE.Mesh(
                new THREE.BoxGeometry(isElite || isRacer ? 16 : 13, 0.45, 4.5),
                wingMat
            );
            wings.position.z = -1.2;

            // Çift İtici Motor Parlaması
            const engL = new THREE.Mesh(new THREE.SphereGeometry(0.85, 6, 6), isRacer ? racerFlareMat : engineFlareMat);
            engL.position.set(-1.6, 0, -4.5);
            const engR = engL.clone();
            engR.position.x = 1.6;

            group.add(fuselage, wings, engL, engR);
            if(state.activeMap===MAP_MODES.MAP4)h4EnrichFighter(group,isElite,isRacer,liveryIndex);
            const scale = isRacer ? 1.45 : (isElite ? 1.55 : 1.25);
            group.scale.setScalar(scale);
            return group;
        }


        // H4-02 — dedicated hunt targets; never share enemy/racer collections or combatEnabled.
        // Harita 1'i etkilemez: all setup, movement and damage are map4-gated.
        const MAP4_HUNTERS = Object.freeze({
            count: 8, basicHp: 24, eliteHp: 48, laserDamage: 12,
            spawnMinAhead: 600, spawnMaxAhead: 1750, respawnDelay: 1.6
        });
        const MAP4_HUNTER_TARGETING=Object.freeze({
            maxLockDistance:760, maxAutoAimPixels:52, projectileRange:980,
            visualScale:1.7, projectileSpeed:2050
        });
        const hunterTargets = [];
        const hunterCounters = { spawned: 0, destroyed: 0, escaped: 0 };

        function disposeHunterMesh(mesh) {
            scene.remove(mesh);
            const geometries = new Set();
            mesh.traverse(part => {
                if (part.geometry && !geometries.has(part.geometry) &&
                        !h4Gfx05SharedGeometries.has(part.geometry)) {
                    geometries.add(part.geometry);
                    part.geometry.dispose();
                }
                const mats = Array.isArray(part.material) ? part.material : [part.material];
                for (const mat of mats) {
                    // Hull, common wings and exhaust are shared with the existing game.
                    if (mat && mat !== enemyHullMat && mat !== enemyWingMat &&
                            mat !== engineFlareMat &&
                            !h4Gfx05SharedMaterials.has(mat) && mat.dispose) mat.dispose();
                }
            });
        }
        function clearHunterTargets() {
            clearHunterRivalShots();
            for (const target of hunterTargets) disposeHunterMesh(target.mesh);
            hunterTargets.length = 0;
            hunterCounters.spawned = 0;
            hunterCounters.destroyed = 0;
            hunterCounters.escaped = 0;
        }
        function setHunterWorldPosition(target) {
            const frame = getRaceFrameAtDistance(target.routeProgress);
            target.mesh.position.copy(frame.center)
                .addScaledVector(frame.right, target.laneX)
                .addScaledVector(frame.up, target.laneY);
            const noseDirection = target.mesh.position.clone().addScaledVector(frame.tangent, 30);
            target.mesh.up.copy(frame.up);
            target.mesh.lookAt(noseDirection);
        }
        function spawnHunterTarget(target, slot = 0) {
            // Spawn for the active pack, not only for the player (who may have finished).
            const activeProgress = racers.filter(r=>!r.finished && !r.dnf)
                .map(r=>r.routeProgress);
            if(!state.finished && !state.playerDNF) activeProgress.push(state.routeProgress);
            if(!activeProgress.length) return false;
            activeProgress.sort((a,b)=>a-b);
            const anchorProgress=activeProgress[Math.floor(activeProgress.length/2)];
            const room = RACE_ROUTE_NOMINAL_DISTANCE - anchorProgress;
            if (room <= 180) return false;
            const arenaActive=state.map4ArenaStarted &&
                state.map4ArenaElapsed<MAP4_PHASES.arenaSeconds;
            const maxAhead = Math.min(arenaActive?1200:MAP4_HUNTERS.spawnMaxAhead, Math.max(100, room - 85));
            const minAhead = Math.min(arenaActive?180:MAP4_HUNTERS.spawnMinAhead, maxAhead);
            const ahead = minAhead + Math.random() * Math.max(0, maxAhead - minAhead);
            const arenaPocket=arenaActive?h4ArenaPocketForSlot(slot):null;
            target.arenaPocketId=arenaPocket?arenaPocket.id:null;
            target.routeProgress = arenaActive ?
                MAP4_PHASES.introEnd +
                    arenaPocket.minAhead +
                    (slot%3)*((arenaPocket.maxAhead-arenaPocket.minAhead)/3):
                Math.min(RACE_ROUTE_NOMINAL_DISTANCE - 60, anchorProgress + ahead);
            const radius = getCorridorRadiusAt(target.routeProgress) * (0.26 + 0.36 * Math.random());
            const angle = ((slot * 2.399963) + Math.random() * 0.8) % (Math.PI * 2);
            const canyonHunt=state.activeMap===MAP_MODES.MAP4 &&
                !state.map4ArenaStarted &&
                anchorProgress<H4_CANYON.end && slot%4!==3;
            const industryHunt=state.activeMap===MAP_MODES.MAP4 &&
                state.map4ArenaStarted && !arenaActive &&
                anchorProgress>=MAP4_PHASES.introEnd &&
                anchorProgress<MAP4_PHASES.industryEnd && slot%4!==3;
            target.baseLaneX=arenaPocket ?
                arenaPocket.side+(slot%3-1)*115 :
                industryHunt?H4_INDUSTRY.huntCenter+(slot%3-1)*190:
                canyonHunt?H4_CANYON.huntCenter+(slot%3-1)*210:
                    Math.cos(angle)*radius;
            target.baseLaneY=arenaPocket ?
                arenaPocket.altitude+(slot%2?-60:95):
                industryHunt?(slot%2?350:250):
                canyonHunt?(slot%2===0?120:-90):
                    Math.sin(angle)*radius;
            target.laneX = target.baseLaneX;
            target.laneY = target.baseLaneY;
            // Some old pocket slots begin inside the new tower grid.
            // Clear the spawn vertically; city collision remains authoritative.
            if(arenaActive&&h4CityArenaColliders.some(box=>
                h4SegmentBoxHit({routeProgress:target.routeProgress,
                    laneX:target.laneX,laneY:target.laneY},
                    {routeProgress:target.routeProgress,
                    laneX:target.laneX,laneY:target.laneY},box,target.radius+9)))
                target.baseLaneY=target.laneY=620;
            target.cityAvoidanceTurns=0;
            target.weavePhase = Math.random() * Math.PI * 2;
            target.moveSpeed = arenaActive ? 75+slot%3*22 : 260+Math.random()*180;
            target.arenaDirection=Math.random()<0.5?-1:1;
            target.weaveSpeed = 0.7 + Math.random() * 0.65;
            target.hp = target.maxHp;
            target.alive = true;
            target.respawnTimer = 0;
            target.mesh.visible = true;
            setHunterWorldPosition(target);
            hunterCounters.spawned++;
            return true;
        }
        function beginHunterRespawn(target, escaped = false) {
            if (!target.alive) return;
            target.alive = false;
            target.mesh.visible = false;
            target.hp = 0;
            target.respawnTimer = MAP4_HUNTERS.respawnDelay;
            if (escaped) hunterCounters.escaped++;
            if (state.lockedTarget &&
                (state.lockedTarget.source || state.lockedTarget) === target) state.lockedTarget = null;
            if (state.lastLockedTarget &&
                (state.lastLockedTarget.source || state.lastLockedTarget) === target) state.lastLockedTarget = null;
        }
        function initializeHunterTargets() {
            clearHunterTargets();
            if (state.activeMap !== MAP_MODES.MAP4 || !state.running) return;
            for (let i = 0; i < MAP4_HUNTERS.count; i++) {
                const elite = i % 4 === 3;
                const mesh = createEnemyFighterMesh(elite, false);
                // Scale visuals *and* true projectile collision together.
                mesh.scale.multiplyScalar(MAP4_HUNTER_TARGETING.visualScale);
                const target = {
                    id: 'H4-HUNTER-' + (i + 1),
                    mesh, isElite: elite, maxHp: elite ? MAP4_HUNTERS.eliteHp : MAP4_HUNTERS.basicHp,
                    hp: 0, radius: (elite ? 21 : 16)*MAP4_HUNTER_TARGETING.visualScale,
                    alive: false, respawnTimer: 0,
                    routeProgress: 0, laneX: 0, laneY: 0, baseLaneX: 0, baseLaneY: 0,
                    weavePhase: 0, moveSpeed: 0, weaveSpeed: 0
                };
                hunterTargets.push(target);
                scene.add(mesh);
                spawnHunterTarget(target, i);
            }
        }
