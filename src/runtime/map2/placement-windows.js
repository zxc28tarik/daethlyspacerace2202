        // Course placement queries; no builder-local state.
        const map2FindNonFastStructureTarget=(seed,pad=1000)=>{
            let d=seed;
            for(let tries=0;tries<14;tries++,d+=1400){
                const probes=[d-pad,d,d+pad];
                if(probes.every(x=>x>3500&&x<MAP2_DISTANCE-3500&&map2Segment(x).kind!=='FAST'))
                    return d;
            }
            return null;
        };

        const map2FindClearTechWindow=(preferred,halfSpan=2500,used=[])=>{
            const candidates=[];
            for(let d=halfSpan+4500;d<MAP2_DISTANCE-halfSpan-4500;d+=500){
                let clear=true;
                for(let x=-halfSpan;x<=halfSpan;x+=500){
                    if(map2Segment(d+x).kind==='FAST'){clear=false;break;}
                }
                if(clear&&used.every(u=>Math.abs(u-d)>6500))candidates.push(d);
            }
            if(!candidates.length)return null;
            candidates.sort((a,b)=>Math.abs(a-preferred)-Math.abs(b-preferred));
            return candidates[0];
        };

