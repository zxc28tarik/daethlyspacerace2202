        // Reusable architectural route scoring and classification.
        const map2PreferredGateOpening=(gate,index)=>{
            if(!gate||!gate.openings?.length)return {x:0,y:-60};
            if(gate.openings.length===1)return gate.openings[0];
            // Alternate the two-option gates to create a readable slalom rather
            // than allowing the player to hold one side for the entire district.
            return gate.openings[(Math.floor(index/2)+index)%gate.openings.length];
        };

        const map2RouteGroupGapStats=(groups,ranges)=>{
            let maxGap=0;
            const details=[];
            for(const range of ranges){
                const inside=groups.filter(g=>g.d>=range.from&&g.d<=range.to)
                    .sort((a,b)=>a.d-b.d);
                let prev=range.from;
                for(const g of inside){
                    const gap=g.d-prev;
                    maxGap=Math.max(maxGap,gap);
                    details.push(gap);
                    prev=g.d;
                }
                const tail=range.to-prev;
                maxGap=Math.max(maxGap,tail);
                details.push(tail);
            }
            return {maxGap,details};
        };

        const map2SequenceTypeOf=(entry)=>{
            const names=entry.roots.map(r=>r.name).join('|');
            if(/CITY_DISTRICT/i.test(names))return 'CITY';
            if(/FINAL_CORRIDOR/i.test(names))return 'CORRIDOR';
            if(/INDUSTRIAL_PART/i.test(names))return 'INDUSTRIAL';
            if(/SPACEPORT|LAUNCH/i.test(names))return 'SPACEPORT';
            if(/REFINERY|FACTORY|POWER/i.test(names))return 'PLANT';
            if(/STONEGATE|OBSERVATION|OUTPOST/i.test(names))return 'LANDMARK';
            if(/W05_INDUSTRY_STATION/i.test(names))return 'STATION';
            return 'OTHER';
        };

        const map2TransitionSafeDistance=(a,b,seed=0)=>{
            const lo=a+(b-a)*.32,hi=a+(b-a)*.68;
            let best=(a+b)*.5,bestClear=-Infinity;
            for(let i=0;i<=8;i++){
                const t=i/8;
                const d=THREE.MathUtils.lerp(lo,hi,t);
                if(map2Segment(d).kind!=='TECH')continue;
                const gateClear=map2Gates.length
                    ? Math.min(...map2Gates.map(g=>Math.abs(g.distance-d)))
                    : 99999;
                const edgeClear=Math.min(d-a,b-d);
                // Prefer positions away from existing authored gate collision,
                // then favour the midpoint for even visual cadence.
                const score=Math.min(gateClear,900)+edgeClear*.20-Math.abs(t-.5)*35+(seed%3)*.01;
                if(score>bestClear){bestClear=score;best=d;}
            }
            return best;
        };

        const map2ArchitecturalLaneHint=(entry)=>{
            const root=entry.roots.find(r=>
                Number.isFinite(r.userData?.map2SequenceLaneX)&&
                Number.isFinite(r.userData?.map2SequenceLaneY)
            );
            return {
                x:root?.userData?.map2SequenceLaneX||0,
                y:root?.userData?.map2SequenceLaneY??-55
            };
        };

