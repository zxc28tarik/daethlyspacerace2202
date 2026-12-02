            // MAP2-27: retire the obsolete central-road scaffolding.
            // Hard-safety gates remain intact. We only remove old generic CITY_TURN
            // collision/meshes where the route is already physically defined by
            // real Map4 architecture, and hide artificial aperture-corner line
            // guides in long real-building chains.



            // MAP2-08: build an actual industrial district around the physical gates.
            // These meshes are visual context only. The obstacle list below remains the
            // sole authority for collision, so FAST lanes stay physically clear.
            const {map2VisualMats,addVisualBlock,addVisualStack,addVisualPipe,addVisualTank,addVisualLamp}=createMap2CourseVisualKit();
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
            const addSolid=map2AddSolid;
            // MAP2-06: low-key physical corner cues, mounted only in Map2's own course.
            // No luminous rectangle, no HUD panel, no collision geometry.
            const apertureCueMat=new THREE.LineBasicMaterial({
                color:0x94b9bf,transparent:true,opacity:.66,depthTest:true,depthWrite:false
            });
            let apertureGuideCount=0;
            function addApertureCue(d,depth,opening,index){
                const halfX=Math.max(0,opening.hx-7),halfY=Math.max(0,opening.hy-7);
                const tip=Math.min(22,halfX*.26,halfY*.26);
                const points=[];
                for(const sx of [-1,1])for(const sy of [-1,1]){
                    points.push(new THREE.Vector3(sx*halfX,sy*halfY,0),
                        new THREE.Vector3(sx*(halfX-tip),sy*halfY,0),
                        new THREE.Vector3(sx*halfX,sy*halfY,0),
                        new THREE.Vector3(sx*halfX,sy*(halfY-tip),0));
                }
                const guide=makeCourseLocalGroup(d-depth/2-6,opening.x,opening.y);
                const lines=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),apertureCueMat);
                lines.name='MAP2_APERTURE_CORNERS';
                lines.userData={visualOnly:true,nonColliding:true,openingIndex:index,routeProgress:d};
                guide.add(lines);sectionAt(d).add(guide);
                // Two low cyan lamps make the safe underside legible without drawing
                // a giant ring or rectangle around the opening.
                const safeD=d-depth/2-12;
                for(const sx of [-1,1]){
                    addVisualLamp(safeD,opening.x+sx*Math.max(12,halfX-10),
                        opening.y-Math.max(12,halfY-10),7,map2VisualMats.signal,
                        'MAP2_SAFE_APERTURE_'+index+'_'+apertureGuideCount+'_'+sx);
                    map2VisualStageStats.safeApertureLights++;
                }
                apertureGuideCount++;
            }
            const detailMat=H4_MATERIALS.steel;
            const gateKinds=['HANGAR','GANTRY','DUAL_FACTORY','MACHINE_SLOT'];
            const kitCounts=[0,0,0,0];
            const kitBounds=h4Vis02Kits.map(geo=>{
                const b=new THREE.Box3().setFromBufferAttribute(geo.attributes.position);
                return {size:b.getSize(new THREE.Vector3()),center:b.getCenter(new THREE.Vector3())};
            });
            // Read-only Map4 VIS02 meshes: fit machinery into the front fifth of each solid pier.
            // Solid backing is visible, and the collision envelope remains conservative.
            function mountKit(mesh,style){
                const bounds=kitBounds[style];
                const detail=new THREE.Mesh(h4Vis02Kits[style],h4Vis02Mat);
                detail.scale.set(.82/bounds.size.x,.84/bounds.size.y,.20/bounds.size.z);
                detail.position.set(-bounds.center.x*detail.scale.x,-bounds.center.y*detail.scale.y,.40-bounds.center.z*detail.scale.z);
                detail.name='MAP2_REUSED_H4_KIT_'+style;detail.userData.map2KitStyle=style;
                mesh.material=mesh.material.clone();mesh.material.visible=false;
                mesh.add(detail);kitCounts[style]++;
            }
