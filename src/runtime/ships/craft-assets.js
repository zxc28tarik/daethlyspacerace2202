        // GFX-05: real 3D aeroplane/spacecraft silhouettes, distinct pilot
        // liveries, intact gameplay hit spheres. All geometry and materials
        // are reusable GPU assets, built only once before the race starts.
        const h4Gfx05Stats={models:0,player:0,racers:0,hunters:0,
            materialVariants:0,sharedGeometries:0,
            wingSurfaces:0,enginePairs:0,animationFrames:0,
            damageActivations:0,visualOnly:true};
        const h4Gfx05SharedGeometries=new Set();
        const h4Gfx05SharedMaterials=new Set();
        const h4Gfx05TrackGeometry=geo=>{
            h4Gfx05SharedGeometries.add(geo);
            h4Gfx05Stats.sharedGeometries=h4Gfx05SharedGeometries.size;
            return geo;
        };
        const h4Gfx05TrackMaterial=mat=>{
            h4Gfx05SharedMaterials.add(mat);
            return mat;
        };
        function h4Gfx05LongHull(){
            // Hand-authored ring section topology gives a clean faceted prow,
            // raised cockpit shoulders and narrowed twin-nozzle stern.
            const sections=[
                [-6.60,.08,.08,.12],
                [-5.15,.34,.22,.02],
                [-3.65,.92,.32,-.04],
                [-1.85,1.34,.45,-.09],
                [.30,1.46,.48,-.12],
                [2.10,1.27,.46,-.09],
                [3.85,.90,.36,-.05],
                [4.60,.56,.29,-.06]
            ];
            const sides=12,xyz=[],uv=[],index=[];
            for(let j=0;j<sections.length;j++){
                const [z,width,height,cy]=sections[j];
                for(let k=0;k<sides;k++){
                    const theta=k/sides*Math.PI*2;
                    const facet=1+.043*Math.cos(4*theta+j*.33);
                    xyz.push(width*Math.cos(theta)*facet,
                        cy+height*Math.sin(theta)*(Math.sin(theta)>0?1.10:.76),z);
                    uv.push(k/sides,j/(sections.length-1));
                }
            }
            for(let j=0;j<sections.length-1;j++)for(let k=0;k<sides;k++){
                const n=(k+1)%sides,a=j*sides+k,b=j*sides+n,
                    c=(j+1)*sides+n,d=(j+1)*sides+k;
                index.push(a,b,c,a,c,d);
            }
            const geometry=new THREE.BufferGeometry();
            geometry.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
            geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
            geometry.setIndex(index);geometry.computeVertexNormals();
            return geometry;
        }
        function h4Gfx05WingGeometry(sign){
            const outline=new THREE.Shape();
            const points=[
                [1.05,-2.40],[2.35,-2.88],[6.75,-.88],[8.35,.95],
                [8.0,1.56],[5.65,.96],[3.60,2.48],[1.28,2.13]
            ];
            points.forEach(([x,z],i)=>{
                const px=x*sign;
                if(i===0)outline.moveTo(px,z);
                else outline.lineTo(px,z);
            });
            outline.closePath();
            const geo=new THREE.ExtrudeGeometry(outline,{
                depth:.22,steps:1,bevelEnabled:true,
                bevelThickness:.045,bevelSize:.06,bevelSegments:1,
                curveSegments:1
            });
            geo.rotateX(Math.PI/2);geo.translate(0,-.10,0);
            geo.computeVertexNormals();return geo;
        }
        function h4Gfx05WingPaintGeometry(sign){
            // Broad identification paint follows the sweep angle and really
            // hugs the upper wing; one separate close-to-surface 3D insert.
            const outline=new THREE.Shape();
            const points=[
                [2.05,-1.80],[3.32,-1.92],[6.95,.18],
                [6.25,.47],[3.68,.80],[2.48,.26]
            ];
            points.forEach(([x,z],i)=>{
                if(i===0)outline.moveTo(x*sign,z);
                else outline.lineTo(x*sign,z);
            });
            outline.closePath();
            const geometry=new THREE.ExtrudeGeometry(outline,{
                depth:.065,steps:1,bevelEnabled:false,curveSegments:1
            });
            geometry.rotateX(Math.PI/2);
            geometry.translate(0,.16,0);
            geometry.computeVertexNormals();
            return geometry;
        }
        function h4Gfx05FinGeometry(){
            const shape=new THREE.Shape();
            shape.moveTo(0,0);shape.lineTo(-.24,2.70);
            shape.lineTo(.70,2.15);shape.lineTo(1.35,-.20);
            shape.closePath();
            const geo=new THREE.ExtrudeGeometry(shape,{
                depth:.12,bevelEnabled:true,bevelSize:.035,
                bevelThickness:.02,bevelSegments:1
            });
            geo.rotateY(Math.PI/2);geo.computeVertexNormals();return geo;
        }
        const H4_GFX05_GEO=Object.freeze({
            hull:h4Gfx05TrackGeometry(h4Gfx05LongHull()),
            wingLeft:h4Gfx05TrackGeometry(h4Gfx05WingGeometry(-1)),
            wingRight:h4Gfx05TrackGeometry(h4Gfx05WingGeometry(1)),
            paintLeft:h4Gfx05TrackGeometry(h4Gfx05WingPaintGeometry(-1)),
            paintRight:h4Gfx05TrackGeometry(h4Gfx05WingPaintGeometry(1)),
            canopy:h4Gfx05TrackGeometry(new THREE.SphereGeometry(1,18,12)),
            nozzle:h4Gfx05TrackGeometry(new THREE.CylinderGeometry(.72,.85,1,12,1)),
            ring:h4Gfx05TrackGeometry(new THREE.TorusGeometry(.65,.105,8,22)),
            fin:h4Gfx05TrackGeometry(h4Gfx05FinGeometry()),
            spine:h4Gfx05TrackGeometry(new THREE.BoxGeometry(1,1,1)),
            lamp:h4Gfx05TrackGeometry(new THREE.SphereGeometry(.42,8,6)),
            scorch:h4Gfx05TrackGeometry(new THREE.PlaneGeometry(1,1))
        });
        const h4Gfx05Paint=[
            // C19B: B-04's existing PLAYER carrier uses the same dark
            // gunmetal / amber language as its newly sculpted outer armor.
            // Rival palettes 1..5 and hunter palettes 6..7 are unchanged.
            [0x53697b,0xe19a64,0xffaa68],
            [0x8c9eaf,0xf27c50,0xffc27c],
            [0xb4adb6,0x7e6fcb,0xc0a6ff],
            [0xc1d6d3,0x13a88e,0x52e9be],
            [0xb8ae9d,0xd44446,0xff9b82],
            [0x9daab4,0x4784ff,0x96d3ff],
            [0x6c7680,0xd38c4e,0xffb16e],
            [0x616971,0xb53231,0xff6c52]
        ];

        // GFX-05B: neutral colour, subtle stamped normal relief, and
        // independent roughness maps. Generated once; all 14 Map4 aircraft
        // reuse exactly these GPU textures with their own livery colours.
        const h4Gfx05bStats={
            atlasSets:0,textures:0,palettes:0,normalStrength:.29,
            mapsShared:true,details:0,drawCallIncreasePerCraft:4,
            map1Isolated:true
        };
        function h4Gfx05bTextures(){
            const sz=256;
            const color=document.createElement('canvas'),
                normal=document.createElement('canvas'),
                rough=document.createElement('canvas');
            for(const c of [color,normal,rough])c.width=c.height=sz;
            const colorCtx=color.getContext('2d'),
                normalCtx=normal.getContext('2d'),
                roughCtx=rough.getContext('2d');
            const albedo=colorCtx.createImageData(sz,sz),
                normals=normalCtx.createImageData(sz,sz),
                roughness=roughCtx.createImageData(sz,sz);
            const height=new Float32Array(sz*sz);
            const noise=(x,y)=>{
                let n=(Math.imul(x+23,374761393)+Math.imul(y+79,668265263))|0;
                n=Math.imul(n^(n>>>13),1274126177);
                return ((n^(n>>>16))>>>0)/4294967295;
            };
            const lines=(v,parts)=>{
                const f=(v*parts)%1;
                return Math.min(f,1-f);
            };
            // Uniform base tint can be multiplied by each pilot livery.
            // Intermittent seams and dent fields avoid repeated zebra bands.
            for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){
                const u=x/sz,v=y/sz,q=y*sz+x,i=q*4;
                const coarse=(noise(Math.floor(x/18),Math.floor(y/19))-.5);
                const tiny=noise(x,y)-.5;
                const seam=lines(u,7)<.012||lines(v,9)<.009;
                const joint=seam&&noise(Math.floor(x/37),Math.floor(y/27))>.27;
                const wear=Math.pow(Math.max(0,noise(Math.floor(x/8),
                    Math.floor(y/9))-.56),2.0)*1.15;
                const brush=.012*Math.sin(u*140.0+v*16.0);
                const stain=.065*Math.max(0,coarse+.13);
                const delta=coarse*.085+tiny*.032+brush-stain-wear-
                    (joint?.11:0);
                const k=THREE.MathUtils.clamp(.86+delta,.52,1.0);
                const neutral=[216,226,234];
                for(let c=0;c<3;c++)
                    albedo.data[i+c]=Math.round(neutral[c]*k);
                albedo.data[i+3]=255;
                const rough=THREE.MathUtils.clamp(.44+coarse*.12+
                    tiny*.06+wear*.50+(joint?.21:0),.17,.88);
                const rc=Math.round(rough*255);
                roughness.data[i]=roughness.data[i+1]=roughness.data[i+2]=rc;
                roughness.data[i+3]=255;
                height[q]=coarse*.05+tiny*.021-
                    (joint?.075:0)-wear*.12;
            }
            for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){
                const q=y*sz+x,i=q*4;
                const left=height[y*sz+((x+sz-1)%sz)],
                    right=height[y*sz+((x+1)%sz)];
                const up=height[((y+sz-1)%sz)*sz+x],
                    down=height[((y+1)%sz)*sz+x];
                const dx=(right-left)*1.75,dy=(down-up)*1.75;
                const inv=1/Math.sqrt(dx*dx+dy*dy+1);
                normals.data[i]=Math.round((-.5*dx*inv+.5)*255);
                normals.data[i+1]=Math.round((-.5*dy*inv+.5)*255);
                normals.data[i+2]=Math.round((.5*inv+.5)*255);
                normals.data[i+3]=255;
            }
            colorCtx.putImageData(albedo,0,0);
            normalCtx.putImageData(normals,0,0);
            roughCtx.putImageData(roughness,0,0);
            const make=(canvas,name,srgb)=>{
                const tex=new THREE.CanvasTexture(canvas);
                tex.name=name;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
                tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
                tex.encoding=srgb?THREE.sRGBEncoding:THREE.LinearEncoding;
                return tex;
            };
            h4Gfx05bStats.atlasSets=1;h4Gfx05bStats.textures=3;
            return Object.freeze({
                albedo:make(color,'MAP4_GFX05B_PAINT_ALBEDO',true),
                normal:make(normal,'MAP4_GFX05B_STAMPED_NORMAL',false),
                roughness:make(rough,'MAP4_GFX05B_WEAR_ROUGHNESS',false)
            });
        }
        const h4Gfx05bMaps=h4Gfx05bTextures();
        const H4_GFX05_MAT=Object.freeze(h4Gfx05Paint.map((tones,i)=>{
            const [paint,trim,heat]=tones;
            const make=(color,roughness,metalness,emissive=0)=>{
                const material=new THREE.MeshStandardMaterial({
                    map:h4Gfx05bMaps.albedo,
                    normalMap:h4Gfx05bMaps.normal,
                    roughnessMap:h4Gfx05bMaps.roughness,
                    normalScale:new THREE.Vector2(.29,.29),
                    color,roughness,metalness,
                    emissive,emissiveIntensity:emissive?.35:0,
                    side:THREE.DoubleSide
                });
                return h4Gfx05TrackMaterial(material);
            };
            const result={
                hull:make(paint,.39,.67),
                // A true opaque body-color livery across the entire upper
                // wing is more legible from actual chase-camera distance.
                wing:h4Gfx05TrackMaterial(new THREE.MeshStandardMaterial({
                    map:h4Gfx05bMaps.albedo,
                    normalMap:h4Gfx05bMaps.normal,
                    roughnessMap:h4Gfx05bMaps.roughness,
                    normalScale:new THREE.Vector2(.23,.23),
                    color:trim,metalness:.52,roughness:.58,
                    side:THREE.DoubleSide
                })),
                trim:h4Gfx05TrackMaterial(new THREE.MeshStandardMaterial({
                    color:trim,metalness:.36,roughness:.43,
                    emissive:trim,emissiveIntensity:.18,
                    side:THREE.DoubleSide
                })),
                rail:make(0x253847,.28,.68),
                canopy:h4Gfx05TrackMaterial(new THREE.MeshStandardMaterial({
                    color:0x1c5269,metalness:.48,roughness:.14,
                    emissive:0x0e5271,emissiveIntensity:.38
                })),
                glow:h4Gfx05TrackMaterial(new THREE.MeshBasicMaterial({
                    color:heat,transparent:true,opacity:.86
                })),
                scorch:h4Gfx05TrackMaterial(new THREE.MeshBasicMaterial({
                    color:0x272528,transparent:true,opacity:.46,
                    depthWrite:false,side:THREE.DoubleSide
                }))
            };
            h4Gfx05Stats.materialVariants++;
            h4Gfx05bStats.palettes++;
            return result;
        }));

