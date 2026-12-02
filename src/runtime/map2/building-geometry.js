        // Geometry and aperture queries separated from the city construction sequence.
        const map2ProjectedBoxAt=(box,d)=>{
            const frame=getRaceFrameAtDistance(d);
            const min=box.min,max=box.max;
            const corners=[
                [min.x,min.y,min.z],[min.x,min.y,max.z],
                [min.x,max.y,min.z],[min.x,max.y,max.z],
                [max.x,min.y,min.z],[max.x,min.y,max.z],
                [max.x,max.y,min.z],[max.x,max.y,max.z]
            ];
            let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;
            const p=new THREE.Vector3(),r=new THREE.Vector3();
            for(const c of corners){
                p.set(c[0],c[1],c[2]);
                r.copy(p).sub(frame.center);
                const x=r.dot(frame.right),y=r.dot(frame.up),z=r.dot(frame.tangent);
                minX=Math.min(minX,x);maxX=Math.max(maxX,x);
                minY=Math.min(minY,y);maxY=Math.max(maxY,y);
                minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
            }
            return {minX,maxX,minY,maxY,minZ,maxZ};
        };

        const map2CollectRouteSolids=(roots,d)=>{
            const solids=[];
            for(const root of roots){
                root.updateMatrixWorld(true);
                root.traverse(mesh=>{
                    if(!mesh.isMesh||mesh.isInstancedMesh||!mesh.visible)return;
                    const box=new THREE.Box3().setFromObject(mesh);
                    if(box.isEmpty())return;
                    const q=map2ProjectedBoxAt(box,d);
                    const hx=(q.maxX-q.minX)*.5;
                    const hy=(q.maxY-q.minY)*.5;
                    const hd=(q.maxZ-q.minZ)*.5;
                    // Ignore antennae, lights and facade trim. Route apertures
                    // are determined only by masses that can read as architecture.
                    if(hx<25||hy<24||hd<10)return;
                    if(q.maxZ<-420||q.minZ>420)return;
                    solids.push(q);
                });
            }
            return solids;
        };

        const map2BuildingRoadSampleXs=Array.from({length:21},(_,i)=>-700+i*70);
        const map2BuildingRoadSampleYs=Array.from({length:11},(_,i)=>-250+i*47);

        const map2FindBuildingRoadAperture=(roots,d,preferred)=>{
            const solids=map2CollectRouteSolids(roots,d);
            const candidates=[];
            for(const x of map2BuildingRoadSampleXs){
                for(const y of map2BuildingRoadSampleYs){
                    let blocked=false;
                    for(const q of solids){
                        const zOverlap=q.maxZ>=-255&&q.minZ<=255;
                        const xyOverlap=
                            x+42>=q.minX&&x-42<=q.maxX&&
                            y+36>=q.minY&&y-36<=q.maxY;
                        if(zOverlap&&xyOverlap){blocked=true;break;}
                    }
                    if(blocked)continue;

                    // An empty point is not enough. Prefer holes that are visibly
                    // framed by architecture: opposing walls, floor+ceiling, or a
                    // wall combined with overhead/underpass mass. This is what
                    // makes the building itself read as the road.
                    const zSolids=solids.filter(q=>q.maxZ>=-320&&q.minZ<=320);
                    const left=zSolids.some(q=>
                        q.maxX<=x-42&&x-q.maxX<360&&
                        q.maxY>=y-170&&q.minY<=y+170);
                    const right=zSolids.some(q=>
                        q.minX>=x+42&&q.minX-x<360&&
                        q.maxY>=y-170&&q.minY<=y+170);
                    const above=zSolids.some(q=>
                        q.minY>=y+36&&q.minY-y<300&&
                        q.maxX>=x-240&&q.minX<=x+240);
                    const below=zSolids.some(q=>
                        q.maxY<=y-36&&y-q.maxY<300&&
                        q.maxX>=x-240&&q.minX<=x+240);
                    const framed=(left&&right)||(above&&below)||((left||right)&&(above||below));
                    const directional=(left?1:0)+(right?1:0)+(above?1:0)+(below?1:0);

                    // The preferred point only controls continuity between
                    // complexes. Framing dominates the score so a wide empty
                    // courtyard never beats a real hangar/canyon/underpass.
                    const dx=x-preferred.x,dy=y-preferred.y;
                    const centreBias=Math.abs(x)*.035+Math.abs(y+55)*.02;
                    const framePenalty=framed?0:(directional>=2?110:directional===1?230:420);
                    candidates.push({x,y,left,right,above,below,framed,directional,
                        score:framePenalty+Math.hypot(dx,dy*.72)+centreBias});
                }
            }
            candidates.sort((a,b)=>a.score-b.score);
            return {aperture:candidates[0]||null,solids:solids.length,choices:candidates.length};
        };

        const map2MoveRouteBuildingGroup=(roots,d,dx,dy)=>{
            const frame=getRaceFrameAtDistance(d);
            const worldDelta=frame.right.clone().multiplyScalar(dx)
                .addScaledVector(frame.up,dy);
            for(const root of roots){
                if(!root.parent)continue;
                root.parent.updateMatrixWorld(true);
                root.updateMatrixWorld(true);
                const worldPos=root.getWorldPosition(new THREE.Vector3()).add(worldDelta);
                root.position.copy(root.parent.worldToLocal(worldPos));
                root.updateMatrix();
                root.updateMatrixWorld(true);
                root.userData.map2BuildingIsRoad=true;
                root.userData.map2RoadShiftX=(root.userData.map2RoadShiftX||0)+dx;
                root.userData.map2RoadShiftY=(root.userData.map2RoadShiftY||0)+dy;
            }
        };

        const map2RotateBuildingGroupAroundRoute=(entry,yaw)=>{
            if(Math.abs(yaw)<.002)return 0;
            const pivot=map2FrameMatrix(entry.d,0,0);
            const delta=pivot.clone()
                .multiply(new THREE.Matrix4().makeRotationY(yaw))
                .multiply(pivot.clone().invert());

            for(const root of entry.roots){
                root.parent?.updateMatrixWorld(true);
                root.updateMatrixWorld(true);
                const newWorld=delta.clone().multiply(root.matrixWorld);
                const parent=root.parent;
                const local=parent.matrixWorld.clone().invert().multiply(newWorld);
                local.decompose(root.position,root.quaternion,root.scale);
                root.matrixAutoUpdate=true;
                root.updateMatrix();
                root.updateMatrixWorld(true);
                root.userData.map2ArchitecturalAligned=true;
                root.userData.map2ArchitecturalYaw=yaw;
            }
            return Math.abs(yaw);
        };


        // Refresh collision bounds after rotating an existing authored building.
        function map2RefreshBuildingCollider(o,rootByName){
            const root=rootByName.get(o.sourceRoot);
            if(!root||!o.mesh)return;
            root.updateMatrixWorld(true);
            const box=new THREE.Box3().setFromObject(o.mesh);
            if(box.isEmpty())return;
            const d=Number(o.routeProgress);
            if(!Number.isFinite(d))return;
            const q=map2ProjectedBoxAt(box,d);
            o.laneX=(q.minX+q.maxX)*.5;
            o.laneY=(q.minY+q.maxY)*.5;
            o.halfX=Math.min(215,Math.max(22,(q.maxX-q.minX)*.5*.78));
            o.halfY=Math.min(205,Math.max(22,(q.maxY-q.minY)*.5*.78));
            o.halfDepth=Math.min(230,Math.max(10,(q.maxZ-q.minZ)*.5*.72));
            o.radius=Math.hypot(o.halfX,o.halfY,o.halfDepth);
        }
