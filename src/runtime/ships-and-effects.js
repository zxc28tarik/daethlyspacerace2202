        const playerRig = new THREE.Group();
        scene.add(playerRig);

        // 1. Şahıs Köşe Lazer Taretleri (Görseldeki Sol/Sağ Alt Silahlar)
        const turretGroup = new THREE.Group();
        const gunMetalMat = new THREE.MeshStandardMaterial({ color: 0x3a465e, metalness: 0.8, roughness: 0.3, flatShading: true });
        const gunGlowMat = new THREE.MeshBasicMaterial({ color: 0x00f3ff });

        function createCornerTurret(isLeft) {
            const t = new THREE.Group();
            const housing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 6.5), gunMetalMat);
            const barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 6.5, 8), gunMetalMat);
            barrel1.rotation.x = Math.PI / 2;
            barrel1.position.set(isLeft ? 0.5 : -0.5, 0.3, -3.5);
            const barrel2 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 6.5, 8), gunMetalMat);
            barrel2.rotation.x = Math.PI / 2;
            barrel2.position.set(isLeft ? -0.5 : 0.5, -0.2, -3.5);

            const tip = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 2.2), gunGlowMat);
            tip.position.set(0, 0.65, -2.5);
            t.add(housing, barrel1, barrel2, tip);
            t.position.set(isLeft ? -5.8 : 5.8, -3.9, -6.2);
            return t;
        }
        const leftTurret = createCornerTurret(true);
        const rightTurret = createCornerTurret(false);
        turretGroup.add(leftTurret, rightTurret);
        playerRig.add(turretGroup);

        // 3. Şahıs FX-01 GeoSword Uzay Gemisi
        const geoSwordMesh = new THREE.Group();
        const shipHullMat = new THREE.MeshStandardMaterial({ color: 0xe6f0ff, metalness: 0.6, roughness: 0.3, flatShading: true });
        const shipAccentMat = new THREE.MeshStandardMaterial({ color: 0x0066ff, metalness: 0.5, roughness: 0.4, flatShading: true });
        const cockpitMat = new THREE.MeshBasicMaterial({ color: 0x00ffcc });

        const noseCone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 9, 4), shipHullMat);
        noseCone.rotation.x = -Math.PI / 2;
        noseCone.rotation.y = Math.PI / 4;
        const cockpit = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 0), cockpitMat);
        cockpit.scale.set(0.8, 0.55, 2.1);
        cockpit.position.set(0, 0.65, 1.2);

        const mainWings = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.3, 4.2), shipAccentMat);
        mainWings.position.set(0, 0, 2.6);

        const wingTipL = new THREE.Mesh(new THREE.ConeGeometry(0.6, 5, 3), shipHullMat);
        wingTipL.rotation.x = -Math.PI / 2;
        wingTipL.position.set(-6.2, 0, 2.0);
        const wingTipR = wingTipL.clone();
        wingTipR.position.x = 6.2;

        const thrusterGlow = new THREE.Mesh(
            new THREE.SphereGeometry(1.15, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0x00ffff })
        );
        thrusterGlow.position.set(0, 0, 4.8);

        geoSwordMesh.add(noseCone, cockpit, mainWings, wingTipL, wingTipR, thrusterGlow);
        geoSwordMesh.position.set(0, -1.8, -9.2);
        geoSwordMesh.visible = false;
        playerRig.add(geoSwordMesh);


        // VQ03: a true swept-forward ship hull + fins. No change to
        // hit radius, pilot AI, coordinates or normal Map1 craft.
        const h4CraftArtStats={sweptWings:0,ventralFins:0};
        function h4SweptWingGeometry(span,depth){
            const outline=new THREE.Shape();
            outline.moveTo(0,-depth*.45);
            outline.lineTo(span*.22,-depth*.67);
            outline.lineTo(span*.82,-depth*.22);
            outline.lineTo(span,depth*.10);
            outline.lineTo(span*.73,depth*.47);
            outline.lineTo(span*.34,depth*.20);
            outline.lineTo(0,depth*.42);
            outline.closePath();
            const geo=new THREE.ExtrudeGeometry(outline,{
                depth:.18,steps:1,bevelEnabled:true,
                bevelSize:.065,bevelThickness:.08,bevelSegments:1
            });
            geo.translate(0,0,-.09);
            geo.rotateX(Math.PI/2);
            geo.computeVertexNormals();
            return geo;
        }
        function h4AddSweptFins(group,materials,span=7,depth=5){
            for(const side of [-1,1]){
                const geo=h4SweptWingGeometry(span,depth);
                if(side<0)geo.scale(-1,1,1);
                const wing=new THREE.Mesh(geo,materials.hull);
                wing.position.set(0,-.18,0);
                wing.rotation.y=side*.06;
                wing.name='VQ03_SCULPTED_WING';
                group.add(wing);
                const band=new THREE.Mesh(
                    new THREE.BoxGeometry(.13,.11,depth*.52),materials.trim);
                band.position.set(side*span*.78,-.04,-depth*.09);
                band.rotation.y=side*.25;
                band.name='VQ03_WING_EDGE_LIGHT';
                group.add(band);
                h4CraftArtStats.sweptWings++;
            }
            for(const side of [-1,1]){
                const fin=new THREE.Mesh(new THREE.ConeGeometry(.6,2.3,5),
                    materials.hull);
                fin.position.set(side*2.1,1.4,-3.2);
                fin.rotation.z=side*.32;
                fin.name='VQ03_VENTRAL_FIN';
                group.add(fin);
                h4CraftArtStats.ventralFins++;
            }
        }
        // Map4-specific 3D detail kit. Does not alter the approved Map1 craft.
        const h4GeoSwordArt=new THREE.Group();
        h4GeoSwordArt.name='MAP4_GEOSWORD_ART';
        h4GeoSwordArt.visible=false;
        const h4PlayerGlass=new THREE.MeshStandardMaterial({
            color:0x246083,metalness:.8,roughness:.12,
            emissive:0x0d5078,emissiveIntensity:.48});
        const h4PlayerTrim=new THREE.MeshStandardMaterial({
            map:h4SurfaceMaps.steel,color:0xd7e8f1,metalness:.7,roughness:.27});
        const h4ShipLight=new THREE.MeshBasicMaterial({color:0x6ff9ff});
        function h4PlayerDetail(geo,mat,x,y,z,sx,sy,sz){
            const part=new THREE.Mesh(geo,mat);part.position.set(x,y,z);
            part.scale.set(sx,sy,sz);h4GeoSwordArt.add(part);return part;
        }
        h4PlayerDetail(new THREE.SphereGeometry(1,14,8),h4PlayerGlass,
            0,.83,.7,1.1,.58,2.3);
        h4PlayerDetail(new THREE.BoxGeometry(1,1,1),h4PlayerTrim,
            0,-.26,1.5,3,.65,8);
        for(const side of [-1,1]){
            h4PlayerDetail(new THREE.BoxGeometry(1,1,1),h4PlayerTrim,
                side*4.9,.22,2.2,3.2,.26,2.5).rotation.z=side*.11;
            h4PlayerDetail(new THREE.BoxGeometry(1,1,1),h4ShipLight,
                side*6.1,.46,2.0,.23,.14,2.2);
            h4PlayerDetail(new THREE.TorusGeometry(.70,.12,6,14),h4ShipLight,
                side*1.5,-.20,4.5,1,1,1);
        }
        h4AddSweptFins(h4GeoSwordArt,{hull:h4PlayerTrim,trim:h4ShipLight},6.4,5.2);
        geoSwordMesh.add(h4GeoSwordArt);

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

        // GFX-05C: twenty-eight real 3D tapered heat wakes across the player,
        // five pilots and eight hunter craft in ONE instanced draw-call.
        // In Map4 this replaces the old rectangular 17m racer streaks; Map1
        // keeps its original approved speed trails and visual identity.
        const H4_GFX05C_LIMIT=28;
        const h4Gfx05cStats={
            capacity:H4_GFX05C_LIMIT,models:1,textureCount:1,
            activeInstances:0,updates:0,resets:0,
            burstInstances:0,drawCalls:1,
            visualOnly:true,vertexCount:0,sharedColorWrites:0
        };
        const h4Gfx05cPalette=Object.freeze(h4Gfx05Paint.map((colors)=>{
            return new THREE.Color(colors[2]);
        }));
        function h4Gfx05cHeatTexture(){
            const size=128,canvas=document.createElement('canvas');
            canvas.width=canvas.height=size;
            const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(size,size);
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                const u=x/(size-1),v=y/(size-1);
                const shell=.87+.11*Math.cos(u*Math.PI*4.0);
                const scallop=.055*Math.sin(u*21.1+v*36.0)+
                    .035*Math.sin(u*40.3-v*8.6);
                const fade=Math.sin(Math.PI*Math.pow(v,.76));
                const glow=THREE.MathUtils.clamp(fade*(shell+scallop),0,1);
                const idx=(y*size+x)*4;
                pixels.data[idx]=Math.round(245-75*v);
                pixels.data[idx+1]=Math.round(250-128*v);
                pixels.data[idx+2]=Math.round(255-145*v);
                pixels.data[idx+3]=Math.round(220*glow);
            }
            ctx.putImageData(pixels,0,0);
            const tex=new THREE.CanvasTexture(canvas);
            tex.name='MAP4_GFX05C_TAPERED_HEAT_ATLAS';
            tex.encoding=THREE.sRGBEncoding;
            tex.wrapS=THREE.RepeatWrapping;
            tex.wrapT=THREE.ClampToEdgeWrapping;
            tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
            return tex;
        }
        const h4Gfx05cTex=h4Gfx05cHeatTexture();
        const h4Gfx05cGeometry=h4Gfx05TrackGeometry(
            new THREE.CylinderGeometry(.045,.73,1,12,1,true));
        h4Gfx05cGeometry.rotateX(Math.PI/2);
        const h4Gfx05cMaterial=h4Gfx05TrackMaterial(new THREE.MeshBasicMaterial({
            map:h4Gfx05cTex,color:0xffffff,
            transparent:true,opacity:.60,depthWrite:false,
            depthTest:true,side:THREE.DoubleSide,
            blending:THREE.AdditiveBlending,fog:true
        }));
        const h4Gfx05cMesh=new THREE.InstancedMesh(
            h4Gfx05cGeometry,h4Gfx05cMaterial,H4_GFX05C_LIMIT);
        h4Gfx05cMesh.name='MAP4_GFX05C_INSTANCED_ENGINE_HEAT';
        h4Gfx05cMesh.userData.visualOnly=true;
        h4Gfx05cMesh.userData.h4Gfx05cExhaust=true;
        h4Gfx05cMesh.frustumCulled=false;
        h4Gfx05cMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        h4Gfx05cMesh.count=0;
        planetaryWorldGroup.add(h4Gfx05cMesh);
        h4Gfx05cStats.vertexCount=h4Gfx05cGeometry.attributes.position.count;
        const h4Gfx05cDummy=new THREE.Object3D();
        const h4Gfx05cPosition=new THREE.Vector3();
        const h4Gfx05cQuaternion=new THREE.Quaternion();
        const h4Gfx05cScale=new THREE.Vector3();
        function h4ResetGfx05c(){
            h4Gfx05cMesh.count=0;
            h4Gfx05cStats.activeInstances=0;
            h4Gfx05cStats.burstInstances=0;
            h4Gfx05cStats.resets++;
        }
        function h4UpdateGfx05cExhaust(time){
            if(state.activeMap!==MAP_MODES.MAP4||!state.running){
                h4Gfx05cMesh.count=0;
                h4Gfx05cStats.activeInstances=0;
                return;
            }
            let slot=0,boosted=0;
            const addCraft=(craft,power)=>{
                if(!craft||!craft.visible||!craft.parent)return;
                craft.updateWorldMatrix(true,false);
                // A short pooled ion ring at boosted twin exhaust onset,
                // not new full-frame trail geometry or extra physics.
                if(power&&time-(craft.userData.h4Gfx08LastEngine||-99)>.22){
                    const ring=craft.localToWorld(
                        new THREE.Vector3(0,-.2,5.5));
                    h4Gfx08Emit('ENGINE',ring,1.5,0x91eaff);
                    craft.userData.h4Gfx08LastEngine=time;
                }
                craft.getWorldQuaternion(h4Gfx05cQuaternion);
                craft.getWorldScale(h4Gfx05cScale);
                const style=craft.userData.h4Gfx05Palette||0;
                const turbo=power?1.45:1.0;
                const jitter=1+.04*Math.sin(time*14.3+style*.82);
                for(const side of [-1,1]){
                    if(slot>=H4_GFX05C_LIMIT)break;
                    // The craft nose is -Z, so the heat plume projects out
                    // of the +Z twin nozzles and follows bank/roll exactly.
                    h4Gfx05cPosition.set(side*1.68,-.20,4.62+3.1*turbo);
                    craft.localToWorld(h4Gfx05cPosition);
                    h4Gfx05cDummy.position.copy(h4Gfx05cPosition);
                    h4Gfx05cDummy.quaternion.copy(h4Gfx05cQuaternion);
                    h4Gfx05cDummy.scale.set(
                        .68*h4Gfx05cScale.x*turbo,
                        .68*h4Gfx05cScale.y*turbo,
                        6.2*h4Gfx05cScale.z*turbo*jitter
                    );
                    h4Gfx05cDummy.updateMatrix();
                    h4Gfx05cMesh.setMatrixAt(slot,h4Gfx05cDummy.matrix);
                    h4Gfx05cMesh.setColorAt(slot,h4Gfx05cPalette[style]);
                    slot++;
                    if(power)boosted++;
                }
            };
            if(geoSwordMesh.visible)
                addCraft(h4GeoSwordArt.userData.h4Gfx05Craft,
                    state.currentSpeed>state.baseSpeed*1.17 ||
                    state.itemTurboTimer>0);
            for(const pilot of racers){
                if(!pilot.finished&&!pilot.dnf&&pilot.mesh.visible)
                    addCraft(pilot.mesh.userData.h4Gfx05Craft,
                        pilot.isBoosting||pilot.itemTurboTimer>0);
            }
            for(const hunter of hunterTargets){
                if(hunter.alive&&hunter.mesh.visible)
                    addCraft(hunter.mesh.userData.h4Gfx05Craft,
                        hunter.arenaPocketId==='DEFENSE');
            }
            h4Gfx05cMesh.count=slot;
            h4Gfx05cMesh.instanceMatrix.needsUpdate=slot>0;
            if(h4Gfx05cMesh.instanceColor&&slot>0)
                h4Gfx05cMesh.instanceColor.needsUpdate=true;
            h4Gfx05cStats.activeInstances=slot;
            h4Gfx05cStats.burstInstances=boosted;
            h4Gfx05cStats.sharedColorWrites+=slot;
            h4Gfx05cStats.updates++;
        }
        function h4Gfx05CreateCraft(type,livery=0){
            const style=type==='PLAYER'?0:
                type==='ELITE'?6:type==='HUNTER'?7:
                    1+(livery%5);
            const mat=H4_GFX05_MAT[style],g=H4_GFX05_GEO;
            const result=new THREE.Group();
            result.name='MAP4_GFX05_'+type+'_SCULPT';
            result.userData.h4Gfx05Type=type;
            result.userData.h4Gfx05VisualOnly=true;
            const put=(name,geo,material,x,y,z,sx,sy,sz)=>{
                const obj=new THREE.Mesh(geo,material);
                obj.name='GFX05_'+name;obj.position.set(x,y,z);
                obj.scale.set(sx,sy,sz);obj.userData.visualOnly=true;
                result.add(obj);return obj;
            };
            put('TAPERED_3D_HULL',g.hull,mat.hull,0,0,0,1,1,1);
            for(const side of [-1,1]){
                put('SWEPT_WING_'+(side<0?'LEFT':'RIGHT'),
                    side<0?g.wingLeft:g.wingRight,mat.wing,0,0,0,1,1,1);
                put('IDENTITY_WING_PANEL',
                    side<0?g.paintLeft:g.paintRight,mat.trim,
                    0,0,0,1,1,1);
                put('WING_PAINT_RAIL',g.spine,mat.trim,side*6.3,.04,.53,
                    .18,.12,2.25).rotation.y=side*-.28;
                put('VERTICAL_STABILIZER',g.fin,mat.hull,side*1.95,.27,2.25,
                    1,.85,1).rotation.y=side*.13;
                const jet=put('TWIN_ENGINE_HOUSING',g.nozzle,mat.rail,
                    side*1.68,-.20,3.55,1.13,1.70,1.13);
                jet.rotation.x=Math.PI/2;
                const ring=put('THERMAL_NOZZLE_RING',g.ring,mat.trim,
                    side*1.68,-.20,4.42,1.15,1.15,1);
                const lamp=put('LIVE_THRUSTER',g.lamp,mat.glow,
                    side*1.68,-.20,4.52,1.12,.93,.90);
                if(!result.userData.h4Gfx05Engines)
                    result.userData.h4Gfx05Engines=[];
                result.userData.h4Gfx05Engines.push(lamp);
                put('ARMOR_WEATHERING',g.scorch,mat.scorch,
                    side*2.13,.43,.30,1.18,1.05,1).rotation.x=-Math.PI/2;
                // The 4 extra elements are deliberately large enough to
                // read at chase camera distance, but do not change hit radii.
                put('HEEL_ARMOR_STRIP',g.spine,mat.rail,
                    side*2.36,.27,.30,.28,.16,2.35)
                    .rotation.y=side*.13;
                put('THERMAL_ENGINE_SHROUD',g.nozzle,mat.hull,
                    side*1.68,-.20,3.98,.94,.48,.94).rotation.x=Math.PI/2;
                h4Gfx05bStats.details+=2;
                h4Gfx05Stats.wingSurfaces++;
            }
            put('COCKPIT_TEARDROP',g.canopy,mat.canopy,
                0,.59,-1.45,1.04,.57,2.25);
            put('DORSAL_SPINE',g.spine,mat.rail,
                0,.43,1.05,.31,.20,4.95);
            put('PROW_ANTENNA',g.spine,mat.trim,
                0,.10,-5.50,.10,.12,1.20);
            put('REAR_SERVICING_RAIL',g.spine,mat.rail,
                0,-.40,3.05,2.28,.17,.50);
            const damage=put('BATTLE_DAMAGE_STRIPE',g.spine,mat.trim,
                0,.74,.85,.24,.10,1.90);
            damage.visible=false;
            result.userData.h4Gfx05Damage=damage;
            result.userData.h4Gfx05OriginalScale=1;
            result.userData.h4Gfx05Palette=style;
            h4Gfx05Stats.models++;
            h4Gfx05Stats.enginePairs++;
            if(type==='PLAYER')h4Gfx05Stats.player++;
            else if(type==='RACER')h4Gfx05Stats.racers++;
            else h4Gfx05Stats.hunters++;
            return result;
        }
        function h4Gfx05AnimateCraft(dt,time){
            if(state.activeMap!==MAP_MODES.MAP4||!state.running)return;
            const animate=(group,boost,damage,phase)=>{
                if(!group)return;
                const ratio=THREE.MathUtils.clamp(damage,0,1);
                group.userData.h4Gfx05Engines.forEach((lamp,index)=>{
                    const pulse=.90+.06*Math.sin(time*13+phase+index*2.4);
                    const power=boost?1.60:.85;
                    lamp.scale.set(1.12*power*pulse,.93*power*pulse,
                        .90*power*pulse);
                });
                const stripe=group.userData.h4Gfx05Damage;
                if(stripe){
                    const before=stripe.visible;
                    stripe.visible=ratio<.52;
                    if(stripe.visible&&!before)
                        h4Gfx05Stats.damageActivations++;
                }
            };
            animate(h4GeoSwordArt.userData.h4Gfx05Craft,
                state.currentSpeed>state.baseSpeed*1.17 ||
                    state.itemTurboTimer>0,
                state.shield/100,0);
            for(let i=0;i<racers.length;i++){
                const r=racers[i];
                animate(r.mesh.userData.h4Gfx05Craft,
                    r.isBoosting||r.itemTurboTimer>0,
                    r.hp/r.maxHp,i*.91);
            }
            hunterTargets.forEach((hunter,i)=>{
                if(!hunter.alive)return;
                animate(hunter.mesh.userData.h4Gfx05Craft,
                    hunter.arenaPocketId==='DEFENSE',
                    hunter.hp/hunter.maxHp,i*.83);
            });
            h4Gfx05Stats.animationFrames++;
            h4UpdateGfx05cExhaust(time);
        }
        // Assemble the single GFX05 player model after the shared geometry
        // and material atlases above have finished initializing.
        h4GeoSwordArt.children.forEach(obj=>{obj.visible=false;});
        const h4PlayerGfx05=h4Gfx05CreateCraft('PLAYER',0);
        h4GeoSwordArt.userData.h4Gfx05Craft=h4PlayerGfx05;
        h4GeoSwordArt.add(h4PlayerGfx05);

        // NEXT11C19: one original authored visual aircraft per playable map.
        // R-01 (racing) and B-04 (combat) preserve all existing player hit
        // geometry, weapon coordinates, AI and four-phase gameplay rules.
        const H4_SHIP19_MODELS=Object.freeze({
            RACE:{id:'R-01',title:'R-01 VEKTÖR',
                hull:0xe5f2f5,secondary:0x297d94,trim:0x25c4d3,
                dark:0x152c3a,glass:0x137f9c,glow:0x74e8f8},
            COMBAT:{id:'B-04',title:'B-04 BASTİON',
                hull:0x405465,secondary:0x1b3040,trim:0xe69a60,
                dark:0x14222c,glass:0x175472,glow:0xff914b}
        });
        const h4Ship19Stats={players:2,externalModels:0,
            newColliders:0,newWeapons:0,newAircraftClasses:0,
            batches:0,raceParts:0,combatParts:0,
            visualOnly:true,nativeGpuVerified:false,userApproved:false};
        function h4Ship19Hull(combat){
            // Variable-width 12-sided aircraft fuselage: original topology.
            const stations=combat?[
                [-8.6,.09,.11],[-6.7,.48,.29],[-3.9,1.45,.51],
                [-1.0,2.15,.69],[2.0,2.37,.70],[4.2,1.67,.56],
                [6.0,.56,.25]
            ]:[
                [-9.8,.08,.10],[-7.1,.45,.24],[-3.9,.91,.35],
                [-1.0,1.52,.48],[2.2,1.64,.45],[4.9,1.10,.32],
                [6.1,.18,.14]
            ];
            const v=[],uv=[],index=[],seg=12;
            stations.forEach(([z,rx,ry],j)=>{
                for(let k=0;k<seg;k++){
                    const t=k*Math.PI*2/seg;
                    v.push(Math.cos(t)*rx,Math.sin(t)*ry,z);
                    uv.push(k/seg,j/(stations.length-1));
                }
            });
            for(let j=0;j<stations.length-1;j++)
                for(let k=0;k<seg;k++){
                    const a=j*seg+k,b=j*seg+(k+1)%seg,
                        c=(j+1)*seg+k,d=(j+1)*seg+(k+1)%seg;
                    index.push(a,c,b,b,c,d);
                }
            for(let k=1;k<seg-1;k++){
                index.push(0,k,k+1);
                const n=(stations.length-1)*seg;
                index.push(n,n+k+1,n+k);
            }
            const geo=new THREE.BufferGeometry();
            geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
            geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
            geo.setIndex(index);geo.computeVertexNormals();
            return geo;
        }
        function h4Ship19Wing(side,combat){
            // Two distinct sculpted airfoils, not reusing any third-party mesh.
            const vertices=combat?[
                [1.3,-3.8],[3.1,-5.0],[6.1,-4.5],
                [8.7,-2.7],[8.5,-.75],[5.5,1.25],
                [3.1,3.5],[1.6,2.2]
            ]:[
                [1.0,-4.1],[3.6,-3.9],[8.3,-.70],
                [8.6,.25],[6.3,.86],[4.4,3.5],
                [2.1,3.8],[1.15,.95]
            ];
            const sh=new THREE.Shape();
            vertices.forEach(([x,z],i)=>i?
                sh.lineTo(side*x,z):sh.moveTo(side*x,z));
            sh.closePath();
            const g=new THREE.ExtrudeGeometry(sh,{
                depth:combat?.27:.17,steps:1,bevelEnabled:true,
                bevelSize:.065,bevelThickness:.06,bevelSegments:1
            });
            g.rotateX(Math.PI/2);
            g.computeVertexNormals();
            return g;
        }
        function h4Ship19Build(role){
            const combat=role==='COMBAT',c=H4_SHIP19_MODELS[role],
                root=new THREE.Group();
            root.name='NEXT11C19_'+c.id+'_PLAYER_SHIP';
            root.userData.visualOnly=true;
            root.userData.noCollider=true;
            root.userData.authoredShipId=c.id;
            const groups={HULL:[],SECOND:[],TRIM:[],
                DARK:[],GLASS:[],GLOW:[]};
            const cube=new THREE.BoxGeometry(1,1,1),
                round=new THREE.CylinderGeometry(.5,.5,1,12),
                torus=new THREE.TorusGeometry(.5,.085,7,20),
                dome=new THREE.SphereGeometry(.5,12,9);
            let parts=0;
            const matrix=new THREE.Matrix4(),loc=new THREE.Vector3(),
                quat=new THREE.Quaternion(),sca=new THREE.Vector3(),
                euler=new THREE.Euler();
            const add=(geo,mat,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>{
                matrix.compose(loc.set(x,y,z),
                    quat.setFromEuler(euler.set(rx,ry,rz)),
                    sca.set(sx,sy,sz));
                const obj=geo.clone().applyMatrix4(matrix);
                const merged=obj.index?obj.toNonIndexed():obj;
                if(obj!==merged)obj.dispose();
                groups[mat].push(merged);parts++;
            };
            const block=(mat,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>
                add(cube,mat,x,y,z,w,h,d,rx,ry,rz);
            const cyl=(mat,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>
                add(round,mat,x,y,z,w,h,d,rx,ry,rz);
            const hoop=(mat,x,y,z,w,h,d)=>
                add(torus,mat,x,y,z,w,h,d);
            // Own hull+wing polygons are baked into the common PBR batch.
            const body=h4Ship19Hull(combat);
            add(body,'HULL',0,0,0);
            body.dispose();
            for(const side of [-1,1]){
                const wing=h4Ship19Wing(side,combat);
                add(wing,'HULL',0,-.16,0);
                wing.dispose();
            }
            add(dome,'GLASS',0,.67,combat?-1.85:-2.55,
                combat?2.3:1.8,combat?1.18:.97,combat?5.1:4.6);
            block('DARK',0,.12,-5.5,.28,.18,4.0);
            block('TRIM',0,.68,1.25,.16,.12,2.8);
            for(const side of [-1,1]){
                if(combat){
                    // B-04: thick armor, recessed cannon pods, radiators,
                    // forward canards, defensive vanes and heavy engines.
                    block('SECOND',side*2.6,.13,-.36,
                        1.45,.69,5.4,0,side*.16,side*.08);
                    block('DARK',side*5.25,-.19,-1.25,
                        2.6,.49,3.65,0,side*.20,0);
                    block('HULL',side*6.5,.13,-1.5,
                        2.55,.26,1.35,0,side*.25,0);
                    block('TRIM',side*7.5,.36,-1.85,
                        .15,.10,2.40,0,side*.25,0);
                    for(const off of [-.25,.25]){
                        cyl('DARK',side*5.27+off,-.09,-4.9,
                            .25,3.15,.25,Math.PI/2);
                        hoop('TRIM',side*5.27+off,-.09,-6.42,
                            .27,.27,.26);
                    }
                    block('HULL',side*2.2,.74,1.4,
                        .38,1.10,2.7,0,0,side*.16);
                    for(let k=0;k<12;k++){
                        block(k%4===0?'TRIM':'SECOND',
                            side*(2.5+(k%4)*.86),
                            .25+Math.floor(k/4)*.035,
                            -1.5+Math.floor(k/4)*1.05,
                            .33,.075,.73,0,side*.18,0);
                    }
                    for(let k=0;k<6;k++)
                        block('DARK',side*(1.55+k*.39),
                            -.42,1.15,.12,.19,1.25,0,side*.08);
                    cyl('DARK',side*1.85,-.34,4.65,
                        1.80,2.2,1.80,Math.PI/2);
                    cyl('GLOW',side*1.85,-.34,5.87,
                        1.10,.13,1.10,Math.PI/2);
                    hoop('TRIM',side*1.85,-.34,5.93,
                        1.15,1.15,1);
                    block('GLOW',side*8.3,.22,-1.85,.15,.12,.52);
                }else{
                    // R-01: needle profile, delta fins, exposed dual thrust,
                    // vent slots and high-contrast racing instrumentation.
                    block('SECOND',side*2.48,.06,2.35,
                        .83,.29,4.0,0,side*.12);
                    block('TRIM',side*5.85,.11,1.24,
                        .13,.10,4.6,0,side*.25);
                    block('HULL',side*1.75,.50,2.0,
                        .26,.83,2.65,0,0,side*.24);
                    block('HULL',side*6.85,.12,1.15,
                        .43,.37,1.6,0,side*.22);
                    for(let k=0;k<9;k++){
                        block('DARK',side*(2.7+k*.55),.17,1.30+k*.10,
                            .18,.05,.82,0,side*.13);
                    }
                    for(let k=0;k<6;k++)
                        block('TRIM',side*(3.1+k*.79),.14,
                            -2.10+k*.44,.10,.052,.48,0,side*.26);
                    cyl('DARK',side*1.72,-.27,4.67,
                        1.31,1.9,1.31,Math.PI/2);
                    cyl('GLOW',side*1.72,-.27,5.78,
                        .96,.13,.96,Math.PI/2);
                    hoop('TRIM',side*1.72,-.27,5.87,
                        1.00,1.00,1);
                    block('GLOW',side*8.17,.12,-.4,
                        .16,.13,.76);
                }
            }
            for(let k=0;k<6;k++)
                block(k%2?'TRIM':'SECOND',
                    -.58+k*.23,.37,2.2,
                    .12,.12,1.22);
            if(combat){
                block('TRIM',0,-.55,1.1,2.6,.14,4.25);
                cyl('DARK',0,-.52,5.00,.93,1.6,.93,Math.PI/2);
                cyl('GLOW',0,-.52,5.92,.55,.10,.55,Math.PI/2);
            }

            // NEXT11C19B — adapt both user-selected spacecraft reference
            // STYLES to the in-game original silhouettes: R-01 glossy
            // white + cyan aerodynamic racing; B-04 dark forged steel +
            // amber armored combat. Original geometry, not copied assets.
            // All of these sub-parts share the SIX baked material families.
            const styleArmor=new THREE.BoxGeometry(1,1,1,3,1,4);
            const styleVent=new THREE.BoxGeometry(1,1,1,2,1,3);
            const styleBolt=new THREE.IcosahedronGeometry(1,1);
            const styleRing=new THREE.TorusGeometry(.5,.09,10,32);
            const styleSphere=new THREE.SphereGeometry(.5,14,10);
            const sheet=(mat,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>
                add(styleArmor,mat,x,y,z,w,h,d,rx,ry,rz);
            const exhaustRing=(mat,x,y,z,r)=>add(
                styleRing,mat,x,y,z,r,r,.9);
            const bolt=(mat,x,y,z,r)=>add(
                styleBolt,mat,x,y,z,r,r*.55,r);
            if(!combat){
                // R-01: floating needle prow and tinted racing lane stripes.
                // These panels form a crisp FAST silhouette at normal zoom.
                for(const side of [-1,1]){
                    sheet('HULL',side*1.45,.22,-3.9,
                        1.02,.24,3.2,0,side*.15);
                    sheet('TRIM',side*3.25,.22,-2.1,
                        .16,.055,3.2,0,side*.52);
                    sheet('SECOND',side*4.7,.24,-.48,
                        1.35,.13,2.0,0,side*.41);
                    sheet('HULL',side*5.85,.27,.66,
                        1.05,.14,1.35,0,side*.30);
                    sheet('TRIM',side*6.2,.33,.60,
                        .13,.045,1.65,0,side*.27);
                    sheet('SECOND',side*7.50,.22,-.20,
                        .53,.25,1.2,0,side*.27);
                    // Rotated tetrahedral winglet makes an actual blade,
                    // not a rectangular end cap.
                    add(styleVent,'HULL',side*8.34,.36,-.35,
                        .28,.66,1.14,0,side*.10,side*.50);
                    // Jet pod five concentric contrast bands.
                    for(let k=0;k<5;k++)
                        exhaustRing(k%2?'HULL':'TRIM',
                            side*1.72,-.27,5.24+k*.21,
                            1.14-k*.045);
                    for(let k=0;k<5;k++)
                        cyl('DARK',side*1.72,-.27,
                            3.0+k*.41,.10,.18,.10,Math.PI/2);
                    // Real geometry around exposed vent slots.
                    for(let k=0;k<14;k++){
                        const t=k/13;
                        sheet(k%3===0?'TRIM':'SECOND',
                            side*(2.65+t*4.55),
                            .267+t*.025,
                            1.72+t*.14,
                            .34,.04,.13,0,side*.38);
                    }
                    for(let k=0;k<15;k++){
                        const t=k/14;
                        bolt('DARK',
                            side*(1.8+t*5.3),.28,
                            -1.85+t*2.55,.072);
                    }
                    // Lightbars flank the canopy for visual identity.
                    for(let k=0;k<7;k++)
                        sheet('TRIM',side*1.22,.67-k*.06,
                            -3.45+k*.55,
                            .045,.042,.33,0,side*.03);
                    // Small ground-reflecting guide/position lights.
                    add(styleSphere,'GLOW',
                        side*7.86,.24,-.02,.25,.19,.38);
                    bolt('TRIM',side*5.46,.38,2.15,.16);
                }
                sheet('HULL',0,.58,-5.65,.50,.31,2.5);
                sheet('TRIM',0,.80,-5.63,.14,.06,1.95);
                for(let k=0;k<9;k++){
                    const z=1.1+k*.39;
                    sheet(k%2?'DARK':'SECOND',
                        0,.82,z,.84-k*.027,.07,.20);
                }
                // The fin-mounted upper panel reflects light with a
                // separate glancing angle from the wing base.
                for(const side of [-1,1]){
                    sheet('SECOND',side*1.70,1.05,2.4,
                        .38,.24,1.65,0,0,side*.14);
                }
            }else{
                // B-04: asymmetrical-looking layered plates despite a
                // centered chassis, external hardpoints and orange cores.
                // No extra actual weapons; only visual architecture.
                for(const side of [-1,1]){
                    // Forearmored wing root, separated inner/outboard layers.
                    for(let level=0;level<3;level++){
                        sheet(level===1?'SECOND':'HULL',
                            side*(2.2+level*1.62),
                            .45+level*.035,
                            -2.75+level*.76,
                            1.42,.23,2.90-level*.22,
                            0,side*(.08+level*.14));
                    }
                    sheet('DARK',side*6.40,.19,-1.34,
                        2.30,.13,2.0,0,side*.30);
                    sheet('TRIM',side*7.00,.37,-1.71,
                        .22,.085,2.36,0,side*.34);
                    sheet('HULL',side*8.0,.27,-2.14,
                        .43,.24,1.15,0,side*.30);
                    sheet('TRIM',side*8.30,.44,-2.4,
                        .12,.055,.65,0,side*.32);
                    // Deep-mounted double gun casings with four orange
                    // heat rings; barrels use original hit/aim behavior.
                    for(const off of [-.25,.25]){
                        sheet('HULL',side*5.27+off,-.11,-4.18,
                            .42,.40,2.7,0,side*.11);
                        for(let k=0;k<3;k++)
                            exhaustRing('TRIM',
                                side*5.27+off,-.09,
                                -5.15-k*.41,.27);
                        add(styleSphere,'DARK',
                            side*5.27+off,-.09,-6.54,
                            .14,.14,.20);
                    }
                    // Twin exhaust stacks: deep mesh of chrome rings,
                    // amber coils, and radial afterburner stabilizers.
                    for(let k=0;k<6;k++){
                        exhaustRing(k%2?'HULL':'TRIM',
                            side*1.85,-.34,
                            4.91+k*.22,1.72-k*.045);
                    }
                    for(let k=0;k<8;k++){
                        const t=k*Math.PI/4;
                        const x=side*1.85+Math.cos(t)*.82;
                        const y=-.34+Math.sin(t)*.82;
                        sheet(k%2?'TRIM':'SECOND',
                            x,y,5.30,.21,.12,1.35,0,t);
                    }
                    // Dense wing radiator array: actual raised black slots.
                    for(let k=0;k<14;k++){
                        sheet(k%5===0?'TRIM':'DARK',
                            side*(2.75+(k%7)*.59),
                            .47+Math.floor(k/7)*.08,
                            -.58+Math.floor(k/7)*1.13,
                            .33,.09,.47,0,side*.13);
                    }
                    for(let k=0;k<20;k++){
                        const t=k/19;
                        bolt(k%4===0?'TRIM':'SECOND',
                            side*(2.22+t*5.8),
                            .54,
                            -3.02+t*2.05,
                            .085);
                    }
                    for(let k=0;k<5;k++){
                        cyl('DARK',side*(2.55+k*.60),.54,1.68,
                            .18,.14,.18);
                    }
                    sheet('TRIM',side*2.63,.92,1.45,
                        .13,.11,2.55,0,side*.10);
                    // Distinctive amber vent at the rear quarter.
                    for(let k=0;k<7;k++)
                        sheet('TRIM',side*2.95,.57,
                            1.83+k*.37,.42,.07,.12,0,side*.10);
                }
                sheet('DARK',0,.49,-3.40,1.75,.12,3.1);
                sheet('HULL',0,.67,-4.57,.90,.21,2.1);
                sheet('TRIM',0,.82,-4.67,.16,.05,1.55);
                for(let k=0;k<10;k++){
                    sheet(k%3===0?'TRIM':'SECOND',
                        -.65+k*.145,.75,2.1,
                        .10,.08,2.36);
                }
                // On the rear center engine a short luminous core is
                // visible from our cinematic chase without weapon change.
                for(let k=0;k<3;k++)
                    exhaustRing('TRIM',0,-.52,5.53+k*.19,
                        .86-k*.06);
            }
            styleArmor.dispose();styleVent.dispose();
            styleBolt.dispose();styleRing.dispose();styleSphere.dispose();

            // Style must survive the actual game lighting, not just look
            // white/cyan or steel/amber in palette constants. Map1's empty
            // starfield has weak diffuse lighting: retain PBR shape normals
            // but use restrained non-physical emissive visibility fill.
            // No additional world lights, draw calls, textures or collisions.
            const mats={
                HULL:new THREE.MeshStandardMaterial({
                    map:combat?h4SurfaceMaps.steel:null,
                    color:c.hull,
                    emissive:combat?0x122230:0xd9e8ed,
                    emissiveIntensity:combat?.12:.72,
                    metalness:combat?.65:.48,
                    roughness:combat?.56:.34}),
                SECOND:new THREE.MeshStandardMaterial({
                    map:combat?h4SurfaceMaps.darkSteel:null,
                    color:c.secondary,
                    emissive:combat?0x092338:0x0b8aa2,
                    emissiveIntensity:combat?.12:.32,
                    metalness:.61,roughness:combat?.58:.42}),
                TRIM:new THREE.MeshStandardMaterial({
                    color:c.trim,metalness:.54,roughness:.35,
                    emissive:c.trim,
                    emissiveIntensity:combat?.47:.65}),
                DARK:new THREE.MeshStandardMaterial({
                    color:c.dark,metalness:.64,roughness:.57,
                    emissive:combat?0x06151e:0x0a222d,
                    emissiveIntensity:.10}),
                GLASS:new THREE.MeshStandardMaterial({
                    color:c.glass,metalness:.55,roughness:.16,
                    emissive:c.glass,emissiveIntensity:combat?.28:.48}),
                GLOW:new THREE.MeshBasicMaterial({
                    color:c.glow,toneMapped:false})
            };
            let tris=0;
            for(const [id,list] of Object.entries(groups)){
                const count=list.reduce((n,g)=>
                    n+g.getAttribute('position').count,0);
                if(!count)continue;
                const pos=new Float32Array(count*3),
                    norm=new Float32Array(count*3),
                    uv=new Float32Array(count*2);
                let p=0,t=0;
                for(const g of list){
                    const a=g.getAttribute('position').array,
                        b=g.getAttribute('normal').array,
                        c=g.getAttribute('uv').array;
                    pos.set(a,p);norm.set(b,p);uv.set(c,t);
                    p+=a.length;t+=c.length;g.dispose();
                }
                const geometry=new THREE.BufferGeometry();
                geometry.setAttribute('position',
                    new THREE.BufferAttribute(pos,3));
                geometry.setAttribute('normal',
                    new THREE.BufferAttribute(norm,3));
                geometry.setAttribute('uv',
                    new THREE.BufferAttribute(uv,2));
                geometry.computeBoundingSphere();
                const mesh=new THREE.Mesh(geometry,mats[id]);
                mesh.name='NEXT11C19_'+H4_SHIP19_MODELS[role].id+'_'+id;
                mesh.userData.visualOnly=true;
                mesh.userData.noCollider=true;
                root.add(mesh);
                h4Ship19Stats.batches++;
                tris+=count/3;
            }
            cube.dispose();round.dispose();torus.dispose();dome.dispose();
            root.userData.parts=parts;
            root.userData.triangles=tris;
            if(combat)h4Ship19Stats.combatParts=parts;
            else h4Ship19Stats.raceParts=parts;
            return root;
        }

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
            const smoothStationRoof=(geo,rows,cols,roofColumns)=>{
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
                sb07RoofNormalCounts.nose+=smoothStationRoof(
                    g,rows.length,n,[1,2,3,4,5,6]);
                return g;
            };
            const shapeWing=side=>{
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
            const verticalFin=(side,highlight=false)=>{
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
            const polishLoftTopNormals=(geometry,rows,cols)=>{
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
                const polished=polishLoftTopNormals(g,stations,columns);
                sb07PolishedRoofNormalCounts.wingRoot+=polished.updated;
                emit(g,'HULL');g.dispose();
            };
            // Faceted longitudinal canopy replaces the stretched sphere.
            const canopyGlass=()=>{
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
            const body=customHull();
            emit(body,'HULL');
            body.dispose();
            for(const side of [-1,1]){
                const wing=shapeWing(side);
                emit(wing,'HULL',0,-.20,0);
                wing.dispose();
                const fin=verticalFin(side,false);
                emit(fin,'HULL');
                fin.dispose();
                const racingFin=verticalFin(side,true);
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
            const cockpitShell=canopyGlass();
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
                sb07RoofNormalCounts.engine+=smoothStationRoof(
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
                const polished=polishLoftTopNormals(geo,rows,cols);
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
                const polished=polishLoftTopNormals(geo,rows,cols);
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
            // Soft, fully original procedural plasma halo; the existing
            // seven merged physical material batches stay untouched.
            // Two nested sprites add just two transparent draw calls
            // when Map1 SB-07 is visible, with no point light/particle.
            const glowCanvas=document.createElement('canvas');
            glowCanvas.width=glowCanvas.height=128;
            const g2d=glowCanvas.getContext('2d');
            const radial=g2d.createRadialGradient(
                64,64,2,64,64,63);
            radial.addColorStop(0,'rgba(220,249,255,.90)');
            radial.addColorStop(.20,'rgba(125,220,255,.66)');
            radial.addColorStop(.48,'rgba(48,145,255,.28)');
            radial.addColorStop(.76,'rgba(22,93,190,.065)');
            radial.addColorStop(1,'rgba(0,60,130,0)');
            g2d.fillStyle=radial;
            g2d.fillRect(0,0,128,128);
            const glowTexture=new THREE.CanvasTexture(glowCanvas);
            glowTexture.generateMipmaps=true;
            glowTexture.minFilter=THREE.LinearMipmapLinearFilter;
            glowTexture.magFilter=THREE.LinearFilter;
            glowTexture.anisotropy=4;
            const plasmaMesh=root.children.find(
                child=>child.name==='NEXT11C20_SB07_PLASMA');
            for(const side of [-1,1]){
                const halo=new THREE.Sprite(new THREE.SpriteMaterial({
                    map:glowTexture,color:0xa4e9ff,
                    transparent:true,opacity:.14,
                    blending:THREE.AdditiveBlending,
                    depthWrite:false,depthTest:true,
                    toneMapped:false
                }));
                halo.name='SB07_ENGINE_HALO_'+(side<0?'L':'R');
                halo.userData.visualOnly=true;
                halo.userData.noCollider=true;
                halo.position.set(side*1.80,-.25,6.65);
                halo.scale.set(1.68,1.68,1);
                plasmaMesh.add(halo);
            }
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

        // Local-space spring keeps zoom meaningful when travel speed is
        // hundreds of units/sec. The camera does not steer/shift the ship.
        const h4Ship19CameraGoal=new THREE.Vector3();
        const h4Ship19CameraOffset=new THREE.Vector3(-1.45,5.1,18.2);
        const h4Ship19Race=h4Ship20ZenitBuild();
        const h4Ship19Combat=h4Ship19Build('COMBAT');
        // NEXT11C20C: lighting-only exhaust response uses the real
        // player speed / boost state. No new particles, point lights or
        // draw calls, and no influence over physics, enemy AI or Map4.
        const h4Ship20ZenitPlasma=h4Ship19Race.children.find(
            mesh=>mesh.material.name==='SB07_BLUE_PLASMA');
        const h4Ship20ZenitAmber=h4Ship19Race.children.find(
            mesh=>mesh.material.name==='SB07_ENGINE_AMBER');
        const h4Ship20ZenitGlass=h4Ship19Race.children.find(
            mesh=>mesh.material.name==='SB07_SMOKED_BLUE_COCKPIT');
        const h4Ship20ZenitHalos=h4Ship20ZenitPlasma.children.filter(
            object=>object.isSprite);
        const h4Ship20BasePlasma=new THREE.Color(0x6dd9ff);
        const h4Ship20BoostPlasma=new THREE.Color(0xd8faff);
        const h4Ship20BaseAmber=new THREE.Color(0xfaa15d);
        const h4Ship20BoostAmber=new THREE.Color(0xffd19a);
        let h4Ship20GlowBlend=0;
        function h4Ship20ZenitVisualTick(dt){
            if(state.activeMap!==MAP_MODES.MAP1 ||
                !state.running||state.paused||state.finished) return;
            const boostHeld=!!(keys['ShiftLeft']||
                keys['ShiftRight']||keys['KeyW'])&&state.energy>4;
            const turbo=state.itemTurboTimer>0;
            const speedRatio=THREE.MathUtils.clamp(
                (state.currentSpeed-RACE_SPEEDS.NORMAL)/
                (RACE_SPEEDS.BOOST-RACE_SPEEDS.NORMAL),0,1);
            const target=Math.max(speedRatio,
                (boostHeld||turbo)?.88:0);
            h4Ship20GlowBlend+=
                (target-h4Ship20GlowBlend)*Math.min(1,dt*8);
            h4Ship20ZenitPlasma.material.color.copy(
                h4Ship20BasePlasma).lerp(
                    h4Ship20BoostPlasma,h4Ship20GlowBlend);
            h4Ship20ZenitAmber.material.color.copy(
                h4Ship20BaseAmber).lerp(
                    h4Ship20BoostAmber,h4Ship20GlowBlend*.70);
            h4Ship20ZenitGlass.material.emissiveIntensity=
                .38+.08*h4Ship20GlowBlend;
            // Small additive halos blend smoothly without ever
            // modifying scene lighting, actual speed or ship controls.
            for(const halo of h4Ship20ZenitHalos){
                // Better ring readability at high speed, with capped
                // additive bloom and no extra dynamic lights.
                halo.material.opacity=.14+.24*h4Ship20GlowBlend;
                const size=1.68+.38*h4Ship20GlowBlend;
                halo.scale.set(size,size,1);
            }
            h4Ship19Race.userData.thrustGlow=h4Ship20GlowBlend;
        }

        // NEXT11C21G: ONLY collectible HYPER_TURBO, NEVER Shift/W.
        // Four bounded GPU draws while earned; no new SB-07 mesh batches.
        const h4RewardTurboFx=new THREE.Group();
        h4RewardTurboFx.name='MAP1_REWARD_HYPER_TURBO_ONLY';
        h4RewardTurboFx.visible=false;
        h4RewardTurboFx.userData.visualOnly=true;
        h4RewardTurboFx.userData.noCollider=true;
        const h4RewardTrailMat=new THREE.MeshBasicMaterial({
            color:0xab82ff,transparent:true,opacity:.30,
            blending:THREE.AdditiveBlending,depthWrite:false,
            side:THREE.DoubleSide,toneMapped:false
        });
        const h4RewardRingMat=new THREE.MeshBasicMaterial({
            color:0xe3c4ff,transparent:true,opacity:.58,
            blending:THREE.AdditiveBlending,depthWrite:false,
            side:THREE.DoubleSide,toneMapped:false
        });
        const h4RewardTrailShape=new THREE.CylinderGeometry(
            .045,.43,4.8,12,1,true);
        h4RewardTrailShape.rotateX(Math.PI/2);
        const h4RewardRingShape=new THREE.TorusGeometry(.92,.075,8,32);
        const h4RewardTurboTrails=[],h4RewardTurboRings=[];
        for(const side of [-1,1]){
            const trail=new THREE.Mesh(h4RewardTrailShape,h4RewardTrailMat);
            trail.position.set(side*1.80,-.25,9);
            trail.name=side<0?'HYPER_REWARD_TRAIL_L':'HYPER_REWARD_TRAIL_R';
            const rim=new THREE.Mesh(h4RewardRingShape,h4RewardRingMat);
            rim.position.set(side*1.80,-.25,6.76);
            rim.name=side<0?'HYPER_REWARD_RIM_L':'HYPER_REWARD_RIM_R';
            trail.userData.visualOnly=rim.userData.visualOnly=true;
            trail.userData.noCollider=rim.userData.noCollider=true;
            h4RewardTurboFx.add(trail,rim);
            h4RewardTurboTrails.push(trail);h4RewardTurboRings.push(rim);
        }
        function h4RewardTurboVisualTick(dt){
            const active=state.activeMap===MAP_MODES.MAP1 &&
                state.running&&!state.paused&&!state.finished &&
                state.itemTurboTimer>0;
            h4RewardTurboFx.visible=active;
            if(!active)return;
            const phase=state.raceTime*23,wave=.5+.5*Math.sin(phase);
            h4RewardTrailMat.opacity=.29+.075*wave;
            h4RewardRingMat.opacity=.47+.12*wave;
            for(let i=0;i<2;i++){
                h4RewardTurboTrails[i].scale.z=1+.12*Math.sin(phase+i*1.5);
                const size=1+.065*Math.sin(phase+i*2.1);
                h4RewardTurboRings[i].scale.set(size,size,1);
            }
        }

        h4Ship19Stats.stylePass='SB07_ZENIT_RACER__DARK_AMBER_B04';
        h4Ship19Stats.referenceStyleOnly=true;
        geoSwordMesh.add(h4Ship19Race,h4RewardTurboFx);
        h4GeoSwordArt.add(h4Ship19Combat);
        function h4Ship19Select(){
            const map4=state.activeMap===MAP_MODES.MAP4;
            h4Ship19Race.visible=!map4;
            h4Ship19Combat.visible=map4;
            if(map4)h4RewardTurboFx.visible=false;
            // Preserve old geometries for backward tests but never draw
            // the bare prototype craft on top of our R-01 design.
            for(const old of [noseCone,cockpit,mainWings,
                wingTipL,wingTipR,thrusterGlow])old.visible=false;
        }

        function h4EnrichFighter(group,isElite,isRacer,liveryIndex=0){
            const shell=new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.darkSteel,color:isRacer?0xc9dceb:0x9f9da0,
                metalness:.61,roughness:.42});
            const canopy=new THREE.MeshStandardMaterial({
                color:0x1a4666,metalness:.78,roughness:.12,
                emissive:0x045678,emissiveIntensity:.38});
            const signal=new THREE.MeshBasicMaterial({
                color:isRacer?0x64ecff:isElite?0xffc47d:0xff685b});
            const add=(g,m,x,y,z,sx,sy,sz)=>{
                const q=new THREE.Mesh(g,m);q.position.set(x,y,z);
                q.scale.set(sx,sy,sz);group.add(q);return q;
            };
            add(new THREE.SphereGeometry(1,12,8),canopy,0,.75,1,1.35,.52,2.1);
            add(new THREE.BoxGeometry(1,1,1),shell,0,-.21,-.45,3.2,.9,5);
            for(const side of [-1,1]){
                add(new THREE.BoxGeometry(1,1,1),shell,side*5,.3,-1.7,4.5,.25,2.5)
                    .rotation.z=side*.10;
                add(new THREE.BoxGeometry(1,1,1),signal,side*7,.53,-1.6,.2,.12,2.2);
                add(new THREE.TorusGeometry(.7,.14,6,12),signal,
                    side*2.3,-.2,-5.2,1,1,1);
            }
            h4AddSweptFins(group,{hull:shell,trim:signal},
                isElite?8.2:isRacer?7.7:7.0,isElite?6.0:5.4);
            // Replace the basic cones, square wings and prior VQ03 layer
            // with one identifiable craft. Keep all old parts in memory
            // only for regression continuity, not extra GPU draw calls.
            group.children.forEach(obj=>{obj.visible=false;});
            const kind=isRacer?'RACER':isElite?'ELITE':'HUNTER';
            const detail=h4Gfx05CreateCraft(kind,liveryIndex);
            group.userData.h4Gfx05Craft=detail;
            group.add(detail);
            group.userData.h4DetailedCraft=true;
            h4VisualQuality.enhancedAircraft++;
        }

