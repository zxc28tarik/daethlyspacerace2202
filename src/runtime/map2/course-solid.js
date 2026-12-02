        const map2AddSolid=(d,x,y,w,h,depth,mat,kind)=>{
            const g=makeCourseLocalGroup(d,x,y);
            const mesh=new THREE.Mesh(H4_MESHES.structure,mat);mesh.scale.set(w,h,depth);
            g.add(mesh);g.name='MAP2_'+kind;
            map2CourseSectionAt(d).add(g);
            map2Obstacles.push({routeProgress:d,laneX:x,laneY:y,halfX:w/2,halfY:h/2,halfDepth:depth/2,
                radius:Math.hypot(w,h)/2,mesh:g,type:'WRECK_BOX',moveType:'STATIC',active:true,
                touchingShips:new Set(),hitTimes:Object.create(null)});
            return mesh;
        };

