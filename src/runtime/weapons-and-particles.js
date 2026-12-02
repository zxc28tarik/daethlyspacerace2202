        // AI-30: One GPU geometry and two materials for the whole race. Removing a
        // laser no longer leaves an undisposed geometry/material on every volley.
        const sharedLaserGeometry = new THREE.CylinderGeometry(0.32, 0.32, 26, 6);
        sharedLaserGeometry.rotateX(Math.PI / 2);
        const sharedLaserMaterials = [
            new THREE.MeshBasicMaterial({ color: 0x00f3ff }),
            new THREE.MeshBasicMaterial({ color: 0x00ff66 })
        ];
        function firePlayerLasers() {
            // Yüksek hızlarda taretler eski karedeki konumdan ateş etmesin.
            playerRig.updateMatrixWorld(true);
            sound.playLaser();

            // Nişangah veya Kilitli Hedef Yönünü Hesapla
            let aimWorldPoint;
            const liveLock = state.lockedTarget &&
                (state.lockedTarget.source || state.lockedTarget);
            const lockValid=!!liveLock && !!liveLock.mesh &&
                (state.activeMap!==MAP_MODES.MAP4 ||
                    (liveLock.alive && state.pos.distanceTo(liveLock.mesh.position)<=
                        MAP4_HUNTER_TARGETING.maxLockDistance &&
                        !h4CitySegmentBlocked(state.pos,liveLock.mesh.position)));
            if (lockValid) {
                // Read live target only while physically in lock range.
                aimWorldPoint = state.activeMap === MAP_MODES.MAP4
                    ? predictHunterAimPoint(liveLock, state.pos)
                    : state.combatEnabled ? liveLock.mesh.position.clone() : predictObstacleAimPoint(liveLock);
            } else {
                const ndcX = (state.mouseX / W) * 2 - 1;
                const ndcY = -(state.mouseY / H) * 2 + 1;
                const raycaster = new THREE.Raycaster();
                raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
                aimWorldPoint = raycaster.ray.origin.clone().add(raycaster.ray.direction.clone().multiplyScalar(state.combatEnabled ? 600 : OBSTACLE_LASER_RANGE));
            }

            // Sol ve Sağ Köşeden Çifte الماس/Mavi ve Yeşil Lazer Ateşle (Görseldeki İkiz Lazer Çizgileri)
            const offsets = [
                { pos: new THREE.Vector3(-5.2, -3.4, -7.5), color: 0x00f3ff },
                { pos: new THREE.Vector3(5.2, -3.4, -7.5), color: 0x00ff66 }
            ];

            offsets.forEach((cfg, barrelIndex) => {
                const startPos = cfg.pos.clone().applyMatrix4(playerRig.matrixWorld);
                const dir = aimWorldPoint.clone().sub(startPos).normalize();
                if(state.activeMap===MAP_MODES.MAP4)
                    h4Gfx08Emit('MUZZLE',startPos,1.45,cfg.color,dir);

                const laserMesh = new THREE.Mesh(sharedLaserGeometry, sharedLaserMaterials[barrelIndex]);

                laserMesh.position.copy(startPos);
                laserMesh.lookAt(aimWorldPoint);
                scene.add(laserMesh);

                playerLasers.push({
                    mesh: laserMesh,
                    dir,
                    speed: state.combatEnabled || state.activeMap === MAP_MODES.MAP4 ? 2050 : 4550,
                    life: state.activeMap===MAP_MODES.MAP4?
                        MAP4_HUNTER_TARGETING.projectileRange/MAP4_HUNTER_TARGETING.projectileSpeed:
                        state.combatEnabled?1.15:0.54
                });
            });

            // Taret Geri Tepme Efekti
            leftTurret.position.z = -5.4;
            rightTurret.position.z = -5.4;
        }

        // AI-24: Çift lazerin iki namlusuna ayrı ayrı değil, bir volleye tek enerji bedeli uygula.
        // Boost ve ateş aynı oyuncu enerji havuzunu paylaşır. Yetersiz enerjiyle bedava lazer çıkmaz.
        // Gelecekteki combatEnabled modu şimdilik eski ateş mekanikleriyle korunur.
        function tryFirePlayerLasers() {
            if(map2Active())return false;
            if (!state.running || state.finished || state.playerDNF || state.fireCooldown > 0) return false;
            // Gelecekteki savaş modu etkilenmez; mevcut yarışta silah ancak kutudan açılır.
            if (!state.combatEnabled && state.activeMap !== MAP_MODES.MAP4 && state.obstacleLaserTimer <= 0) return false;
            if (!state.combatEnabled && state.activeMap !== MAP_MODES.MAP4 && state.lockedTarget &&
                !isLaserDestructible(state.lockedTarget.source || state.lockedTarget)) {
                state.lockedTarget = null; // Gone targets must never attract new shots.
            }
            const h4Fire=state.activeMap===MAP_MODES.MAP4;
            const energyCost=h4Fire?H4_WEAPON_SHOT_COST:
                state.combatEnabled?0:OBSTACLE_LASER_ENERGY_COST;
            const reserve=h4Fire?state.h4Power.weapons:state.energy;
            if (reserve < energyCost) {
                if(h4Fire){
                    state.h4Power.shotsDenied++;
                    setLaserFeedback('SİLAH KAPASİTÖRÜ BOŞ · 3 İLE SİLAH ODAĞI',0.65);
                }
                if (!state.combatEnabled && state.lowEnergyAlertCooldown <= 0) {
                    state.laserBlockedNoEnergy++;
                    state.lowEnergyAlertCooldown = 0.8;
                    setLaserFeedback('LAZER: ENERJİ YETERSİZ',0.6);
                }
                return false;
            }
            if (energyCost) {
                if(h4Fire)state.h4Power.weapons=
                    Math.max(0,state.h4Power.weapons-energyCost);
                else state.energy=Math.max(0,state.energy-energyCost);
                state.laserEnergySpent += energyCost;
            }
            firePlayerLasers();
            if (state.activeMap === MAP_MODES.MAP4) state.hunterShots++;
            if (!state.combatEnabled && state.activeMap !== MAP_MODES.MAP4) state.obstacleLaserShots++;
            state.fireCooldown = (state.combatEnabled || state.activeMap === MAP_MODES.MAP4) ? 0.15 : 0.19;
            return true;
        }

        // AI-26: Basit öngörülü nişan. Sadece vurulabilir engelleri kilitler.
        // Hareketli asteroitlerin yerel salınım hızını, lazerin uçuş süresi kadar öne taşır.
        function isLaserDestructible(o) {
            return !!o && o.active === true && Number.isFinite(o.durability) && o.durability > 0;
        }
        function predictObstacleAimPoint(o) {
            const pos = o.mesh.position.clone();
            if (!o.moveType || o.moveType === 'STATIC' || o.type) return pos;
            const time = Math.min(0.42, state.pos.distanceTo(pos) / 4550);
            const frame = getRaceFrameAtDistance(o.routeProgress);
            const offsetSpeed = o.motionAmplitude * o.motionRate * Math.cos(o.motionPhase);
            return pos.addScaledVector(frame.right, (o.motionAxisX || 0) * offsetSpeed * time)
                .addScaledVector(frame.up, (o.motionAxisY || 0) * offsetSpeed * time)
                .addScaledVector(frame.tangent, o.moveType === 'APPROACH' ? -(o.approachSpeed || 0) * time : 0);
        }
        function getLaserTargetLabel(o) {
            if (!isLaserDestructible(o)) return 'HEDEF: —';
            const size = o.sizeClass === 'SMALL' ? 'KÜÇÜK ASTEROİT' :
                o.sizeClass === 'MEDIUM' ? 'ORTA ASTEROİT' : 'HAFİF BARİYER';
            return `${size} · ${o.durability}/${o.maxDurability} DAYANIKLILIK`;
        }

        // AI-23: Engel vurma. Işın süpürme + gerçek panel hacmi; rakip gemiler hedef değildir.
        function sweptLaserSphere(from,to,center,radius) {
            const d=to.clone().sub(from);
            const lenSq=d.lengthSq();
            const t=lenSq>1e-10?THREE.MathUtils.clamp(center.clone().sub(from).dot(d)/lenSq,0,1):0;
            const point=from.clone().addScaledVector(d,t);
            return point.distanceToSquared(center)<=(radius*radius)?{t,point}:null;
        }
        function sweptLaserBulkhead(from,to,o) {
            const f=getRaceFrameAtDistance(o.routeProgress);
            const toLocal=p=>{
                const d=p.clone().sub(f.center);
                return [d.dot(f.tangent),d.dot(f.right),d.dot(f.up)];
            };
            const a=toLocal(from),b=toLocal(to),
                  mid=[0,o.laneX,o.laneY],half=[o.halfDepth+2,o.halfX+2,o.halfY+2];
            let enter=0,leave=1;
            for(let k=0;k<3;k++) {
                const delta=b[k]-a[k], lo=mid[k]-half[k],hi=mid[k]+half[k];
                if(Math.abs(delta)<1e-8){if(a[k]<lo||a[k]>hi)return null;continue;}
                const t0=(lo-a[k])/delta,t1=(hi-a[k])/delta;
                enter=Math.max(enter,Math.min(t0,t1));
                leave=Math.min(leave,Math.max(t0,t1));
                if(enter>leave)return null;
            }
            return {t:enter,point:from.clone().lerp(to,enter)};
        }
        function findObstacleLaserImpact(from,to) {
            // Kaba rota aralığı filtresi sayesinde sahnedeki yüzlerce obje her seferinde ayrıntılı test edilmez.
            let best=null;
            const frame=getRaceFrameAtDistance(state.routeProgress);
            const alongFrom=from.clone().sub(state.pos).dot(frame.tangent);
            const alongTo=to.clone().sub(state.pos).dot(frame.tangent);
            const lo=state.routeProgress+Math.min(-80,alongFrom,alongTo)-120;
            const hi=state.routeProgress+Math.max(1400,alongFrom,alongTo)+180;
            const record=(o,test)=>{
                if(!test || best && test.t>=best.t)return;
                best={obstacle:o,t:test.t,point:test.point};
            };
            for(const a of asteroids){
                if(!a.active || a.routeProgress<lo || a.routeProgress>hi)continue;
                record(a,sweptLaserSphere(from,to,a.mesh.position,a.radius+1.5));
            }
            for(const o of staticObstacles){
                if(!o.active || o.routeProgress<lo || o.routeProgress>hi)continue;
                if(o.type==='WRECK_BOX') record(o,sweptLaserBulkhead(from,to,o));
                else record(o,sweptLaserSphere(from,to,o.mesh.position,o.radius+1.5));
            }
            return best;
        }
        // AI-26: Parçacık yerine gerçek, dönen metal/kaya kırıkları. Tekrar oynama ve
        // bellek güvenliği için paylaşılan geometri, paylaşılan materyal ve sert üst sınır.
        const obstacleShardGroup = new THREE.Group();
        scene.add(obstacleShardGroup);
        const obstacleShardGeometry = new THREE.TetrahedronGeometry(1, 0);
        const obstacleShardMats = [
            new THREE.MeshBasicMaterial({ color: 0x9ad7e4 }),
            new THREE.MeshBasicMaterial({ color: 0x77798b }),
            new THREE.MeshBasicMaterial({ color: 0xffad6d })
        ];
        const obstacleShards = [];
        // AI-28: Brief three-dimensional scorch pulses make 1/3 and 2/3 HP
        // hits legible at 3,000-5,000 km/s without cluttering the course.
        const laserImpactGroup = new THREE.Group();
        scene.add(laserImpactGroup);
        const laserImpactGeometry = new THREE.RingGeometry(4, 10, 12);
        const laserImpactMaterials = [
            new THREE.MeshBasicMaterial({color:0x79ffff, transparent:true, opacity:0.88, depthWrite:false,side:THREE.DoubleSide}),
            new THREE.MeshBasicMaterial({color:0xffba6a, transparent:true, opacity:0.88, depthWrite:false,side:THREE.DoubleSide})
        ];
        const laserImpacts = [];
        function createLaserImpactPulse(position, armored=false, scale=1) {
            if (laserImpacts.length>=24) {
                const old=laserImpacts.shift();
                laserImpactGroup.remove(old.mesh);
            }
            const mesh=new THREE.Mesh(laserImpactGeometry, laserImpactMaterials[armored?1:0]);
            mesh.position.copy(position);
            mesh.quaternion.copy(camera.quaternion);
            mesh.scale.setScalar(scale);
            laserImpactGroup.add(mesh);
            laserImpacts.push({mesh,life:0.28,maxLife:0.28});
        }
        function updateLaserImpacts(dt) {
            for(let i=laserImpacts.length-1;i>=0;i--) {
                const impact=laserImpacts[i];
                impact.life-=dt;
                if(impact.life<=0){laserImpactGroup.remove(impact.mesh);laserImpacts.splice(i,1);continue;}
                impact.mesh.scale.multiplyScalar(1+dt*4);
            }
        }
        function clearLaserImpacts() {
            laserImpacts.forEach(p=>laserImpactGroup.remove(p.mesh));
            laserImpacts.length=0;
        }
        function clearObstacleShards() {
            for (const shard of obstacleShards) obstacleShardGroup.remove(shard.mesh);
            obstacleShards.length = 0;
        }
        function spawnObstacleShards(point, isAsteroid, baseRadius) {
            const count = isAsteroid ? 10 : 8;
            for (let i=0;i<count;i++) {
                if(obstacleShards.length>=OBSTACLE_SHARD_LIMIT) {
                    const oldest=obstacleShards.shift();
                    obstacleShardGroup.remove(oldest.mesh);
                }
                const mesh=new THREE.Mesh(obstacleShardGeometry,obstacleShardMats[isAsteroid?(i%2):2]);
                const size=Math.min(7,Math.max(1.8,baseRadius*(0.07+Math.random()*0.09)));
                mesh.scale.setScalar(size);
                mesh.position.copy(point);
                mesh.rotation.set(Math.random()*6.28,Math.random()*6.28,Math.random()*6.28);
                const theta=Math.random()*Math.PI*2,vertical=Math.random()*2-1;
                const speed=65+Math.random()*130;
                const lateral=Math.sqrt(Math.max(0,1-vertical*vertical))*speed;
                const velocity=new THREE.Vector3(Math.cos(theta)*lateral,vertical*speed,Math.sin(theta)*lateral);
                const maxLife=0.48+Math.random()*0.48;
                obstacleShards.push({mesh,velocity,spin:new THREE.Vector3(Math.random()*7,Math.random()*7,Math.random()*7),life:maxLife,maxLife,baseSize:size});
                obstacleShardGroup.add(mesh);
            }
        }
        function updateObstacleShards(dt) {
            for(let i=obstacleShards.length-1;i>=0;i--) {
                const shard=obstacleShards[i];
                shard.life-=dt;
                if(shard.life<=0){obstacleShardGroup.remove(shard.mesh);obstacleShards.splice(i,1);continue;}
                shard.mesh.position.addScaledVector(shard.velocity,dt);
                shard.mesh.rotation.x+=shard.spin.x*dt;
                shard.mesh.rotation.y+=shard.spin.y*dt;
                shard.mesh.rotation.z+=shard.spin.z*dt;
                shard.mesh.scale.setScalar(Math.max(0.02,shard.baseSize*shard.life/shard.maxLife));
            }
        }
        function setLaserFeedback(label, seconds=0.28) {
            state.laserFeedback=label;
            state.laserFeedbackTimer=seconds;
        }
        function handleObstacleLaserImpact(obstacle,point) {
            state.laserHits++;
            state.hitMarkerTimer=0.14;
            sound.playHit();
            const indestructible=obstacle.durability===Infinity || obstacle.durability===undefined;
            createLaserImpactPulse(point, indestructible, indestructible ? 1.4 : 1);
            if(indestructible){
                setLaserFeedback('ZIRHLI ENGEL');
                createExplosion(point,0xff9554,3,0.34);
                return;
            }
            obstacle.durability--;
            if(obstacle.durability>0){
                setLaserFeedback(`İSABET · ${obstacle.durability} HP`);
                createExplosion(point,0x73faff,4,0.42);
                return;
            }
            obstacle.active=false;
            if(obstacle.mesh && obstacle.mesh.visible!==undefined)obstacle.mesh.visible=false;
            if(obstacle.movementTail) obstacle.movementTail.visible=false;
            obstacle.touchingShips && obstacle.touchingShips.clear();
            const isAsteroid=!!obstacle.sizeClass;
            const bonus=isAsteroid?(obstacle.sizeClass==='SMALL'?180:300):240;
            state.score+=bonus;
            state.obstaclesDestroyed++;
            // AI-29: Precision destruction pays back a *small* fraction of the
            // three-energy volley cost. Firing still uses the boost energy pool.
            const salvage = isAsteroid && obstacle.sizeClass === 'SMALL' ? 1 : 2;
            const restored = Math.min(100-state.energy,salvage);
            state.energy += restored;
            state.laserSalvageEnergy += restored;
            setLaserFeedback(`PARÇALANDI +${bonus} / ENERJİ +${restored.toFixed(0)}`,0.55);
            spawnObstacleShards(point,isAsteroid,obstacle.radius||23);
            createExplosion(point,isAsteroid?0x87dfff:0xffb168,isAsteroid?13:17,1.0);
            spawnFloatingText(point,`OBSTACLE DESTROYED +${bonus}`,'#9efaff');
        }

        function fireEnemyAttack(originPos, isMissile = false) {
            const toPlayer = state.pos.clone().sub(originPos).normalize();

            if (isMissile) {
                // Burgulu Güdümlü Füze (Yavaşlatılmış)
                const mGroup = new THREE.Group();
                const mBody = new THREE.Mesh(
                    new THREE.ConeGeometry(1.1, 5.5, 6),
                    new THREE.MeshBasicMaterial({ color: 0xffffff })
                );
                mBody.rotation.x = Math.PI / 2;
                const mGlow = new THREE.Mesh(
                    new THREE.SphereGeometry(1.6, 8, 8),
                    new THREE.MeshBasicMaterial({ color: 0xffaa00 })
                );
                mGlow.position.z = -2.2;
                mGroup.add(mBody, mGlow);
                mGroup.position.copy(originPos);
                mGroup.lookAt(state.pos);
                scene.add(mGroup);

                enemyProjectiles.push({
                    mesh: mGroup,
                    isMissile: true,
                    hp: 1,
                    radius: 7.5,
                    basePos: originPos.clone(),
                    dir: toPlayer,
                    speed: 195,
                    spiralPhase: Math.random() * Math.PI * 2,
                    life: 6.5
                });
            } else {
                // Kırmızı-Turuncu Plazma Lazeri
                const pGeo = new THREE.CylinderGeometry(0.45, 0.45, 18, 6);
                pGeo.rotateX(Math.PI / 2);
                const pMesh = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: 0xff2a2a }));
                pMesh.position.copy(originPos);
                pMesh.lookAt(state.pos);
                scene.add(pMesh);

                enemyProjectiles.push({
                    mesh: pMesh,
                    isMissile: false,
                    hp: 1,
                    radius: 5.0,
                    dir: toPlayer,
                    speed: 320,
                    life: 4.0
                });
            }
        }

        // AI-31: Geçici patlama parçalarının geometri ve materyallerini serbest bırak.
        // Paylaşılan lazer/enkaz geometrileri bu fonksiyonla temizlenmez.

        // VQ03: layered battlefield explosion FX, Map4 only.
        // Smoke texture shared by sprites. Each sprite material is disposable,
        // while geometry and graphics stays self-contained in index.html.
        const h4ExplosionStats={smokeSprites:0,shockRings:0,emissions:0};
        const h4SmokeAtlas=(()=>{
            const canvas=document.createElement('canvas');
            canvas.width=canvas.height=128;
            const c=canvas.getContext('2d');
            const img=c.createImageData(128,128);
            for(let y=0;y<128;y++)for(let x=0;x<128;x++){
                const dx=(x-64)/64,dy=(y-64)/64;
                const r=Math.hypot(dx,dy);
                const eddies=Math.sin(x*.18+Math.sin(y*.12)*2)*.08+
                    Math.sin(y*.11-x*.07)*.09;
                const density=THREE.MathUtils.clamp(1-r*1.12+eddies,0,1);
                const i=(y*128+x)*4,noise=Math.sin(x*1.32+y*1.77)*10;
                img.data[i]=Math.round(100+noise);
                img.data[i+1]=Math.round(109+noise);
                img.data[i+2]=Math.round(127+noise);
                img.data[i+3]=Math.round(density*density*165);
            }
            c.putImageData(img,0,0);
            const t=new THREE.CanvasTexture(canvas);
            t.encoding=THREE.sRGBEncoding;
            return t;
        })();

        // GFX08: bounded event-driven VFX accents for Map4. The existing
        // VQ03 explosion layers and GFX05C engine plumes remain intact.
        // One InstancedMesh per type, shared geometry/material, no collider,
        // no per-event Mesh allocation and no Map1 emission.
        const H4_GFX08_TYPES=Object.freeze({
            MUZZLE:0,IMPACT:1,SHOCK:2,SMOKE:3,ENGINE:4
        });
        const H4_GFX08_LIMITS=Object.freeze([28,36,18,48,30]);
        const H4_GFX08_LIFE=Object.freeze([.19,.30,.54,.88,.35]);
        const h4Gfx08Stats={
            emitted:[0,0,0,0,0],evicted:0,dropped:0,updates:0,
            resets:0,active:[0,0,0,0,0],peak:0,drawPools:5,
            addedColliders:0
        };
        const h4Gfx08Root=new THREE.Group();
        h4Gfx08Root.name='MAP4_GFX08_TRANSIENT_POOLED_FX';
        h4Gfx08Root.userData.visualOnly=true;
        planetaryWorldGroup.add(h4Gfx08Root);
        // A shared feathered ring atlas replaces harsh white torus outlines.
        // One CanvasTexture is shared by hit, shockwave and engine glyphs.
        const h4Gfx08SoftRingAtlas=(()=>{
            const n=128,canvas=document.createElement('canvas');
            canvas.width=canvas.height=n;
            const c=canvas.getContext('2d'),data=c.createImageData(n,n);
            for(let y=0;y<n;y++)for(let x=0;x<n;x++){
                const dx=(x+0.5-n/2)/(n/2),dy=(y+0.5-n/2)/(n/2);
                const rad=Math.hypot(dx,dy);
                const ripple=Math.exp(-Math.pow((rad-.57)/.125,2));
                const halo=Math.exp(-Math.pow((rad-.60)/.28,2))*.19;
                const angle=Math.atan2(dy,dx);
                const breakup=.87+.13*Math.cos(angle*9+rad*4);
                const alpha=THREE.MathUtils.clamp(
                    (ripple+halo)*breakup,0,1)*155;
                const o=(y*n+x)*4;
                data.data[o]=255;data.data[o+1]=255;
                data.data[o+2]=255;data.data[o+3]=Math.round(alpha);
            }
            c.putImageData(data,0,0);
            const tex=new THREE.CanvasTexture(canvas);
            tex.name='MAP4_GFX08_SHARED_SOFT_IMPACT_RING_ATLAS';
            tex.encoding=THREE.sRGBEncoding;
            tex.generateMipmaps=true;
            return tex;
        })();
        const h4Gfx08Emitters=Object.freeze([
            new THREE.ConeGeometry(1,5,10,1),
            new THREE.PlaneGeometry(1,1),
            new THREE.PlaneGeometry(1,1),
            new THREE.PlaneGeometry(1,1),
            new THREE.PlaneGeometry(1,1)
        ]);
        h4Gfx08Emitters[0].rotateX(-Math.PI/2);
        const h4Gfx08Materials=Object.freeze([
            new THREE.MeshBasicMaterial({color:0xffffff,
                transparent:true,opacity:.35,depthWrite:false,
                blending:THREE.AdditiveBlending,side:THREE.DoubleSide}),
            new THREE.MeshBasicMaterial({map:h4Gfx08SoftRingAtlas,color:0xffffff,
                transparent:true,opacity:.55,depthWrite:false,
                blending:THREE.NormalBlending,side:THREE.DoubleSide}),
            new THREE.MeshBasicMaterial({map:h4Gfx08SoftRingAtlas,color:0xffffff,
                transparent:true,opacity:.42,depthWrite:false,
                blending:THREE.NormalBlending,side:THREE.DoubleSide}),
            new THREE.MeshBasicMaterial({map:h4SmokeAtlas,color:0xffffff,
                transparent:true,opacity:.36,depthWrite:false,
                side:THREE.DoubleSide}),
            new THREE.MeshBasicMaterial({map:h4Gfx08SoftRingAtlas,color:0xffffff,
                transparent:true,opacity:.31,depthWrite:false,
                blending:THREE.AdditiveBlending,side:THREE.DoubleSide})
        ]);
        const h4Gfx08Meshes=H4_GFX08_LIMITS.map((limit,i)=>{
            const mesh=new THREE.InstancedMesh(
                h4Gfx08Emitters[i],h4Gfx08Materials[i],limit);
            mesh.name='MAP4_GFX08_POOLED_'+Object.keys(H4_GFX08_TYPES)[i];
            mesh.count=0;mesh.frustumCulled=false;
            mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            mesh.userData.visualOnly=true;
            mesh.userData.h4Gfx08=true;
            mesh.userData.h4Gfx08Kind=i;
            h4Gfx08Root.add(mesh);
            return mesh;
        });
        const h4Gfx08Events=H4_GFX08_LIMITS.map(()=>[]);
        const h4Gfx08Dummy=new THREE.Object3D();
        const h4Gfx08ColorScratch=new THREE.Color();
        const h4Gfx08VecForward=new THREE.Vector3(0,0,-1);
        const h4Gfx08Blue=new THREE.Color(0x8cefff);
        function h4Gfx08Emit(kind,position,size=1,color=0xffffff,direction=null){
            if(state.activeMap!==MAP_MODES.MAP4||!state.running||
                !position||!Number.isFinite(size)||size<=0){
                h4Gfx08Stats.dropped++;return false;
            }
            const slot=H4_GFX08_TYPES[kind];
            if(slot===undefined){h4Gfx08Stats.dropped++;return false;}
            const live=h4Gfx08Events[slot],limit=H4_GFX08_LIMITS[slot];
            if(live.length>=limit){live.shift();h4Gfx08Stats.evicted++;}
            const event={
                pos:position.clone(),size:Math.min(size,22),
                color:new THREE.Color(color),age:0,
                life:H4_GFX08_LIFE[slot],quaternion:null
            };
            if(direction&&direction.lengthSq()>.0001)
                event.quaternion=new THREE.Quaternion()
                    .setFromUnitVectors(h4Gfx08VecForward,
                        direction.clone().normalize());
            live.push(event);h4Gfx08Stats.emitted[slot]++;
            h4Gfx08Stats.peak=Math.max(h4Gfx08Stats.peak,
                h4Gfx08Events.reduce((n,a)=>n+a.length,0));
            return true;
        }
        function h4Gfx08Update(dt){
            if(state.activeMap!==MAP_MODES.MAP4||!state.running){
                for(const mesh of h4Gfx08Meshes)mesh.count=0;
                return;
            }
            for(let type=0;type<h4Gfx08Meshes.length;type++){
                const list=h4Gfx08Events[type],mesh=h4Gfx08Meshes[type];
                let visible=0;
                for(let i=list.length-1;i>=0;i--){
                    const e=list[i];e.age+=dt;
                    if(e.age>=e.life){list.splice(i,1);continue;}
                }
                // Muzzle/impact/shock remain fully readable; thin only smoke and engine accents.
                const budget=type>=3?Math.max(12,Math.floor(H4_GFX08_LIMITS[type]*h4Gfx10CurrentProfile().fxCap)):H4_GFX08_LIMITS[type];
                for(let n=Math.max(0,list.length-budget);n<list.length;n++){
                    const e=list[n];
                    const t=THREE.MathUtils.clamp(e.age/e.life,0,1);
                    const fade=1-t;
                    const growth=type===3?1+2.0*t:
                        type===2?1+3.2*t:type===4?1+1.9*t:
                        type===1?1+1.6*t:1+.8*t;
                    h4Gfx08Dummy.position.copy(e.pos);
                    h4Gfx08Dummy.quaternion.copy(
                        e.quaternion||camera.quaternion);
                    // Ring quads are soft decals; scale back to the former
                    // torus diameter so blast/hit timing and framing hold.
                    const ringDiameter=type===1?8:type===2?14:type===4?5:1;
                    const radius=e.size*growth*ringDiameter;
                    h4Gfx08Dummy.scale.set(
                        radius,radius,type===0?radius:1);
                    h4Gfx08Dummy.updateMatrix();
                    mesh.setMatrixAt(visible,h4Gfx08Dummy.matrix);
                    h4Gfx08ColorScratch.copy(e.color)
                        .multiplyScalar(Math.max(.035,fade*fade));
                    mesh.setColorAt(visible,h4Gfx08ColorScratch);
                    visible++;
                }
                mesh.count=visible;
                if(visible){
                    mesh.instanceMatrix.needsUpdate=true;
                    if(mesh.instanceColor)
                        mesh.instanceColor.needsUpdate=true;
                }
                h4Gfx08Stats.active[type]=visible;
            }
            h4Gfx08Stats.updates++;
        }
        function h4Gfx08Reset(){
            for(const list of h4Gfx08Events)list.length=0;
            for(const mesh of h4Gfx08Meshes)mesh.count=0;
            h4Gfx08Stats.active.fill(0);
            h4Gfx08Stats.resets++;
        }
        function h4SpawnExplosionLayers(pos,scaleMul){
            if(state.activeMap!==MAP_MODES.MAP4 ||
                particles.length>230)return;
            // Reuse existing lifetime/cleanup logic: no permanent smoke fields.
            const shock=new THREE.Mesh(
                new THREE.TorusGeometry(7*scaleMul,1.0*scaleMul,7,30),
                new THREE.MeshBasicMaterial({color:0xffc48d,transparent:true,
                    opacity:.74,depthWrite:false,side:THREE.DoubleSide})
            );
            shock.position.copy(pos);
            shock.lookAt(camera.position);
            scene.add(shock);
            particles.push({
                mesh:shock,vel:new THREE.Vector3(),life:.44,maxLife:.44,
                grow:0,vq03Shock:true,
                baseSize:1
            });
            h4ExplosionStats.shockRings++;
            for(let i=0;i<6;i++){
                const sprite=new THREE.Sprite(new THREE.SpriteMaterial({
                    map:h4SmokeAtlas,color:i%2?0xcbb4ab:0x7a8a9b,
                    transparent:true,opacity:.58,depthWrite:false,fog:true
                }));
                const a=(i*2.399963);
                sprite.position.copy(pos).add(new THREE.Vector3(
                    Math.cos(a)*5*scaleMul,
                    (i%3-1)*7*scaleMul,
                    Math.sin(a)*5*scaleMul
                ));
                sprite.scale.setScalar((15+i*3)*scaleMul);
                scene.add(sprite);
                particles.push({
                    mesh:sprite,
                    vel:new THREE.Vector3(Math.cos(a)*7,10+i*2,Math.sin(a)*7),
                    life:.82+i*.10,maxLife:.82+i*.10,grow:0,vq03Smoke:true,
                    baseSize:(15+i*3)*scaleMul
                });
                h4ExplosionStats.smokeSprites++;
            }
            h4ExplosionStats.emissions++;
        }
        function disposeExplosionParticle(p) {
            scene.remove(p.mesh);
            if (p.mesh.geometry && p.mesh.geometry.dispose) p.mesh.geometry.dispose();
            const mats = Array.isArray(p.mesh.material) ? p.mesh.material : [p.mesh.material];
            mats.forEach(m => { if (m && m.dispose) m.dispose(); });
        }
        function createExplosion(pos, color = 0xff8800, count = 22, scaleMul = 1) {
            sound.playExplosion(scaleMul > 1.5);
            if(state.activeMap===MAP_MODES.MAP4&&state.running){
                if(scaleMul>=.65&&count>=10){
                    h4Gfx08Emit('SHOCK',pos,Math.min(6,scaleMul*1.1),color);
                    for(let i=0;i<3;i++){
                        const offset=new THREE.Vector3(
                            (i-1)*4*scaleMul,(i%2)*3*scaleMul,i*2*scaleMul);
                        h4Gfx08Emit('SMOKE',pos.clone().add(offset),
                            24*scaleMul,i===0?0x747d8b:0xb2a39b);
                    }
                }else h4Gfx08Emit('IMPACT',pos,.9*scaleMul,color);
            }
            if(state.activeMap===MAP_MODES.MAP4 && scaleMul>=.65 &&
                    count>=10)h4SpawnExplosionLayers(pos,scaleMul);

            // Parlak Merkez Alev Topu
            const flash = new THREE.Mesh(
                new THREE.SphereGeometry(5 * scaleMul, 10, 10),
                new THREE.MeshBasicMaterial({ color: 0xffffaa, transparent: true, opacity: 1 })
            );
            flash.position.copy(pos);
            scene.add(flash);
            particles.push({ mesh: flash, vel: new THREE.Vector3(), life: 0.22, maxLife: 0.22, grow: 28 * scaleMul });

            for (let i = 0; i < count; i++) {
                const pMesh = new THREE.Mesh(
                    new THREE.OctahedronGeometry((0.9 + Math.random() * 1.6) * scaleMul, 0),
                    new THREE.MeshBasicMaterial({
                        color: i % 2 === 0 ? color : 0xffdd44,
                        transparent: true,
                        opacity: 1
                    })
                );
                pMesh.position.copy(pos);
                const vel = new THREE.Vector3(
                    (Math.random() - 0.5) * 190 * scaleMul,
                    (Math.random() - 0.5) * 190 * scaleMul,
                    (Math.random() - 0.5) * 190 * scaleMul
                );
                scene.add(pMesh);
                particles.push({ mesh: pMesh, vel, life: 0.55 + Math.random() * 0.35, maxLife: 0.9, grow: 0 });
            }
        }

