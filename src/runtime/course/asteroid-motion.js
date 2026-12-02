        function updateAsteroidMotion(a, dt) {
            if (!a.active) return;
            const safe = getCorridorRadiusAt(a.routeProgress) - a.radius - 12;
            if (a.moveType !== 'STATIC') {
                a.motionPhase += a.motionRate * dt;
                const offset = Math.sin(a.motionPhase) * a.motionAmplitude;
                a.laneX = a.baseLaneX + a.motionAxisX * offset;
                a.laneY = a.baseLaneY + a.motionAxisY * offset;
                a.driftVx = a.motionAxisX * Math.cos(a.motionPhase) * a.motionAmplitude * a.motionRate;
                a.driftVy = a.motionAxisY * Math.cos(a.motionPhase) * a.motionAmplitude * a.motionRate;
                const mag = Math.hypot(a.laneX, a.laneY);
                if (mag > safe) {
                    a.laneX *= safe / mag;
                    a.laneY *= safe / mag;
                }
                if (a.moveType === 'APPROACH' && dt > 0) {
                    let nextProgress = Math.max(120, a.routeProgress - a.approachSpeed * dt);
                    for (const [gateDistance] of chokepointPlan) {
                        const stop = gateDistance + 440;
                        if (a.routeProgress >= stop && nextProgress < stop) {
                            nextProgress = stop;
                            a.approachSpeed = 0;
                            break;
                        }
                    }
                    a.routeProgress = nextProgress;
                }
            }
            // Nesne uzaktayken hareketin rota/lane fiziği güncel kalır, fakat
            // maliyetli dünya matrisi ve çizgi geometri güncellemesi atlanır.
            if (!a.mesh.visible) {
                if (a.movementTail) a.movementTail.visible = false;
                return;
            }
            const f = getRaceFrameAtDistance(a.routeProgress);
            a.mesh.position.copy(f.center).addScaledVector(f.right, a.laneX).addScaledVector(f.up, a.laneY);
            if (a.movementTail) {
                a.movementTail.visible = a.active && a.moveType !== 'STATIC';
                a.movementTail.material = a.moveType === 'APPROACH' ? approachTailMat : driftTailMat;
                const end = a.mesh.position.clone()
                    .addScaledVector(f.tangent, a.moveType === 'APPROACH' ? 90 : 0)
                    .addScaledVector(f.right, -a.driftVx * 0.75)
                    .addScaledVector(f.up, -a.driftVy * 0.75);
                const p = a.movementTail.geometry.attributes.position;
                p.setXYZ(0, a.mesh.position.x, a.mesh.position.y, a.mesh.position.z);
                p.setXYZ(1, end.x, end.y, end.z);
                p.needsUpdate = true;
            }
        }

        function resetAsteroidField() {
            if(map2Active())return;
            const count = asteroids.length;
            const minDist = 230;
            const maxDist = RACE_ROUTE_NOMINAL_DISTANCE - 250;
            const step = (maxDist - minDist) / count;
            const goldenAngle = 2.399963229728653;
            const basePhase = Math.random() * Math.PI * 2;
            for (let i = 0; i < count; i++) {
                const a = asteroids[i];
                const jitter = (Math.random() - 0.5) * step * 0.62;
                a.routeProgress = THREE.MathUtils.clamp(minDist + (i + 0.5) * step + jitter, minDist, maxDist);
                for (const [gateDistance] of chokepointPlan) {
                    if (Math.abs(a.routeProgress-gateDistance)<430) {
                        a.routeProgress=gateDistance+(a.routeProgress<gateDistance?-485:485);
                    }
                }
                const angle = basePhase + i * goldenAngle + (Math.random() - 0.5) * 0.35;
                const safeRadius = getCorridorRadiusAt(a.routeProgress) - a.radius - 12;
                // Merkezde %20, orta kuşakta %35, dış kuşakta %45: merkeze yığılmayı önler.
                const band = i % 20;
                let radialFraction;
                if (band < 4) radialFraction = 0.18 + Math.random() * 0.24;
                else if (band < 11) radialFraction = 0.48 + Math.random() * 0.20;
                else radialFraction = 0.75 + Math.random() * 0.20;
                const radial = safeRadius * radialFraction;
                a.baseLaneX = Math.cos(angle) * radial;
                a.baseLaneY = Math.sin(angle) * radial;
                a.laneX = a.baseLaneX;
                a.laneY = a.baseLaneY;
                // Asteroitlerin çoğu hareketli; her birinin hareketi gözle görülebilir.
                const mode = i % 9;
                a.moveType = mode < 2 ? 'STATIC' : (mode < 6 ? 'DRIFT' : 'APPROACH');
                a.motionAxisX = -Math.sin(angle);
                a.motionAxisY = Math.cos(angle);
                a.motionAmplitude = a.moveType === 'STATIC' ? 0 : (a.moveType === 'DRIFT' ? 40 + Math.random() * 35 : 55 + Math.random() * 45) * COURSE_WIDTH_SCALE;
                a.motionRate = a.moveType === 'STATIC' ? 0 : 0.85 + Math.random() * 0.85;
                a.motionPhase = Math.random() * Math.PI * 2;
                a.approachSpeed = a.moveType === 'APPROACH' ? 90 + Math.random() * 170 : 0;
                a.active = true;
                a.durability = a.maxDurability;
                a.mesh.visible = true;
                if (a.movementTail) a.movementTail.visible = false;
                a.touchingShips.clear();
                a.hitTimes = Object.create(null);
                a.nearMissClaimed = false;
                updateAsteroidMotion(a, 0);
            }
        }
        resetAsteroidField();

