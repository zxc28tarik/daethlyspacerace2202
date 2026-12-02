        function map2ClearDistrict(from,to){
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

        function map2ReplaceDistrictAnchors(from,to,anchors){
            for(const points of new Set([window.starbladeMap2ThroughRoute.routeAnchors,
                                         window.starbladeMap2BuildingRoad.knots])){
                const first=points.findIndex(p=>p.distance>=from);
                const after=points.findIndex(p=>p.distance>to);
                const start=first<0?points.length:first;
                points.splice(start,(after<0?points.length:after)-start,...anchors);
            }
        }

        function map2RegisterDistrictFork(gate,prefix){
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

        function map2BuildFinishPortal(floor,equipmentShell){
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

        function map2FinishDistricts(from,to){
            // Put each retained pickup on its new flyable centreline.
            for(const item of map2Items){
                if(item.routeProgress<from||item.routeProgress>=to)continue;
                const point=map2ThroughRouteTargetAt(item.routeProgress);
                item.laneX=point.x;item.laneY=point.y;
                item.mesh.position.copy(makeCourseLocalGroup(item.routeProgress,point.x,point.y).position);
            }
            map2ContactIndex=null;
            Object.assign(window.starbladeMap2Layout,{
                structures:map2Obstacles.length,gates:map2Gates.length,
                openings:map2Gates.reduce((sum,g)=>sum+g.openings.length,0)
            });
        }

        function scheduleMap2FinalDistricts({firstTechnicalStart,districtContext,facilities,architectureSurfaces,roadSurfaceY}) {
            queueMicrotask(()=>queueMicrotask(()=>queueMicrotask(()=>{
                map2SealWideUrbanEscapePaths();
                map2ClearDistrict(firstTechnicalStart,96250);
                buildTransferDistrict(districtContext);
                buildIndustrialWorks(districtContext);
                map2ClearDistrict(MAP2_SPEEDWAY.to,MAP2_DISTANCE);
                buildFinalCity(districtContext);
                map2BuildPassageFacades(facilities,architectureSurfaces);
                buildOrbitalTerminals(architectureSurfaces,firstTechnicalStart,roadSurfaceY);
                map2FinishDistricts(MAP2_SPEEDWAY.to,MAP2_DISTANCE);
                map2FinishDistricts(firstTechnicalStart,96250);
            })));

        }

