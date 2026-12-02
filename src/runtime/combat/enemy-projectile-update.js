        function tickFlightEnemyProjectiles(dt) {
            // 9. Gelen Düşman Mermileri ve Burgulu Füze Spiral Hareketi
            let incomingDanger = false;
            for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
                const ep = enemyProjectiles[i];
                ep.life -= dt;

                if (ep.isMissile) {
                    const toPlayer = state.pos.clone().sub(ep.basePos).normalize();
                    ep.dir.lerp(toPlayer, 2.2 * dt).normalize();
                    ep.basePos.addScaledVector(ep.dir, ep.speed * dt);
                    ep.spiralPhase += dt * 11;

                    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(ep.mesh.quaternion);
                    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(ep.mesh.quaternion);
                    ep.mesh.position.copy(ep.basePos)
                        .addScaledVector(right, Math.cos(ep.spiralPhase) * 4.2)
                        .addScaledVector(up, Math.sin(ep.spiralPhase) * 4.2);
                    ep.mesh.lookAt(state.pos);
                } else {
                    ep.mesh.position.addScaledVector(ep.dir, ep.speed * dt);
                }

                const distToPlayer = ep.mesh.position.distanceTo(state.pos);
                if (distToPlayer < 260) {
                    incomingDanger = true;
                }

                if (!state.finished && !state.playerDNF && distToPlayer < 14) {
                    applyPlayerDamage(ep.isMissile ? 14 : 8);
                    createExplosion(ep.mesh.position, 0xff2244, 12, 0.8);
                    scene.remove(ep.mesh);
                    enemyProjectiles.splice(i, 1);
                    continue;
                }

                if (ep.life <= 0) {
                    scene.remove(ep.mesh);
                    enemyProjectiles.splice(i, 1);
                }
            }

            return incomingDanger;
        }

