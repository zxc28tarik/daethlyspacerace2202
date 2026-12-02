        const map2BuildPlayableGapComplexes=(override=null)=>{
            const sys=override||window.starbladeMap2GapBlockSystem;
            const physical=window.starbladeMap2BuildingColliders||[];
            if(!sys?.blocks?.length)return null;

            const roleForStyle=style=>({
                TRIPLE:'MULTI_HUB',
                DUAL:'SPLIT_GATE',
                CHAOS:'CHAOS_CLUSTER',
                BREATHER:'OPEN_YARD',
                CHICANE:'TURN_LOCK',
                NARROW:'COMPRESSION',
                CORRIDOR:'CANYON'
            })[style]||'CANYON';

            const roots=map2ExactBuildingRoots();
            const rootByName=new Map(roots.map(r=>[r.name,r]));
            const roleCounts={};
            const complexes=[];
            let playableDual=0,playableTriple=0,rejectedBranches=0,gateConflicts=0;

            const nodeAt=(d,x,y)=>({routeProgress:d,laneX:x,laneY:y});
            const blocked=nodes=>{
                for(let i=1;i<nodes.length;i++){
                    const a=nodes[i-1],b=nodes[i];
                    if(physical.some(o=>o.active!==false&&courseSegmentTouch(o,a,b,10.5)))
                        return true;
                }
                return false;
            };
            const gateConflict=nodes=>{
                for(const g of map2Gates){
                    if(g.distance<=nodes[0].routeProgress+35||
                       g.distance>=nodes[nodes.length-1].routeProgress-35)continue;
                    let hi=1;
                    while(hi<nodes.length&&nodes[hi].routeProgress<g.distance)hi++;
                    if(hi>=nodes.length)continue;
                    const a=nodes[hi-1],b=nodes[hi];
                    const t=THREE.MathUtils.clamp(
                        (g.distance-a.routeProgress)/
                        Math.max(1,b.routeProgress-a.routeProgress),0,1
                    );
                    const x=THREE.MathUtils.lerp(a.laneX,b.laneX,t);
                    const y=THREE.MathUtils.lerp(a.laneY,b.laneY,t);
                    const ok=g.openings?.some(o=>
                        Math.abs(x-o.x)<=Math.max(22,o.halfWidth-18)&&
                        Math.abs(y-o.y)<=Math.max(18,o.halfHeight-16)
                    );
                    if(!ok)return true;
                }
                return false;
            };

            const makeRoute=(block,passage)=>{
                const focus=block.focusDistance;
                // Try progressively shorter merges. Complexes near a hard gate
                // often need a tighter branch, while open yards can fan out early.
                for(const ratio of [.34,.27,.21,.16]){
                    const half=THREE.MathUtils.clamp(block.span*ratio,135,430);
                    const start=Math.max(block.from+20,focus-half);
                    const end=Math.min(block.to-20,focus+half);
                    if(end-start<210)continue;

                    const entry=map2BuildingPassageAt(start);
                    const exit=map2BuildingPassageAt(end);
                    const aD=THREE.MathUtils.lerp(start,focus,.56);
                    const bD=THREE.MathUtils.lerp(focus,end,.44);
                    const aBase=map2BuildingPassageAt(aD);
                    const bBase=map2BuildingPassageAt(bD);
                    const nodes=[
                        nodeAt(start,entry.x,entry.y),
                        nodeAt(aD,
                            THREE.MathUtils.lerp(aBase.x,passage.x,.68),
                            THREE.MathUtils.lerp(aBase.y,passage.y,.68)),
                        nodeAt(focus,passage.x,passage.y),
                        nodeAt(bD,
                            THREE.MathUtils.lerp(passage.x,bBase.x,.68),
                            THREE.MathUtils.lerp(passage.y,bBase.y,.68)),
                        nodeAt(end,exit.x,exit.y)
                    ];
                    const hasGateConflict=gateConflict(nodes);
                    if(hasGateConflict){gateConflicts++;continue;}
                    if(blocked(nodes))continue;
                    return {
                        id:passage.id,
                        role:passage.role,
                        widthClass:passage.widthClass,
                        altitudeClass:passage.altitudeClass,
                        width:passage.width,height:passage.height,
                        framedRatio:passage.framedRatio,
                        nodes,
                        start,end,focus,
                        collisionFree:true,
                        gateConflict:false
                    };
                }
                return null;
            };

            for(const block of sys.blocks){
                block.buildingRole=roleForStyle(block.style);
                roleCounts[block.buildingRole]=(roleCounts[block.buildingRole]||0)+1;

                // Give the complete real Map4 shells an architectural job; for
                // CHAOS blocks vary subroles to break the sterile wall-wall rhythm.
                block.rootNames.forEach((name,ri)=>{
                    const root=rootByName.get(name);
                    if(!root)return;
                    let subRole=block.buildingRole;
                    if(block.buildingRole==='CHAOS_CLUSTER'){
                        subRole=['ANCHOR_MASS','OFFSET_WALL','SIGHT_BREAKER'][ri%3];
                    }else if(block.buildingRole==='MULTI_HUB'){
                        subRole=ri%2?'PASSAGE_FRAME':'HUB_MASS';
                    }else if(block.buildingRole==='SPLIT_GATE'){
                        subRole=ri%2?'SPLIT_FRAME':'SPLIT_MASS';
                    }
                    root.userData.map2BuildingRole=block.buildingRole;
                    root.userData.map2BuildingSubRole=subRole;
                });

                if(block.actualPassages<2)continue;
                const routes=[];
                for(const passage of block.passages){
                    const route=makeRoute(block,passage);
                    if(route)routes.push(route);
                    else rejectedBranches++;
                }
                // A DUAL/TRIPLE label only becomes playable when its real geometry
                // still supports at least two independently validated branches.
                if(routes.length<2)continue;
                const playableCount=Math.min(block.targetPassages,routes.length);
                const kept=routes.slice(0,playableCount);
                if(playableCount>=3)playableTriple++;
                else playableDual++;
                block.playablePassages=kept;
                block.playablePassageCount=playableCount;
                block.playable=true;
                complexes.push({
                    id:block.id,style:block.style,buildingRole:block.buildingRole,
                    from:block.from,to:block.to,focusDistance:block.focusDistance,
                    passages:kept
                });
            }

            const summary={
                philosophy:'REAL_MAP4_GAPS_BECOME_BRANCHING_FLIGHT_LINES',
                complexes,
                playableComplexes:complexes.length,
                playableDual,playableTriple,
                rejectedBranches,gateConflicts,
                roleCounts,
                sectorFrom:sys.from,sectorTo:sys.to
            };
            if(override)return summary;
            window.starbladeMap2PlayablePassages=summary;
            Object.assign(map2VisualStageStats,{
                buildingRoleBlocks:sys.blocks.length,
                playableGapComplexes:summary.playableComplexes,
                playableGapDual:playableDual,
                playableGapTriple:playableTriple,
                playableGapRejected:rejectedBranches
            });
            return summary;
        };

