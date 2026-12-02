        // Hızlı geçit hizalama: geçit hattına varış süresine göre yanal hedefe yönelir.
        function getGateApproachPlan(ship, gate, dt, maxLateralSpeed) {
            if (!gate) return null;
            const gap = gate.distance - ship.routeProgress;
            if (gap > 2500 || gap < -205) return null;
            const remaining = Math.max(0.08, gap / Math.max(150,ship.currentSpeed));
            const xError = gate.laneX-ship.laneX, yError = gate.laneY-ship.laneY;
            const lateralError = Math.hypot(xError,yError);
            const usable = Math.max(0.08,remaining-0.12);
            // Max manevra kapasitesini zorlayan aşırı hata varsa kısa fren.
            const achievable = maxLateralSpeed * usable * 0.69;
            const shouldBrake = gap > 80 && lateralError > achievable + 30 && lateralError > 63;
            return {x:gate.laneX,y:gate.laneY,gap,lateralError,shouldBrake,
                // Hedefe yaklaştıkça mütevazı bir yatay kontrol kazancı kullanılır.
                urgency:THREE.MathUtils.clamp(lateralError/Math.max(44,achievable),0,2)};
        }

        // Sollama hedefleri engellerin ve gemi enkazı kapılarının içinde olamaz.
        function scoreRacingLane(laneX, laneY, ship, hazards, gate, safetyMargin) {
            const safeRad = getCorridorRadiusAt(ship.routeProgress+Math.min(350,ship.currentSpeed*0.35))*0.70;
            if (Math.hypot(laneX,laneY)>safeRad) return -1e6;
            if(gate && gate.distance-ship.routeProgress<1300) {
                const marginX=gate.clearX-ship.radius-14,marginY=gate.clearY-ship.radius-14;
                if(Math.abs(laneX-gate.laneX)>marginX || Math.abs(laneY-gate.laneY)>marginY) return -1e6;
            }
            let penalty=0;
            for (const h of hazards) {
                if(!h.active) continue;
                const dist=h.routeProgress-ship.routeProgress;
                if(dist<-55 || dist>Math.max(450,ship.currentSpeed*0.90))continue;
                const clearance=Math.hypot(h.laneX-laneX,h.laneY-laneY);
                const safe=h.radius+safetyMargin+14;
                if(clearance<safe) penalty += (safe-clearance)*7*(1-dist/Math.max(500,ship.currentSpeed*1.1));
            }
            return -penalty;
        }

