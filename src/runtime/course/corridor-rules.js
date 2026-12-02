        function smoothCourseRamp(t) {
            const x = THREE.MathUtils.clamp(t, 0, 1);
            return x*x*(3-2*x);
        }
        function getCorridorRadiusAt(progress) {
            // Map 4 flies in a wide terrain airspace, not Map 1's narrow neon tube.
            if (state.activeMap===MAP_MODES.MAP4) return map4AirspaceRadius(progress);
            if(map2Active())return 360;
            // Geniş uçuş bölümleri 400-410, enkaz yaklaşımları 315-335 yarıçap.
            const broadCenters = [3600, 14650, 25500, 36600, 42600];
            let radius = 360;
            for (const d of broadCenters) {
                const blend = 1 - smoothCourseRamp(Math.abs(progress-d)/1800);
                radius = Math.max(radius, 360 + 45*blend);
            }
            for (const [d] of chokepointPlan) {
                const blend = 1 - smoothCourseRamp(Math.abs(progress-d)/1100);
                if (blend > 0) radius = Math.min(radius, 360 - 45*blend);
            }
            return radius;
        }
        function upcomingWreckGate(progress, lookAhead = 2400) {
            if(state.activeMap===MAP_MODES.MAP4) return null;
            if(map2Active())return map2Gates.find(g=>g.distance+g.depth/2+35>=progress&&g.distance-progress<=lookAhead)||null;
            for (const [distance, mode] of chokepointPlan) {
                if (distance+185 < progress) continue;
                if (distance-progress > lookAhead) return null;
                return { distance, mode, laneX:0,
                    laneY: mode === 'TOP_ONLY' ? 159 : mode === 'BOTTOM_ONLY' ? -159 : 0,
                    clearX: 116, clearY: mode === 'CENTER_ONLY' ? 98 : 78 };
            }
            return null;
        }
        // Eski parçacık bariyerleri kritik geçit ağzını kapatmasın.
        for (let i=obstacleBlueprints.length-1;i>=0;i--) {
            if (chokepointPlan.some(([d])=>Math.abs(d-obstacleBlueprints[i][0])<480)) obstacleBlueprints.splice(i,1);
        }
        for (let i=itemBlueprints.length-1;i>=0;i--) {
            if (chokepointPlan.some(([d])=>Math.abs(d-itemBlueprints[i][0])<370)) itemBlueprints.splice(i,1);
        }
