        function buildZenitEngineAndRear(emit,box,cyl,hoop,line,sb07RoofNormalCounts,sb07PolishedRoofNormalCounts) {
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
                // Blue navigation line + inset unlit trailing groove:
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
        }

