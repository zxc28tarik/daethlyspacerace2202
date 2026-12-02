        function placeMap2ArchivedBuildings(map2CloneExactMap4Station) {
            // MAP2-14: use the real Map4 W05 stations as the dominant road architecture.
            // Keep the two full-throttle FAST zones clear, but cover the remaining course
            // with frequent station copies so the player flies through an industrial city,
            // not past isolated decorative boxes.
            const exactCloneTargets=[8500];
            for(let d=12000;d<MAP2_DISTANCE-3200;d+=3600){
                if(map2Segment(d).kind!=='FAST')exactCloneTargets.push(d);
            }
            let exactCloneOrdinal=0;
            exactCloneTargets.forEach((d,i)=>{
                // Most primary stations sit directly on the road centreline. A minority
                // is nudged slightly left/right to avoid a mechanically repeated tunnel.
                const phase=i%5;
                const side=(i===0||phase===0||phase===2||phase===4)?0:(phase===1?-140:140);
                map2CloneExactMap4Station(exactCloneOrdinal++%6,d,side,-18);

                // Every fourth non-opening anchor gets a second genuine Map4 station.
                // These flank copies overlap the road envelope rather than sitting in
                // the far background, creating the dense "between buildings" feeling.
                if(i>0&&i%4===0){
                    const flankD=d+760;
                    if(flankD<MAP2_DISTANCE-2500&&map2Segment(flankD).kind!=='FAST'){
                        const flankSide=(i%8===0?-360:360);
                        map2CloneExactMap4Station(exactCloneOrdinal++%6,flankD,flankSide,-28);
                    }
                }
            });

            // Add full Map4 city districts between industrial stretches. Each city copy
            // spans roughly two kilometres of authored urban fabric, so keep generous
            // separation and never let its centre or shoulders overlap a FAST segment.
            const cityDistrictTargets=[];
            for(let seed=24500;seed<MAP2_DISTANCE-9000;seed+=30000){
                let d=seed;
                for(let tries=0;tries<8;tries++,d+=1800){
                    const clear=[d-1800,d,d+1800].every(x=>
                        x>4000&&x<MAP2_DISTANCE-4000&&map2Segment(x).kind!=='FAST');
                    if(clear){cityDistrictTargets.push(d);break;}
                }
            }
            cityDistrictTargets.forEach((d,i)=>{
                const side=(i%3===0?0:(i%2?-110:110));
                map2CloneExactMap4CityDistrict(d,side,-8);
            });

            // Transfer the remaining building-like Map4 landmarks once each.
            // Natural mesa/crash/wreck landmarks are intentionally excluded.
            const remainingMap4Buildings=[
                ['MAP4_STONEGATE_1950',40500,180],
                ['MAP4_OBSERVATION_10100',29500,-90],
                ['MAP4_REFINERY_17200',46500,120],
                ['MAP4_FACTORY_23800',65500,0],
                ['MAP4_POWER_31600',80500,-120],
                ['MAP4_OUTPOST_36200',101500,0],
                ['MAP4_SPACEPORT_42600',132500,110],
                ['MAP4_LAUNCH_48300',159000,0]
            ];
            remainingMap4Buildings.forEach(([name,seed,side])=>{
                const d=map2FindNonFastStructureTarget(seed,1100);
                if(d!==null)map2CloneExactMap4Landmark(name,d,side,-12);
            });

            // The final Map4 sector has a separate family of detailed corridor
            // buildings. Bring the whole authored set as one exact structural cluster.
            const finalCorridorTarget=map2FindNonFastStructureTarget(151000,2600);
            if(finalCorridorTarget!==null)
                map2CloneExactMap4FinalCorridor(finalCorridorTarget,0,-18);

            // Paste all 985 meshes from the final Map4 industrial visual group once.
            map2CloneExactMap4IndustrialVisualParts();
        }

