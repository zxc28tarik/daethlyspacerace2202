            // MAP2-05: a spacious entry, then alternating compression/recovery.
            // Gate spacing is deterministic and independent of pilot performance.
            const spacing=[1900,1550,1800,1500,2050,1650,1850,1550];
            let serial=0;
            for(const seg of MAP2_SEGMENTS.filter(s=>s.kind==='TECH')){
                let local=0;
                for(let d=seg.from*MAP2_DISTANCE+1050;d<seg.to*MAP2_DISTANCE-900;){
                    const i=serial++,stage=local++;
                    // Actual physical obstacles occupy three fifths of the 720-wide route.
                    const style=i%4,kind=gateKinds[style];
                    const center=[0,-42,0,42][style],left=center-216,right=center+216,low=-218,high=216;
                    const depth=[210,180,255,310][style];
                    const openings=style===2?
                        [{x:-105,y:-38,hx:76,hy:85},{x:105,y:-38,hx:76,hy:85}]:
                        [{x:center+[0,-18,0,12][style],y:[-40,-90,0,-15][style],hx:[94,100,0,72][style],hy:[83,110,0,64][style]}];
                    // First three structures after each fast stretch are more forgiving.
                    if(stage<3){for(const gap of openings){gap.hx+=style===2?5:12;gap.hy+=8;}}
                    const primary=openings[style===2&&Math.floor(i/4)%2?1:0];
                    const opening=primary.x,oy=primary.y,hx=primary.hx,hy=primary.hy;
                    // Disjoint solid columns and lintels, with actual empty openings.
                    // Gantry omits the bottom sill: a genuine open underpass.
                    const panels=[];
                    let cursor=left;
                    for(const gap of openings){
                        const a=gap.x-gap.hx,b=gap.x+gap.hx;
                        if(a>cursor)panels.push([cursor,a,low,high,'PIER']);
                        if(gap.y+gap.hy<high)panels.push([a,b,gap.y+gap.hy,high,'BEAM']);
                        if(style!==1&&gap.y-gap.hy>low)panels.push([a,b,low,gap.y-gap.hy,'SILL']);
                        cursor=b;
                    }
                    if(cursor<right)panels.push([cursor,right,low,high,'PIER']);
                    for(let j=0;j<panels.length;j++){
                        const [a,b,c,e,role]=panels[j];
                        const mesh=addSolid(d,(a+b)/2,(c+e)/2,b-a,e-c,depth,
                            role==='BEAM'?H4_MATERIALS.steel:deckMat,kind+'_'+i+'_'+role+'_'+j);
                        if(role==='PIER')mountKit(mesh,style);
                        else h4ArchitecturalDetail(mesh,'building');
                    }
                    // MAP2-08: long factory envelope is visual-only. The short physical
                    // gate stays conservative so curved routes between gates remain valid.
                    const visualTunnelDepth=[680,540,760,620][style];
                    addVisualBlock(d,-318,8,150,480,visualTunnelDepth,map2VisualMats.dark,
                        'MAP2_GATE_SHELL_L_'+i);
                    addVisualBlock(d,318,8,150,480,visualTunnelDepth,map2VisualMats.dark,
                        'MAP2_GATE_SHELL_R_'+i);
                    addVisualBlock(d,0,292,790,104,visualTunnelDepth,map2VisualMats.shell,
                        'MAP2_GATE_SHELL_TOP_'+i);
                    map2VisualStageStats.sideBlocks+=2;map2VisualStageStats.trusses++;
                    if(style===0){
                        for(const z of [-220,220]){
                            addVisualBlock(d+z,-350,35,34,430,42,map2VisualMats.steel,'MAP2_HANGAR_RIB_L_'+i+'_'+z);
                            addVisualBlock(d+z,350,35,34,430,42,map2VisualMats.steel,'MAP2_HANGAR_RIB_R_'+i+'_'+z);
                            map2VisualStageStats.gateDetails+=2;
                        }
                        addVisualBlock(d-70,-510,55,190,540,360,map2VisualMats.shell,'MAP2_HANGAR_TOWER_L_'+i);
                        addVisualBlock(d+70,510,55,190,540,360,map2VisualMats.shell,'MAP2_HANGAR_TOWER_R_'+i);
                        map2VisualStageStats.silhouetteTowers+=2;
                    }else if(style===1){
                        addVisualPipe(d,0,350,16,690,map2VisualMats.pipe,'MAP2_GANTRY_PIPE_A_'+i,'side');
                        addVisualPipe(d,0,382,11,690,map2VisualMats.pipe,'MAP2_GANTRY_PIPE_B_'+i,'side');
                        addVisualBlock(d-35,-500,95,120,650,250,map2VisualMats.steel,'MAP2_GANTRY_PYLON_L_'+i);
                        addVisualBlock(d+35,500,95,120,650,250,map2VisualMats.steel,'MAP2_GANTRY_PYLON_R_'+i);
                        map2VisualStageStats.gateDetails+=2;map2VisualStageStats.silhouetteTowers+=2;
                    }else if(style===2){
                        addVisualTank(d-180,-455,-70,64,250,map2VisualMats.tank,'MAP2_DUAL_TANK_L_'+i);
                        addVisualTank(d+180,455,-70,64,250,map2VisualMats.tank,'MAP2_DUAL_TANK_R_'+i);
                        addVisualPipe(d,-455,90,12,420,map2VisualMats.pipe,'MAP2_DUAL_PIPE_L_'+i);
                        addVisualPipe(d,455,90,12,420,map2VisualMats.pipe,'MAP2_DUAL_PIPE_R_'+i);
                        addVisualBlock(d-150,-585,20,210,480,420,map2VisualMats.warm,'MAP2_DUAL_FACTORY_MASS_L_'+i);
                        addVisualBlock(d+150,585,20,210,480,420,map2VisualMats.shell,'MAP2_DUAL_FACTORY_MASS_R_'+i);
                        map2VisualStageStats.gateDetails+=4;map2VisualStageStats.silhouetteTowers+=2;
                    }else{
                        for(const side of [-1,1])for(const y of [150,205,260]){
                            addVisualBlock(d+side*105,side*292,y,82,16,54,map2VisualMats.dark,
                                'MAP2_SLOT_FIN_'+i+'_'+side+'_'+y);
                            map2VisualStageStats.gateDetails++;
                        }
                        addVisualBlock(d-110,-455,70,135,600,330,map2VisualMats.dark,'MAP2_SLOT_MACHINE_L_'+i);
                        addVisualBlock(d+110,455,70,135,600,330,map2VisualMats.dark,'MAP2_SLOT_MACHINE_R_'+i);
                        addVisualBlock(d,0,420,760,34,210,map2VisualMats.steel,'MAP2_SLOT_CROWN_'+i);
                        map2VisualStageStats.silhouetteTowers+=2;map2VisualStageStats.gateDetails++;
                    }
                    map2Gates.push({distance:d,mode:'CENTER_ONLY',laneX:opening,laneY:oy,clearX:hx,clearY:hy,
                        kind,depth,openings,flowStage:stage<3?'ENTRY':'TECH'});
                    openings.forEach((gap,n)=>addApertureCue(d,depth,gap,n));
                    // Actual route curvature determines paired city walls.
                    const frameBefore=getRaceFrameAtDistance(d-650),frameAfter=getRaceFrameAtDistance(d+650);
                    const turnAngle=frameBefore.tangent.angleTo(frameAfter.tangent);
                    const turnCross=frameBefore.tangent.x*frameAfter.tangent.z-frameBefore.tangent.z*frameAfter.tangent.x;
                    const turnSign=Math.sign(turnCross)||1;
                    if(turnAngle>.095||i%7===1){
                        for(const side of [-1,1]){
                            const m=addSolid(d-430,side*306,-18,82,400,180,detailMat,'CITY_TURN_'+i);
                            h4ArchitecturalDetail(m,'tower');
                        }
                    }
                    // MAP2-10: visual composition around sharp turns. Physical CITY_TURN
                    // walls remain the only collider change from earlier milestones.
                    if(turnAngle>.095){
                        for(const offset of [-690,-430,-170]){
                            for(const side of [-1,1]){
                                const outer=side===turnSign;
                                const x=side*(505+(outer?70:0));
                                const h=(outer?620:470)+((i+offset)%3)*35;
                                addVisualBlock(d+offset,x,30,outer?190:155,h,260,
                                    outer?map2VisualMats.shell:map2VisualMats.dark,
                                    'MAP2_CHOKE_WALL_'+i+'_'+offset+'_'+side);
                                map2VisualStageStats.chokeWalls++;
                            }
                        }
                        const towerSide=turnSign;
                        addVisualStack(d-540,towerSide*720,40,58,660,map2VisualMats.steel,'MAP2_TURN_TOWER_'+i);
                        addVisualBlock(d-510,towerSide*610,315,250,26,330,map2VisualMats.steel,'MAP2_TURN_FRAME_'+i);
                        addVisualLamp(d-500,towerSide*470,280,12,map2VisualMats.signalWarm,'MAP2_TURN_BEACON_A_'+i);
                        addVisualLamp(d-500,towerSide*750,280,12,map2VisualMats.signalWarm,'MAP2_TURN_BEACON_B_'+i);
                        map2VisualStageStats.silhouetteTowers++;map2VisualStageStats.turnFrames++;
                    }
                    // Reuse the original purple reward mesh and its independent collection record.
                    if(i%3===0&&itemBoxes.length){
                        const source=itemBoxes[0],g=source.mesh.clone(true);
                        const at=d+depth/2+105;
                        const frame=makeCourseLocalGroup(at,opening,oy);
                        g.position.copy(frame.position);g.quaternion.copy(frame.quaternion);
                        sectionAt(at).add(g);
                        const spin=g.children[0],core=spin.children[0];
                        map2Items.push({id:'MAP2-ITEM-'+i,routeProgress:at,laneX:opening,laneY:oy,
                            radius:source.radius,mesh:g,claimed:new Set(),spin,edge:g.children[1],core});
                    }
                    d+=stage<3?[2100,1950,1850][stage]:spacing[(stage-3)%spacing.length];
                }
            }
            // MAP2-20: close the multi-kilometre gaps first. Existing Map4
            // complexes are re-spaced into two continuous TECH building chains.
            map2CompactBuildingRoadChains();

            // MAP2-21: replace the uniform repeated rhythm with authored sequences
            // built only from the existing real Map4 groups.
            map2ArrangeAuthoredBuildingSequences();

            // MAP2-22: insert genuine Map4 stations between adjacent authored
            // building beats so the visible road hands off building-to-building.
            map2AddTransitionBuildingHandoffs(map2CloneExactMap4Station);

            // MAP2-24: pull each real W05 handoff shell onto the midpoint corridor
            // between its two neighbouring core complexes. Core buildings stay put,
            // so authored macro turns survive while micro-gaps become one canyon.
            map2LinkTransitionCanyons();

            // MAP2-23: rotate complete real building shells toward the next opening.
            // This removes the parallel/roadside-building read and creates connected
            // architectural canyons without altering source geometry or materials.
            map2AlignArchitecturalHandoffs();

            // MAP2-19: after canyon linking + architectural orientation, re-scan each
            // real shell and place the route through its actual surviving opening.
            map2OrganizeBuildingsAsRoad();

            // MAP2-25: expand each suitable real complex from a single centre
            // aperture into entrance/interior/exit route anchors before physics is
            // derived, so collision preservation follows the real through-building tube.
            map2BuildThroughBuildingRouteModules();

            // MAP2-26: fill the remaining long/violent EXIT->ENTRY handoffs with
            // exact Map4 W05 buildings, then turn those buildings into real
            // entrance/interior/exit modules as well.
            map2AddLongIndustrialBuildingBridges(map2CloneExactMap4Station);

            // MAP2-25: remove obsolete generic road obstacles that conflict with
            // the now-denser real building route before deriving Map4 collision.
            map2RetireLegacyObstaclesOnBuildingRoute();

            // MAP2-27: retire obsolete decorative road architecture. Only roots
            // explicitly authored by the old Map2 visual helpers are eligible.
            // Do not touch exact Map4 clones, hard safety gates, items or patrol cues.
            const map2RetireLegacyRoadVisuals=()=>{
                const modules=window.starbladeMap2ThroughRoute.modules;
                const chains=window.starbladeMap2LongBuildingChains.chains||[];
                const covered=d=>modules.some(m=>d>=m.entrance.distance-240&&d<=m.exit.distance+240)||
                    chains.some(c=>c.span>=10000&&d>=c.from&&d<=c.to);
                const counts={deck:0,tunnel:0,secondary:0,total:0,retainedOpenDeck:0};
                const retired=[];
                const tunnel=/^MAP2_(?:GATE_SHELL_|HANGAR_RIB_|HANGAR_TOWER_|GANTRY_PIPE_|GANTRY_PYLON_|DUAL_FACTORY_MASS_|DUAL_TANK_|DUAL_PIPE_|SLOT_FIN_|SLOT_MACHINE_|SLOT_CROWN_|VISUAL_TRUSS_|CHOKE_WALL_|TURN_FRAME_|TURN_TOWER_)/;
                const secondary=/^MAP2_(?:VISUAL_STACK_|PIPE_|TANK_|ROOF_UNIT_|ROOF_VENT_|CATWALK_|CATWALK_SUPPORT_)/;
                for(const section of map2Sections){
                    for(const root of section.children.slice()){
                        if(!root.userData?.map2VisualOnly)continue;
                        const d=root.userData.map2Distance;
                        if(!Number.isFinite(d))continue;
                        const deck=root.name.startsWith('MAP2_VISUAL_DECK_');
                        if(map2Segment(d).kind!=='TECH'){
                            if(deck)counts.retainedOpenDeck++;
                            continue;
                        }
                        let kind=null;
                        if(deck)kind='deck';
                        else if(covered(d)&&tunnel.test(root.name))kind='tunnel';
                        else if(covered(d)&&secondary.test(root.name))kind='secondary';
                        if(!kind)continue;
                        // These are non-colliding helper groups; detach the complete
                        // group, not individual meshes, so no ghost visual remains.
                        retired.push({name:root.name,d,kind});
                        section.remove(root);
                        counts[kind]++;counts.total++;
                    }
                }
                window.starbladeMap2LegacyRoadCleanup={...counts,retired};
                Object.assign(map2VisualStageStats,{
                    retiredRoadDecks:counts.deck,retiredFakeTunnels:counts.tunnel,
                    retiredSecondaryRoadVisuals:counts.secondary,
                    retiredLegacyRoadVisuals:counts.total,retainedOpenRoadDecks:counts.retainedOpenDeck
                });
            };
            map2RetireLegacyRoadVisuals();


