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

