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

