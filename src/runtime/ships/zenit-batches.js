        function buildZenitBatches(root,parts,mats) {
            // NEXT11C21B-E: BALANCED color hierarchy without new
            // parts or changing the seven material base-color hexes.
            // Existing silver, gunmetal, racing red and dark machinery
            // are painted using continuous geometry vertex pigment.
            const balancedColorKeys=['HULL','SECOND','RED','DARK'];
            const pigmentClamp=v=>Math.max(0,Math.min(1,v));
            const balancedTint=(key,x,y,z)=>{
                const wing=pigmentClamp((Math.abs(x)-1.05)/6.4),
                    nose=pigmentClamp((-z-1)/8),
                    engine=pigmentClamp((z-1.1)/5.5)*
                        pigmentClamp((Math.abs(x)-.8)/1.1),
                    roof=pigmentClamp((y+.18)/1.2);
                // Smoothstep prevents a visible dark band at
                // wing roots; cool ceramic pigment develops only on
                // the outward sweep of the existing white aerofoil.
                const wingEdge=wing*wing*(3-2*wing);
                if(key==='HULL')return [
                    .975+.025*nose+.010*roof-.105*wingEdge-.022*engine,
                    .982+.018*nose+.009*roof-.075*wingEdge-.012*engine,
                    .995+.015*nose+.008*roof-.040*wingEdge-.006*engine
                ];
                // NEXT11C21D: smooth engine-shroud machining finish.
                // Blue steel deepens ONLY where existing SECOND metal
                // surrounds the thruster; plasma/amber stay untouched.
                const engineSmooth=engine*engine*(3-2*engine);
                if(key==='SECOND')return [
                    .870+.040*roof+.018*wing-.068*engineSmooth,
                    .925+.035*roof-.045*engineSmooth,
                    1.040+.018*roof+.010*engineSmooth
                ];
                // NEXT11C21C: race RED now carries a continuous
                // front-to-outboard flow along EXISTING painted strips.
                // The root/nose stays refined; outer forward sweeps
                // become more saturated without a hard color band.
                // No new mesh, decal, material, or draw call.
                if(key==='RED'){
                    const sweep=wingEdge*pigmentClamp((3-z)/7);
                    return [
                        .985+.010*nose+.009*sweep,
                        .755-.034*nose-.058*sweep+.008*roof,
                        .780-.032*nose-.058*sweep+.006*roof
                    ];
                }
                if(key==='DARK')return [
                    .925+.035*roof-.030*engineSmooth,
                    .975+.020*engineSmooth,
                    1.035+.024*engineSmooth
                ];
                return [1,1,1];
            };
            // NEXT11C21U — silhouette clarification on the EXISTING
            // silver-ceramic HULL vertex pigments only. 189 original
            // parts/7 merged batches, UVs, geometry, original red and
            // gunmetal colors, PBR materials, camera and lights unchanged.
            // Original surface normals already know which facets are
            // roof-lit versus lower/outer wing fairings. Grade these
            // pigments rather than drawing extra edge outlines.
            const MAP1_C21U_HULL_CONTOUR=Object.freeze({
                roofLift:.050,sideDepth:.070,
                outboardDepth:.055,shoulderDepth:.016,
                minPigment:.795,maxPigment:1.080
            });
            const sb07HullContourTint=(rgb,x,ny)=>{
                const outboard=pigmentClamp((Math.abs(x)-1.65)/5.6);
                const smoothWing=outboard*outboard*(3-2*outboard);
                const roof=pigmentClamp((ny+.12)/1.00);
                const side=pigmentClamp((.72-ny)/1.45);
                const shoulder=pigmentClamp((Math.abs(x)-1.9)/2.7)*
                    (1-smoothWing);
                const shade=MAP1_C21U_HULL_CONTOUR.sideDepth*side+
                    MAP1_C21U_HULL_CONTOUR.outboardDepth*smoothWing+
                    MAP1_C21U_HULL_CONTOUR.shoulderDepth*shoulder;
                const lift=MAP1_C21U_HULL_CONTOUR.roofLift*roof*
                    (1-.55*smoothWing);
                const clamp=(n)=>Math.max(
                    MAP1_C21U_HULL_CONTOUR.minPigment,
                    Math.min(MAP1_C21U_HULL_CONTOUR.maxPigment,n)
                );
                // Slightly cooler, physically sensible roof contrast.
                // Continuous ramps prevent seams through curved wings.
                return [
                    clamp(rgb[0]*(1+lift*.98-shade)),
                    clamp(rgb[1]*(1+lift*.90-shade*.91)),
                    clamp(rgb[2]*(1+lift*.76-shade*.82))
                ];
            };
            for(const key of balancedColorKeys)
                mats[key].vertexColors=true;
            let balancedColorVertexCount=0;
            const balancedColorVertexByFamily={
                HULL:0,SECOND:0,RED:0,DARK:0
            };
            let triangleCount=0;
            for(const [key,batch] of Object.entries(parts)){
                let count=0;
                for(const g of batch)count+=g.getAttribute('position').count;
                if(!count)throw new Error('SB-07 missing '+key+' geometry');
                const pos=new Float32Array(count*3),
                    normal=new Float32Array(count*3),
                    uv=new Float32Array(count*2);
                let pOffset=0,uOffset=0;
                for(const g of batch){
                    const pa=g.getAttribute('position'),
                        na=g.getAttribute('normal'),
                        ua=g.getAttribute('uv');
                    pos.set(pa.array,pOffset);
                    normal.set(na.array,pOffset);
                    uv.set(ua.array,uOffset);
                    pOffset+=pa.array.length;uOffset+=ua.array.length;
                    g.dispose();
                }
                const geometry=new THREE.BufferGeometry();
                geometry.setAttribute('position',
                    new THREE.BufferAttribute(pos,3));
                geometry.setAttribute('normal',
                    new THREE.BufferAttribute(normal,3));
                geometry.setAttribute('uv',
                    new THREE.BufferAttribute(uv,2));
                if(balancedColorKeys.includes(key)){
                    const pigment=new Float32Array(count*3);
                    for(let i=0;i<count;i++){
                        const original=balancedTint(key,
                            pos[i*3],pos[i*3+1],pos[i*3+2]);
                        const tint=key==='HULL'?
                            sb07HullContourTint(original,
                                pos[i*3],normal[i*3+1]):original;
                        pigment[i*3]=tint[0];
                        pigment[i*3+1]=tint[1];
                        pigment[i*3+2]=tint[2];
                    }
                    geometry.setAttribute('color',
                        new THREE.BufferAttribute(pigment,3));
                    balancedColorVertexCount+=count;
                    balancedColorVertexByFamily[key]=count;
                }
                geometry.computeBoundingSphere();
                const mesh=new THREE.Mesh(geometry,mats[key]);
                mesh.name='NEXT11C20_SB07_'+key;
                mesh.userData.visualOnly=true;
                mesh.userData.noCollider=true;
                root.add(mesh);
                triangleCount+=count/3;
            }
            return {balancedColorKeys,balancedColorVertexCount,balancedColorVertexByFamily,triangleCount};
        }

