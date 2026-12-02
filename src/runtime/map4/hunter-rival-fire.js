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
