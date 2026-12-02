        function worldToScreen(worldPos) {
            const vec = worldPos.clone();
            vec.project(camera);
            return {
                x: (vec.x * 0.5 + 0.5) * W,
                y: (-(vec.y * 0.5) + 0.5) * H,
                visible: vec.z < 1.0
            };
        }

        // AI-27: Line-of-sight for a precise lock; a solid bulkhead or asteroid
        // cannot be silently ignored just because a destructible target is behind it.
        function hasClearObstacleLaserPath(candidate, aimPoint) {
            const shotOrigin = state.pos.clone();
            const toTarget = aimPoint.clone().sub(shotOrigin);
            const distance = toTarget.length();
            if (distance <= 1 || distance > OBSTACLE_LASER_RANGE) return false;
            const impact = findObstacleLaserImpact(shotOrigin, aimPoint);
            if (!impact) return true; // Moving targets may have moved slightly after prediction.
            if (impact.obstacle === candidate) return true;
            // Another obstacle blocks the path before the target's expected front face.
            return impact.t >= 1 - Math.min(0.14, (candidate.radius || 24) / distance);
        }

        function findMagneticLockTarget() {
            if(map2Active()){state.lockedTarget=null;state.lastLockedTarget=null;return;}
            let bestTarget = null;
            const laserReady = state.combatEnabled || state.activeMap === MAP_MODES.MAP4 || state.obstacleLaserTimer > 0;
            const previousSource = state.lockedTarget && (state.lockedTarget.source || state.lockedTarget);
            let bestDist = state.activeMap===MAP_MODES.MAP4?
                MAP4_HUNTER_TARGETING.maxAutoAimPixels:
                state.combatEnabled?125:OBSTACLE_LOCK_MAX_PX;
            if (!state.combatEnabled && previousSource && isLaserDestructible(previousSource)) {
                // A small retention margin prevents target blinking at crosshair edges.
                bestDist += 18;
            }
            const candidates = state.activeMap === MAP_MODES.MAP4 ? hunterTargets.filter(h => h.alive) :
                state.combatEnabled ? [...enemies, ...racers] :
                laserReady ? asteroids.filter(a => isLaserDestructible(a) &&
                    a.routeProgress > state.routeProgress + 24 && a.routeProgress < state.routeProgress + OBSTACLE_LASER_RANGE)
                .concat(staticObstacles.filter(o => isLaserDestructible(o) &&
                    o.routeProgress > state.routeProgress + 24 && o.routeProgress < state.routeProgress + OBSTACLE_LASER_RANGE)) : [];
            if (state.combatEnabled) {
                enemyProjectiles.forEach(ep => { if (ep.isMissile) candidates.push(ep); });
                if (state.bossActive && state.boss) candidates.push(state.boss);
            }
            const possibilities = [];
            for (const c of candidates) {
                if (!c.mesh || c.mesh.visible === false) continue;
                const aimPos = (state.combatEnabled || state.activeMap === MAP_MODES.MAP4) ? c.mesh.position : predictObstacleAimPoint(c);
                if(state.activeMap===MAP_MODES.MAP4){
                    if(!c.alive || state.pos.distanceTo(aimPos)>MAP4_HUNTER_TARGETING.maxLockDistance)
                        continue;
                    if(h4CitySegmentBlocked(state.pos,aimPos))continue;
                }
                const scr = worldToScreen(aimPos);
                if (!scr.visible || scr.x < 0 || scr.x > W || scr.y < 0 || scr.y > H) continue;
                const d = Math.hypot(scr.x - state.mouseX, scr.y - state.mouseY);
                if (d > bestDist) continue;
                const stableScore = d - (!state.combatEnabled && c === previousSource ? 16 : 0);
                possibilities.push({source:c, screenX:scr.x, screenY:scr.y, distance:d, score:stableScore, aimPos});
            }
            possibilities.sort((a,b) => a.score-b.score);
            for (const p of possibilities) {
                if (!state.combatEnabled && state.activeMap !== MAP_MODES.MAP4 && !hasClearObstacleLaserPath(p.source, p.aimPos)) continue;
                bestTarget = {...p.source, source:p.source, screenX:p.screenX, screenY:p.screenY};
                break;
            }
            state.lockedTarget = bestTarget;
            if (bestTarget && (!state.lastLockedTarget ||
                    (state.lastLockedTarget.source || state.lastLockedTarget) !== bestTarget.source)) {
                sound.playLock();
                if (!state.combatEnabled && state.activeMap !== MAP_MODES.MAP4) state.obstacleLaserLockCount++;
            }
            state.lastLockedTarget = bestTarget;
        }

