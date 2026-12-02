        function createZenitMaterials() {
            // NEXT11C21T — remove the visible 32px square lattice from
            // the EXISTING red-ribbon roughness map. The seven original
            // ship batches, all positions/normals/UVs, emissive/color,
            // 128px atlas size and shader/material count remain unchanged.
            // Continuous satin fibers replace checker-like plate joints,
            // preserving the paint's true existing 3D silhouette.
            const MAP1_C21T_RED_SATIN=Object.freeze({
                base:202,grit:.45,verticalFiber:3.1,diagonalFiber:1.2
            });
            const finish=document.createElement('canvas');
            finish.width=finish.height=128;
            const context=finish.getContext('2d'),
                pixels=context.createImageData(128,128);
            let seed=0x07a11ce;
            for(let y=0;y<128;y++)
                for(let x=0;x<128;x++){
                    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
                    // Same original deterministic LCG noise draw.
                    // Remove only the old perpendicular 32px grid
                    // seam; continuous short-wavelength satin brushing
                    // reads cleanly on the existing slim red wing paint.
                    const grit=((seed>>>28)-8)*
                            MAP1_C21T_RED_SATIN.grit,
                        brushed=MAP1_C21T_RED_SATIN.verticalFiber*
                                Math.sin(y*.43)+
                                MAP1_C21T_RED_SATIN.diagonalFiber*
                                Math.sin(x*.13+y*.09),
                        lum=Math.max(115,Math.min(245,Math.round(
                            MAP1_C21T_RED_SATIN.base+grit+brushed))),
                        at=(y*128+x)*4;
                    pixels.data[at]=lum;
                    pixels.data[at+1]=lum;
                    pixels.data[at+2]=lum;
                    pixels.data[at+3]=255;
                }
            context.putImageData(pixels,0,0);
            const fineFinish=new THREE.CanvasTexture(finish);
            fineFinish.name='SB07_C21T_ORIGINAL_RED_SATIN_COAT';
            // THREE r128 Texture does not initialize userData by default.
            fineFinish.userData={visualOnly:true,surfaceRevision:'NEXT11C21T'};
            fineFinish.wrapS=fineFinish.wrapT=THREE.RepeatWrapping;
            fineFinish.anisotropy=4;
            fineFinish.generateMipmaps=true;
            fineFinish.minFilter=THREE.LinearMipmapLinearFilter;
            fineFinish.magFilter=THREE.LinearFilter;
            // NEXT11C21A: two genuinely distinct PBR micro-finishes
            // for EXISTING silver-ceramic and gunmetal model batches.
            // Previously both inherited the identical 32px grid
            // texture, which read as checker-like material shading.
            // New ceramic satin micrograin and longitudinal brushed
            // gunmetal use no extra geometry and leave RED untouched.
            const makeSurfaceFinish=(variant)=>{
                const canvas=document.createElement('canvas');
                canvas.width=canvas.height=128;
                const ctx=canvas.getContext('2d');
                const image=ctx.createImageData(128,128);
                let noise=variant==='ceramic'?0x21a07c3:0x21a0451;
                for(let y=0;y<128;y++){
                    for(let x=0;x<128;x++){
                        noise=(Math.imul(noise,1664525)+1013904223)>>>0;
                        const rand=((noise>>>25)&127)-63;
                        const grain=variant==='ceramic'?rand*.052:rand*.105;
                        const fiber=variant==='ceramic'?
                          1.5*Math.sin(x*.27+y*.035):
                          6*Math.sin(y*.74)+2.6*Math.sin(y*1.48);
                        const lum=Math.max(145,Math.min(246,Math.round(
                          (variant==='ceramic'?226:203)+grain+fiber)));
                        const at=4*(y*128+x);
                        image.data[at]=lum;image.data[at+1]=lum;
                        image.data[at+2]=lum;image.data[at+3]=255;
                    }
                }
                ctx.putImageData(image,0,0);
                const finishMap=new THREE.CanvasTexture(canvas);
                finishMap.wrapS=finishMap.wrapT=THREE.RepeatWrapping;
                finishMap.anisotropy=4;
                finishMap.generateMipmaps=true;
                finishMap.minFilter=THREE.LinearMipmapLinearFilter;
                finishMap.magFilter=THREE.LinearFilter;
                return finishMap;
            };
            const satinCeramicFinish=makeSurfaceFinish('ceramic'),
                brushedGunmetalFinish=makeSurfaceFinish('gunmetal');
            const mats={
                HULL:new THREE.MeshPhysicalMaterial({
                    name:'SB07_SILVER_CERAMIC',
                    // Keep original silver-white shade and geometry.
                    // Satin ceramic catches smooth broad highlights.
                    color:0xdbe4ea,metalness:.47,roughness:.34,
                    roughnessMap:satinCeramicFinish,
                    bumpMap:satinCeramicFinish,bumpScale:.006,
                    clearcoat:.30,clearcoatRoughness:.23,
                    // Preserve exact user-approved legacy ceramic glow:
                    // changing this breaks original art baseline.
                    emissive:0x97a7ba,emissiveIntensity:.20,
                    side:THREE.DoubleSide}),
                SECOND:new THREE.MeshPhysicalMaterial({
                    name:'SB07_GUNMETAL_SUBFRAME',
                    // Brushed gunmetal distinct from pearl ceramic.
                    color:0x566675,metalness:.76,roughness:.44,
                    roughnessMap:brushedGunmetalFinish,
                    bumpMap:brushedGunmetalFinish,bumpScale:.010,
                    clearcoat:.12,clearcoatRoughness:.40,
                    emissive:0x1d2a35,emissiveIntensity:.13,
                    side:THREE.DoubleSide}),
                RED:new THREE.MeshStandardMaterial({
                    name:'SB07_RACING_RED',
                    color:0xc43838,metalness:.43,roughness:.47,
                    roughnessMap:fineFinish,
                    emissive:0x631717,emissiveIntensity:.29,
                    side:THREE.DoubleSide}),
                DARK:new THREE.MeshStandardMaterial({
                    name:'SB07_RECESSED_MECHANICS',
                    color:0x15202c,metalness:.66,roughness:.58,
                    side:THREE.DoubleSide}),
                GLASS:new THREE.MeshPhysicalMaterial({
                    name:'SB07_SMOKED_BLUE_COCKPIT',
                    color:0x18394f,metalness:.64,roughness:.13,
                    clearcoat:.75,clearcoatRoughness:.12,
                    emissive:0x0b435d,emissiveIntensity:.38,
                    side:THREE.DoubleSide}),
                ORANGE:new THREE.MeshBasicMaterial({
                    name:'SB07_ENGINE_AMBER',color:0xfaa15d,
                    toneMapped:false,side:THREE.DoubleSide}),
                PLASMA:new THREE.MeshBasicMaterial({
                    name:'SB07_BLUE_PLASMA',color:0x6dd9ff,
                    toneMapped:false,side:THREE.DoubleSide})
            };
            return mats;
        }

