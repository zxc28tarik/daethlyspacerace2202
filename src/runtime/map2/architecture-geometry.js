        function map2ArmorPlate() {
            const shape=new THREE.Shape();
            const corners=[[-.36,-.5],[.29,-.5],[.50,-.28],[.50,.27],[.32,.50],[-.26,.50],[-.50,.28],[-.50,-.36]];
            corners.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
            shape.closePath();
            const plate=new THREE.ExtrudeGeometry(shape,{
                depth:.58, bevelEnabled:true, bevelSegments:1, bevelSize:.035, bevelThickness:.21
            }).translate(0,0,-.29);
            const uv=plate.getAttribute('uv');
            for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)+.5,uv.getY(i)+.5);
            return plate;
        }


        // Loft between cut-corner decks. Each station can move or taper independently.
        function map2HullGeometry(levels) {
            const corners=[[-.50,-.30],[-.30,-.50],[.30,-.50],[.50,-.30],
                [.50,.30],[.30,.50],[-.30,.50],[-.50,.30]];
            const rings=levels.map(([y,x,z,width,depth])=>
                corners.map(([u,v])=>[x+u*width,y,z+v*depth]));
            const positions=[],uvs=[];
            const vertex=(p,u,v)=>{positions.push(...p);uvs.push(u,v);};
            const bottomY=levels[0][0],span=levels[levels.length-1][0]-bottomY;
            for(let j=1;j<rings.length;j++){
                const lower=rings[j-1],upper=rings[j];
                const fromV=(levels[j-1][0]-bottomY)/span,toV=(levels[j][0]-bottomY)/span;
                for(let i=0;i<corners.length;i++){
                    const n=(i+1)%corners.length;
                    vertex(lower[i],0,fromV);
                    vertex(upper[i],0,toV);
                    vertex(lower[n],1,fromV);
                    vertex(lower[n],1,fromV);
                    vertex(upper[i],0,toV);
                    vertex(upper[n],1,toV);
                }
            }
            const cap=(ring,top)=>{
                for(let i=1;i<ring.length-1;i++){
                    for(const p of top?[ring[0],ring[i+1],ring[i]]:[ring[0],ring[i],ring[i+1]])
                        vertex(p,p[0]+.5,p[2]+.5);
                }
            };
            cap(rings[0],false);cap(rings[rings.length-1],true);
            const geometry=new THREE.BufferGeometry();
            geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
            geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
            geometry.computeVertexNormals();
            return geometry;
        }



