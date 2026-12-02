        function tickFlightEffects(dt) {
            // 10. Patlama Parçacıkları Güncellemesi
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.life -= dt;
                if(p.vq03Smoke){
                    p.mesh.position.addScaledVector(p.vel,dt);
                    const t=THREE.MathUtils.clamp(1-p.life/p.maxLife,0,1);
                    const d=p.baseSize*(1+t*2.1);
                    p.mesh.scale.set(d,d,1);
                }else if(p.vq03Shock){
                    const t=THREE.MathUtils.clamp(1-p.life/p.maxLife,0,1);
                    p.mesh.scale.setScalar(1+t*3.8);
                }else if (p.grow > 0) {
                    p.mesh.scale.addScalar(p.grow * dt);
                } else {
                    p.mesh.position.addScaledVector(p.vel, dt);
                }
                p.mesh.material.opacity = Math.max(0, p.life / p.maxLife)*
                    (p.vq03Smoke?.58:1);
                if (p.life <= 0) {
                    disposeExplosionParticle(p);
                    particles.splice(i, 1);
                }
            }

            // 11. Kombo ve Hit-Marker Zamanlayıcıları
            if (state.comboTimer > 0) {
                state.comboTimer -= dt;
                if (state.comboTimer <= 0) state.combo = 1.0;
            }
            if (state.hitMarkerTimer > 0) {
                state.hitMarkerTimer -= dt;
            }
            if(state.laserFeedbackTimer>0)state.laserFeedbackTimer=Math.max(0,state.laserFeedbackTimer-dt);
            updateObstacleShards(dt);
            updateLaserImpacts(dt);
            h4Gfx08Update(dt);
        }

