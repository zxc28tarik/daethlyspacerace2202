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
