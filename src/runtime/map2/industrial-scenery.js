        function buildMap2IndustrialScenery(roadSurfaceY,{map2VisualMats,addVisualBlock,addVisualStack,addVisualPipe,addVisualTank,addVisualLamp}) {
            for(let d=310,cell=0;d<MAP2_DISTANCE-200;d+=620,cell++){
                const kind=map2Segment(d).kind;
                const tech=kind==='TECH',fast=kind==='FAST';
                if(tech){
                    const deckThickness=58;
                    addVisualBlock(d,0,roadSurfaceY-deckThickness/2,980,deckThickness,690,map2VisualMats.floor,'MAP2_VISUAL_DECK_'+cell);
                    map2VisualStageStats.deckSlabs++;
                    for(const side of [-1,1]){
                        // MAP2-13: no fabricated rectangular factory here.
                        // Exact Map4 station groups are placed after the cadence loop.
                        if(cell%2===0){
                            addVisualStack(d-120,side*(655+(cell%3)*38),20,42+(cell%3)*8,390+(cell%4)*70,
                                map2VisualMats.steel,'MAP2_VISUAL_STACK_'+cell+'_'+side);
                            map2VisualStageStats.stacks++;
                        }
                    }
                    if(cell%3===1){
                        addVisualBlock(d,0,286,930,28,92,map2VisualMats.dark,'MAP2_VISUAL_TRUSS_'+cell);
                        addVisualBlock(d,-438,238,34,125,92,map2VisualMats.steel,'MAP2_VISUAL_TRUSS_L_'+cell);
                        addVisualBlock(d,438,238,34,125,92,map2VisualMats.steel,'MAP2_VISUAL_TRUSS_R_'+cell);
                        map2VisualStageStats.trusses++;
                    }
                    // MAP2-09: secondary industrial language. All pieces stay outside
                    // the flight aperture and are visual-only so collision remains MAP2-08 safe.
                    if(cell%2===0){
                        for(const side of [-1,1]){
                            addVisualPipe(d-80,side*(455+(cell%3)*22),105+(cell%4)*24,18,520,
                                map2VisualMats.pipe,'MAP2_PIPE_'+cell+'_'+side);
                            map2VisualStageStats.pipeRuns++;
                        }
                    }
                    if(cell%3===0){
                        for(const side of [-1,1]){
                            addVisualTank(d+125,side*(650+(cell%4)*24),-80,72+(cell%3)*8,250+(cell%5)*22,
                                cell%6===0?map2VisualMats.warm:map2VisualMats.tank,
                                'MAP2_TANK_'+cell+'_'+side);
                            map2VisualStageStats.tanks++;
                        }
                    }
                    if(cell%4===1){
                        for(const side of [-1,1]){
                            addVisualBlock(d-135,side*(505+(cell%3)*30),185,118,66,150,
                                map2VisualMats.service,'MAP2_ROOF_UNIT_'+cell+'_'+side);
                            addVisualPipe(d-135,side*(505+(cell%3)*30),225,10,120,
                                map2VisualMats.pipe,'MAP2_ROOF_VENT_'+cell+'_'+side,'vertical');
                            map2VisualStageStats.roofUnits++;
                        }
                    }
                    if(cell%5===2){
                        for(const side of [-1,1]){
                            addVisualBlock(d+60,side*420,128,82,22,410,map2VisualMats.steel,
                                'MAP2_CATWALK_'+cell+'_'+side);
                            addVisualBlock(d-110,side*420,68,22,120,24,map2VisualMats.dark,
                                'MAP2_CATWALK_SUPPORT_'+cell+'_'+side);
                            map2VisualStageStats.catwalks++;
                        }
                    }
                    if(cell%6===3){
                        for(const side of [-1,1]){
                            addVisualLamp(d-210,side*398,205,9,
                                side<0?map2VisualMats.signal:map2VisualMats.signalWarm,
                                'MAP2_SERVICE_LIGHT_'+cell+'_'+side);
                            map2VisualStageStats.signals++;
                        }
                    }
                    // MAP2: amber industrial service rails mark the roofline as scenery;
                    // cyan opening lights show the traversable architecture. No altitude punishment.
                    if(cell%2===0){
                        for(const side of [-1,1]){
                            addVisualBlock(d+145,side*418,220,76,8,250,map2VisualMats.signalWarm,
                                'MAP2_ROOFLINE_RAIL_'+cell+'_'+side);
                            map2VisualStageStats.rooflineRails++;
                        }
                    }
                }else if(fast && cell%2===0){
                    // Full-throttle zone stays open: no black silhouette placeholders.
                    map2VisualStageStats.fastMarkers+=2;
                }
            }
        }

