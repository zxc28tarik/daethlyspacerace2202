        // MAP2-03: route-specific pilot decisions. No modifications to Map1/Map4 flight.
        const map2TurnCache=new Map();
        function map2TurnSeverity(progress,speed){
            const first=Math.max(0,Math.floor(progress/250));
            const last=Math.min(Math.floor(MAP2_DISTANCE/250),first+Math.ceil(Math.max(550,speed*.95)/250));
            let severity=0;
            for(let k=first;k<=last;k++){
                if(!map2TurnCache.has(k)){
                    const d=k*250;
                    const a=map2RouteCurve.getTangentAt(Math.max(0,d-250)/MAP2_DISTANCE);
                    const b=map2RouteCurve.getTangentAt(Math.min(MAP2_DISTANCE,d+450)/MAP2_DISTANCE);
                    map2TurnCache.set(k,a.angleTo(b));
                }
                severity=Math.max(severity,map2TurnCache.get(k));
            }
            return severity;
        }
        function map2PilotPlan(ship,gate,maxLateralSpeed){
            // On the open apron the same bend has more room to carry speed.
            // The standard corner limits return progressively on the approach.
            const turn=map2TurnSeverity(ship.routeProgress,ship.currentSpeed) /
                (1+map2SpeedwayWidth(ship.routeProgress));
            const cautious=ship.profile==='CAUTIOUS',aggressive=ship.profile==='AGGRESSIVE';
            const turnBrake=turn>(cautious?.16:aggressive?.23:.19);
            const turnLimit=turnBrake?RACE_SPEEDS.BRAKE:turn>(cautious?.07:aggressive?.12:.095)?RACE_SPEEDS.NORMAL:Infinity;
            if(!gate){ship.map2GateChoice=null;return {gatePlan:null,turn,turnBrake,turnLimit};}
            if(!ship.map2GateChoice||ship.map2GateChoice.distance!==gate.distance){
                let best=null;
                const next=map2Gates.find(g=>g.distance>gate.distance);
                const peers=racers.filter(p=>p!==ship&&!p.finished&&!p.dnf&&Math.abs(p.routeProgress-ship.routeProgress)<550);
                const index=Number.isFinite(ship.hunterPilotIndex)?ship.hunterPilotIndex:0;
                const fork=gate===map2TransferFork?.gate?map2TransferFork:map2WorksForks.get(gate);
                const transferPassage=fork?map2GapChoosePassage(ship,fork):null;
                gate.openings.forEach((opening,openingIndex)=>{
                    if(transferPassage&&fork.passages[openingIndex]!==transferPassage)return;
                    // Keep a steering reserve on long occupied factory passages.
                    const margin=gate.transferHall ? .62 : 1;
                    const mx=Math.max(0,opening.hx-ship.radius-13)*margin;
                    const my=Math.max(0,opening.hy-ship.radius-13)*margin;
                    // Candidate lanes are genuinely inside the aperture. Keep a committed
                    // choice until the rear of the structure is cleared.
                    const slots=[[0,0],[-.80,0],[.80,0],[0,-.82],[0,.82],[-.64,-.68],[.64,-.68],[-.64,.68],[.64,.68]];
                    slots.forEach(([sx,sy],slot)=>{
                        const x=opening.x+mx*sx,y=opening.y+my*sy;
                        let cost=Math.hypot(x-ship.laneX,y-ship.laneY);
                        cost+=Math.hypot(x-ship.laneX-(ship.vx||0)*.20,y-ship.laneY-(ship.vy||0)*.20)*.20;
                        if(next)cost+=.18*Math.min(...next.openings.map(p=>Math.hypot(x-p.x,y-p.y)));
                        for(const p of peers){
                            const choice=p.map2GateChoice;
                            const px=choice&&choice.distance===gate.distance?choice.x:p.laneX;
                            const py=choice&&choice.distance===gate.distance?choice.y:p.laneY;
                            const gap=Math.hypot(x-px,y-py);
                            cost+=Math.max(0,54-gap)*2.8*(1-Math.min(1,Math.abs(p.routeProgress-ship.routeProgress)/550));
                        }
                        if(!state.finished&&!state.playerDNF&&Math.abs(state.routeProgress-ship.routeProgress)<300){
                            cost+=Math.max(0,45-Math.hypot(x-state.laneX,y-state.laneY))*1.6;
                        }
                        // Stable, small individual preference without changing motor power.
                        cost+=((slot+openingIndex*3+index*5)%9)*.4;
                        if(cautious)cost+=Math.hypot(sx,sy)*8;
                        if(!best||cost<best.cost)best={distance:gate.distance,openingIndex,slot,x,y,cost};
                    });
                });
                ship.map2GateChoice=best;
                ship.aiStats.map2GateSelections=(ship.aiStats.map2GateSelections||0)+1;
                if(gate.openings.length>1){
                    const key='map2DualOpening'+best.openingIndex;
                    ship.aiStats[key]=(ship.aiStats[key]||0)+1;
                }
            }
            const c=ship.map2GateChoice,p=gate.openings[c.openingIndex];
            const gap=gate.distance-ship.routeProgress;
            const entry=gap-gate.depth/2-ship.radius;
            const error=Math.hypot(c.x-ship.laneX,c.y-ship.laneY);
            const time=Math.max(0,entry)/Math.max(RACE_SPEEDS.BRAKE,ship.currentSpeed);
            const achievable=Math.max(0,time-.26)*maxLateralSpeed*.67;
            const outside=Math.abs(ship.laneX-p.x)>p.hx-ship.radius-8||
                Math.abs(ship.laneY-p.y)>p.hy-ship.radius-8;
            // A reserved slot spreads traffic across a gallery. Once both the ship and
            // its projected position fit, the slot offset alone should not demand braking.
            const coastTime=Math.min(.48,Math.max(0,gap+gate.depth/2)/Math.max(1,ship.currentSpeed));
            const alignedInGallery=gate.finalCity&&entry<700&&!outside&&
                Math.abs(ship.laneX+ship.vx*coastTime-p.x)<p.hx-ship.radius-15&&
                Math.abs(ship.laneY+ship.vy*coastTime-p.y)<p.hy-ship.radius-15;
            const shouldBrake=!alignedInGallery&&entry>0&&error>Math.max(24,achievable+12)&&(outside||error>65);
            const gateLimit=shouldBrake?RACE_SPEEDS.BRAKE:
                !alignedInGallery&&entry<650&&entry>0&&error>30?RACE_SPEEDS.NORMAL:Infinity;
            return {turn,turnBrake,turnLimit,gateLimit,alignedInGallery,gatePlan:{
                x:c.x,y:c.y,gap,entry,lateralError:error,shouldBrake,opening:p,openingIndex:c.openingIndex
            }};
        }

