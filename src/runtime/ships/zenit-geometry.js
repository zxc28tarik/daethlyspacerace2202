        const sb07SmoothStationRoof=(geo,rows,cols,roofColumns)=>{
            const position=geo.getAttribute('position'),
                normals=geo.getAttribute('normal'),
                along=new THREE.Vector3(),
                across=new THREE.Vector3(),
                p0=new THREE.Vector3(),p1=new THREE.Vector3(),
                n=new THREE.Vector3();
            const read=(r,c,v)=>v.set(
                position.getX(r*cols+c),
                position.getY(r*cols+c),
                position.getZ(r*cols+c));
            let count=0;
            for(let r=0;r<rows;r++){
                const prev=Math.max(0,r-1),
                    next=Math.min(rows-1,r+1);
                for(const c of roofColumns){
                    read(next,c,p1);
                    read(prev,c,p0);
                    along.copy(p1).sub(p0);
                    read(r,c+1,p1);
                    read(r,c-1,p0);
                    across.copy(p1).sub(p0);
                    n.crossVectors(along,across);
                    if(n.y<0)n.negate();
                    n.normalize();
                    if(!Number.isFinite(n.x)||
                       !Number.isFinite(n.y)||
                       !Number.isFinite(n.z)||
                       n.y<.16)
                        throw new Error(
                          'NEXT11C20Z invalid roof normal '+r+','+c);
                    normals.setXYZ(r*cols+c,n.x,n.y,n.z);
                    count++;
                }
            }
            normals.needsUpdate=true;
            return count;
        };

        const sb07PolishLoftTopNormals=(geometry,rows,cols)=>{
            const position=geometry.getAttribute('position');
            const normals=geometry.getAttribute('normal');
            const a=new THREE.Vector3(),b=new THREE.Vector3(),
                l=new THREE.Vector3(),r=new THREE.Vector3(),
                cross=new THREE.Vector3();
            let updated=0,minUp=1;
            const read=(row,col,out)=>{
                const i=row*cols+col;
                return out.set(position.getX(i),position.getY(i),
                    position.getZ(i));
            };
            // Keep cap and underside normals as generated. The
            // first rows*cols indexed vertices are the roof skin.
            for(let row=0;row<rows;row++){
                for(let col=0;col<cols;col++){
                    const r0=Math.max(0,row-1),
                        r1=Math.min(rows-1,row+1),
                        c0=Math.max(0,col-1),
                        c1=Math.min(cols-1,col+1);
                    read(r1,col,a).sub(read(r0,col,b));
                    read(row,c1,l).sub(read(row,c0,r));
                    cross.crossVectors(a,l);
                    // Both mirrored wings must reflect light UP.
                    if(cross.y<0)cross.negate();
                    cross.normalize();
                    if(!Number.isFinite(cross.x)||
                        !Number.isFinite(cross.y)||
                        !Number.isFinite(cross.z)||
                        cross.y<.16)
                        throw new Error('Invalid loft roof normal');
                    normals.setXYZ(row*cols+col,
                        cross.x,cross.y,cross.z);
                    minUp=Math.min(minUp,cross.y);updated++;
                }
            }
            normals.needsUpdate=true;
            return {updated,minUp};
        };

        const sb07ShapeWing=side=>{
            // Angular, WIDE swept fixed racing aerofoil. The prominent
            // outboard endplate is a different vertical object.
            const xy=[
                [1.02,-3.05],[2.05,-3.94],
                [4.05,-3.25],[7.20,-1.32],
                [7.55,-.61],[7.62,2.30],
                [5.52,2.25],[3.30,3.69],[1.45,3.45]
            ];
            const sh=new THREE.Shape();
            xy.forEach(([x,z],i)=>i?
                sh.lineTo(side*x,z):sh.moveTo(side*x,z));
            sh.closePath();
            const geo=new THREE.ExtrudeGeometry(sh,{
                depth:.21,steps:1,bevelEnabled:true,
                bevelThickness:.07,bevelSize:.07,bevelSegments:4
            });
            geo.rotateX(Math.PI/2);
            return geo;
        };

        const sb07VerticalFin=(side,highlight=false)=>{
            // The wing tip rises as an independent, angular
            // near-vertical upright; not a curled crescent wing.
            // Coordinates in this shape are (forward Z, height Y).
            const points=highlight?[
                [-1.17,1.48],[-.56,2.46],
                [.06,2.58],[.45,1.60],
                [1.55,.39],[1.92,.18],[.45,.25]
            ]:[
                [-1.48,-.16],[-1.24,.52],
                [-.82,1.70],[-.09,2.75],
                [.43,2.80],[.77,1.98],
                [1.68,.62],[2.28,-.12]
            ];
            const sh=new THREE.Shape();
            points.forEach(([z,y],i)=>i?
                sh.lineTo(z,y):sh.moveTo(z,y));
            sh.closePath();
            const g=new THREE.ExtrudeGeometry(sh,{
                depth:highlight?.055:.23,steps:1,
                bevelEnabled:true,bevelThickness:.035,
                bevelSize:.035,bevelSegments:4
            });
            g.rotateY(-Math.PI/2);
            g.translate(side*(highlight?7.71:7.60),.11,0);
            return g;
        };

        const sb07CanopyGlass=()=>{
            const rows=[
                [-4.53,.08,.46],[-4.14,.42,.73],
                [-3.46,.68,1.07],[-2.64,.80,1.20],
                [-1.84,.72,1.10],[-1.00,.48,.79],
                [-.53,.17,.48]
            ];
            // Preserve approved windshield outline; eleven sections
            // soften its specular rim while the seven long stations
            // keep the same identifying cockpit profile.
            const span=[-1,-.88,-.70,-.5,-.25,0,.25,.5,.70,.88,1],
                arch=[0,.41,.66,.85,.96,1,.96,.85,.66,.41,0],
                xyz=[],uv=[],idx=[],n=span.length;
            rows.forEach(([z,width,top],j)=>{
                for(let i=0;i<n;i++){
                    xyz.push(span[i]*width,
                        .39+(top-.39)*arch[i],z);
                    uv.push(i/(n-1),j/(rows.length-1));
                }
            });
            for(let j=0;j<rows.length-1;j++)
                for(let i=0;i<n-1;i++){
                    const a=j*n+i,b=a+1,
                        d=(j+1)*n+i,e=d+1;
                    idx.push(a,d,b,b,d,e);
                }
            const g=new THREE.BufferGeometry();
            g.setAttribute('position',
                new THREE.Float32BufferAttribute(xyz,3));
            g.setAttribute('uv',
                new THREE.Float32BufferAttribute(uv,2));
            g.setIndex(idx);g.computeVertexNormals();
            return g;
        };
