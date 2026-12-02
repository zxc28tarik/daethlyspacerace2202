        // AI-22: Paylaşılan slipstream; tüm gemiler aynı koşulda enerji kazanır.
        // Motor sınırları DEĞİŞMEZ. Arkadan takip, uzun boost için enerji sağlar.
        const DRAFT_RULES = Object.freeze({ minGap: 48, maxGap: 410, maxLateral: 105, recharge: 5.0 });
        function getSlipstreamBonus(ship, isPlayer = false) {
            const selfId = isPlayer ? 'PLAYER' : ship.name;
            const selfProgress = ship.routeProgress;
            const everyone = racers.slice();
            if (!state.finished && !state.playerDNF) everyone.push(state);
            let best = 0;
            for (const lead of everyone) {
                if (lead === ship || (!isPlayer && lead.name === selfId) || lead.finished || lead.dnf) continue;
                const gap = lead.routeProgress - selfProgress;
                if (gap < DRAFT_RULES.minGap || gap > DRAFT_RULES.maxGap) continue;
                const lateral = Math.hypot(lead.laneX - ship.laneX, lead.laneY - ship.laneY);
                if (lateral > DRAFT_RULES.maxLateral) continue;
                const longitudinal = (gap - DRAFT_RULES.minGap) / (DRAFT_RULES.maxGap - DRAFT_RULES.minGap);
                const bonus = Math.max(0, 1-longitudinal*0.5) * (1 - lateral / DRAFT_RULES.maxLateral);
                best = Math.max(best, bonus);
            }
            return best;
        }
        function applySlipstreamEnergy(ship, dt, isPlayer = false) {
            if (ship.finished || ship.dnf || (isPlayer && state.playerDNF)) return;
            const bonus = getSlipstreamBonus(ship,isPlayer);
            ship.draftStrength = bonus;
            if (bonus > 0) {
                const regen = DRAFT_RULES.recharge * bonus * dt;
                const gained=Math.min(100-ship.energy,regen);
                ship.energy = Math.min(100, ship.energy + regen);
                ship.draftEnergyEarned = (ship.draftEnergyEarned||0) + Math.max(0, gained);
            }
        }

        // MAP2-03: route-specific pilot decisions. No modifications to Map1/Map4 flight.
        const map2TurnCache=new Map();
        function map2TurnSeverity(progress,speed){
            const first=Math.max(0,Math.floor(progress/250));
            const last=Math.min(Math.floor(MAP2_DISTANCE/250),first+Math.ceil(Math.max(550,speed*.95)/250));
            let severity=0;
            for(let k=first;k<=last;k++){
                if(!map2TurnCache.has(k)){
                    const d=k*250;
                    const a=map2RouteCurve.getTangentAt(Math.max(0,d-250)/MAP2_DISTANCE);
                    const b=map2RouteCurve.getTangentAt(Math.min(MAP2_DISTANCE,d+450)/MAP2_DISTANCE);
                    map2TurnCache.set(k,a.angleTo(b));
                }
                severity=Math.max(severity,map2TurnCache.get(k));
            }
            return severity;
        }
        function map2PilotPlan(ship,gate,maxLateralSpeed){
            // On the open apron the same bend has more room to carry speed.
            // The standard corner limits return progressively on the approach.
            const turn=map2TurnSeverity(ship.routeProgress,ship.currentSpeed) /
                (1+map2SpeedwayWidth(ship.routeProgress));
            const cautious=ship.profile==='CAUTIOUS',aggressive=ship.profile==='AGGRESSIVE';
            const turnBrake=turn>(cautious?.16:aggressive?.23:.19);
            const turnLimit=turnBrake?RACE_SPEEDS.BRAKE:turn>(cautious?.07:aggressive?.12:.095)?RACE_SPEEDS.NORMAL:Infinity;
            if(!gate){ship.map2GateChoice=null;return {gatePlan:null,turn,turnBrake,turnLimit};}
            if(!ship.map2GateChoice||ship.map2GateChoice.distance!==gate.distance){
                let best=null;
                const next=map2Gates.find(g=>g.distance>gate.distance);
                const peers=racers.filter(p=>p!==ship&&!p.finished&&!p.dnf&&Math.abs(p.routeProgress-ship.routeProgress)<550);
                const index=Number.isFinite(ship.hunterPilotIndex)?ship.hunterPilotIndex:0;
                const fork=gate===map2TransferFork?.gate?map2TransferFork:map2WorksForks.get(gate);
                const transferPassage=fork?map2GapChoosePassage(ship,fork):null;
                gate.openings.forEach((opening,openingIndex)=>{
                    if(transferPassage&&fork.passages[openingIndex]!==transferPassage)return;
                    // Keep a steering reserve on long occupied factory passages.
                    const margin=gate.transferHall ? .62 : 1;
                    const mx=Math.max(0,opening.hx-ship.radius-13)*margin;
                    const my=Math.max(0,opening.hy-ship.radius-13)*margin;
                    // Candidate lanes are genuinely inside the aperture. Keep a committed
                    // choice until the rear of the structure is cleared.
                    const slots=[[0,0],[-.80,0],[.80,0],[0,-.82],[0,.82],[-.64,-.68],[.64,-.68],[-.64,.68],[.64,.68]];
                    slots.forEach(([sx,sy],slot)=>{
                        const x=opening.x+mx*sx,y=opening.y+my*sy;
                        let cost=Math.hypot(x-ship.laneX,y-ship.laneY);
                        cost+=Math.hypot(x-ship.laneX-(ship.vx||0)*.20,y-ship.laneY-(ship.vy||0)*.20)*.20;
                        if(next)cost+=.18*Math.min(...next.openings.map(p=>Math.hypot(x-p.x,y-p.y)));
                        for(const p of peers){
                            const choice=p.map2GateChoice;
                            const px=choice&&choice.distance===gate.distance?choice.x:p.laneX;
                            const py=choice&&choice.distance===gate.distance?choice.y:p.laneY;
                            const gap=Math.hypot(x-px,y-py);
                            cost+=Math.max(0,54-gap)*2.8*(1-Math.min(1,Math.abs(p.routeProgress-ship.routeProgress)/550));
                        }
                        if(!state.finished&&!state.playerDNF&&Math.abs(state.routeProgress-ship.routeProgress)<300){
                            cost+=Math.max(0,45-Math.hypot(x-state.laneX,y-state.laneY))*1.6;
                        }
                        // Stable, small individual preference without changing motor power.
                        cost+=((slot+openingIndex*3+index*5)%9)*.4;
                        if(cautious)cost+=Math.hypot(sx,sy)*8;
                        if(!best||cost<best.cost)best={distance:gate.distance,openingIndex,slot,x,y,cost};
                    });
                });
                ship.map2GateChoice=best;
                ship.aiStats.map2GateSelections=(ship.aiStats.map2GateSelections||0)+1;
                if(gate.openings.length>1){
                    const key='map2DualOpening'+best.openingIndex;
                    ship.aiStats[key]=(ship.aiStats[key]||0)+1;
                }
            }
            const c=ship.map2GateChoice,p=gate.openings[c.openingIndex];
            const gap=gate.distance-ship.routeProgress;
            const entry=gap-gate.depth/2-ship.radius;
            const error=Math.hypot(c.x-ship.laneX,c.y-ship.laneY);
            const time=Math.max(0,entry)/Math.max(RACE_SPEEDS.BRAKE,ship.currentSpeed);
            const achievable=Math.max(0,time-.26)*maxLateralSpeed*.67;
            const outside=Math.abs(ship.laneX-p.x)>p.hx-ship.radius-8||
                Math.abs(ship.laneY-p.y)>p.hy-ship.radius-8;
            // A reserved slot spreads traffic across a gallery. Once both the ship and
            // its projected position fit, the slot offset alone should not demand braking.
            const coastTime=Math.min(.48,Math.max(0,gap+gate.depth/2)/Math.max(1,ship.currentSpeed));
            const alignedInGallery=gate.finalCity&&entry<700&&!outside&&
                Math.abs(ship.laneX+ship.vx*coastTime-p.x)<p.hx-ship.radius-15&&
                Math.abs(ship.laneY+ship.vy*coastTime-p.y)<p.hy-ship.radius-15;
            const shouldBrake=!alignedInGallery&&entry>0&&error>Math.max(24,achievable+12)&&(outside||error>65);
            const gateLimit=shouldBrake?RACE_SPEEDS.BRAKE:
                !alignedInGallery&&entry<650&&entry>0&&error>30?RACE_SPEEDS.NORMAL:Infinity;
            return {turn,turnBrake,turnLimit,gateLimit,alignedInGallery,gatePlan:{
                x:c.x,y:c.y,gap,entry,lateralError:error,shouldBrake,opening:p,openingIndex:c.openingIndex
            }};
        }

        // Hızlı geçit hizalama: geçit hattına varış süresine göre yanal hedefe yönelir.
        function getGateApproachPlan(ship, gate, dt, maxLateralSpeed) {
            if (!gate) return null;
            const gap = gate.distance - ship.routeProgress;
            if (gap > 2500 || gap < -205) return null;
            const remaining = Math.max(0.08, gap / Math.max(150,ship.currentSpeed));
            const xError = gate.laneX-ship.laneX, yError = gate.laneY-ship.laneY;
            const lateralError = Math.hypot(xError,yError);
            const usable = Math.max(0.08,remaining-0.12);
            // Max manevra kapasitesini zorlayan aşırı hata varsa kısa fren.
            const achievable = maxLateralSpeed * usable * 0.69;
            const shouldBrake = gap > 80 && lateralError > achievable + 30 && lateralError > 63;
            return {x:gate.laneX,y:gate.laneY,gap,lateralError,shouldBrake,
                // Hedefe yaklaştıkça mütevazı bir yatay kontrol kazancı kullanılır.
                urgency:THREE.MathUtils.clamp(lateralError/Math.max(44,achievable),0,2)};
        }

        // Sollama hedefleri engellerin ve gemi enkazı kapılarının içinde olamaz.
        function scoreRacingLane(laneX, laneY, ship, hazards, gate, safetyMargin) {
            const safeRad = getCorridorRadiusAt(ship.routeProgress+Math.min(350,ship.currentSpeed*0.35))*0.70;
            if (Math.hypot(laneX,laneY)>safeRad) return -1e6;
            if(gate && gate.distance-ship.routeProgress<1300) {
                const marginX=gate.clearX-ship.radius-14,marginY=gate.clearY-ship.radius-14;
                if(Math.abs(laneX-gate.laneX)>marginX || Math.abs(laneY-gate.laneY)>marginY) return -1e6;
            }
            let penalty=0;
            for (const h of hazards) {
                if(!h.active) continue;
                const dist=h.routeProgress-ship.routeProgress;
                if(dist<-55 || dist>Math.max(450,ship.currentSpeed*0.90))continue;
                const clearance=Math.hypot(h.laneX-laneX,h.laneY-laneY);
                const safe=h.radius+safetyMargin+14;
                if(clearance<safe) penalty += (safe-clearance)*7*(1-dist/Math.max(500,ship.currentSpeed*1.1));
            }
            return -penalty;
        }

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

