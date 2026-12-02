        function buildZenitHullAndWings(emit,line) {
            // NEXT11C20J: the nose stripe uses the SAME station data
            // as the 14-sided central hull, rather than manually
            // positioned floating red patches.
            const hullRows=[
                [-9.0,.045,.055],[-7.85,.28,.19],
                [-6.4,.55,.26],[-4.4,.92,.38],
                [-2.0,1.25,.59],[.3,1.44,.58],
                [2.5,1.39,.54],[4.8,1.07,.38],
                [6.15,.38,.23]
            ];
            // NEXT11C20Z: roof-only tangent normals for the ORIGINAL
            // 14-edge nose and the two existing 11-point engine spines.
            // Capped ends / chamfer seams must not contribute to the
            // long roof sheen. This only edits a normal attribute:
            // no extra geometry, materials, meshes or raster settings.
            const sb07RoofNormalCounts={nose:0,engine:0};
            const customHull=()=>{
                // Original approved hull dimensions and topology.
                const rows=hullRows;
                const xyz=[],uv=[],indices=[],n=14;
                rows.forEach(([z,wx,wy],j)=>{
                    for(let i=0;i<n;i++){
                        const phi=i*Math.PI*2/n;
                        xyz.push(wx*Math.cos(phi),wy*Math.sin(phi),z);
                        uv.push(i/n,j/(rows.length-1));
                    }
                });
                for(let j=0;j<rows.length-1;j++)
                    for(let i=0;i<n;i++){
                        const a=j*n+i,b=j*n+(i+1)%n,
                            c=(j+1)*n+i,d=(j+1)*n+(i+1)%n;
                        // FIX: original side triangle order pointed
                        // INWARD. Outward winding on the original
                        // 14-gon restores correct face illumination;
                        // end-cap fans remain unchanged.
                        indices.push(a,b,c,b,d,c);
                    }
                for(let i=1;i<n-1;i++){
                    indices.push(0,i+1,i);
                    const k=(rows.length-1)*n;
                    indices.push(k,k+i,k+i+1);
                }
                const g=new THREE.BufferGeometry();
                g.setAttribute('position',
                    new THREE.Float32BufferAttribute(xyz,3));
                g.setAttribute('uv',
                    new THREE.Float32BufferAttribute(uv,2));
                g.setIndex(indices);g.computeVertexNormals();
                sb07RoofNormalCounts.nose+=sb07SmoothStationRoof(
                    g,rows.length,n,[1,2,3,4,5,6]);
                return g;
            };
            // NEXT11C20B: real raised deck panels within the approved wings.
            // A small, explicit surface offset is used ONLY at actual
            // polygon overlaps. This fixes coplanar z-fighting while
            // retaining just one physical panel for each region.
            const wingDeckPlate=(key,side,outline,lift=0)=>{
                const shape=new THREE.Shape();
                outline.forEach(([x,z],i)=>i?
                    shape.lineTo(side*x,z):shape.moveTo(side*x,z));
                shape.closePath();
                const g=new THREE.ExtrudeGeometry(shape,{
                    depth:.027,steps:1,bevelEnabled:true,
                    bevelThickness:.004,bevelSize:.008,
                    bevelSegments:2
                });
                g.rotateX(Math.PI/2);
                // Topcoat flush with beveled wing top; no hovering panel.
                g.translate(0,-.116+lift,0);
                emit(g,key);
                g.dispose();
            };
            // NEXT11C20W: genuine wing-skin paint, no thick floating
            // bevel/extrusion. The original four outline corners are
            // unchanged; both red racing stripes become smoothly
            // tessellated conformal paint ribbons over the existing
            // front HULL and SECOND panels, not new decorative objects.
            const wingPaintStations=17;
            const wingPaintColumns=3;
            const wingPaintSurfaceY=-.096;
            const makeWingPaint=(side)=>{
                const leadingA=[2.16,-2.96],leadingB=[6.57,-.67],
                    trailingA=[2.31,-3.13],trailingB=[6.73,-.84];
                const points=[],uv=[],indices=[];
                for(let j=0;j<wingPaintStations;j++){
                    const t=j/(wingPaintStations-1);
                    const ax=leadingA[0]+t*(leadingB[0]-leadingA[0]);
                    const az=leadingA[1]+t*(leadingB[1]-leadingA[1]);
                    const bx=trailingA[0]+t*(trailingB[0]-trailingA[0]);
                    const bz=trailingA[1]+t*(trailingB[1]-trailingA[1]);
                    for(let k=0;k<wingPaintColumns;k++){
                        const v=k/(wingPaintColumns-1);
                        const x=ax+v*(bx-ax),z=az+v*(bz-az);
                        // Sample the old upper surface height exactly:
                        // measured .016 above HULL / SECOND panels.
                        // Constant skin height prevents panel-to-panel
                        // kinks or small coplanar z-fighting ridges.
                        points.push(side*x,wingPaintSurfaceY,z);
                        uv.push(v,t);
                    }
                    if(j>0)for(let k=0;k<wingPaintColumns-1;k++){
                        const a=(j-1)*wingPaintColumns+k,
                            b=j*wingPaintColumns+k;
                        if(side>0)indices.push(a,b,a+1,a+1,b,b+1);
                        else indices.push(a,a+1,b,a+1,b+1,b);
                    }
                }
                const g=new THREE.BufferGeometry();
                g.setAttribute('position',
                    new THREE.Float32BufferAttribute(points,3));
                g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
                g.setIndex(indices);g.computeVertexNormals();
                emit(g,'RED');g.dispose();
            };
            // Replace one detached cylindrical hinge trim per side
            // with one flat, slender inlaid joint on the flap top.
            // Same start/end design coordinates and DARK material.
            const flapInlayStations=13;
            const makeFlapInlay=(side)=>{
                const points=[],uv=[],indices=[];
                for(let j=0;j<flapInlayStations;j++){
                    const t=j/(flapInlayStations-1),
                        x=3.34+t*(5.95-3.34),
                        z=2.43+t*(1.70-2.43)-.012*Math.sin(Math.PI*t),
                        halfWidth=.010+.014*Math.sin(Math.PI*t);
                    for(let k=0;k<2;k++){
                        const d=k===0?-halfWidth:halfWidth;
                        points.push(side*x,-.087,z+d);
                        uv.push(k,t);
                    }
                    if(j>0){
                        const a=(j-1)*2,b=j*2;
                        if(side>0)indices.push(a,b,a+1,a+1,b,b+1);
                        else indices.push(a,a+1,b,a+1,b+1,b);
                    }
                }
                const g=new THREE.BufferGeometry();
                g.setAttribute('position',
                    new THREE.Float32BufferAttribute(points,3));
                g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
                g.setIndex(indices);g.computeVertexNormals();
                emit(g,'DARK');g.dispose();
            };
            const hullRoofY=(z,x)=>{
                let j=0;
                while(j<hullRows.length-2&&z>hullRows[j+1][0])j++;
                const lo=hullRows[j],hi=hullRows[j+1],
                    t=(z-lo[0])/(hi[0]-lo[0]),
                    width=lo[1]+(hi[1]-lo[1])*t,
                    height=lo[2]+(hi[2]-lo[2])*t;
                // Intersect the top face of the actual 14-gon.
                const u=Math.min(1,Math.abs(x)/width),
                    step=2*Math.PI/14,
                    seg=Math.min(6,Math.floor(Math.acos(u)/step)),
                    a=seg*step,b=(seg+1)*step,
                    mix=(Math.cos(a)-u)/
                        (Math.cos(a)-Math.cos(b));
                return height*(Math.sin(a)*(1-mix)+Math.sin(b)*mix);
            };

            // NEXT11C20V: replace the thin floating root seam with a
            // real continuous HULL-color wing-to-fuselage fillet. Both
            // upper and lower skins share their edge stations; root
            // transitions start BELOW the approved fuselage envelope.
            // There is NO new authored primitive per wing: one old
            // SECOND seam line becomes one joined HULL fillet per side.
            const wingRootStations=[
                // Z, inboard x, outboard x (all within existing wing root)
                [-2.93,1.02,1.96],[-2.53,1.075,2.11],
                [-2.05,1.13,2.29],[-1.55,1.185,2.43],
                [-.98,1.23,2.46]
            ];
            const wingRootColumns=[0,.16,.37,.62,.83,1];
            const wingRootTopAt=(z,inboard,outboard,t)=>{
                const x=inboard+(outboard-inboard)*t;
                const noseBlend=hullRoofY(z,inboard)+.018;
                const wingSkin=-.105;
                const roll=Math.pow(1-t,1.65);
                return wingSkin+(noseBlend-wingSkin)*roll+
                    .018*Math.sin(t*Math.PI);
            };
            // NEXT11C20Y: calculate polished roof normals ONLY from
            // the real top-surface tangent field (not from side walls
            // and capped ends). The older computeVertexNormals() mixed
            // those sharp cap faces into the top skin, creating abrupt
            // dark/highlight wedges at the outer shoulder and roots.
            // No vertices, geometry, outline, textures or materials added.
            const sb07PolishedRoofNormalCounts={
                wingRoot:0,frontShoulder:0,aftEngineBridge:0
            };
            const buildUnifiedWingRoot=(side)=>{
                const position=[],uv=[],index=[],
                    columns=wingRootColumns.length,
                    stations=wingRootStations.length;
                // One folded surface, with a buried lower skin instead
                // of a paper-thin hovering piece.
                for(const lower of [false,true]){
                    wingRootStations.forEach(([z,inner,outer],j)=>{
                        wingRootColumns.forEach((t,k)=>{
                            const x=inner+(outer-inner)*t,
                                upperY=wingRootTopAt(z,inner,outer,t);
                            position.push(side*x,lower?-.195:upperY,z);
                            uv.push(k/(columns-1),j/(stations-1));
                        });
                    });
                }
                const topCount=stations*columns;
                const tri=(a,b,c)=>{
                    if(side>0)index.push(a,b,c);
                    else index.push(a,c,b);
                };
                const quad=(a,b,c,d)=>{
                    tri(a,b,c);tri(c,b,d);
                };
                for(let j=0;j<stations-1;j++){
                    for(let k=0;k<columns-1;k++){
                        const a=j*columns+k,b=(j+1)*columns+k,
                            c=a+1,d=b+1;
                        quad(a,b,c,d);
                        // Underneath: mirrored winding is reversed.
                        quad(a+topCount,c+topCount,b+topCount,
                            d+topCount);
                    }
                    // Seal both longitudinal edges into the original
                    // fuselage/wing skin so no bright detached side rim.
                    for(const k of [0,columns-1]){
                        const a=j*columns+k,b=(j+1)*columns+k;
                        quad(a,a+topCount,b,b+topCount);
                    }
                }
                // Seal fore and aft ends, giving an actual closed part.
                for(const j of [0,stations-1]){
                    for(let k=0;k<columns-1;k++){
                        const a=j*columns+k,b=a+1;
                        quad(a,b,a+topCount,b+topCount);
                    }
                }
                const g=new THREE.BufferGeometry();
                g.setAttribute('position',
                    new THREE.Float32BufferAttribute(position,3));
                g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
                g.setIndex(index);g.computeVertexNormals();
                const polished=sb07PolishLoftTopNormals(g,stations,columns);
                sb07PolishedRoofNormalCounts.wingRoot+=polished.updated;
                emit(g,'HULL');g.dispose();
            };
            // Faceted longitudinal canopy replaces the stretched sphere.
            const body=customHull();
            emit(body,'HULL');
            body.dispose();
            for(const side of [-1,1]){
                const wing=sb07ShapeWing(side);
                emit(wing,'HULL',0,-.20,0);
                wing.dispose();
                const fin=sb07VerticalFin(side,false);
                emit(fin,'HULL');
                fin.dispose();
                const racingFin=sb07VerticalFin(side,true);
                emit(racingFin,'RED',side*.028,.035,0);
                racingFin.dispose();
                wingDeckPlate('HULL',side,[
                    [1.60,-2.65],[3.22,-2.83],[4.70,-2.06],
                    [3.15,-1.44],[1.53,-1.55]
                ]);
                wingDeckPlate('SECOND',side,[
                    [5.10,-1.28],[6.90,-.72],[7.05,.19],
                    [5.62,.52],[4.85,-.14]
                ]);
                wingDeckPlate('HULL',side,[
                    [3.19,.53],[4.79,.21],[6.43,1.34],
                    [5.31,1.94],[3.55,2.55]
                ]);
                // NEXT11C20W: old raised/red extruded slab replaced
                // with one 17×3-sample conformal ceramic paint skin.
                makeWingPaint(side);
                // NEXT11C20I: one coherent inboard flap per wing.
                // Real continuous 3D surface with a single hinge seam,
                // replacing many tiny detached red bolts/panel chips.
                // One continuous control flap gently above its rear
                // HULL panel; no additional visual parts or outlines.
                wingDeckPlate('SECOND',side,[
                    [3.32,2.43],[5.16,1.69],
                    [6.73,1.82],[4.05,3.02]
                ],.012);
                // NEXT11C20W: no more free-standing round hinge rod;
                // one flush inlaid panel seam follows the flap top.
                makeFlapInlay(side);
                // One integrated inset root channel + continuous lip
                // replaces 8 isolated boxes and 3 stubby seam marks.
                wingDeckPlate('DARK',side,[
                    [2.52,-.90],[2.98,-.70],
                    [3.23,.32],[2.89,.43]
                ]);
                // Keep the single long lip visually distinct from
                // the inset DARK plate, not coincident with it.
                wingDeckPlate('SECOND',side,[
                    [2.73,-.70],[2.93,-.55],
                    [3.08,.18],[2.94,.24]
                ],.012);
                // Former floating root seam now a continuous, shaped
                // white fuselage-to-wing junction, not more trim lines.
                buildUnifiedWingRoot(side);
                // Two tapered service spars on the belly, drawn within
                // the same visual-only hull and excluded from collision.
                line('SECOND',[side*1.72,-.51,-1.44],
                    [side*5.96,-.51,.33],.095);
                line('DARK',[side*2.11,-.52,1.91],
                    [side*5.85,-.52,1.98],.085);
            }
            return {hullRoofY,sb07RoofNormalCounts,sb07PolishedRoofNormalCounts};
        }

