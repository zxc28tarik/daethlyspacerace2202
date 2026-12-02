        function closestCourseSegmentFraction(x0,y0,z0,dx,dy,dz) {
            const lenSq=dx*dx+dy*dy+dz*dz;
            return lenSq>1e-10?THREE.MathUtils.clamp(-(x0*dx+y0*dy+z0*dz)/lenSq,0,1):0;
        }

        function interpolatedRaceFinishTime(previous,next,finish,previousTime,dt) {
            const progressDelta=next-previous;
            const fraction=progressDelta>1e-6
                ? THREE.MathUtils.clamp((finish-previous)/progressDelta,0,1)
                : 1;
            return Math.max(0,previousTime+fraction*dt);
        }

        function captureCoursePosition(ship) {
            return {routeProgress:ship.routeProgress,laneX:ship.laneX,laneY:ship.laneY};
        }

        function courseFramePosition(frame,side,altitude,target=frame.center.clone()){
            return target.copy(frame.center).addScaledVector(frame.right,side).addScaledVector(frame.up,altitude);
        }

        function courseFrameBasis(frame){
            return new THREE.Matrix4().makeBasis(frame.right,frame.up,frame.tangent.clone().negate());
        }

        function makeCourseLocalGroup(progress, laneX, laneY) {
            const frame = getRaceFrameAtDistance(progress);
            const group = new THREE.Group();
            courseFramePosition(frame,laneX,laneY,group.position);
            group.quaternion.setFromRotationMatrix(courseFrameBasis(frame));
            return group;
        }

        function courseInterpolationFraction(distance,from,to){
            return THREE.MathUtils.clamp((distance-from)/Math.max(1,to-from),0,1);
        }

        // First anchor at or beyond distance; callers handle both endpoint cases.
        function courseAnchorUpperIndex(anchors,distance){
            let lo=1,hi=anchors.length-1;
            while(lo<hi){
                const mid=(lo+hi)>>>1;
                if(anchors[mid].distance<distance)lo=mid+1;else hi=mid;
            }
            return hi;
        }

        // Shared engine accounting; the caller retains braking/boost precedence.
        function regenerateRaceEngineEnergy(ship,dt,rate){
            ship.energy=Math.min(100,ship.energy+dt*rate);
        }
        function drainRaceBoostEnergy(ship,dt){
            ship.energy=Math.max(0,ship.energy-dt*RACE_ENGINE_ENERGY.boostDrain);
        }

        // Same response curve for speed and steering, with caller-specific coefficients.
        function raceFlightResponse(rate,dt,flightScale){
            return 1-Math.pow(1-Math.min(1,rate*dt),flightScale);
        }
        function raceFinishRequiresClimb(ship,nextProgress){
            return nextProgress>=RACE_ROUTE_NOMINAL_DISTANCE &&
                state.activeMap===MAP_MODES.MAP4 && ship.laneY<MAP4_PHASES.orbitAltitude;
        }
        function markRaceShipFinished(ship,previous,next,previousTime,dt){
            ship.finished=true;
            ship.finishTime=interpolatedRaceFinishTime(previous,next,RACE_ROUTE_NOMINAL_DISTANCE,previousTime,dt);
            ship.routeProgress=RACE_ROUTE_NOMINAL_DISTANCE;
            ship.currentSpeed=0;
        }
