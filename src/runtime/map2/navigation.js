        // MAP2-25: shared real-building navigation query.
        // The hidden spline still supplies longitudinal progress only; lateral and
        // vertical targets come from the enriched real-building aperture anchors.
        function map2ThroughRouteTargetAt(progress,lookAhead=0){
            const route=window.starbladeMap2ThroughRoute;
            const anchors=route?.routeAnchors||window.starbladeMap2BuildingRoad?.knots;
            if(!anchors?.length)return null;
            const d=THREE.MathUtils.clamp(progress+lookAhead,0,MAP2_DISTANCE);
            if(map2Segment(d).kind!=='TECH')return null;
            if(d<=anchors[0].distance){
                const a=anchors[0];
                return {distance:d,x:a.x,y:a.y,moduleId:a.moduleId||null,role:a.role||null};
            }
            if(d>=anchors[anchors.length-1].distance){
                const a=anchors[anchors.length-1];
                return {distance:d,x:a.x,y:a.y,moduleId:a.moduleId||null,role:a.role||null};
            }
            // MAP2-45: logarithmic lookup in the ordered, validated route anchors.
            let lo=1,hi=anchors.length-1;
            while(lo<hi){const mid=(lo+hi)>>>1;if(anchors[mid].distance<d)lo=mid+1;else hi=mid;}
            const a=anchors[hi-1],b=anchors[hi];
            const t=THREE.MathUtils.clamp((d-a.distance)/Math.max(1,b.distance-a.distance),0,1);
            const smooth=t*t*(3-2*t);
            const finalCity=d>=MAP2_SPEEDWAY.to&&(a.kind||b.kind);
            const module=finalCity
                ? (a.moduleId&&a.moduleId===b.moduleId?{id:a.moduleId,kind:a.kind}:null)
                : route?.modules?.find(m=>d>=m.entrance.distance&&d<=m.exit.distance)||null;
            return {
                distance:d,
                x:THREE.MathUtils.lerp(a.x,b.x,smooth),
                y:THREE.MathUtils.lerp(a.y,b.y,smooth),
                moduleId:module?.id||a.moduleId||b.moduleId||null,
                role:module?'THROUGH':(a.role||b.role||null),
                inModule:!!module,
                kind:module?.kind||null
            };
        }


        // MAP2-33: choose and interpolate a validated real-building branch for rivals.
        // Choice persists per complex so a pilot never changes its mind halfway through.
        function map2GapRacerProfile(r){
            const raw=[
                r?.pilotProfile?.id,r?.pilotProfile?.name,
                r?.profile?.id,r?.profile?.name,
                r?.aiProfile?.id,r?.aiProfile?.name,
                r?.aiStyle,r?.personality,r?.name
            ].filter(Boolean).join(' ').toUpperCase();
            if(raw.includes('CAUTIOUS')||raw.includes('CYBER'))return 'CAUTIOUS';
            if(raw.includes('AGGRESSIVE')||raw.includes('BLAZE'))return 'AGGRESSIVE';
            if(raw.includes('SPEED')||raw.includes('VIPER'))return 'SPEED';
            return 'BALANCED';
        }

        let map2TransferFork=null;
        const map2WorksForks=new Map();
        function map2GapComplexAt(distance){
            if(map2WorksForks.size&&((distance>=45000&&distance<96250)||distance>=MAP2_SPEEDWAY.to)){
                for(const fork of map2WorksForks.values())
                    if(distance>=fork.from&&distance<=fork.to)return fork;
                return null;
            }
            if(map2TransferFork&&distance>=35000&&distance<45000)
                return distance>=map2TransferFork.from&&distance<=map2TransferFork.to?map2TransferFork:null;
            const sys=window.starbladeMap2PlayablePassages;
            return sys?.complexes?.find(c=>distance>=c.from&&distance<=c.to)||
                window.starbladeMap2FullGapSystem?.extraComplexes?.find(c=>distance>=c.from&&distance<=c.to)||null;
        }


        // MAP2-37: measured cost is a bounded modifier, not a replacement for
        // established pilot personality, approach alignment or traffic reservations.
        function map2GapMeasuredCost(p,complex,profile){
            const m=p?.routeCostMetrics;
            if(!m)return 0;
            const all=complex.passages.map(x=>x.routeCostMetrics).filter(Boolean);
            const shortest=Math.min(m.length,...all.map(x=>x.length));
            const extra=Math.max(0,m.length-shortest);
            const w=({
                SPEED:[.10,13,.025,.07,8,10],
                CAUTIOUS:[.025,28,.06,.30,24,32],
                AGGRESSIVE:[.06,11,.02,.10,8,9],
                BALANCED:[.055,20,.04,.18,15,19]
            })[profile]||[.055,20,.04,.18,15,19];
            const narrow=Math.max(0,180-m.opening)/180;
            const late=m.visibleLead===null?0:1-Math.min(1,m.visibleLead/340);
            return Math.min(100,extra*w[0]+m.turn*w[1]+m.climb*w[2]+
                m.highExposure*w[3]+m.nearSegments*w[4]+(narrow+late*.35)*w[5]);
        }

        function map2GapChoosePassage(r,complex){
            if(!r||!complex?.passages?.length)return null;
            r.map2GapChoices=r.map2GapChoices||{};
            const existing=r.map2GapChoices[complex.id];
            const valid=complex.passages.find(p=>p.id===existing);
            if(valid)return valid;

            const profile=map2GapRacerProfile(r);
            const occupied=new Map();
            if(typeof racers!=='undefined'&&Array.isArray(racers)){
                for(const other of racers){
                    if(other===r)continue;
                    const id=other.map2GapChoices?.[complex.id];
                    if(id)occupied.set(id,(occupied.get(id)||0)+1);
                }
            }
            const seed=String(r.name||'R').split('').reduce((n,ch)=>n+ch.charCodeAt(0),0);
            const scored=complex.passages.map((p,i)=>{
                let cost=Math.hypot((p.nodes[2].laneX-(r.laneX||0)),
                                    (p.nodes[2].laneY-(r.laneY||0))*.78)*.18;
                cost+=(occupied.get(p.id)||0)*92;
                cost+=map2GapMeasuredCost(p,complex,profile);
                if(profile==='SPEED'){
                    if(p.role==='FAST_HIGH_RISK')cost-=82;
                    if(p.role==='SHORT_TECHNICAL')cost-=24;
                    if(p.role==='SAFE_STANDARD')cost+=12;
                }else if(profile==='CAUTIOUS'){
                    if(p.role==='SAFE_STANDARD')cost-=68;
                    if(p.role==='FAST_HIGH_RISK')cost+=128;
                    if(p.role==='SHORT_TECHNICAL')cost+=46;
                }else if(profile==='AGGRESSIVE'){
                    if(p.role==='SHORT_TECHNICAL')cost-=78;
                    if(p.role==='FAST_HIGH_RISK')cost-=30;
                }else{
                    if(p.role==='SAFE_STANDARD')cost-=34;
                    if(p.role==='FAST_HIGH_RISK')cost+=18;
                }
                cost+=((seed+i*37)%23)*1.7;
                return {p,cost};
            }).sort((a,b)=>a.cost-b.cost);
            const chosen=scored[0]?.p||complex.passages[0];
            r.map2GapChoices[complex.id]=chosen.id;
            r.aiStats=r.aiStats||{};
            r.aiStats.map2GapChoicesMade=(r.aiStats.map2GapChoicesMade||0)+1;
            return chosen;
        }

        function map2GapRouteTargetAt(r,basePlan){
            if(!basePlan)return null;
            const complex=map2GapComplexAt(basePlan.distance);
            if(!complex)return basePlan;
            const passage=map2GapChoosePassage(r,complex);
            if(!passage?.nodes?.length)return basePlan;
            const d=basePlan.distance;
            if(d<passage.start||d>passage.end)return basePlan;
            const nodes=passage.nodes;
            let hi=1;
            while(hi<nodes.length&&nodes[hi].routeProgress<d)hi++;
            if(hi>=nodes.length)hi=nodes.length-1;
            const a=nodes[Math.max(0,hi-1)],b=nodes[hi];
            const t=THREE.MathUtils.clamp(
                (d-a.routeProgress)/Math.max(1,b.routeProgress-a.routeProgress),0,1
            );
            const smooth=t; // stay inside the physically validated segment
            return {
                ...basePlan,
                x:THREE.MathUtils.lerp(a.laneX,b.laneX,smooth),
                y:THREE.MathUtils.lerp(a.laneY,b.laneY,smooth),
                multiPassage:true,
                complexId:complex.id,
                passageId:passage.id,
                passageRole:passage.role
            };
        }

        // MAP2: overhead patrol and altitude-fire rule retired for the current race design.
        // A lightweight reset retains compatibility with map transitions and restarts.
        function map2PatrolReset(){
            state.map2Patrol=null;
            window.starbladeMap2Patrol=null;
        }

