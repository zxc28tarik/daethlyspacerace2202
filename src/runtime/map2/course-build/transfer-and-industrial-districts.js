            // MAP2-42's final branch reconciliation is already two microtasks deep.
            // Run MAP2-44 one step later so it audits the finished passage graph.
            function clearDistrict(from,to){
                const pickups=new Set(map2Items.map(item=>item.mesh));
                for(const section of map2Sections){
                    const overlaps=section.userData.to>from&&section.userData.from<to;
                    for(const child of section.children.slice()){
                        // The last 2.5 km render chunk also owns the start of FAST.
                        const d=child.userData.map2Distance??child.userData.from??child.userData.map2TargetDistance;
                        if(child.userData.map2OpenSectorGuide)continue;
                        if(Number.isFinite(d)?d<from||d>=to:!overlaps||section.userData.from<from)continue;
                        if(!pickups.has(child)&&!child.name.startsWith('MAP2_WORLD_CITY_')&&
                           !child.userData.map2WideUrbanFrontage)
                            section.remove(child);
                    }
                }
                for(let i=map2Obstacles.length-1;i>=0;i--){
                    const obstacle=map2Obstacles[i];
                    if(obstacle.routeProgress>=from&&obstacle.routeProgress<to&&
                       !obstacle.map2WideUrbanFrontage&&!obstacle.map2WideUrbanEscapeShell){
                        obstacle.mesh.parent?.remove(obstacle.mesh);
                        map2Obstacles.splice(i,1);
                    }
                }

                const live=new Set(map2Obstacles);
                const buildings=window.starbladeMap2BuildingColliders;
                for(let i=buildings.length-1;i>=0;i--)
                    if(!live.has(buildings[i]))buildings.splice(i,1);

            }
            const districtCladding=new Map();
            const claddingFaces=/^(?:TRANSFER_HALL|TRANSFER_WING|SERVICE_GALLERY|YARD_FLANK|CITY_CORNER_WING|FREIGHT_STACK|COOLING_BASIN|PRESS_ABUTMENT|LOCK_CHAMBER|SWITCH_HOUSE|ARCHIVE_READING_ROOM|SKYBRIDGE|GARDEN_WALK|TRANSFER_MEZZANINE|[a-z]+_(?:FACADE|FOUNDATION))$/;
            function districtSolid(at,left,right,bottom,top,depth,material,label){
                if(claddingFaces.test(label)){
                    if(!districtCladding.has(material)){
                        const color=material.color.clone().lerp(new THREE.Color(0x53556d),.45);
                        districtCladding.set(material,new THREE.MeshStandardMaterial({
                            color,map:architectureSurfaces.metal,roughness:.71,metalness:.19
                        }));
                    }
                    material=districtCladding.get(material);
                }
                const mesh=addSolid(at,(left+right)/2,(bottom+top)/2,right-left,top-bottom,
                    depth*map2RouteCurve.getLength()/MAP2_DISTANCE,material,label);
                const obstacle=map2Obstacles[map2Obstacles.length-1];
                obstacle.halfDepth=depth/2;
                obstacle.map2BuildingDerived=true;
                window.starbladeMap2BuildingColliders.push(obstacle);
                return mesh;
            }
            function replaceDistrictAnchors(from,to,anchors){
                for(const points of new Set([window.starbladeMap2ThroughRoute.routeAnchors,
                                             window.starbladeMap2BuildingRoad.knots])){
                    const first=points.findIndex(p=>p.distance>=from);
                    const after=points.findIndex(p=>p.distance>to);
                    const start=first<0?points.length:first;
                    points.splice(start,(after<0?points.length:after)-start,...anchors);
                }
            }
            function buildTransferDistrict(){
                const from=35000,to=MAP2_ARRIVAL_END;
                const floor=window.starbladeMap2WorldCity.floorY;
                const mats=H4_GFX06A_MAT;
                const pressureCell=map2HullGeometry([
                    [-.50,0,0,.65,.61],[-.31,0,0,.96,.87],[.15,.085,0,.84,.87],
                    [.38,.136,-.04,.68,.70],[.50,.18,-.08,.42,.51]
                ]);
                const opening=(x,y,hx,hy)=>({x,y,hx,hy});
                const stations=[
                    {at:36050,depth:570,roof:240,gaps:[opening(112,-20,145,115)]},
                    {at:38150,depth:380,roof:305,gaps:[opening(-68,-48,160,115)]},
                    {at:40100,depth:690,roof:190,gaps:[opening(-88,-83,88,74),opening(274,-6,133,118)]},
                    {at:41950,depth:280,roof:440,gaps:[opening(158,-35,142,245)]},
                    {at:43850,depth:340,roof:525,gaps:[opening(-128,-45,145,245)]}
                ];
                const anchors=[{distance:from,x:0,y:0}];
                for(const [index,s] of stations.entries()){
                    const gate=map2Gates.find(g=>g.distance===s.at);
                    Object.assign(gate,{transferHall:true,depth:s.depth,openings:s.gaps,laneX:s.gaps[0].x,laneY:s.gaps[0].y,
                        clearX:s.gaps[0].hx,clearY:s.gaps[0].hy});
                    const material=index===2?mats.paint:map2VisualMats.shell;
                    let left=-850;
                    for(const [branch,gap] of s.gaps.entries()){
                        const signal=branch===0?mats.hazard:map2VisualMats.signal;
                        const edge=gap.x-gap.hx,far=gap.x+gap.hx;
                        districtSolid(s.at,left,edge,floor,s.roof,s.depth,material,'TRANSFER_HALL');
                        districtSolid(s.at,edge,far,floor,gap.y-gap.hy,s.depth,mats.dark,'LOADING_PLINTH');
                        if(index<3){
                            districtSolid(s.at,edge,far,gap.y+gap.hy,s.roof,s.depth,mats.dark,'TRANSFER_MEZZANINE');
                            addVisualPipe(s.at-s.depth/2+20,gap.x,s.roof+19,17,gap.hx*2+64,
                                equipmentShell,'TRANSFER_SUPPLY','side');
                            // Recessed service lights give the interior depth as the pilot crosses it.
                            for(const offset of [-.33,0,.33]){
                                addVisualBlock(s.at+s.depth*offset,gap.x,gap.y+gap.hy-1,
                                    gap.hx*.6,2,7,signal,'CEILING_SERVICE_LIGHT');
                            }
                            for(const side of [-1,1]){
                                addVisualBlock(s.at-s.depth/2-4,gap.x+side*(gap.hx+12),gap.y,
                                    12,gap.hy*1.72,10,signal,'DOCK_JAMB');
                            }
                        }
                        left=far;
                    }
                    districtSolid(s.at,left,850,floor,s.roof+76,s.depth,material,'TRANSFER_WING');
                    for(const side of [-1,1]){
                        const x=side*(545+index%2*100),height=215+index*23;
                        const cell=makeCourseLocalGroup(s.at,x,s.roof+height/2);
                        cell.name='MAP2_ARRIVAL_PRESSURE_CELL';
                        const vessel=new THREE.Mesh(pressureCell,equipmentShell);
                        vessel.scale.set(128,height,149);
                        vessel.rotation.y=side<0?Math.PI:0;
                        cell.add(vessel);
                        sectionAt(s.at).add(cell);
                        addVisualPipe(s.at,x+side*20,s.roof+height*.89,12,s.depth*.61,mats.coolant,'FEED_LINE');
                    }
                    for(const distance of [s.at-s.depth/2-80,s.at+s.depth/2+80])
                        anchors.push({distance,x:s.gaps[0].x,y:s.gaps[0].y});
                }

                // Landside galleries and service piers connect the halls while leaving the yard open.
                for(const [at,side,depth,top] of [[35480,-1,480,160],[36980,1,1000,135],
                    [37440,-1,640,230],[39100,-1,900,265],[40960,1,670,175],
                    [42800,-1,740,210],[44520,1,460,120]]){
                    const x=side*614;
                    districtSolid(at,x-145,x+145,floor,top,depth,map2VisualMats.warm,'SERVICE_GALLERY');
                    addVisualPipe(at,x,top+24,19,depth*.93,mats.copper,'SERVICE_HEADER');
                }
                const exit=map2ThroughRouteTargetAt(to);
                anchors.push({distance:to,x:exit.x,y:exit.y});
                replaceDistrictAnchors(from,to,anchors);
                const fork=stations[2],start=38600,end=41350;
                // The low inlet runs under the pressure main. Keep the hardware
                // on the solid lintel, with the same clear height as the flyable mouth.
                const inlet=fork.gaps[0],face=fork.at-fork.depth/2;
                const mainHeight=inlet.y+inlet.hy+24;
                addVisualPipe(face-12,inlet.x,mainHeight,22,2*inlet.hx+80,
                    mats.copper,'INLET_PRESSURE_MAIN','side');
                const valveMount=makeCourseLocalGroup(face-35,inlet.x+inlet.hx+45,mainHeight);
                const valve=new THREE.Mesh(H4_GFX06A_GEO.valve,mats.hazard);
                valve.scale.setScalar(55);
                valveMount.add(valve);
                sectionAt(face).add(valveMount);
                const before=map2ThroughRouteTargetAt(start),after=map2ThroughRouteTargetAt(end);
                map2TransferFork={id:'PRESSURE_TRANSFER',gate:map2Gates.find(g=>g.distance===fork.at),from:start,to:end,passages:fork.gaps.map((gap,i)=>({
                    id:i?'OUTER_SERVICE':'LOW_PIPE',role:i?'SAFE_STANDARD':'SHORT_TECHNICAL',start,end,
                    nodes:[[start,before.x,before.y],[39400,gap.x,gap.y],
                           [fork.at,gap.x,gap.y],[40600,gap.x,gap.y],[end,after.x,after.y]]
                        .map(([routeProgress,laneX,laneY])=>({routeProgress,laneX,laneY}))
                }))};
            }
            // Authored distances are nominal track metres. The same mouths drive meshes,
            // swept contacts, the racing line and per-pilot passage reservations.
            function buildIndustrialWorks(){
                const from=MAP2_ARRIVAL_END,to=MAP2_SPEEDWAY.from,entry=map2ThroughRouteTargetAt(from);
                const floor=window.starbladeMap2WorldCity.floorY;
                const scale=map2RouteCurve.getLength()/MAP2_DISTANCE;
                const steel=H4_GFX06B_MAT,port=H4_GFX06C_MAT,plant=H4_GFX06A_MAT;
                const kinds=['quarry','cargo','cooling','forge','locks','power'];
                const shopMetal=Object.fromEntries(kinds.map(kind=>{
                    const material=equipmentShell.clone();
                    const {armor,steel}=facilities[kind];
                    material.color.setHex(armor).lerp(new THREE.Color(steel),.38);
                    return [kind,material];
                }));
                const yardRoof=Object.fromEntries(kinds.map(kind=>[
                    kind,map2HullGeometry(facilities[kind].profile.map(([y,x,w,z,d])=>[y-.5,(x-.5)*.3,z*.3,w,d]))
                ]));
                const oreScreen=map2HullGeometry([
                    [-.50,-.03,0,.91,.92],[-.22,.04,.03,.83,.86],[.22,.12,-.04,.55,.70],[.50,.22,-.13,.23,.43]
                ]);
                const heatExchanger=map2HullGeometry([
                    [-.5,0,0,.96,.95],[-.37,0,0,.91,.91],[-.19,0,0,.64,.65],
                    [.14,0,0,.61,.59],[.34,.05,0,.86,.85],[.5,.06,0,.81,.80]
                ]);
                const generatorMast=map2HullGeometry([
                    [-.5,0,0,.94,.94],[-.31,0,0,.92,.92],[.01,.07,0,.62,.65],
                    [.28,.11,-.015,.50,.49],[.5,.17,-.056,.29,.28]
                ]);
                const coil=new THREE.TorusGeometry(.50,.061,6,20).rotateX(Math.PI/2);
                const coilMetal=new THREE.MeshStandardMaterial({
                    color:0x737da6,metalness:.43,roughness:.46,emissive:0x444e85,emissiveIntensity:.48
                });
                const anchors=[{distance:from,x:entry.x,y:entry.y}];
                const gates=[];
                function part(at,x,y,geometry,material,width,height,depth){
                    const group=makeCourseLocalGroup(at,x,y);
                    const mesh=new THREE.Mesh(geometry,material);
                    mesh.scale.set(width,height,depth);
                    group.add(mesh);sectionAt(at).add(group);
                    return mesh;
                }
                // Each layout has its own cross-section and equipment silhouette.
                function cut(at,depth,gaps,roof,material,name){
                    let left=-850;
                    for(const gap of gaps){
                        districtSolid(at,left,gap.x-gap.hx,floor,roof,depth,material,name);
                        left=gap.x+gap.hx;
                    }
                    districtSolid(at,left,850,floor,roof+52,depth,material,name);
                }
                const layouts={
                    quarry(at,d,gaps){
                        cut(at,d,gaps,248,H4_MATERIALS.rock,'QUARRY_CUT');
                        for(const side of [-1,1]){
                            const x=side*610;
                            districtSolid(at+side*80,x-160,x+160,248,360,d*.72,shopMetal.quarry,'QUARRY_BENCH');
                            part(at+side*80,x,423,oreScreen,shopMetal.quarry,262,142,d*scale*.61)
                                .rotation.y=side<0?Math.PI:0;
                        }
                    },
                    cargo(at,d,gaps){
                        // At the freight interchange, both lanes share the same bay.
                        // An intermediate loading deck separates their actual flight volumes.
                        const stacked=gaps.length===2;
                        const low=gaps[0],high=gaps[1];
                        cut(at,d,stacked?[low]:gaps,260,port.cargo,'FREIGHT_STACK');
                        if(stacked){
                            const deck=low.y+low.hy;
                            districtSolid(at,low.x-low.hx,low.x+low.hx,deck,high.y-high.hy,
                                d,shopMetal.cargo,'ELEVATED_LOADING_DECK');
                            addVisualBlock(at-d*.5-3,low.x,deck+12,low.hx*1.85,8,6,
                                port.warning,'DECK_FASCIA');
                        }
                        for(const [i,side] of [-1,1].entries()){
                            const x=side*520;
                            for(let tier=0;tier<=i+1;tier++)
                                districtSolid(at+20*tier,x-120,x+130,260+tier*68,325+tier*68,
                                    d*.75,tier%2?port.frame:shopMetal.cargo,'CONTAINER_TIER');
                            part(at,x,530,H4_GFX06C_GEO.cargoCrane,shopMetal.cargo,330,340,160);
                        }
                        for(const g of stacked?[high]:gaps){
                            const ceiling=g.y+g.hy;
                            districtSolid(at,g.x-g.hx,g.x+g.hx,ceiling,ceiling+54,d*.42,port.frame,'CRANE_BRIDGE');
                            addVisualBlock(at-d*.21-2,g.x,ceiling+19,2*g.hx,9,5,port.warning,'CRANE_EDGE');
                        }
                    },
                    cooling(at,d,gaps){
                        cut(at,d,gaps,235,steel.armored,'COOLING_BASIN');
                        for(const side of [-1,1]){
                            const x=side*(side<0?550:610);
                            part(at,x,520,heatExchanger,shopMetal.cooling,320,570,320)
                                .rotation.y=side<0?Math.PI:0;
                            addVisualPipe(at+60,x,258,18,d*.85,plant.coolant,'RETURN_DUCT');
                        }
                        for(const g of gaps){
                            const bed=g.y-g.hy;
                            districtSolid(at,g.x-g.hx,g.x+g.hx,floor,bed,d,plant.dark,'INTAKE_BED');
                        }
                    },
                    forge(at,d,gaps){
                        cut(at,d,gaps,375,steel.heatSteel,'PRESS_ABUTMENT');
                        for(const g of gaps){
                            const z=g.y+g.hy;
                            districtSolid(at,g.x-g.hx,g.x+g.hx,z,z+105,d*.78,shopMetal.forge,'PRESS_HEAD');
                            districtSolid(at,g.x-g.hx,g.x+g.hx,floor,g.y-g.hy,d,steel.dark,'ANVIL');
                            part(at,g.x,z+185,H4_GFX06B_GEO.piston,shopMetal.forge,170,180,170);
                            addVisualBlock(at-d*.39-2,g.x,z+16,1.7*g.hx,7,7,plant.hazard,'HOT_SEAM');
                        }
                    },
                    locks(at,d,gaps){
                        cut(at,d,gaps,234,plant.paint,'LOCK_CHAMBER');
                        for(const g of gaps){
                            districtSolid(at,g.x-g.hx,g.x+g.hx,floor,g.y-g.hy,d,plant.dark,'LOCK_SILL');
                            for(const side of [-1,1])
                                addVisualBlock(at-d*.5-2,g.x+side*(g.hx+13),32,11,148,6,
                                    map2VisualMats.signal,'WATER_GAUGE');
                        }
                        for(const side of [-1,1]){
                            const x=side*565;
                            part(at,x,316,H4_GFX06C_GEO.drum,shopMetal.locks,190,165,190);
                            addVisualPipe(at,x,394,12,d*.73,shopMetal.locks,'WINCH_DRIVE');
                        }
                    },
                    power(at,d,gaps){
                        cut(at,d,gaps,235,port.frame,'SWITCH_HOUSE');
                        for(const side of [-1,1]){
                            const x=side*530;
                            part(at,x,438,generatorMast,shopMetal.power,175,410,175)
                                .rotation.y=side<0?Math.PI:0;
                            for(const [y,diameter] of [[377,204],[466,174],[548,147]])
                                part(at,x+side*(y-350)*.105,y,coil,coilMetal,diameter,104,diameter);
                        }
                    }
                };
                const gap=(x,y,hx,hy)=>({x,y,hx,hy});
                // Sparse yards alternate with tightly spaced, opposing building noses.
                // Ordered mouths describe distinct real channels across a complex.
                const districts=[
                    ['quarry',[
                        [46100,400,gap(-145,-65,178,160)],[48900,260,gap(212,-48,140,165)],
                        [50100,210,gap(-195,-75,142,155)],[52550,450,gap(-170,-106,115,128),gap(205,20,145,155)]]],
                    ['cargo',[
                        [55800,370,gap(168,-65,155,105)],[57500,280,gap(-158,-98,142,95)],
                        [60300,520,gap(-28,-98,156,70),gap(-28,105,156,73)],
                        [62550,325,gap(215,22,153,118)],[63920,290,gap(-192,-35,146,116)]]],
                    ['cooling',[
                        [66500,530,gap(-108,36,180,98)],[68650,240,gap(216,64,141,98)],
                        [70000,230,gap(-221,-38,150,104)],[72300,420,gap(124,-82,160,116)]]],
                    ['forge',[
                        [74900,380,gap(110,-103,145,92)],[77200,430,gap(-208,-92,118,95),gap(146,48,142,105)],
                        [79700,260,gap(-215,-65,143,100)],[81050,205,gap(195,-18,147,108)]]],
                    ['locks',[
                        [83350,480,gap(86,-85,177,122)],[85450,330,gap(-210,42,135,100)],
                        [87050,225,gap(195,-71,149,108)],[89100,540,gap(-188,-104,115,98),gap(173,35,132,108)]]],
                    ['power',[
                        [91500,335,gap(-206,29,156,160)],[92820,230,gap(191,-36,140,155)],
                        [94500,260,gap(-124,-52,175,168)],[95550,190,gap(0,-18,260,180)]]]
                ];
                const forks=[];
                for(const [kind,stations] of districts){
                    for(const [at,depth,...openings] of stations){
                        layouts[kind](at,depth,openings);
                        const main=openings[0];
                        const gate={distance:at,depth,kind,mode:'CENTER_ONLY',flowStage:'TECH',transferHall:true,
                            laneX:main.x,laneY:main.y,clearX:main.hx,clearY:main.hy,openings};
                        gates.push(gate);
                        for(const distance of [at-depth/2-65,at+depth/2+65])
                            anchors.push({distance,x:main.x,y:main.y});
                        if(openings.length>1)forks.push(gate);
                    }
                }
                // Service buildings on the outer side of each approach establish the
                // bend in the preceding yard without closing sightlines across the fork.
                for(let i=1;i<gates.length;i++){
                    const next=gates[i],previous=gates[i-1];
                    const at=(next.distance+previous.distance)/2;
                    const side=next.laneX>=previous.laneX?-1:1;
                    const x=side*610,depth=Math.min(820,(next.distance-previous.distance)*.42);
                    const top=next.kind==='locks'?62:next.kind==='quarry'?185:125;
                    const yard=districtSolid(at,x-140,x+140,floor,top,depth,shopMetal[next.kind],'YARD_FLANK');
                    yard.parent.userData.map2FacilityKind=next.kind;
                    part(at,x,top+15,yardRoof[next.kind],shopMetal[next.kind],175,30,depth*scale*.82);
                }
                anchors.push({distance:to,x:0,y:0});
                replaceDistrictAnchors(from,to,anchors);
                const first=map2Gates.findIndex(g=>g.distance>=from);
                const after=map2Gates.findIndex(g=>g.distance>=to);
                map2Gates.splice(first,after-first,...gates);
                for(const gate of forks)registerDistrictFork(gate,'WORKS');
            }

            function registerDistrictFork(gate,prefix){
                const at=gate.distance,start=at-960,end=at+960;
                const entry=map2ThroughRouteTargetAt(start),exit=map2ThroughRouteTargetAt(end);
                const complex={id:prefix+'_'+at,from:start,to:end,gate,passages:[]};
                for(const [i,g] of gate.openings.entries()){
                    const nodes=[[start,entry.x,entry.y],[at-gate.depth/2-130,g.x,g.y],
                        [at,g.x,g.y],[at+gate.depth/2+130,g.x,g.y],[end,exit.x,exit.y]];
                    complex.passages.push({id:complex.id+'_'+i,role:i?'SAFE_STANDARD':'SHORT_TECHNICAL',
                        start,end,nodes:nodes.map(([routeProgress,laneX,laneY])=>({routeProgress,laneX,laneY}))});
                }
                map2WorksForks.set(gate,complex);
            }


            function buildFinishPortal(floor){
                const at=makeCourseLocalGroup(MAP2_DISTANCE,0,0);
                map2FinishPortal.position.copy(at.position);
                map2FinishPortal.quaternion.copy(at.quaternion);
                const hull=map2HullGeometry([
                    [-.5,0,0,.91,.9],[-.27,0,0,.96,.93],[.18,.04,-.025,.69,.81],
                    [.36,.10,-.019,.61,.70],[.5,.12,.03,.45,.57]
                ]);
                const frame=new THREE.InstancedMesh(hull,equipmentShell,2);
                const design=[
                    {x:-962,y:(floor+594)*.5,z:0,w:196,h:594-floor,d:252,color:0x78888d,turn:Math.PI},
                    {x:962,y:(floor+594)*.5,z:0,w:196,h:594-floor,d:252,color:0x78888d,turn:0}
                ];
                const dummy=new THREE.Object3D(),tint=new THREE.Color();
                for(const [i,{x,y,z,w,h,d,color,turn}] of design.entries()){
                    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,turn,0);
                    dummy.updateMatrix();
                    frame.setMatrixAt(i,dummy.matrix);
                    frame.setColorAt(i,tint.setHex(color));
                }
                frame.instanceMatrix.needsUpdate=true;frame.instanceColor.needsUpdate=true;
                frame.frustumCulled=false;
                const beam=new THREE.Mesh(map2HullGeometry([
                    [-.5,0,0,.91,.87],[-.29,0,0,.98,.95],[.22,0,.008,.98,.96],[.5,0,.018,.79,.82]
                ]),equipmentShell);
                beam.position.set(0,538,7);
                beam.scale.set(2140,146,234);
                map2FinishPortal.add(frame,beam);

                // Bezel strokes sit flush against the inner structural faces. The
                // open center stays clear at every reachable flight altitude.
                const trim=new THREE.InstancedMesh(H4_MESHES.structure,new THREE.MeshBasicMaterial(),17);
                const bars=[
                    [-937,40,95,13,688,11,0xe6b775],
                    [937,40,95,13,688,11,0xa4d7de],
                    [0,522,125,785,8,12,0xe8c38b]
                ];
                for(let i=0;i<14;i++){
                    const row=Math.floor(i/7),col=i%7;
                    bars.push([(col-3)*46,552+row*22,127,42,18,8,
                        (row+col)%2===0?0xe4e7e0:0x2e4659]);
                }
                for(const [i,[x,y,z,w,h,d,color]] of bars.entries()){
                    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();
                    trim.setMatrixAt(i,dummy.matrix);
                    trim.setColorAt(i,tint.setHex(color));
                }
                trim.instanceMatrix.needsUpdate=true;trim.instanceColor.needsUpdate=true;
                trim.frustumCulled=false;
                map2FinishPortal.add(trim);

                // Four illuminated ribbons make the center of the finish readable
                // from the race camera without adding a closed solid to the opening.
                const positions=[],indices=[],steps=12;
                for(let quarter=0;quarter<4;quarter++){
                    for(let step=0;step<=steps;step++){
                        const a=quarter*Math.PI/2+.18+step/steps*(Math.PI/2-.36);
                        for(const edge of [-3.5,3.5])
                            positions.push((445+edge)*Math.cos(a),(286+edge)*Math.sin(a),7);
                        if(step){
                            const i=(quarter*(steps+1)+step)*2;
                            indices.push(i-2,i-1,i,i,i-1,i+1);
                        }
                    }
                }
                const markers=new THREE.BufferGeometry();
                markers.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
                markers.setIndex(indices);
                const guide=new THREE.Mesh(markers,new THREE.MeshBasicMaterial({
                    color:0xa9dadf,side:THREE.DoubleSide
                }));
                map2FinishPortal.add(guide);
            }

