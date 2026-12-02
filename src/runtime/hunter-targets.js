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
        // CITY06: collision-aware hunter steering in phase 2 only.
        // Try a short lateral dodge, then a rooftop climb. The swept test
        // prevents passing through a facade between successive frames.
        function h4City06HunterAvoid(previous,proposed,hunter){
            if(!h4CityArenaColliders.length)return proposed;
            const blocked=point=>h4CityArenaColliders.some(box=>
                h4SegmentBoxHit(previous,point,box,hunter.radius+9));
            if(!blocked(proposed))return proposed;
            const sideSign=previous.laneX<0?-1:1;
            const sideSteps=[-180,180,-360,360];
            for(const offset of sideSteps){
                const point={...proposed,
                    laneX:THREE.MathUtils.clamp(previous.laneX+
                        offset*sideSign,-1750,1750),
                    laneY:previous.laneY};
                if(!blocked(point))return point;
            }
            for(const elevation of [90,180,360,620]){
                const point={...proposed,
                    laneX:previous.laneX,
                    laneY:Math.max(previous.laneY,elevation)};
                if(!blocked(point))return point;
            }
            // Turn away from the obstruction instead of phasing through it.
            hunter.arenaDirection*=-1;
            hunter.cityAvoidanceTurns=(hunter.cityAvoidanceTurns||0)+1;
            return {...previous};
        }
        function updateHunterTargets(dt) {
            if (state.activeMap !== MAP_MODES.MAP4 || !state.running) return;
            for (let i = 0; i < hunterTargets.length; i++) {
                const target = hunterTargets[i];
                if (!target.alive) {
                    target.respawnTimer = Math.max(0, target.respawnTimer - dt);
                    if (target.respawnTimer === 0) spawnHunterTarget(target, i);
                    continue;
                }
                const arenaActive=state.map4ArenaStarted &&
                    state.map4ArenaElapsed<MAP4_PHASES.arenaSeconds;
                const city06Previous=arenaActive?{
                    routeProgress:target.routeProgress,
                    laneX:target.laneX,laneY:target.laneY}:null;
                if(arenaActive){
                    const pocket=h4ArenaPocketForSlot(i);
                    target.arenaPocketId=pocket.id;
                    target.routeProgress+=target.moveSpeed*target.arenaDirection*dt;
                    const low=MAP4_PHASES.introEnd+pocket.minAhead;
                    const high=MAP4_PHASES.introEnd+pocket.maxAhead;
                    if(target.routeProgress>=high || target.routeProgress<=low){
                        target.routeProgress=THREE.MathUtils.clamp(target.routeProgress,low,high);
                        target.arenaDirection*=-1;
                    }
                }else target.routeProgress += target.moveSpeed * dt;
                // Only escape after EVERY still-active pilot has passed the hunter.
                // Using the finished player's 50k progress here would incorrectly
                // despawn all targets while slower AI pilots are still hunting.
                const liveProgress = racers.filter(r=>!r.finished && !r.dnf)
                    .map(r=>r.routeProgress);
                if(!state.finished && !state.playerDNF) liveProgress.push(state.routeProgress);
                const lastPilotProgress = liveProgress.length ?
                    Math.min(...liveProgress) : RACE_ROUTE_NOMINAL_DISTANCE;
                if (target.routeProgress < lastPilotProgress - 120 ||
                        target.routeProgress >= RACE_ROUTE_NOMINAL_DISTANCE - 30) {
                    beginHunterRespawn(target, true); // Escaping isn't a player kill.
                    continue;
                }
                target.weavePhase += target.weaveSpeed * dt;
                const availableWidth = getCorridorRadiusAt(target.routeProgress) * 0.78;
                const pocket=arenaActive?h4ArenaPocketForSlot(i):null;
                target.laneX = THREE.MathUtils.clamp(target.baseLaneX +
                    Math.cos(target.weavePhase)*(pocket?pocket.rangeX:25),
                    -availableWidth,availableWidth);
                target.laneY = THREE.MathUtils.clamp(target.baseLaneY +
                    Math.sin(target.weavePhase*1.21)*(pocket?pocket.rangeY:23),
                    -availableWidth,availableWidth);
                if(arenaActive){
                    const adjusted=h4City06HunterAvoid(city06Previous,{
                        routeProgress:target.routeProgress,
                        laneX:target.laneX,laneY:target.laneY},target);
                    target.routeProgress=adjusted.routeProgress;
                    target.laneX=adjusted.laneX;
                    target.laneY=adjusted.laneY;
                }
                setHunterWorldPosition(target);
            }
        }
        function damageHunterTarget(target, damage, attackerId = 'PLAYER', impactPoint = null) {
            if (state.activeMap !== MAP_MODES.MAP4 || !state.running ||
                    state.raceTime > MAP4_RACE_RULES.realTimeLimit + MAP4_RACE_RULES.finishTolerance ||
                    !target || !target.alive || !hunterTargets.includes(target) ||
                    !Number.isFinite(damage) || damage <= 0) return {hit: false, destroyed: false};
            const creditedRacer = attackerId === 'PLAYER' ? null : racers.find(r => r.name === attackerId);
            if(attackerId === 'PLAYER' && (state.finished || state.playerDNF)) return {hit:false,destroyed:false};
            if(creditedRacer && (creditedRacer.finished || creditedRacer.dnf)) return {hit:false,destroyed:false};
            if(attackerId !== 'PLAYER' && !creditedRacer) return {hit:false,destroyed:false};
            target.hp = Math.max(0, target.hp - damage);
            const point = impactPoint || target.mesh.position;
            h4EmitGfx04DSparks(point,target.isElite);
            h4Gfx08Emit('IMPACT',point,target.isElite?1.55:1.10,
                target.isElite?0xffbc72:0x7bffff);
            createExplosion(point, 0x00f3ff, 4, 0.4);
            sound.playHit();
            if (attackerId === 'PLAYER') { state.hitMarkerTimer = 0.16; state.hunterHits++; }
            else if (creditedRacer) creditedRacer.hunterHits++;
            if (target.hp > 0) return {hit: true, destroyed: false, remainingHp: target.hp};
            const pos = target.mesh.position.clone();
            beginHunterRespawn(target);
            hunterCounters.destroyed++;
            createExplosion(pos, target.isElite ? 0xffaa33 : 0xff5522, target.isElite ? 30 : 22,
                target.isElite ? 1.6 : 1.15);
            const pts=target.isElite?MAP4_RACE_RULES.eliteHunterPoints:MAP4_RACE_RULES.normalHunterPoints;
            if(attackerId==='PLAYER'){
                state.hunterKills++;state.hunterScore+=pts;
                if(target.arenaPocketId && state.map4Phase===2)
                    state.hunterPocketKills[target.arenaPocketId]++;
            }else if(creditedRacer){
                creditedRacer.hunterKills++;creditedRacer.hunterScore+=pts;
                if(target.arenaPocketId && state.map4Phase===2)
                    creditedRacer.hunterPocketKills[target.arenaPocketId]++;
            }
            spawnFloatingText(pos, target.isElite ? 'ELIT AVCI IMHA' : 'AVCI IMHA', '#ffdd44');
            return {hit: true, destroyed: true, targetId: target.id, attackerId};
        }
        // Same target-leading computation for player magnetic aim and each AI pilot.
        // Predict both forward movement and lateral weaving during projectile flight.
        function predictHunterAimPoint(hunter, from) {
            const speed = MAP4_RIVAL_GUN.projectileSpeed;
            const time = Math.min(0.95, from.distanceTo(hunter.mesh.position) / speed);
            const orbiting=state.map4ArenaStarted &&
                state.map4ArenaElapsed<MAP4_PHASES.arenaSeconds;
            const predictedProgress=THREE.MathUtils.clamp(hunter.routeProgress+
                hunter.moveSpeed*(orbiting?hunter.arenaDirection:1)*time,
                0,RACE_ROUTE_NOMINAL_DISTANCE-30);
            const frame = getRaceFrameAtDistance(predictedProgress);
            const phase = hunter.weavePhase + hunter.weaveSpeed * time;
            const radius = getCorridorRadiusAt(predictedProgress) * 0.78;
            const pocket=state.map4ArenaStarted &&
                state.map4ArenaElapsed<MAP4_PHASES.arenaSeconds ?
                h4ArenaPocketForSlot(hunterTargets.indexOf(hunter)):null;
            const laneX=THREE.MathUtils.clamp(hunter.baseLaneX+
                Math.cos(phase)*(pocket?pocket.rangeX:25),-radius,radius);
            const laneY=THREE.MathUtils.clamp(hunter.baseLaneY+
                Math.sin(phase*1.21)*(pocket?pocket.rangeY:23),-radius,radius);
            return frame.center.clone().addScaledVector(frame.right,laneX)
                .addScaledVector(frame.up,laneY);
        }
        function findHunterLaserImpact(from, to) {
            if (state.activeMap !== MAP_MODES.MAP4) return null;
            let earliest = null;
            for (const target of hunterTargets) {
                if (!target.alive || target.mesh.visible === false) continue;
                if(h4CitySegmentBlocked(from,target.mesh.position))continue;
                const swept = sweptLaserSphere(from, to, target.mesh.position, target.radius + 2);
                if (swept && (!earliest || swept.t < earliest.t)) {
                    earliest = {target, point: swept.point, t: swept.t};
                }
            }
            return earliest;
        }


        // H4-03 — realistic rival shots with shared target competition.
        // Every rival fires actual projectiles, uses the player's laser damage and
        // cannot harm players or other racers. No instant/phantom kill awards.
        const hunterRivalShots = [];
        const MAP4_RIVAL_GUN = Object.freeze({
            cooldown: 0.15, projectileSpeed: 2050, projectileLifetime: .50,
            range: 910, coneLateral: 640, maxProjectiles: 100
        });
        function clearHunterRivalShots() {
            hunterRivalShots.forEach(shot => scene.remove(shot.mesh));
            hunterRivalShots.length = 0;
        }
        function selectHunterForRival(racer) {
            if (state.activeMap !== MAP_MODES.MAP4 || racer.finished || racer.dnf) return null;
            let best = null, lowestCost = Infinity;
            const frame = getRaceFrameAtDistance(racer.routeProgress);
            for (const hunter of hunterTargets) {
                if (!hunter.alive || !hunter.mesh.visible) continue;
                const ahead = hunter.routeProgress - racer.routeProgress;
                if (ahead < 55 || ahead > MAP4_RIVAL_GUN.range) continue;
                const lateral = Math.hypot(hunter.laneX - racer.laneX, hunter.laneY - racer.laneY);
                if (lateral > MAP4_RIVAL_GUN.coneLateral) continue;
                const toHunter = hunter.mesh.position.clone().sub(racer.mesh.position);
                if(toHunter.length()>MAP4_RIVAL_GUN.range)continue;
                if(h4CitySegmentBlocked(racer.mesh.position,hunter.mesh.position))continue;
                if (toHunter.dot(frame.tangent) < 10) continue;
                // Favor the nearby target that is closer to our line of flight.
                // Small per-pilot preference spreads engagements across shared targets.
                const otherLocks = racers.filter(other => other !== racer &&
                    !other.finished && !other.dnf && other.hunterAimTargetId === hunter.id).length;
                const style=racer.hunterStrategy||'BALANCED';
                const elitePreference=style==='ELITE' && hunter.isElite ? -750 : 0;
                const caution=style==='CAUTIOUS' && hunter.isElite ? 380 : 0;
                const urgency=style==='SPRINTER' && state.raceTime>75 ? 600 : 0;
                const cost = ahead + lateral * (style==='HUNTER'?0.75:1.25)
                    + otherLocks * 420 + elitePreference + caution + urgency
                    + ((hunterTargets.indexOf(hunter)*7 + racer.hunterPilotIndex*13)%5)*30;
                if (cost < lowestCost) {best = hunter; lowestCost = cost;}
            }
            return best;
        }
        function fireHunterRivalVolley(racer, hunter) {
            if (state.activeMap !== MAP_MODES.MAP4 || !state.running ||
                    !hunter || !hunter.alive || racer.finished || racer.dnf ||
                    hunterRivalShots.length > MAP4_RIVAL_GUN.maxProjectiles - 2) return false;
            const start = racer.mesh.position.clone();
            const aim = predictHunterAimPoint(hunter, start);
            const forward = aim.clone().sub(start).normalize();
            if (forward.lengthSq() < 0.0001) return false;
            for (const side of [-1,1]) {
                const origin = start.clone().addScaledVector(
                    getRaceFrameAtDistance(racer.routeProgress).right, side * 4);
                const dir = aim.clone().sub(origin).normalize();
                h4Gfx08Emit('MUZZLE',origin,1.20,
                    side===-1?0x91e6ff:0x9affce,dir);
                const mesh = new THREE.Mesh(sharedLaserGeometry,
                    sharedLaserMaterials[racer.hunterPilotIndex % sharedLaserMaterials.length]);
                mesh.position.copy(origin);
                mesh.lookAt(aim);
                scene.add(mesh);
                hunterRivalShots.push({
                    mesh, ownerId:racer.name, dir,
                    speed:MAP4_RIVAL_GUN.projectileSpeed,
                    life:MAP4_RIVAL_GUN.projectileLifetime
                });
            }
            racer.hunterShots++;
            return true;
        }
        function updateHunterRivalFire(racer, dt) {
            if (state.activeMap !== MAP_MODES.MAP4 || !state.running ||
                    racer.finished || racer.dnf) return;
            racer.hunterFireCooldown = Math.max(0, racer.hunterFireCooldown - dt);
            if (racer.hunterFireCooldown > 0) return;
            const hunter = selectHunterForRival(racer);
            if (!hunter) { racer.hunterAimTargetId = null; return; }
            racer.hunterAimTargetId = hunter.id;
            if (fireHunterRivalVolley(racer, hunter)) {
                const style=racer.hunterStrategy||'BALANCED';
                racer.hunterFireCooldown=style==='HUNTER'?0.13:
                    style==='SPRINTER'?0.28:style==='ELITE'?0.17:
                    style==='CAUTIOUS'?0.24:MAP4_RIVAL_GUN.cooldown;
            }
        }
        function updateHunterRivalShots(dt) {
            if (state.activeMap !== MAP_MODES.MAP4 || !state.running) return;
            for (let i=hunterRivalShots.length-1;i>=0;i--) {
                const shot=hunterRivalShots[i];
                const from=shot.mesh.position.clone();
                shot.mesh.position.addScaledVector(shot.dir,shot.speed*dt);
                shot.life -= dt;
                const blocked=h4CitySegmentBlocked(from,shot.mesh.position);
                const hit=blocked?null:findHunterLaserImpact(from,shot.mesh.position);
                if (hit) damageHunterTarget(hit.target, MAP4_HUNTERS.laserDamage,
                    shot.ownerId, hit.point);
                if (hit || blocked || shot.life<=0) {
                    scene.remove(shot.mesh);
                    hunterRivalShots.splice(i,1);
                }
            }
        }
        function getHunterContestStandings() {
            return computeHunterRaceStandings().map(r=>({...r,progress:r.routeProgress}));
        }
        function updateHunterCompetitionHUD() {
            if (state.activeMap !== MAP_MODES.MAP4 || !state.running) return;
            if (Math.floor(state.raceTime*4) === state.lastHunterHudTick) return;
            state.lastHunterHudTick = Math.floor(state.raceTime*4);
            const standings = getHunterContestStandings();
            const header = document.getElementById('hunter-competition-hud');
            const list = document.getElementById('hunter-competition-scores');
            header.classList.remove('hidden');
            list.textContent = standings.map((e,i) =>
                (i+1)+'. '+e.name+' '+e.score+' PUAN / '+e.kills+' İMHA'+
                (e.validFinish ? ' · '+formatRaceTime(e.finishTime) : e.disqualified?' · DNF':' · DEVAM')).join('   |   ');
            document.getElementById('hunter-time-limit').textContent =
                'KALAN '+formatRaceTime(Math.max(0, MAP4_RACE_RULES.realTimeLimit-state.raceTime))+
                ' · NORMAL +1 / ELİT +3 PUAN';
            window.starbladeHunterTelemetry = {
                arena:state.map4Phase===2?{
                    pocket:h4ArenaPocketForLane(state.laneX).id,
                    counts:H4_ARENA_POCKETS.map(p=>({
                        id:p.id,alive:hunterTargets.filter(t=>t.alive&&
                            t.arenaPocketId===p.id).length
                    })),
                    playerKillsByPocket:{...state.hunterPocketKills},
                    rivalKillsByPocket:racers.map(r=>({
                        id:r.name,kills:{...r.hunterPocketKills}
                    })),
                    timeRemaining:Math.max(0,MAP4_PHASES.arenaSeconds-
                        state.map4ArenaElapsed)
                }:null,
                raceTime:state.raceTime, alive:hunterTargets.filter(t=>t.alive).length,
                spawned:hunterCounters.spawned, destroyed:hunterCounters.destroyed,
                escaped:hunterCounters.escaped, activeShots:hunterRivalShots.length,
                timeRemaining:Math.max(0, MAP4_RACE_RULES.realTimeLimit-state.raceTime),
                scoreRules:{normal:MAP4_RACE_RULES.normalHunterPoints,elite:MAP4_RACE_RULES.eliteHunterPoints},
                standings:standings.map(e=>({...e}))
            };
        }

