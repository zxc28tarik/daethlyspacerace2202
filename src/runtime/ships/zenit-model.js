        // NEXT-11C20: SB-07 "ZENIT", built from the user's APPROVED
        // reference image. Map1 only. This REPLACES, not layers over, R-01.
        // White ceramic/silver metal with red racing stripes, a long wedge
        // prow, broad swept wings, tall red/grey OUTBOARD vertical endplates
        // and two intricately ringed blue-plasma thrusters. No weapons.
        // Image is a visual target, not a 3D mesh or copyrighted asset.
        function h4Ship20ZenitBuild(){
            const root=new THREE.Group();
            root.name='NEXT11C20_SB-07_ZENIT_MAP1_RACECRAFT';
            root.userData={
                visualOnly:true,noCollider:true,authoredShipId:'SB-07',
                authoredShipName:'ZENİT',raceOnly:true,
                source:'user-approved design concept',
                replacementFor:'R-01 VEKTÖR',
                shipType:'racing',weaponMounts:0
            };
            const parts={HULL:[],SECOND:[],RED:[],DARK:[],
                GLASS:[],ORANGE:[],PLASMA:[]};
            // NEXT11C20G: antialias was already enabled at the renderer.
            // Increase the ACTUAL silhouette and machining geometry:
            // 12-sided round seam strips (was 4-sided box),
            // 24-sided barrels and 10x32 circular exhaust rims.
            const cube=new THREE.BoxGeometry(1,1,1),
                lineTube=new THREE.CylinderGeometry(.5,.5,1,16,1,false),
                tube=new THREE.CylinderGeometry(.5,.5,1,32),
                ring=new THREE.TorusGeometry(.5,.085,10,40);
            const m=new THREE.Matrix4(),
                p=new THREE.Vector3(),s=new THREE.Vector3(),
                q=new THREE.Quaternion(),e=new THREE.Euler();
            let partCount=0,roundLineCount=0;
            const emit=(geom,key,x=0,y=0,z=0,w=1,h=1,d=1,
                rx=0,ry=0,rz=0)=>{
                m.compose(p.set(x,y,z),
                    q.setFromEuler(e.set(rx,ry,rz)),
                    s.set(w,h,d));
                const transformed=geom.clone().applyMatrix4(m);
                const unindexed=transformed.index?
                    transformed.toNonIndexed():transformed;
                if(unindexed!==transformed)transformed.dispose();
                parts[key].push(unindexed);
                partCount++;
            };
            const box=(key,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>
                emit(cube,key,x,y,z,w,h,d,rx,ry,rz);
            const cyl=(key,x,y,z,r,length)=>
                emit(tube,key,x,y,z,r*2,length,r*2,Math.PI/2);
            const hoop=(key,x,y,z,r)=>
                emit(ring,key,x,y,z,r*2,r*2,1);
            const line=(key,a,b,thick)=>{
                const A=new THREE.Vector3(...a),
                    B=new THREE.Vector3(...b),
                    mid=A.clone().add(B).multiplyScalar(.5),
                    vec=B.clone().sub(A);
                const helper=new THREE.Matrix4();
                helper.makeRotationFromQuaternion(
                    new THREE.Quaternion().setFromUnitVectors(
                        new THREE.Vector3(0,1,0),vec.clone().normalize()));
                // Smooth machined tubular seam instead of jagged
                // four-corner extrusion. Still merged into 7 batches.
                const temp=lineTube.clone();
                // NEXT11C20H: stable minimum machining seam diameter
                // prevents 0.038-0.049 details from disappearing at
                // cinematic chase distance (no global blur or FXAA).
                const diameter=Math.max(thick,.056);
                temp.applyMatrix4(new THREE.Matrix4().compose(
                    mid,new THREE.Quaternion().setFromRotationMatrix(helper),
                    new THREE.Vector3(diameter,vec.length(),diameter)));
                const g=temp.index?temp.toNonIndexed():temp;
                if(g!==temp)temp.dispose();
                parts[key].push(g);partCount++;roundLineCount++;
            };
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
            // Long pointed wedge, blue-black glass canopy, red racing
            // center stripe and lightweight raised fuselage armor.
            // The original three disconnected nose patches become
            // one conformal 3D ribbon that follows the upper hull
            // stations, ending just before the smoked canopy.
            // The existing single ribbon now CONFORMS to the
            // faceted 14-sided hull, even across the stripe width.
            // Three width samples per station prevent the centre
            // sinking into the hull or the side edges hovering.
            const noseStripeStations=[
                [-8.76,.060],[-7.85,.105],[-6.40,.155],
                [-4.95,.198],[-4.58,.206]
            ];
            const nosePos=[],noseUV=[],noseIdx=[];
            noseStripeStations.forEach(([z,w],j)=>{
                for(let i=0;i<3;i++){
                    const x=w*(i-1);
                    nosePos.push(x,hullRoofY(z,x)+.018,z);
                    noseUV.push(i/2,j/4);
                }
                if(j<4)for(let i=0;i<2;i++){
                    const v=j*3+i,n=v+3;
                    noseIdx.push(v,n,v+1,v+1,n,n+1);
                }
            });
            const unifiedNose=new THREE.BufferGeometry();
            unifiedNose.setAttribute('position',
                new THREE.Float32BufferAttribute(nosePos,3));
            unifiedNose.setAttribute('uv',
                new THREE.Float32BufferAttribute(noseUV,2));
            unifiedNose.setIndex(noseIdx);
            unifiedNose.computeVertexNormals();
            emit(unifiedNose,'RED');unifiedNose.dispose();
            const cockpitShell=sb07CanopyGlass();
            emit(cockpitShell,'GLASS');cockpitShell.dispose();
            // Narrow front/rear sealing seams on the custom glass.
            line('SECOND',[-.42,.74,-4.14],[.42,.74,-4.14],.046);
            line('SECOND',[-.17,.48,-.53],[.17,.48,-.53],.051);
            line('DARK',[0,1.21,-2.62],[0,1.09,-1.82],.038);
            const glassRails=[
                [-4.14,.34,.61],[-3.46,.54,.88],
                [-2.64,.65,1.01],[-1.84,.59,.92],
                [-1.00,.38,.66]
            ];
            for(const side of [-1,1]){
                // One smooth tube follows all original canopy rail
                // guide points. No more four detached straight rods.
                const railCurve=new THREE.CatmullRomCurve3(
                    glassRails.map(([z,x,y])=>
                        new THREE.Vector3(side*x,y,z)));
                const canopyRail=new THREE.TubeGeometry(
                    railCurve,32,.027,10,false);
                emit(canopyRail,'SECOND');
                canopyRail.dispose();
                for(const [z,w,top] of [
                    [-3.46,.68,1.07],[-2.64,.80,1.20],
                    [-1.84,.72,1.10]
                ]){
                    line('SECOND',[side*w*.72,.39+(top-.39)*.90,z],
                        [0,top+.013,z],.042);
                }
            }
            // NEXT11C20C: central nose shear lines and paired recessed
            // intake cheeks make the ship read as a designed racer,
            // without turning any aperture into a weapon hardpoint.
            box('DARK',0,.18,-6.18,.16,.08,3.66);
            for(const side of [-1,1]){
                line('SECOND',[side*.27,.30,-6.18],
                    [side*.90,.36,-3.73],.075);
                line('HULL',[side*.47,.47,-4.10],
                    [side*1.14,.48,-2.66],.085);
                box('DARK',side*1.12,.23,-2.06,.30,.19,1.13,
                    0,side*.10);
                box('SECOND',side*1.30,.30,-1.79,.06,.075,.77,
                    0,side*.10);
                for(let k=0;k<3;k++)
                    box('SECOND',side*(1.08+k*.12),.41,-1.70,
                        .065,.065,.40,0,side*.12);
            }
            // NEXT11C20U: an actual contoured, one-piece aero-spine
            // per thruster replaces each rectangular, hovering box.
            // The red racing stripe samples the SAME roof cross-section
            // instead of being an independent flat bar above the shell.
            // No added pieces: still one HULL + one RED emit per side.
            const engineSpineStations=[
                // Z, half-width, underside Y, curved roof peak Y
                [.34,.19,.54,.73],[.72,.26,.535,.825],
                [1.18,.285,.53,.865],[1.89,.285,.53,.86],
                [2.62,.245,.54,.795],[3.48,.16,.55,.66]
            ];
            // Closed machined cross-section with a radiused top shoulder
            // and seated lower edges, never an intersecting flat box.
            const engineSpineProfile=[
                [-1,0],[-1,.27],[-.85,.62],[-.50,.92],
                [-.21,.99],[0,1],[.21,.99],[.50,.92],
                [.85,.62],[1,.27],[1,0]
            ];
            const interpEngineSpine=(z)=>{
                let i=0;
                while(i<engineSpineStations.length-2&&
                    z>engineSpineStations[i+1][0])i++;
                const a=engineSpineStations[i],
                    b=engineSpineStations[i+1],
                    t=THREE.MathUtils.clamp((z-a[0])/(b[0]-a[0]),0,1);
                return [
                    a[1]+t*(b[1]-a[1]),
                    a[2]+t*(b[2]-a[2]),
                    a[3]+t*(b[3]-a[3])
                ];
            };
            const engineSpineTopAt=(z,offset)=>{
                const [halfWidth,bottom,roof]=interpEngineSpine(z);
                const u=Math.min(1,Math.abs(offset)/halfWidth);
                const top=[[0,1],[.21,.99],[.50,.92],[.85,.62],[1,.27]];
                let k=0;
                while(k<top.length-2&&u>top[k+1][0])k++;
                const v=top[k][1]+(top[k+1][1]-top[k][1])*
                    (u-top[k][0])/(top[k+1][0]-top[k][0]);
                return bottom+(roof-bottom)*v;
            };
            const buildIntegratedEngineSpine=(side)=>{
                const verts=[],uv=[],indices=[];
                const n=engineSpineProfile.length;
                engineSpineStations.forEach(([z,w,bottom,roof],j)=>{
                    engineSpineProfile.forEach(([u,v],i)=>{
                        verts.push(side*1.77+side*u*w,
                            bottom+(roof-bottom)*v,z);
                        uv.push(i/(n-1),j/(engineSpineStations.length-1));
                    });
                });
                // A single indexed, watertight shell shared along all
                // stations. Consistent outward winding on mirrored sides.
                // Closed roof profile is wound inwards in the
                // original SB-07 code (top normals pointed DOWN).
                // Fix orientation on both mirrored engine spines,
                // including fore/aft caps, without moving vertices.
                const face=(a,b,c)=>{
                    if(side>0)indices.push(a,c,b);
                    else indices.push(a,b,c);
                };
                for(let j=0;j<engineSpineStations.length-1;j++){
                    for(let i=0;i<n;i++){
                        const a=j*n+i,b=j*n+(i+1)%n,
                            c=(j+1)*n+i,d=(j+1)*n+(i+1)%n;
                        face(a,b,c);face(b,d,c);
                    }
                }
                for(let i=1;i<n-1;i++){
                    face(0,i+1,i);
                    const k=(engineSpineStations.length-1)*n;
                    face(k,k+i,k+i+1);
                }
                const shape=new THREE.BufferGeometry();
                shape.setAttribute('position',
                    new THREE.Float32BufferAttribute(verts,3));
                shape.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
                shape.setIndex(indices);shape.computeVertexNormals();
                sb07RoofNormalCounts.engine+=sb07SmoothStationRoof(
                    shape,engineSpineStations.length,n,[2,3,4,5,6,7,8]);
                emit(shape,'HULL');shape.dispose();

                // Continuous paint skin, 0.014 local-space units above
                // the same curved roof: no isolated red tip or z-fight.
                // Original floating box began at Z=.04 while the
                // supporting box started at Z=.36; both now start .34.
                const paintZ=[.34,.72,1.18,1.52,1.89,2.13],
                    halfStripe=.065,paintLift=.014,
                    paintVerts=[],paintUV=[],paintIndices=[];
                paintZ.forEach((z,j)=>{
                    for(let i=0;i<3;i++){
                        const offset=(i-1)*halfStripe;
                        paintVerts.push(side*1.77+side*offset,
                            engineSpineTopAt(z,offset)+paintLift,z);
                        paintUV.push(i/2,j/(paintZ.length-1));
                    }
                    if(j<paintZ.length-1){
                        for(let i=0;i<2;i++){
                            const a=j*3+i,b=a+3;
                            facePaint(a,b,a+1);facePaint(a+1,b,b+1);
                        }
                    }
                });
                function facePaint(a,b,c){
                    if(side>0)paintIndices.push(a,b,c);
                    else paintIndices.push(a,c,b);
                }
                const paint=new THREE.BufferGeometry();
                paint.setAttribute('position',
                    new THREE.Float32BufferAttribute(paintVerts,3));
                paint.setAttribute('uv',
                    new THREE.Float32BufferAttribute(paintUV,2));
                paint.setIndex(paintIndices);paint.computeVertexNormals();
                emit(paint,'RED');paint.dispose();
            };
            // NEXT11C20X ART TUNE: first WebGL studio review revealed
            // the earlier broad dome silhouette. The same five stations
            // are now longer and shallower, a tapered aerodynamic
            // fairing seated within the original wing outline.
            // NEXT11C20X: the old front shoulder shroud was a straight
            // rectangular box with a separate partly cantilevered red
            // bar above/outside it. Replace BOTH, one-for-one, with
            // a genuine tapered SECOND skin and a conformal RED film.
            // No changes to the approved swept-wing outer perimeter.
            const frontShoulderStations=[
                // local Z, positive-side X centre, half-span X, peak Y
                [-1.48,4.48,.30,-.103],
                [-1.10,4.53,.58,-.079],
                [-.52,4.63,.76,-.057],
                [.10,4.74,.64,-.076],
                [.52,4.84,.28,-.103]
            ];
            const shoulderCross=[-1,-.76,-.42,0,.42,.76,1];
            const shoulderValue=(z)=>{
                let i=0;
                while(i<frontShoulderStations.length-2&&
                    z>frontShoulderStations[i+1][0])i++;
                const a=frontShoulderStations[i],
                    b=frontShoulderStations[i+1],
                    t=THREE.MathUtils.clamp((z-a[0])/(b[0]-a[0]),0,1);
                return [1,2,3].map(j=>a[j]+(b[j]-a[j])*t);
            };
            const shoulderTopAt=(z,u)=>{
                const [, ,peak]=shoulderValue(z);
                const foot=-.106;
                return foot+(peak-foot)*Math.pow(1-Math.abs(u),1.55);
            };
            const buildShoulderSkins=(side)=>{
                const p=[],uv=[],idx=[],
                    cols=shoulderCross.length,
                    rows=frontShoulderStations.length;
                for(const underneath of [false,true]){
                    frontShoulderStations.forEach(([z,center,width],j)=>{
                        shoulderCross.forEach((u,k)=>{
                            p.push(side*(center+width*u),
                                underneath?-.145:shoulderTopAt(z,u),z);
                            uv.push(k/(cols-1),j/(rows-1));
                        });
                    });
                }
                const n=rows*cols;
                const triangle=(a,b,c)=>{
                    if(side>0)idx.push(a,b,c);
                    else idx.push(a,c,b);
                };
                const face=(a,b,c,d)=>{
                    triangle(a,b,c);triangle(c,b,d);
                };
                for(let j=0;j<rows-1;j++){
                    for(let k=0;k<cols-1;k++){
                        const a=j*cols+k,b=a+cols,
                            c=a+1,d=b+1;
                        face(a,b,c,d);
                        face(a+n,c+n,b+n,d+n);
                    }
                    // Closed longitudinal edges terminate inside the
                    // wing skin rather than producing a floating lip.
                    for(const k of [0,cols-1]){
                        const a=j*cols+k,b=a+cols;
                        face(a,a+n,b,b+n);
                    }
                }
                for(const j of [0,rows-1]){
                    for(let k=0;k<cols-1;k++){
                        const a=j*cols+k;
                        face(a,a+1,a+n,a+1+n);
                    }
                }
                const geo=new THREE.BufferGeometry();
                geo.setAttribute('position',
                    new THREE.Float32BufferAttribute(p,3));
                geo.setAttribute('uv',
                    new THREE.Float32BufferAttribute(uv,2));
                geo.setIndex(idx);geo.computeVertexNormals();
                const polished=sb07PolishLoftTopNormals(geo,rows,cols);
                sb07PolishedRoofNormalCounts.frontShoulder+=
                    polished.updated;
                emit(geo,'SECOND');geo.dispose();

                // Inlaid red race accent now touches the same shoulder
                // at ALL 9x3 real surface samples, not a separate block.
                // Keep a 0.012 clearance to avoid z-fighting.
                const stripeZ=[-.84,-.75,-.65,-.56,-.47,-.38,-.29,-.21,-.14],
                    cross=[.62,.75,.88],
                    red=[],redUV=[],redIndex=[];
                stripeZ.forEach((z,j)=>{
                    const [center,width]=shoulderValue(z);
                    cross.forEach((u,k)=>{
                        red.push(side*(center+width*u),
                            shoulderTopAt(z,u)+.012,z);
                        redUV.push(k/(cross.length-1),j/(stripeZ.length-1));
                    });
                    if(j>0)for(let k=0;k<cross.length-1;k++){
                        const a=(j-1)*cross.length+k,b=a+cross.length;
                        if(side>0)redIndex.push(a,b,a+1,a+1,b,b+1);
                        else redIndex.push(a,a+1,b,a+1,b+1,b);
                    }
                });
                const paint=new THREE.BufferGeometry();
                paint.setAttribute('position',
                    new THREE.Float32BufferAttribute(red,3));
                paint.setAttribute('uv',
                    new THREE.Float32BufferAttribute(redUV,2));
                paint.setIndex(redIndex);paint.computeVertexNormals();
                emit(paint,'RED');paint.dispose();
            };
            // NEXT11C20X: connect the aft engine root to its wing by
            // replacing ONE flat bridge box with ONE tapered, closed
            // SECOND surface. Longitudinal roots stay in the same wing.
            const aftBridgeStations=[
                // span x, z centre, half-depth z, upper y
                [2.32,1.49,.115,-.072],
                [2.78,1.55,.210,-.051],
                [3.62,1.66,.247,-.043],
                [4.53,1.78,.191,-.055],
                [5.19,1.85,.105,-.085]
            ];
            const buildAftWingBridge=(side)=>{
                const points=[],uv=[],idx=[],
                    cols=5,rows=aftBridgeStations.length;
                for(const underneath of [false,true])
                    aftBridgeStations.forEach(([x,z,w,roof],j)=>{
                        for(let k=0;k<cols;k++){
                            const u=k/(cols-1),
                                depth=2*u-1,
                                y=underneath?-.143:
                                  -.108+(roof+.108)*(1-Math.abs(depth)**1.6);
                            points.push(side*x,y,z+depth*w);
                            uv.push(u,j/(rows-1));
                        }
                    });
                const upper=rows*cols;
                // With rows running +X and columns running +Z,
                // the prior top-skin winding pointed DOWN. Correct
                // the actual face orientation to face the upper wing;
                // the underside is reversed by the existing quad.
                const tri=(a,b,c)=>{
                    if(side>0)idx.push(a,c,b);
                    else idx.push(a,b,c);
                };
                const quad=(a,b,c,d)=>{tri(a,b,c);tri(c,b,d);};
                for(let j=0;j<rows-1;j++){
                    for(let k=0;k<cols-1;k++){
                        const a=j*cols+k,b=a+cols,
                            c=a+1,d=b+1;
                        quad(a,b,c,d);quad(a+upper,c+upper,b+upper,d+upper);
                    }
                    for(const k of [0,cols-1]){
                        const a=j*cols+k,b=a+cols;
                        quad(a,a+upper,b,b+upper);
                    }
                }
                for(const j of [0,rows-1])
                    for(let k=0;k<cols-1;k++){
                        const a=j*cols+k;
                        quad(a,a+1,a+upper,a+upper+1);
                    }
                const geo=new THREE.BufferGeometry();
                geo.setAttribute('position',
                    new THREE.Float32BufferAttribute(points,3));
                geo.setAttribute('uv',
                    new THREE.Float32BufferAttribute(uv,2));
                geo.setIndex(idx);geo.computeVertexNormals();
                const polished=sb07PolishLoftTopNormals(geo,rows,cols);
                sb07PolishedRoofNormalCounts.aftEngineBridge+=
                    polished.updated;
                emit(geo,'SECOND');geo.dispose();
            };
            // Unified dorsal fairing replaces alternating loose
            // surface rectangles with a single long body cap.
            box('HULL',0,.70,2.16,.90,.13,2.32);
            line('SECOND',[0,.79,1.08],[0,.79,3.19],.057);
            for(const side of [-1,1]){
                // Angular horizontal red lane markings            for(const side of [-1,1]){
                // Angular horizontal red lane markings follow the wing's
                // sweep; white top surfaces remain the dominant material.
                // Red race stripe is already a single extruded
                // wingDeckPlate; duplicate floating line overlays gone.
                // Two existing detached boxes become exactly two
                // physically conformal surfaces (SECOND body, RED paint).
                buildShoulderSkins(side);
                box('DARK',side*6.70,-.13,1.61,
                    1.08,.13,.39,0,side*.06);
                // Tall wings have a machined inner spar and layered
                // aerodynamic vents. Neither the wing nor its upright
                // silhouette moves or curls.
                line('SECOND',[side*7.71,.40,-.78],
                    [side*7.71,2.60,.21],.071);
                line('HULL',[side*7.77,.75,.69],
                    [side*7.77,2.42,.39],.060);
                for(let k=0;k<4;k++){
                    box(k===3?'RED':'DARK',side*7.80,
                        .70+k*.37,.72-k*.12,.055,.20,.24,
                        0,side*.04);
                }
                // Strong, bright upper fin edge helps the approved
                // silhouette read against a distant starfield.
                line('ORANGE',[side*7.72,2.87,.38],
                    [side*7.72,2.05,-.67],.092);
                line('SECOND',[side*7.73,.26,-1.29],
                    [side*7.73,1.32,-.90],.10);
                // A pair of full-length engineered wing rails replaces
                // sixteen detached decorative box fragments per wing.
                line('DARK',[side*2.30,-.052,1.38],
                    [side*6.15,-.052,1.72],.135);
                line('SECOND',[side*2.32,-.064,2.08],
                    [side*6.15,-.064,2.44],.067);
                // One contiguous inset nacelle service groove.
                box('DARK',side*2.34,.49,1.48,
                    .12,.045,2.10,0,side*.11);
                line('SECOND',[side*2.53,.42,.67],
                    [side*2.53,.42,2.47],.072);
                line('SECOND',[side*1.52,.94,.13],
                    [side*1.54,1.02,2.80],.065);
                // NEXT11C20U: original two box pieces remain two
                // materials, but are now a seated 3D fairing with one
                // roof-conformal paint ribbon instead of floating bars.
                buildIntegratedEngineSpine(side);
                // Exposed twin hyperdrive barrels: the visual detail
                // remains readable in BOTH chosen chase distances.
                cyl('DARK',side*1.80,-.25,3.88,1.05,4.08);
                cyl('SECOND',side*1.80,-.25,3.87,.88,3.67);
                for(let j=0;j<5;j++)
                    hoop(j%2?'SECOND':'ORANGE',
                        side*1.80,-.25,4.70+j*.252,
                        1.23-j*.04);
                hoop('ORANGE',side*1.80,-.25,5.97,1.15);
                hoop('HULL',side*1.80,-.25,6.05,1.28);
                cyl('PLASMA',side*1.80,-.25,6.11,.64,.11);
                hoop('PLASMA',side*1.80,-.25,6.19,.79);
                // Hollow flared nozzle, exposed longitudinal ribs and
                // machined segmented collar (not gun barrels).
                const nozzle=new THREE.CylinderGeometry(
                    .96,.73,.50,32,1,true);
                emit(nozzle,'SECOND',side*1.80,-.25,6.22,
                    1,1,1,Math.PI/2);
                nozzle.dispose();
                hoop('PLASMA',side*1.80,-.25,6.45,.73);
                // Ten radial stator vanes in each rear nozzle, backed
                // by existing luminous plasma (not extra propulsion).
                // All vane tips stay INSIDE the original nozzle envelope.
                for(let j=0;j<10;j++){
                    const a=j*Math.PI/5;
                    line(j%2?'SECOND':'DARK',[
                        side*1.80+Math.cos(a)*.21,
                        -.25+Math.sin(a)*.21,6.47
                    ],[
                        side*1.80+Math.cos(a)*.67,
                        -.25+Math.sin(a)*.67,6.47
                    ],.075);
                }
                cyl('SECOND',side*1.80,-.25,6.48,.17,.12);
                // The old six isolated recess blocks are one seamless
                // circular machine groove around the actual engine.
                hoop('DARK',side*1.80,-.25,6.31,.84);
                // Outer socket collar just ahead of the engine throat.
                hoop('DARK',side*1.80,-.25,5.72,.91);
                // Inset concentric throat layers add actual nozzle depth.
                hoop('SECOND',side*1.80,-.25,6.33,.95);
                hoop('DARK',side*1.80,-.25,6.51,.56);
                hoop('PLASMA',side*1.80,-.25,6.58,.38);
                for(let j=0;j<6;j++){
                    const a=j*Math.PI/3,
                        cx=side*1.80+Math.cos(a)*1.115,
                        cy=-.25+Math.sin(a)*1.115;
                    line('SECOND',[cx,cy,2.55],[cx,cy,4.65],.078);
                }
                // The old 8 petals + 12 thermal blocks + 6 chips
                // per motor become three continuous annular machined
                // bands, leaving the 10 real load-bearing stators.
                // Preserve two distinct inner machining rings. The
                // old orange ring at z=6.02/r=1.07 duplicated the
                // adjacent, already-existing orange z=5.97/r=1.15
                // collar and overlapped its torus tube. Removed.
                hoop('SECOND',side*1.80,-.25,5.82,1.12);
                hoop('DARK',side*1.80,-.25,5.53,.97);
                // Connected engine-to-wing aerodynamic shroud
                // replaces seven floating exhaust cover chips.
                // Original one box replaced one contoured bridge.
                buildAftWingBridge(side);
                line('ORANGE',[side*2.50,-.050,1.28],
                    [side*5.0,-.050,2.22],.056);
                // Blue navigation line + inset unlit trailing groove:                // Blue navigation line + inset unlit trailing groove:
                // readable from the #1 cinematic chase and closer #2.
                line('PLASMA',[side*6.45,-.11,1.94],
                    [side*7.27,-.09,2.13],.049);
                line('DARK',[side*5.52,.045,2.01],
                    [side*6.96,.045,2.18],.082);
                box('PLASMA',side*7.31,.22,-.19,
                    .18,.13,.73);
            }
            // Two arched coolant ducts join the paired engine stations.
            // These are purely visual thermal manifolds, not weapons.
            for(const side of [-1,1]){
                // One physically continuous curved coolant tube in
                // place of two disconnected crossing rods.
                const coolantCurve=new THREE.CatmullRomCurve3([
                    new THREE.Vector3(side*.71,.54,3.32),
                    new THREE.Vector3(side*1.12,.68,3.47),
                    new THREE.Vector3(side*1.36,.73,3.65),
                    new THREE.Vector3(side*1.49,.67,4.21)
                ]);
                const coolant=new THREE.TubeGeometry(
                    coolantCurve,18,.065,10,false);
                emit(coolant,'SECOND');coolant.dispose();
                box('DARK',side*.75,.52,3.32,.26,.16,.44);
                box('ORANGE',side*.77,.62,3.36,.12,.045,.33);
            }
            // Narrow rear central heat exchanger, no gun muzzles or
            // offensive hardpoints on this race-only ship.
            // Consolidated rear heat exchanger: one dark core,
            // one machined cover and one amber interior heat strip.
            box('DARK',0,.32,4.0,1.08,.18,.85);
            box('SECOND',0,.44,4.02,.92,.065,.77);
            box('SECOND',0,-.34,3.18,1.44,.25,2.38);
            box('ORANGE',0,-.48,3.85,1.02,.055,.38);
            const mats=createZenitMaterials();
            const {balancedColorKeys,balancedColorVertexCount,balancedColorVertexByFamily,triangleCount}=buildZenitBatches(root,parts,mats);
            addZenitEngineHalos(root);
            // Retained only used reusable source primitives.
            for(const g of [cube,lineTube,tube,ring])g.dispose();
            root.userData.parts=partCount;
            root.userData.triangles=triangleCount;
            root.userData.materialBatches=root.children.length;
            root.userData.detailPass='NEXT11C20K';
            root.userData.paintSurfaceLift=.016;
            root.userData.flapSurfaceLift=.012;
            root.userData.rootLipSurfaceLift=.012;
            root.userData.duplicateEngineRingsRemoved=2;
            root.userData.overlapSurfaceAudit=true;
            root.userData.noseStripeHullStations=5;
            root.userData.noseStripeWidthSamples=3;
            root.userData.noseStripeSkinClearance=.018;
            root.userData.flushedWingShrouds=2;
            root.userData.colorHierarchy='SB07_BALANCED';
            root.userData.hullContourRevision='NEXT11C21U';
            root.userData.hullContourNewObjects=0;
            root.userData.hullContourVertexOnly=true;
            root.userData.raceRedFlowVersion='NEXT11C21C';
            root.userData.engineToneVersion='NEXT11C21D';
            root.userData.engineToneOriginalEnergy=true;
            root.userData.raceRedFlowOriginalGeometry=true;
            root.userData.colorHierarchyVersion='NEXT11C21B-E';
            root.userData.colorHierarchyFamilies=balancedColorKeys.slice();
            root.userData.colorHierarchyPigmentVertices=
                balancedColorVertexCount;
            root.userData.colorHierarchyByFamily=
                balancedColorVertexByFamily;
            root.userData.colorHierarchyNativeAA=true;
            root.userData.colorHierarchyDrawCallNeutral=true;
            root.userData.colorHierarchyNoExtraShipParts=true;
            root.userData.colorHierarchyOriginalMaterialHex=true;
            root.userData.pbrCeramicGunmetalSplit=true;
            root.userData.pbrFinishAtlasSize=128;
            root.userData.pbrFinishFamilies=['ceramic','gunmetal'];
            root.userData.pbrMaterialBatchCountUnchanged=7;
            root.userData.pbrRedFinishPreserved=true;
            root.userData.pbrOriginalMSAA=true;
            root.userData.pbrNoNewGeometry=true;
            root.userData.polishedNoseAndEngineRoofs=true;
            root.userData.noseRoofNormalCount=sb07RoofNormalCounts.nose;
            root.userData.engineRoofNormalCount=sb07RoofNormalCounts.engine;
            root.userData.noseHullSideWindingOutward=true;
            root.userData.engineSpineWindingOutward=true;
            root.userData.hullEndCapsUnchanged=true;
            root.userData.noseAndEnginePositionsUnchanged=true;
            root.userData.noseAndEngineNativeMSAA=true;
            root.userData.noseAndEngineOnlyNormalsAndWinding=true;
            root.userData.polishedLoftRoofNormals=true;
            root.userData.polishedLoftNormalCounts=[
                sb07PolishedRoofNormalCounts.wingRoot,
                sb07PolishedRoofNormalCounts.frontShoulder,
                sb07PolishedRoofNormalCounts.aftEngineBridge
            ];
            root.userData.polishedLoftNormalTypes=3;
            root.userData.aftBridgeWindingCorrected=true;
            root.userData.noNormalOverlayGeometry=true;
            root.userData.contouredFrontShoulders=2;
            root.userData.frontShoulderStations=5;
            root.userData.frontShoulderCrossSections=7;
            root.userData.frontShoulderPaintGrids=[9,3];
            root.userData.frontShoulderRedClearance=.012;
            root.userData.taperedAftWingBridges=2;
            root.userData.aftBridgeStations=5;
            root.userData.shoulderBoxesReplaced=4;
            root.userData.aftBoxesReplaced=2;
            root.userData.shoulderGeometryNoExtraPieces=true;
            root.userData.shoulderOriginalMSAA=true;
            root.userData.conformalWingPaintStrips=2;
            root.userData.wingPaintTessellation=[17,3];
            root.userData.wingPaintSurfaceY=-.096;
            root.userData.oldWingPaintExtrusionsReplaced=2;
            root.userData.inlaidFlapSeams=2;
            root.userData.oldFlapCylindersReplaced=2;
            root.userData.wingPaintOriginalMSAA=true;
            root.userData.wingPaintNoExtraPieces=true;
            root.userData.unifiedWingRootBridges=2;
            root.userData.wingRootBridgeStations=5;
            root.userData.wingRootBridgeColumns=6;
            root.userData.wingRootFormerSeamsReplaced=2;
            root.userData.wingRootNoAdditionalPieces=true;
            root.userData.wingRootPreservesOriginalMSAA=true;
            root.userData.contouredEngineSpines=2;
            root.userData.roofConformalSpineStripes=2;
            root.userData.engineSpineStations=6;
            root.userData.engineSpinePaintLift=.014;
            root.userData.engineSpineDetachedTipRemoved=true;
            root.userData.geometryPartReductionProtected=true;
            root.userData.unifiedNoseStripe=true;
            root.userData.integratedWingRootPanels=4;
            root.userData.integratedWingRootChannels=2;
            root.userData.continuousCanopyRails=2;
            root.userData.integratedWingRearRails=4;
            root.userData.integratedNacelleGrooves=2;
            root.userData.integratedAnnularBands=6;
            root.userData.connectedCoolantConduits=2;
            root.userData.consolidationPass=true;
            root.userData.minMachiningLineDiameter=.056;
            root.userData.boundedHaloOpacity=[.14,.38];
            root.userData.boundedHaloSize=[1.68,2.06];
            root.userData.reviewStudioCapture=true;
            root.userData.lineRadialSegments=16;
            root.userData.roundLineCount=roundLineCount;
            root.userData.engineBarrelSegments=32;
            root.userData.engineRimRadialSegments=40;
            root.userData.engineRimTubularSegments=10;
            root.userData.wingBevelSegments=4;
            root.userData.finBevelSegments=4;
            root.userData.deckBevelSegments=2;
            root.userData.canopyCrossSections=11;
            root.userData.haloMipmapped=true;
            root.userData.engineHaloCount=2;
            root.userData.engineHaloTextureSize=128;
            root.userData.nozzleRecesses=0;
            root.userData.sealedWingRootLines=2;
            root.userData.flushWingTopcoats=true;
            root.userData.recessedWingLouverPairs=2;
            root.userData.engineThroatRings=6;
            root.userData.thermalShieldSegments=0;
            root.userData.controlSurfacePanels=2;
            root.userData.engineStatorVanes=20;
            root.userData.bellySpars=4;
            root.userData.nacelleLouverPairs=2;
            root.userData.coolantManifolds=2;
            root.userData.aeroIntakes=2;
            root.userData.finStructuralPass=true;
            root.userData.cockpitClearcoat=.75;
            root.userData.thrustGlow=0;
            root.userData.facetedCanopy=true;
            root.userData.wingDeckPanels=14;
            root.userData.nozzleCrowns=2;
            root.userData.nozzlePetals=0;
            root.userData.sharedMicrofinish=true;
            root.userData.visualSpan=15.6;
            root.userData.maxTailFinY=2.9;
            h4Ship19Stats.raceParts=partCount;
            h4Ship19Stats.batches+=root.children.length;
            return root;
        }

