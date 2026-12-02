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

