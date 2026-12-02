        // NEXT11C4: deliberately AUTHORED large-scale industrial hero
        // architecture, not scaled primitive placeholders. Build three
        // separate multi-part geometries, each baked into one BufferGeometry
        // with physically shaded face normals and intentional vertex colors:
        // refinery columns & pipe galleries, twin hyperboloid cooling towers,
        // and a circular power-core gantry. Twelve instances total, 3 calls.
        // All models are NON-COLLIDING, off the player's three flight lanes.
        const h4Gfx11c4Stats={
            architectureFamilies:3,heroBatches:0,heroInstances:0,
            bakedPrimitives:0,geometryTriangles:[],
            newColliders:0,originalCollisionMeshesChanged:0,
            sixSites:true,visualOnly:true
        };
        let h4Gfx11c4HeroRoot=null;
        function h4Gfx11c4AuthoredGeometry(family){
            const pos=[],normal=[],color=[],uv=[];
            const source=[];
            const shape=(g)=>{source.push(g);return g;};
            const box=shape(new THREE.BoxGeometry(1,1,1));
            const round=shape(new THREE.CylinderGeometry(.5,.5,1,12));
            const slim=shape(new THREE.CylinderGeometry(.09,.09,1,10));
            const lens=shape(new THREE.SphereGeometry(.5,14,10));
            const torus=shape(new THREE.TorusGeometry(.5,.045,8,24));
            const arc=shape(new THREE.TorusGeometry(.5,.07,8,24,Math.PI*1.48));
            const tapered=shape(new THREE.CylinderGeometry(.31,.51,1,12));
            const cooling=shape(new THREE.LatheGeometry([
                new THREE.Vector2(.45,-.5),
                new THREE.Vector2(.39,-.37),
                new THREE.Vector2(.27,-.11),
                new THREE.Vector2(.27,.12),
                new THREE.Vector2(.39,.37),
                new THREE.Vector2(.47,.5)
            ],18));
            const dark=0x253b49,steel=0x526e7e,
                copper=0xa87559,light=0xa7c9c9,
                cyan=0x42c9df,amber=0xe8a359,
                purple=0x9381c8;
            const transform=new THREE.Matrix4();
            const euler=new THREE.Euler(),quat=new THREE.Quaternion();
            const v=new THREE.Vector3(),n=new THREE.Vector3();
            const nm=new THREE.Matrix3(),p=new THREE.Vector3(),scale=new THREE.Vector3();
            const add=(geo,x,y,z,w,h,d,tint=steel,rx=0,ry=0,rz=0)=>{
                p.set(x,y,z);euler.set(rx,ry,rz);quat.setFromEuler(euler);
                scale.set(w,h,d);transform.compose(p,quat,scale);
                nm.getNormalMatrix(transform);
                const g=geo.index?geo.toNonIndexed():geo;
                if(!g.getAttribute('normal'))g.computeVertexNormals();
                const a=g.getAttribute('position'),b=g.getAttribute('normal');
                const u=g.getAttribute('uv');
                const c=new THREE.Color(tint);
                for(let i=0;i<a.count;i++){
                    v.fromBufferAttribute(a,i).applyMatrix4(transform);
                    n.fromBufferAttribute(b,i).applyMatrix3(nm).normalize();
                    pos.push(v.x,v.y,v.z);
                    normal.push(n.x,n.y,n.z);
                    color.push(c.r,c.g,c.b);
                    // Retain authored face UVs for NEXT11C5 weathered steel
                    // (scaled to avoid repeating a whole panel per large mesh).
                    uv.push(u?u.getX(i)*1.6:0,u?u.getY(i)*1.6:0);
                }
                if(g!==geo)g.dispose();
                h4Gfx11c4Stats.bakedPrimitives++;
            };
            if(family===0){
                // Refinery: staggered distillation drums, sculpted flared
                // cracking column, two tall stacks and traversing pipe deck.
                add(box,0,-.47,0,1.42,.12,.82,dark);
                add(box,0,.02,-.03,1.08,.10,.63,steel);
                add(tapered,-.33,-.08,-.15,.42,.90,.42,copper);
                add(round,-.33,.37,-.15,.35,.12,.35,light);
                add(cooling,.23,-.07,.05,.50,.88,.50,steel);
                add(round,.23,.41,.05,.35,.09,.35,copper);
                add(round,.59,-.02,-.20,.13,1.12,.13,dark);
                add(round,.73,.09,.11,.09,.94,.09,copper);
                add(torus,-.33,.19,-.15,.45,.45,.45,amber,Math.PI/2);
                add(torus,-.33,-.24,-.15,.43,.43,.43,steel,Math.PI/2);
                add(torus,.23,.25,.05,.48,.48,.48,cyan,Math.PI/2);
                add(box,0,.29,-.37,.92,.045,.15,dark);
                add(box,0,.31,-.40,.85,.025,.08,light);
                add(box,0,-.13,.36,.86,.065,.07,copper);
                add(box,0,-.24,.39,.82,.065,.06,dark);
                for(let i=0;i<6;i++){
                    const x=-.46+i*.17;
                    add(slim,x,.05,.32,.035,.53,.035,steel);
                }
                for(let i=0;i<4;i++){
                    const x=-.47+i*.30;
                    add(slim,x,.27,-.38,.035,.21,.035,light);
                }
                add(round,.01,-.27,.16,.23,.31,.23,copper);
                add(lens,.01,-.13,.16,.22,.17,.22,light);
                add(arc,.12,-.02,.19,.65,.65,.65,amber,Math.PI/2);
                for(const dir of [-1,1]){
                    add(box,dir*.54,-.22,-.36,.07,.52,.10,steel,0,0,dir*.22);
                    add(box,dir*.53,-.40,.24,.10,.20,.08,dark);
                }
            }else if(family===1){
                // Cooling: paired real hyperboloid shell towers, exposed
                // overhead cooling fans, ducts and a ventilated bridge.
                add(box,0,-.46,0,1.48,.11,.83,dark);
                for(const side of [-1,1]){
                    const x=side*.36;
                    add(cooling,x,-.035,.06,.58,.92,.58,side<0?steel:0x7193a0);
                    add(torus,x,.425,.06,.60,.60,.60,cyan,Math.PI/2);
                    add(torus,x,-.385,.06,.62,.62,.62,dark,Math.PI/2);
                    add(round,x,.465,.06,.13,.10,.13,amber);
                    add(torus,x,.478,.06,.40,.40,.40,light);
                    for(let j=0;j<5;j++){
                        const angle=j*Math.PI*2/5;
                        add(box,x+Math.cos(angle)*.17,.478,
                            .06+Math.sin(angle)*.17,
                            .29,.015,.075,dark,0,angle,angle);
                    }
                    add(box,x,-.39,-.31,.54,.055,.16,copper);
                }
                add(box,0,-.12,-.39,1.18,.09,.21,steel);
                add(box,0,.14,-.35,1.05,.045,.14,dark);
                add(box,0,.16,-.39,1.04,.016,.08,light);
                for(let i=0;i<7;i++){
                    const x=(i-3)*.14;
                    add(slim,x,.01,-.38,.025,.27,.025,steel);
                }
                add(round,0,-.28,.34,.26,.31,.26,dark);
                add(lens,0,-.12,.34,.20,.16,.20,cyan);
                for(const side of [-1,1]){
                    add(tapered,side*.67,-.30,-.21,.14,.40,.13,copper);
                    add(box,side*.62,.23,-.30,.08,.29,.10,steel,0,0,side*.24);
                }
            }else{
                // Power plant: vertical circular turbine / gravity ring with
                // actual open centre, nested reactor arcs, radial fins and
                // three supported high-voltage discharge pylons.
                add(box,0,-.47,0,1.35,.12,.78,dark);
                add(box,0,-.33,-.04,.88,.19,.53,steel);
                add(torus,0,.09,0,.92,.92,.92,copper);
                add(torus,0,.09,.045,.72,.72,.72,cyan);
                add(torus,0,.09,.095,.47,.47,.47,purple);
                add(lens,0,.09,.13,.30,.30,.23,light);
                add(torus,0,.09,.25,.34,.34,.34,amber);
                for(let j=0;j<8;j++){
                    const angle=j*Math.PI/4;
                    add(box,Math.sin(angle)*.34,.09+Math.cos(angle)*.34,.15,
                        .12,.06,.18,dark,0,0,-angle);
                    add(box,Math.sin(angle)*.54,.09+Math.cos(angle)*.54,.01,
                        .15,.05,.22,steel,0,0,-angle);
                }
                for(const dir of [-1,1]){
                    add(box,dir*.65,-.15,0,.12,.70,.14,dark,0,0,dir*.22);
                    add(round,dir*.70,.26,-.14,.12,.32,.12,purple);
                    add(torus,dir*.70,.47,-.14,.23,.23,.23,cyan,Math.PI/2);
                    add(box,dir*.45,-.37,-.29,.09,.22,.20,steel);
                }
                add(box,0,.51,-.18,.69,.065,.23,copper);
                add(torus,0,.54,-.18,.25,.25,.25,light,Math.PI/2);
                for(let j=0;j<5;j++){
                    add(slim,(j-2)*.14,-.04,-.38,.02,.53,.02,copper);
                }
                add(arc,0,.15,-.38,.74,.74,.74,purple,0,0,Math.PI*.2);
            }
            const geometry=new THREE.BufferGeometry();
            geometry.name=['MAP4_GFX11C4_AUTHORED_REFINERY',
                'MAP4_GFX11C4_AUTHORED_COOLING',
                'MAP4_GFX11C4_AUTHORED_REACTOR'][family];
            geometry.setAttribute('position',
                new THREE.Float32BufferAttribute(pos,3));
            geometry.setAttribute('normal',
                new THREE.Float32BufferAttribute(normal,3));
            geometry.setAttribute('color',
                new THREE.Float32BufferAttribute(color,3));
            geometry.setAttribute('uv',
                new THREE.Float32BufferAttribute(uv,2));
            geometry.computeBoundingSphere();
            geometry.computeBoundingBox();
            h4Gfx11c4Stats.geometryTriangles.push(pos.length/9);
            source.forEach(g=>g.dispose());
            return geometry;
        }
        function h4Gfx11c4BuildHeroArchitecture(zone){
            if(h4Gfx11c4HeroRoot)return;
            const group=new THREE.Group();
            group.name='MAP4_GFX11C4_AUTHORED_HERO_ARCHITECTURE';
            group.userData.visualOnly=true;
            const dummy=new THREE.Object3D();
            for(let family=0;family<3;family++){
                const geo=h4Gfx11c4AuthoredGeometry(family);
                const mat=new THREE.MeshStandardMaterial({
                    name:'MAP4_GFX11C4_AUTHORED_METAL_'+family,
                    vertexColors:true,metalness:.54,roughness:.67,
                    side:THREE.DoubleSide,flatShading:true
                });
                const mesh=new THREE.InstancedMesh(geo,mat,4);
                mesh.name=['MAP4_GFX11C4_REFINERY',
                    'MAP4_GFX11C4_COOLING',
                    'MAP4_GFX11C4_ENERGY'][family];
                mesh.frustumCulled=false;
                mesh.userData.visualOnly=true;
                mesh.userData.noCollider=true;
                mesh.userData.h4Gfx11c4Hero=true;
                for(let index=0;index<4;index++){
                    const site=family*2+Math.floor(index/2);
                    const partner=index%2===1;
                    const at=H4_GFX11C_SITES[site];
                    // Frame the forward view rather than clipping the
                    // expensive art at the side of the fixed 68-degree lens.
                    // The sixth site doubles as the visible industry EXIT
                    // landmark; it is ahead of progress 31600, not behind it.
                    const finalStation=site===5;
                    const progress=at+(finalStation?
                        (partner?2150:1450):(partner?1230:720));
                    const flank=site%2===0?-1:1;
                    const side=partner?
                        -flank*(finalStation?1450:1640):
                        flank*(finalStation?1250:1490);
                    const f=getRaceFrameAtDistance(progress);
                    dummy.position.copy(h4WorldPosition(
                        progress,side,partner?110:150));
                    dummy.quaternion.setFromUnitVectors(H4_UP,f.up);
                    dummy.rotateY((partner?-1:1)*(0.12+site*.025));
                    const factor=partner?.75:1;
                    dummy.scale.set(930*factor,(1090+family*75)*factor,
                        900*factor);
                    dummy.updateMatrix();
                    mesh.setMatrixAt(index,dummy.matrix);
                    const tint=new THREE.Color(
                        [0xf1d9c6,0xbfdde4,0xd3c4ed][family]);
                    tint.multiplyScalar(partner?.86:1);
                    mesh.setColorAt(index,tint);
                    h4Gfx11c4Stats.heroInstances++;
                }
                mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
                mesh.instanceMatrix.needsUpdate=true;
                if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
                group.add(mesh);
                h4Gfx11c4Stats.heroBatches++;
            }
            zone.add(group);
            h4Gfx11c4HeroRoot=group;
        }
        function h4Gfx11c4SetHeroVisible(enabled){
            if(h4Gfx11c4HeroRoot)h4Gfx11c4HeroRoot.visible=enabled;
        }
        function h4Gfx11c4UpdateQuality(){
            if(!h4Gfx11c4HeroRoot)return;
            // High/Balanced: actual sculpted industrial silhouettes.
            // Low: preserve previous GFX11C six-site forms and save the
            // dense new hero triangles. These are art-only, not obstacles.
            h4Gfx11c4HeroRoot.visible=state.map4Phase===3 &&
                h4Gfx10ProfileName!=='LOW';
        }


        // NEXT11C5: true PBR surface wear, contact-shadow approximation and
        // stage-3-only cinematic grade. No realtime shadow maps or light
        // sources are added: baked face shading + one art-only shadow batch.
        const h4Gfx11c5Stats={
            pbrFamilies:0,uvGeometries:0,weatherTextureCount:0,
            sharedTexturePixels:256*256,shadowInstances:0,shadowBatches:0,
            decorativeRingsRegraded:0,navigationRingsUnmodified:true,
            addedColliders:0,addedLights:0,
            lookEnabled:true,hardwareGpuFpsVerified:false,
            hasHumanAestheticApproval:false
        };
        const H4_GFX11C5_FOG=new THREE.Color(0x435766);
        let h4Gfx11c5WeatherMap=null,
            h4Gfx11c5ShadowMap=null,
            h4Gfx11c5ContactShadows=null;
        const h4Gfx11c5HeroMaterials=[];
        const h4Gfx11c5DecorRings=[];
        function h4Gfx11c5MakeWeatherMap(){
            const canvas=document.createElement('canvas');
            canvas.width=canvas.height=256;
            const ctx=canvas.getContext('2d');
            const frame=ctx.createImageData(256,256);
            // Deterministic locally made steel, with grime and seam grid.
            // No remote texture and no nondeterministic Math.random.
            const hash=(x,y)=>{
                let n=Math.imul(x+37,374761393)+Math.imul(y+91,668265263);
                n=Math.imul(n^(n>>>13),1274126177);
                return ((n^(n>>>16))>>>0)/4294967295;
            };
            for(let y=0;y<256;y++)for(let x=0;x<256;x++){
                const seam=x%48<2 || y%64<2;
                const grout=x%48<6 || y%64<6;
                const grain=hash(x,y);
                const scratch=grain>.987 && x%16<4;
                const rust=grain>.992 && y%37<18;
                const level=Math.max(58,Math.min(240,Math.round(
                    211+(grain-.5)*38-(seam?78:grout?21:0)-
                    (scratch?48:0)-(rust?23:0))));
                const off=(y*256+x)*4;
                frame.data[off]=Math.min(255,level+(rust?14:0));
                frame.data[off+1]=Math.max(0,level-(rust?14:0));
                frame.data[off+2]=Math.max(0,level-(rust?26:0));
                frame.data[off+3]=255;
            }
            ctx.putImageData(frame,0,0);
            // Visible rivet seams: texturing a mesh does not alter its AABB.
            ctx.fillStyle='rgba(20,28,35,0.64)';
            for(let x=5;x<256;x+=48){
                for(let y=6;y<256;y+=32){
                    ctx.beginPath();ctx.arc(x,y,1.7,0,Math.PI*2);ctx.fill();
                }
            }
            const tex=new THREE.CanvasTexture(canvas);
            tex.name='MAP4_GFX11C5_AUTHORED_STEEL_DIRT_RIVETS';
            tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
            tex.anisotropy=4;
            tex.encoding=THREE.sRGBEncoding;
            tex.needsUpdate=true;
            return tex;
        }
        function h4Gfx11c5MakeContactShadow(){
            const canvas=document.createElement('canvas');
            canvas.width=canvas.height=128;
            const ctx=canvas.getContext('2d');
            const grd=ctx.createRadialGradient(64,64,9,64,64,62);
            grd.addColorStop(0,'rgba(14,20,27,.72)');
            grd.addColorStop(.48,'rgba(19,25,31,.45)');
            grd.addColorStop(.82,'rgba(20,27,35,.12)');
            grd.addColorStop(1,'rgba(20,27,35,0)');
            ctx.fillStyle=grd;ctx.fillRect(0,0,128,128);
            const tex=new THREE.CanvasTexture(canvas);
            tex.name='MAP4_GFX11C5_SOFT_CONTACT_SHADOW_ATLAS';
            tex.needsUpdate=true;return tex;
        }
        function h4Gfx11c5BuildLook(zone){
            if(h4Gfx11c5HeroMaterials.length)return;
            h4Gfx11c5WeatherMap=h4Gfx11c5MakeWeatherMap();
            h4Gfx11c5ShadowMap=h4Gfx11c5MakeContactShadow();
            h4Gfx11c5Stats.weatherTextureCount=2;
            for(let family=0;family<3;family++){
                const mesh=h4Gfx11c4HeroRoot.children[family];
                if(!mesh||!mesh.isInstancedMesh ||
                    !mesh.geometry.getAttribute('uv'))
                    throw new Error('NEXT11C5 requires authored UV hero');
                const old=mesh.material;
                const style=old.clone();
                style.name='MAP4_GFX11C5_WEATHERED_PBR_FAMILY_'+family;
                style.map=h4Gfx11c5WeatherMap;
                style.bumpMap=h4Gfx11c5WeatherMap;
                style.bumpScale=.022;
                style.metalness=.47;
                style.roughness=.75;
                style.flatShading=false;
                style.color.setHex([0xd9b7a0,0xb4c5cb,0xbab3d4][family]);
                style.needsUpdate=true;
                h4Gfx11c5HeroMaterials.push({mesh,old,style});
                mesh.material=style;
                h4Gfx11c5Stats.pbrFamilies++;
                h4Gfx11c5Stats.uvGeometries++;
            }
            const shadows=new THREE.InstancedMesh(
                new THREE.PlaneGeometry(1,1),
                new THREE.MeshBasicMaterial({
                    name:'MAP4_GFX11C5_SOFT_GROUND_CONTACT',
                    map:h4Gfx11c5ShadowMap,
                    color:0x27343d,transparent:true,
                    opacity:.64,depthWrite:false,
                    polygonOffset:true,polygonOffsetFactor:-1,
                    side:THREE.DoubleSide
                }),12);
            shadows.name='MAP4_GFX11C5_HERO_CONTACT_SHADOWS';
            shadows.userData.visualOnly=true;
            shadows.userData.noCollider=true;
            shadows.frustumCulled=false;
            const dummy=new THREE.Object3D();
            const zAxis=new THREE.Vector3(0,0,1);
            let instance=0;
            for(let family=0;family<3;family++)
                for(let index=0;index<4;index++){
                    const site=family*2+Math.floor(index/2);
                    const partner=index%2===1;
                    const at=H4_GFX11C_SITES[site];
                    const finalStation=site===5;
                    const progress=at+(finalStation?
                        (partner?2150:1450):(partner?1230:720));
                    const flank=site%2===0?-1:1;
                    const side=partner?
                        -flank*(finalStation?1450:1640):
                        flank*(finalStation?1250:1490);
                    const f=getRaceFrameAtDistance(progress);
                    dummy.position.copy(h4WorldPosition(progress,side,-418));
                    dummy.quaternion.setFromUnitVectors(zAxis,f.up);
                    dummy.scale.setScalar(1);
                    const factor=partner?.75:1;
                    dummy.scale.set(1350*factor,1100*factor,1);
                    dummy.updateMatrix();
                    shadows.setMatrixAt(instance++,dummy.matrix);
                }
            shadows.instanceMatrix.setUsage(THREE.StaticDrawUsage);
            shadows.instanceMatrix.needsUpdate=true;
            zone.add(shadows);
            h4Gfx11c5ContactShadows=shadows;
            h4Gfx11c5Stats.shadowInstances=12;
            h4Gfx11c5Stats.shadowBatches=1;
            // Tone down only NON-GUIDANCE ornamental W01 toroids.
            // Critical W05 HIGH_MARKER/BEACON and region guide rings
            // remain unchanged; the player still sees the same route cues.
            zone.traverse(mesh=>{
                if(!mesh.isMesh||mesh.geometry!==H4_DETAIL_GEO.ring ||
                    mesh.userData.h4Collider ||
                    mesh.userData.w05Kind ||
                    mesh.material===H4_MATERIALS.marker)return;
                const old=mesh.material;
                const style=old.clone();
                style.name='MAP4_GFX11C5_RECESSED_ORNAMENT';
                style.transparent=true;
                style.opacity=.40;
                style.depthWrite=false;
                style.color.multiplyScalar(.57);
                h4Gfx11c5DecorRings.push({mesh,old,style});
                mesh.material=style;
                h4Gfx11c5Stats.decorativeRingsRegraded++;
            });
            h4Gfx11c5Stats.lookEnabled=true;
        }
        function h4Gfx11c5SetLook(enabled){
            if(h4Gfx11c5Stats.lookEnabled===enabled)return;
            for(const item of h4Gfx11c5HeroMaterials)
                item.mesh.material=enabled?item.style:item.old;
            for(const item of h4Gfx11c5DecorRings)
                item.mesh.material=enabled?item.style:item.old;
            if(h4Gfx11c5ContactShadows)
                h4Gfx11c5ContactShadows.visible=enabled &&
                    state.map4Phase===3 &&
                    h4Gfx10ProfileName!=='LOW';
            h4Gfx11c5Stats.lookEnabled=enabled;
        }
        function h4Gfx11c5UpdateQuality(){
            if(!h4Gfx11c5ContactShadows)return;
            h4Gfx11c5ContactShadows.visible=
                h4Gfx11c5Stats.lookEnabled &&
                state.map4Phase===3 &&
                h4Gfx10ProfileName!=='LOW';
        }


        // NEXT11C6: authored, nonphysical industrial skylines. All structures
        // are baked once into three family-specific BufferGeometries; no rings,
        // physics bodies, navigation edits, network textures or runtime churn.
        const h4Gfx11c6Stats={
            skylineFamilies:0,skylineBatches:0,skylineInstances:0,
            newColliders:0,newLights:0,navigationUnchanged:true,
            lookEnabled:true,hasHumanAestheticApproval:false
        };
        let h4Gfx11c6Root=null;
        function h4Gfx11c6SkylineGeometry(family){
            const box=new THREE.BoxGeometry(1,1,1);
            const tower=new THREE.CylinderGeometry(.35,.49,1,12);
            const pipe=new THREE.CylinderGeometry(.13,.13,1,8);
            const exhaust=new THREE.CylinderGeometry(.14,.27,1,10);
            const shapes=[box,tower,pipe,exhaust];
            const points=[],normals=[],colors=[],uvs=[];
            const mat=new THREE.Matrix4(),normalMat=new THREE.Matrix3();
            const pos=new THREE.Vector3(),scale=new THREE.Vector3();
            const rotation=new THREE.Euler(),q=new THREE.Quaternion();
            const vertex=new THREE.Vector3(),normal=new THREE.Vector3();
            const add=(g,x,y,z,w,h,d,tint,rx=0,ry=0,rz=0)=>{
                pos.set(x,y,z);scale.set(w,h,d);
                rotation.set(rx,ry,rz);q.setFromEuler(rotation);
                mat.compose(pos,q,scale);normalMat.getNormalMatrix(mat);
                const expanded=g.index?g.toNonIndexed():g;
                const p=expanded.getAttribute('position'),
                    n=expanded.getAttribute('normal'),
                    uv=expanded.getAttribute('uv');
                const c=new THREE.Color(tint);
                for(let i=0;i<p.count;i++){
                    vertex.fromBufferAttribute(p,i).applyMatrix4(mat);
                    normal.fromBufferAttribute(n,i).applyMatrix3(normalMat).normalize();
                    points.push(vertex.x,vertex.y,vertex.z);
                    normals.push(normal.x,normal.y,normal.z);
                    colors.push(c.r,c.g,c.b);
                    uvs.push(uv?uv.getX(i)*1.6:0,
                        uv?uv.getY(i)*1.6:0);
                }
                if(expanded!==g)expanded.dispose();
            };
            const ink=0x25323b,iron=0x3d5765,slate=0x5e7980,
                rust=0x8d6b58,edge=0x9fb2b0,steel=0x708e96;
            if(family===0){
                // Petrochemical towers: one tall left stack, offset fractionator,
                // open pipe walkway, horizontal boilers and exposed scaffold.
                add(box,-.12,-.42,0,.88,.065,.62,ink);
                add(tower,-.37,.01,.0,.30,1.23,.30,iron);
                add(tower,.02,-.17,-.10,.39,.87,.39,rust);
                add(exhaust,-.37,.69,0,.18,.26,.18,ink);
                add(tower,.02,.32,-.10,.18,.10,.18,edge);
                add(box,.41,-.26,.14,.55,.27,.41,slate);
                add(box,.30,.28,-.23,.72,.065,.18,iron);
                add(box,.30,.34,-.25,.72,.025,.07,edge);
                add(pipe,.58,.09,-.25,.052,.53,.052,rust);
                for(let i=0;i<6;i++){
                    const yy=-.35+i*.13;
                    add(box,-.37,yy,.205,.32,.018,.025,i%2?iron:edge);
                }
                for(const x of [-.01,.27,.54]){
                    add(pipe,x,-.06,-.27,.042,.63,.042,ink);
                    add(box,x,-.08,-.27,.16,.02,.07,steel);
                }
                for(let i=0;i<3;i++){
                    add(pipe,.34,-.22+i*.10,.36,.025,.70,.025,rust,0,0,Math.PI/2);
                }
                add(box,.59,-.38,-.17,.18,.16,.31,ink);
                add(pipe,.67,.02,-.17,.10,.65,.10,iron);
            }else if(family===1){
                // Assembly skyline: deliberately open gantry span, off-centre
                // crane head and a dense service block, not another silo.
                add(box,0,-.46,0,.96,.065,.68,ink);
                add(box,-.47,-.01,-.12,.16,.98,.20,iron);
                add(box,.39,-.12,-.09,.19,.76,.22,slate);
                add(box,-.05,.42,-.14,1.05,.07,.17,iron);
                add(box,.09,.50,-.14,.93,.023,.075,edge);
                add(box,.19,.21,-.15,.08,.45,.08,rust);
                add(box,.20,.01,-.13,.26,.09,.25,ink);
                for(const side of [-1,1]){
                    add(box,side*.46,-.22,.17,.05,.61,.07,steel,0,0,side*.12);
                    add(box,side*.44,-.09,-.19,.05,.58,.07,iron,0,0,-side*.17);
                    add(box,side*.20,-.24,.15,.045,.55,.06,slate,0,0,side*.46);
                }
                add(box,-.55,-.39,.21,.28,.08,.30,ink);
                for(const offset of [-.11,.11]){
                    add(box,-.55+offset,-.19,.08,.042,.36,.055,slate);
                    add(box,-.55+offset,-.19,.33,.042,.36,.055,iron);
                }
                add(box,-.55,-.01,.21,.29,.045,.30,steel);
                add(exhaust,-.55,.09,.22,.17,.27,.17,ink);
                add(box,.57,-.31,.24,.15,.27,.20,iron);
                for(let i=0;i<4;i++){
                    const x=-.34+i*.22;
                    add(box,x,.34,-.30,.028,.13,.04,rust);
                }
                add(pipe,.05,.57,-.13,.031,.37,.031,edge,0,0,Math.PI/2);
            }else{
                // Power skyline: stepped transformer pylons, suspended
                // service bridge and tall asymmetric cooling/exhaust profile.
                // Intentional clear negative space; no neon torus decoration.
                add(box,0,-.46,0,.94,.065,.66,ink);
                add(box,-.37,-.05,-.04,.22,.93,.28,iron);
                add(tower,.34,-.12,-.07,.34,.84,.34,slate);
                add(exhaust,.34,.43,-.07,.24,.17,.24,ink);
                add(box,-.37,.49,-.04,.38,.12,.38,rust);
                add(box,-.34,.61,-.04,.17,.24,.17,iron);
                add(box,-.05,.13,-.27,.77,.055,.14,steel);
                add(box,.08,.23,-.29,.48,.035,.09,edge);
                for(const side of [-1,1]){
                    add(box,side*.57,-.20,-.25,.085,.58,.11,iron,0,0,side*.20);
                    add(box,side*.57,.10,-.25,.18,.045,.22,edge);
                }
                for(let i=0;i<5;i++){
                    add(box,-.06+i*.105,-.15,.36,.046,.42+i*.045,.085,
                        i%2?rust:slate,0,0,(i-2)*.065);
                }
                add(box,.49,-.39,.30,.29,.18,.28,ink);
                add(pipe,.56,-.12,.31,.092,.40,.092,rust);
                add(box,.56,.11,.31,.20,.04,.20,steel);
            }
            shapes.forEach(g=>g.dispose());
            const geometry=new THREE.BufferGeometry();
            geometry.name=['MAP4_GFX11C6_REFINERY_SKYLINE',
                'MAP4_GFX11C6_ASSEMBLY_GANTRY',
                'MAP4_GFX11C6_POWER_TRANSFORMER'][family];
            geometry.setAttribute('position',
                new THREE.Float32BufferAttribute(points,3));
            geometry.setAttribute('normal',
                new THREE.Float32BufferAttribute(normals,3));
            geometry.setAttribute('color',
                new THREE.Float32BufferAttribute(colors,3));
            geometry.setAttribute('uv',
                new THREE.Float32BufferAttribute(uvs,2));
            geometry.computeBoundingBox();geometry.computeBoundingSphere();
            return geometry;
        }
        function h4Gfx11c6BuildSkyline(zone){
            if(h4Gfx11c6Root)return;
            const root=new THREE.Group();
            root.name='MAP4_GFX11C6_SILHOUETTE_DEPTH';
            root.userData.visualOnly=true;
            root.userData.noCollider=true;
            const dummy=new THREE.Object3D();
            for(let family=0;family<3;family++){
                const geometry=h4Gfx11c6SkylineGeometry(family);
                const material=new THREE.MeshStandardMaterial({
                    name:'MAP4_GFX11C6_MUTED_STRUCTURE_'+family,
                    vertexColors:true,color:0xb5c3c2,
                    map:h4Gfx11c5WeatherMap,
                    bumpMap:h4Gfx11c5WeatherMap,bumpScale:.014,
                    metalness:.42,roughness:.84,
                    side:THREE.DoubleSide
                });
                const batch=new THREE.InstancedMesh(geometry,material,4);
                batch.name=['MAP4_GFX11C6_REFINERY_FRAMING',
                    'MAP4_GFX11C6_ASSEMBLY_FRAMING',
                    'MAP4_GFX11C6_POWER_FRAMING'][family];
                batch.frustumCulled=false;
                batch.userData.visualOnly=true;
                batch.userData.noCollider=true;
                batch.userData.h4Gfx11c6Skyline=true;
                for(let i=0;i<4;i++){
                    const site=family*2+Math.floor(i/2);
                    const partner=i%2===1;
                    const flank=site%2===0?-1:1;
                    // Offset in both depth and width to frame, not obstruct,
                    // the 3 flight lanes. Never passed to collision arrays.
                    const progress=H4_GFX11C_SITES[site]+
                        (partner?3300:2350);
                    const side=flank*(partner?-1660:1570);
                    const frame=getRaceFrameAtDistance(progress);
                    dummy.position.copy(h4WorldPosition(
                        progress,side,partner?100:120));
                    dummy.quaternion.setFromUnitVectors(H4_UP,frame.up);
                    dummy.rotateY((partner?-.11:.14)*(site%2?-1:1));
                    const size=partner?.84:1;
                    dummy.scale.set(740*size,(1000+family*140)*size,
                        610*size);
                    dummy.updateMatrix();
                    batch.setMatrixAt(i,dummy.matrix);
                    const tint=new THREE.Color(
                        [0x99877d,0x85999e,0x9390a7][family]);
                    tint.multiplyScalar(partner?.88:1);
                    batch.setColorAt(i,tint);
                    h4Gfx11c6Stats.skylineInstances++;
                }
                batch.instanceMatrix.setUsage(THREE.StaticDrawUsage);
                batch.instanceMatrix.needsUpdate=true;
                if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
                root.add(batch);
                h4Gfx11c6Stats.skylineFamilies++;
                h4Gfx11c6Stats.skylineBatches++;
            }
            zone.add(root);
            h4Gfx11c6Root=root;
        }
        function h4Gfx11c6SetLook(enabled){
            h4Gfx11c6Stats.lookEnabled=!!enabled;
            h4Gfx11c6UpdateQuality();
        }
        function h4Gfx11c6UpdateQuality(){
            if(!h4Gfx11c6Root)return;
            h4Gfx11c6Root.visible=h4Gfx11c6Stats.lookEnabled &&
                state.activeMap===MAP_MODES.MAP4 &&
                state.map4Phase===3 && h4Gfx10ProfileName!=='LOW';
        }


        // NEXT11C7: visual-only industrial curation; no gameplay, new lights,
        // texture allocations, collider changes or navigation ring changes.
        const h4Gfx11c7Stats={
            oldDecksCurated:0,decorativeBatchesCurated:0,
            reactorRingsCurated:0,exitHeroInstancesCurated:0,
            groundCurated:0,
            protectedMarkersUnchanged:true,newColliders:0,newLights:0,
            newTextures:0,lookEnabled:true,
            nativeGpuVerified:false,humanAestheticApproval:false
        };
        const H4_GFX11C7_FOG=new THREE.Color(0x4b5865);
        const h4Gfx11c7Styled=[];
        const h4Gfx11c7HeroMatrices=[];
        function h4Gfx11c7BuildCuration(zone){
            if(h4Gfx11c7Styled.length)return;
            if(!h4Gfx11c5WeatherMap)
                throw new Error('NEXT11C7 requires the shared PBR atlas');
            const add=(mesh,styled,kind)=>{
                if(!mesh||mesh.userData.h4Collider)
                    throw new Error('NEXT11C7 must not modify collider art');
                h4Gfx11c7Styled.push({
                    mesh,original:mesh.material,styled,kind
                });
            };
            for(const station of h4IndustrialGroups)
                for(const mesh of station.children){
                    if(!mesh.isMesh||!mesh.userData.h4VisualOnly)continue;
                    const kind=mesh.userData.w05Kind;
                    if(kind!=='SERVICE_DECK'&&kind!=='CARGO_PLATFORM')continue;
                    if(!mesh.geometry.getAttribute('uv'))
                        throw new Error('NEXT11C7 W05 deck UV missing');
                    const material=new THREE.MeshStandardMaterial({
                        name:'MAP4_GFX11C7_WEATHERED_'+kind,
                        map:h4Gfx11c5WeatherMap,
                        bumpMap:h4Gfx11c5WeatherMap,bumpScale:.011,
                        color:kind==='SERVICE_DECK'?0x6e858e:0x788281,
                        metalness:.43,roughness:.83,side:THREE.DoubleSide
                    });
                    add(mesh,material,kind);
                    h4Gfx11c7Stats.oldDecksCurated++;
                }
            // These are FACTORY processing collars; not route guidance.
            const identities=zone.getObjectByName(
                'MAP4_GFX11C_SIX_FACTORY_IDENTITIES');
            if(!identities)throw new Error('NEXT11C7 missing factories');
            for(const name of ['SERVICE_COLLARS','SIGNAL_CORES']){
                const mesh=identities.getObjectByName('MAP4_GFX11C_'+name);
                if(!mesh||!mesh.isInstancedMesh||
                    !mesh.userData.visualOnly||
                    !mesh.geometry.getAttribute('uv'))
                    throw new Error('NEXT11C7 nonphysical '+name+' missing');
                const material=new THREE.MeshStandardMaterial({
                    name:'MAP4_GFX11C7_RECESSED_'+name,
                    map:h4Gfx11c5WeatherMap,
                    metalness:.44,roughness:.84,
                    color:name==='SERVICE_COLLARS'?0x647d84:0xb08c67,
                    side:THREE.DoubleSide
                });
                add(mesh,material,name);
                h4Gfx11c7Stats.decorativeBatchesCurated++;
            }
            // IN06 visual-only power toroids, NOT race guide hoops.
            // Massive paired rings currently dominate 09 exit; recess them
            // as compact industrial turbine collars. Collider AABBs unchanged.
            const reactor=h4IndustrialGroups[5].getObjectByName(
                'MAP4_GFX06C_IN06_REACTOR_SECURITY_POWER');
            if(!reactor)throw new Error('NEXT11C7 IN06 plant missing');
            for(let i=0;i<2;i++){
                const mesh=reactor.getObjectByName(
                    'IN06_CENTRAL_POWER_TOROID_'+i);
                if(!mesh||!mesh.userData.visualOnly||
                    !mesh.geometry.getAttribute('uv'))
                    throw new Error('NEXT11C7 physical reactor ring blocked');
                const mat=mesh.material.clone();
                mat.name='MAP4_GFX11C7_RECESSED_REACTOR_'+i;
                mat.map=h4Gfx11c5WeatherMap;
                mat.bumpMap=h4Gfx11c5WeatherMap;
                mat.bumpScale=.012;
                mat.color.setHex(i?0x657f83:0x847468);
                mat.roughness=.85;mat.metalness=.43;
                mat.needsUpdate=true;
                add(mesh,mat,'REACTOR_TOROID');
                const entry=h4Gfx11c7Styled[h4Gfx11c7Styled.length-1];
                entry.originalScale=mesh.scale.clone();
                entry.styledScale=mesh.scale.clone().multiplyScalar(.76);
                h4Gfx11c7Stats.reactorRingsCurated++;
            }
            // The huge rings inside the 09 frame belong to the pre-existing
            // C4 ENERGY hero InstancedMesh, not the distant IN06 toroids.
            // Recompose ONLY site-6's two visual-only instances; preserve
            // the other ten C4 instances and every gameplay volume.
            const energy=h4Gfx11c4HeroRoot.children[2];
            if(!energy||!energy.isInstancedMesh||
                !energy.userData.noCollider||energy.count!==4)
                throw new Error('NEXT11C7 energy hero must be nonphysical');
            for(const index of [2,3]){
                const original=new THREE.Matrix4();
                energy.getMatrixAt(index,original);
                const pos=new THREE.Vector3(),rot=new THREE.Quaternion(),
                    scale=new THREE.Vector3();
                original.decompose(pos,rot,scale);
                const styled=new THREE.Matrix4().compose(
                    pos,rot,scale.multiplyScalar(.78));
                h4Gfx11c7HeroMatrices.push({
                    mesh:energy,index,original,styled,active:false
                });
                h4Gfx11c7Stats.exitHeroInstancesCurated++;
            }
            // Geometry and terrain height untouched, only its visual normal
            // ripple is muted. Physically traversable world remains identical.
            const ground=zone.children.find(x=>
                x.isMesh&&x.userData.h4TerrainSceneryOnly);
            if(!ground||ground.userData.h4Collider)
                throw new Error('NEXT11C7 requires nonphysical ground');
            const matte=ground.material.clone();
            matte.name='MAP4_GFX11C7_MATTE_INDUSTRIAL_GROUND';
            matte.normalMap=null;matte.roughnessMap=null;
            matte.roughness=1;matte.metalness=0;matte.needsUpdate=true;
            add(ground,matte,'GROUND');
            h4Gfx11c7Stats.groundCurated++;
            h4Gfx11c7UpdateQuality();
        }
        function h4Gfx11c7SetLook(enabled){
            h4Gfx11c7Stats.lookEnabled=!!enabled;
            h4Gfx11c7UpdateQuality();
        }
        function h4Gfx11c7UpdateQuality(){
            const active=h4Gfx11c7Stats.lookEnabled &&
                state.activeMap===MAP_MODES.MAP4 &&
                state.map4Phase===3 && h4Gfx10ProfileName!=='LOW';
            for(const entry of h4Gfx11c7HeroMatrices){
                if(entry.active!==active){
                    entry.mesh.setMatrixAt(entry.index,
                        active?entry.styled:entry.original);
                    entry.mesh.instanceMatrix.needsUpdate=true;
                    entry.active=active;
                }
            }
            for(const item of h4Gfx11c7Styled){
                const target=active?item.styled:item.original;
                if(item.mesh.material!==target)item.mesh.material=target;
                if(item.originalScale){
                    const scale=active?item.styledScale:item.originalScale;
                    if(!item.mesh.scale.equals(scale))item.mesh.scale.copy(scale);
                }
            }
        }


        // NEXT11C8: architecture, not more collision boxes. Overlay an authored
        // ventilated facade and service flutes on the EXISTING protected W02
        // physical shells. The exact 34 historical mesh geometries/AABBs stay.
        // A single batched mesh per geometry family; no physical registration.
        const h4Gfx11c8Stats={
            facades:0,boxFacades:0,towerFacades:0,batches:0,
            trianglesAdded:0,groundAtlases:0,groundUpdated:0,
            addedColliders:0,addedLights:0,
            protectedGeometryUnchanged:true,protectedNavigationUnchanged:true,
            lookEnabled:true,nativeGpuVerified:false,humanAestheticApproval:false
        };
        let h4Gfx11c8Root=null,h4Gfx11c8Ground=null,
            h4Gfx11c8GroundMaterial=null,h4Gfx11c8GroundFallback=null;
        function h4Gfx11c8FacadeGeometry(tower){
            const box=new THREE.BoxGeometry(1,1,1).toNonIndexed();
            const positions=[],normals=[],colors=[],uvs=[];
            const matrix=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3();
            const p=new THREE.Vector3(),sc=new THREE.Vector3();
            const q=new THREE.Quaternion(),e=new THREE.Euler();
            const v=new THREE.Vector3(),n=new THREE.Vector3();
            const pa=box.getAttribute('position'),na=box.getAttribute('normal'),
                ua=box.getAttribute('uv');
            const add=(x,y,z,w,h,d,hex,angle=0)=>{
                p.set(x,y,z);e.set(0,angle,0);q.setFromEuler(e);
                sc.set(w,h,d);matrix.compose(p,q,sc);
                normalMatrix.getNormalMatrix(matrix);
                const color=new THREE.Color(hex);
                for(let i=0;i<pa.count;i++){
                    v.fromBufferAttribute(pa,i).applyMatrix4(matrix);
                    n.fromBufferAttribute(na,i)
                        .applyMatrix3(normalMatrix).normalize();
                    positions.push(v.x,v.y,v.z);
                    normals.push(n.x,n.y,n.z);
                    colors.push(color.r,color.g,color.b);
                    uvs.push(ua.getX(i)*1.5,ua.getY(i)*1.5);
                }
            };
            const dark=0x24353f,steel=0x617782,
                copper=0x8a6b57,light=0x8fa5aa;
            if(!tower){
                // True recessed negative-space vent slots and braced facade:
                // dark voids, horizontal louvres and exposed vertical members.
                // Protrusion stays within ~2% of the original unit-shell size.
                for(const side of [-1,1]){
                    const z=side*.511;
                    for(const x of [-.42,.42])
                        add(x,.015,z,.045,.87,.025,steel);
                    for(const y of [-.37,.37])
                        add(0,y,z,.86,.055,.026,dark);
                    for(const cx of [-.255,0,.255])
                        for(const cy of [-.15,.19]){
                            add(cx,cy,z,.207,.22,.018,dark);
                            for(const slit of [-1,0,1])
                                add(cx,cy+slit*.058,z+side*.013,
                                    .186,.020,.018,slit===0?copper:light);
                        }
                    // Irregular maintenance hatches identify machinery,
                    // not another generic cube/wall.
                    add(.31,-.33,z+side*.012,.13,.09,.012,copper);
                }
                for(const x of [-.47,.47])
                    for(const z of [-.32,.32])
                        add(x,0,z,.024,.91,.055,dark);
                for(const x of [-.38,.38])
                    add(x,.49,0,.055,.018,.79,steel);
                add(0,.49,0,.59,.021,.42,dark);
            }else{
                // Seven-sided original cylindrical shell. Vertical heat
                // exchangers instead of glowing rings or bright toy collars.
                for(let i=0;i<7;i++){
                    const angle=i*Math.PI*2/7;
                    const x=Math.sin(angle)*1.009,
                          z=Math.cos(angle)*1.009;
                    add(x,-.01,z,.085,.85,.028,i%3===0?copper:steel,
                        angle);
                    for(const y of [-.26,.16])
                        add(x,y,z+Math.cos(angle)*.014,.10,.058,.036,
                            dark,angle);
                }
                // Slim roof fixture (still visual only) with open centre.
                for(let i=0;i<4;i++){
                    const angle=(i+.5)*Math.PI/2;
                    add(Math.sin(angle)*.67,.475,
                        Math.cos(angle)*.67,.12,.022,.16,light,angle);
                }
            }
            box.dispose();
            const geometry=new THREE.BufferGeometry();
            geometry.name=tower?
                'MAP4_GFX11C8_SCULPTED_TOWER_COOLING_FLUTES':
                'MAP4_GFX11C8_INDUSTRIAL_LV_VENT_FACADE';
            geometry.setAttribute('position',
                new THREE.Float32BufferAttribute(positions,3));
            geometry.setAttribute('normal',
                new THREE.Float32BufferAttribute(normals,3));
            geometry.setAttribute('color',
                new THREE.Float32BufferAttribute(colors,3));
            geometry.setAttribute('uv',
                new THREE.Float32BufferAttribute(uvs,2));
            geometry.computeBoundingBox();geometry.computeBoundingSphere();
            return geometry;
        }
        function h4Gfx11c8GroundAtlas(){
            const canvas=document.createElement('canvas');
            canvas.width=canvas.height=256;
            const context=canvas.getContext('2d');
            const data=context.createImageData(256,256);
            const hash=(x,y)=>{
                let v=Math.imul(x+77,374761393)^
                    Math.imul(y+133,668265263);
                v=Math.imul(v^(v>>>13),1274126177);
                return ((v^(v>>>16))>>>0)/4294967295;
            };
            for(let y=0;y<256;y++)for(let x=0;x<256;x++){
                const noise=hash(x,y),patch=hash(x>>4,y>>4),
                    gravel=hash(x>>2,y>>2);
                const hairline=x%77<2||y%91<2;
                const stain=Math.sin((x+32)*.038)*
                    Math.sin((y+14)*.065)>.68;
                const value=Math.max(50,Math.min(230,
                    Math.round(188+(noise-.5)*45+(gravel-.5)*34+
                        (patch-.5)*30-(hairline?35:0)-(stain?23:0))));
                const at=(y*256+x)*4;
                data.data[at]=value;
                data.data[at+1]=value+1;
                data.data[at+2]=Math.min(255,value+3);
                data.data[at+3]=255;
            }
            context.putImageData(data,0,0);
            // Small irregular tar seams and oil drips, not perfect checker.
            context.strokeStyle='rgba(37,42,43,.32)';
            context.lineWidth=1.4;
            for(let i=0;i<17;i++){
                const x=(i*47+23)%256,y=(i*79+51)%256;
                context.beginPath();context.moveTo(x,y);
                context.lineTo(x+10+(i%4)*6,y+3);
                context.lineTo(x+22+(i%3)*7,y+8+(i%5)*3);
                context.stroke();
            }
            const texture=new THREE.CanvasTexture(canvas);
            texture.name='MAP4_GFX11C8_AUTHORED_CONCRETE_SILT_ALBEDO';
            texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
            texture.encoding=THREE.sRGBEncoding;
            texture.anisotropy=4;
            texture.needsUpdate=true;
            return texture;
        }
        function h4Gfx11c8BuildFacades(zone){
            if(h4Gfx11c8Root)return;
            if(!h4Gfx11c5WeatherMap)
                throw new Error('NEXT11C8 requires existing steel atlas');
            const shells=zone.children.filter(m=>m.isMesh&&
                m.userData.h4Vis02Protected&&!!m.userData.h4Collider);
            if(shells.length<20)
                throw new Error('NEXT11C8 missing W02 protected facades');
            const originals=shells.map(m=>({
                mesh:m,geo:m.geometry,collider:m.userData.h4Collider
            }));
            const root=new THREE.Group();
            root.name='MAP4_GFX11C8_AUTHORED_INDUSTRY_FACADES';
            root.userData.visualOnly=true;
            root.userData.noCollider=true;
            for(const isTower of [false,true]){
                const targets=shells.filter(m=>m.geometry===
                    (isTower?H4_MESHES.tower:H4_MESHES.structure));
                if(!targets.length)continue;
                const geometry=h4Gfx11c8FacadeGeometry(isTower);
                const material=new THREE.MeshStandardMaterial({
                    name:isTower?'MAP4_GFX11C8_COOLING_FLUTE_PBR':
                        'MAP4_GFX11C8_VENTILATED_FACADE_PBR',
                    map:h4Gfx11c5WeatherMap,
                    bumpMap:h4Gfx11c5WeatherMap,bumpScale:.009,
                    vertexColors:true,color:0xb9c3c4,
                    metalness:.50,roughness:.80,
                    side:THREE.DoubleSide
                });
                const batch=new THREE.InstancedMesh(
                    geometry,material,targets.length);
                batch.name=isTower?'MAP4_GFX11C8_TOWER_FACADES':
                    'MAP4_GFX11C8_BLOCK_FACADES';
                batch.userData.visualOnly=true;
                batch.userData.noCollider=true;
                batch.frustumCulled=false;
                for(let i=0;i<targets.length;i++){
                    const source=targets[i];
                    source.updateMatrix();
                    batch.setMatrixAt(i,source.matrix);
                    batch.setColorAt(i,new THREE.Color(
                        [0xb5a798,0x9bb0b7,0x9fa1ab][i%3]));
                }
                batch.instanceMatrix.setUsage(THREE.StaticDrawUsage);
                batch.instanceMatrix.needsUpdate=true;
                if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
                root.add(batch);
                h4Gfx11c8Stats.facades+=targets.length;
                if(isTower)h4Gfx11c8Stats.towerFacades+=targets.length;
                else h4Gfx11c8Stats.boxFacades+=targets.length;
                h4Gfx11c8Stats.batches++;
                h4Gfx11c8Stats.trianglesAdded+=
                    geometry.getAttribute('position').count/3*targets.length;
            }
            if(h4Gfx11c8Stats.facades!==shells.length)
                throw new Error('NEXT11C8 lost a protected facade');
            for(const original of originals)
                if(original.mesh.geometry!==original.geo||
                   original.mesh.userData.h4Collider!==original.collider)
                    throw new Error('NEXT11C8 changed W02 physics identity');
            const groundEntry=h4Gfx11c7Styled.find(x=>x.kind==='GROUND');
            if(!groundEntry||!groundEntry.mesh.userData.h4TerrainSceneryOnly)
                throw new Error('NEXT11C8 missing C7 visual-only ground');
            const atlas=h4Gfx11c8GroundAtlas();
            h4Gfx11c8Ground=groundEntry.mesh;
            h4Gfx11c8GroundFallback=groundEntry;
            h4Gfx11c8GroundMaterial=groundEntry.styled.clone();
            h4Gfx11c8GroundMaterial.name=
                'MAP4_GFX11C8_WORN_INDUSTRIAL_GROUND';
            h4Gfx11c8GroundMaterial.map=atlas;
            h4Gfx11c8GroundMaterial.color.setHex(0xc6c8c6);
            h4Gfx11c8GroundMaterial.roughness=1;
            h4Gfx11c8GroundMaterial.metalness=0;
            h4Gfx11c8GroundMaterial.needsUpdate=true;
            h4Gfx11c8Stats.groundAtlases=1;
            h4Gfx11c8Stats.groundUpdated=1;
            zone.add(root);h4Gfx11c8Root=root;
            h4Gfx11c8UpdateQuality();
        }
        function h4Gfx11c8SetLook(enabled){
            h4Gfx11c8Stats.lookEnabled=!!enabled;
            h4Gfx11c8UpdateQuality();
        }
        function h4Gfx11c8UpdateQuality(){
            if(!h4Gfx11c8Root)return;
            const active=h4Gfx11c8Stats.lookEnabled &&
                state.activeMap===MAP_MODES.MAP4 &&
                state.map4Phase===3 && h4Gfx10ProfileName!=='LOW';
            h4Gfx11c8Root.visible=active;
            const fallback=h4Gfx11c7Stats.lookEnabled &&
                state.activeMap===MAP_MODES.MAP4 &&
                state.map4Phase===3 && h4Gfx10ProfileName!=='LOW'?
                    h4Gfx11c8GroundFallback.styled:
                    h4Gfx11c8GroundFallback.original;
            const target=active?h4Gfx11c8GroundMaterial:fallback;
            if(h4Gfx11c8Ground.material!==target)
                h4Gfx11c8Ground.material=target;
        }


        // NEXT11C9 / FUNCTIONAL-READABILITY: real industrial silhouettes.
        // All pieces are NONPHYSICAL and authored/baked exactly once.
        // 34 protected W02 shells retain identical mesh, geometry and AABB.
        // Only two visual C4 site-6 ring instances are swapped for a distinct
        // ring-free facility; C7 can restore the original matrices for A/B.
        const h4Gfx11c9Stats={
            roofModules:0,roofBlocks:0,roofTowers:0,roofBatches:0,
            exitManifolds:0,exitBatches:0,
            bridgeOverlays:0,bridgeBatches:0,
            newColliders:0,newLights:0,newTextures:0,
            protectedOriginals:true,navigationOriginals:true,
            lookEnabled:true,active:false,humanAestheticApproval:false,
            nativeGpuVerified:false
        };
        const h4Gfx11c9EnergyEntries=[];
        let h4Gfx11c9Root=null,h4Gfx11c9LastC7Active=null;
        function h4Gfx11c9BakeMachine(type){
            const box=new THREE.BoxGeometry(1,1,1);
            const cylinder=new THREE.CylinderGeometry(1,1,1,10);
            const frustum=new THREE.CylinderGeometry(.65,1,1,12);
            const primitives=[box,cylinder,frustum];
            const pos=[],normal=[],color=[],uv=[];
            const mat=new THREE.Matrix4(),nm=new THREE.Matrix3();
            const origin=new THREE.Vector3(),size=new THREE.Vector3();
            const rotation=new THREE.Euler(),quat=new THREE.Quaternion();
            const p=new THREE.Vector3(),n=new THREE.Vector3();
            const add=(g,x,y,z,w,h,d,tint,rx=0,ry=0,rz=0)=>{
                origin.set(x,y,z);size.set(w,h,d);
                rotation.set(rx,ry,rz);quat.setFromEuler(rotation);
                mat.compose(origin,quat,size);nm.getNormalMatrix(mat);
                const exp=g.index?g.toNonIndexed():g;
                const pa=exp.getAttribute('position'),
                    na=exp.getAttribute('normal'),
                    ua=exp.getAttribute('uv');
                const shade=new THREE.Color(tint);
                for(let i=0;i<pa.count;i++){
                    p.fromBufferAttribute(pa,i).applyMatrix4(mat);
                    n.fromBufferAttribute(na,i).applyMatrix3(nm).normalize();
                    pos.push(p.x,p.y,p.z);
                    normal.push(n.x,n.y,n.z);
                    color.push(shade.r,shade.g,shade.b);
                    uv.push(ua?ua.getX(i)*1.3:0,ua?ua.getY(i)*1.3:0);
                }
                if(exp!==g)exp.dispose();
            };
            const base=0x253640,steel=0x667d83,light=0x96a5a3,
                copper=0x90725d,shadow=0x1f3038;
            if(type===0){
                // Flat shell ROOF: no new giant slabs. An asymmetric bank
                // of heat exchangers, open fan bays, ducting and access rails.
                // Small volumes mostly sit within +0.5 of the source shell.
                for(const x of [-.28,.03]){
                    add(box,x,.496,-.19,.24,.018,.31,base);
                    for(let i=0;i<4;i++)
                        add(box,x-.084+i*.056,.518,-.19,
                            .024,.05,.29,i%2?steel:shadow);
                    for(const z of [-.34,-.04])
                        add(box,x,.552,z,.26,.014,.019,copper);
                    add(cylinder,x,.54,-.19,.13,.024,.13,steel);
                    for(let j=0;j<4;j++){
                        const t=j*Math.PI/2;
                        add(box,x+Math.sin(t)*.042,.556,
                            -.19+Math.cos(t)*.042,
                            .020,.013,.066,shadow,0,-t,0);
                    }
                }
                // Distinct ventilation outlet and curved-looking pipe bends
                // from grouped straight segments; one batch geometry.
                add(box,.32,.505,.20,.12,.10,.15,steel);
                add(box,.32,.565,.20,.09,.025,.10,base);
                add(cylinder,.29,.54,.05,.045,.13,.045,copper);
                add(cylinder,.23,.572,.05,.045,.10,.045,copper);
                for(const x of [-.47,.47])
                    for(const z of [-.42,.42])
                        add(box,x,.511,z,.017,.085,.017,light);
                for(const z of [-.42,.42])
                    add(box,0,.554,z,.96,.017,.019,shadow);
            }else if(type===1){
                // Seven-sided tower ROOF: central capped gas vent and three
                // off-axis cooling ducts; no ornamental floating hoops.
                add(frustum,0,.491,0,.32,.085,.32,steel);
                add(cylinder,0,.555,0,.105,.12,.105,shadow);
                add(frustum,0,.62,0,.15,.045,.15,copper);
                for(let i=0;i<3;i++){
                    const t=i*2*Math.PI/3,
                        x=Math.sin(t)*.66,z=Math.cos(t)*.66;
                    add(cylinder,x,.515,z,.10,.14,.10,base);
                    add(box,x,.595,z,.15,.022,.15,light);
                    add(box,x*.6,.55,z*.6,.024,.11,.024,steel,0,t,0);
                }
                for(let i=0;i<6;i++){
                    const t=i*Math.PI/3,x=Math.sin(t)*.86,z=Math.cos(t)*.86;
                    add(box,x,.50,z,.06,.024,.10,shadow,0,t,0);
                }
            }else if(type===2){
                // Site 6 ring-free, asymmetrical POWER DISTRIBUTION PLANT.
                // Real machinery: twin fractionating ducts, a heat-exchange
                // tower, open pipe rack and overhead transformer buswork.
                // NO torus/arc primitive, glowing decorative ring, or
                // corridor/navigation marker.
                for(const x of [-.40,.40]){
                    add(box,x,-.47,0,.22,.055,.51,shadow);
                    add(box,x,-.20,.15,.09,.49,.10,steel);
                    add(cylinder,x,-.03,-.16,.26,.80,.26,x<0?copper:steel);
                    add(frustum,x,.41,-.16,.32,.19,.32,shadow);
                    add(cylinder,x,.62,-.16,.10,.33,.10,base);
                    add(frustum,x,.82,-.16,.16,.08,.16,copper);
                    for(const y of [-.32,.07,.39])
                        add(box,x,y,.16,.23,.035,.13,base);
                }
                add(box,0,-.46,0,.90,.065,.76,base);
                for(const x of [-.25,.25])
                    for(const z of [-.31,.31])
                        add(box,x,-.02,z,.07,.86,.075,shadow);
                for(const z of [-.31,.31]){
                    add(box,0,.39,z,.79,.065,.09,steel);
                    add(box,0,.22,z,.77,.036,.065,copper);
                }
                for(let k=0;k<5;k++){
                    const z=-.32+k*.15;
                    add(cylinder,0,-.12,z,.065,.82,.065,base,0,0,Math.PI/2);
                    add(box,0,.45,z,.84,.025,.023,k%2?light:copper);
                }
                // Tall open service gantry at one flank, no solid barrier.
                add(box,-.10,.57,.17,.52,.034,.08,light);
                for(const x of [-.34,.14])
                    add(box,x,.28,.17,.045,.58,.065,steel);
                for(const x of [-.30,.10])
                    add(box,x,.70,.17,.12,.22,.10,copper);
                add(box,.05,-.39,-.29,.46,.18,.20,steel);
                add(box,.05,-.27,-.29,.36,.022,.18,shadow);
            }else{
                // Regrade the EXISTING W05 physical cross-beams with
                // open lattice, maintenance ducts and exposed diagonals.
                // Underlying 36 collision bodies and source meshes remain.
                // Art stays against original beam's exterior skin.
                for(const z of [-.505,.505]){
                    for(const y of [-.41,.41])
                        add(box,0,y,z,.965,.06,.016,y<0?shadow:steel);
                    for(const x of [-.455,.455])
                        add(box,x,0,z,.055,.87,.026,base);
                    for(let k=0;k<5;k++){
                        const x=-.33+k*.165;
                        add(box,x,.03,z,.038,.68,.020,
                            k%2?steel:copper,0,0,k%2?.31:-.31);
                    }
                    add(box,0,.06,z,.81,.048,.016,light);
                    for(const x of [-.24,.24])
                        add(box,x,-.24,z+.016,.14,.15,.018,shadow);
                }
                // Three parallel utility conduits, distinct from flight
                // guidance rings. Colors are matte and not emissive.
                for(const y of [-.30,-.02,.28]){
                    add(cylinder,0,y,0,.052,.88,.052,
                        y<0?copper:steel,0,0,Math.PI/2);
                    for(const x of [-.30,.30])
                        add(box,x,y,0,.045,.11,.12,shadow);
                }
            }
            for(const g of primitives)g.dispose();
            const geometry=new THREE.BufferGeometry();
            geometry.name=['MAP4_GFX11C9_WORKING_ROOFTOP',
                'MAP4_GFX11C9_TOWER_EXHAUST',
                'MAP4_GFX11C9_RING_FREE_POWER_PLANT',
                'MAP4_GFX11C9_OPEN_PIPE_AND_BRIDGE_TRUSS'][type];
            geometry.setAttribute('position',
                new THREE.Float32BufferAttribute(pos,3));
            geometry.setAttribute('normal',
                new THREE.Float32BufferAttribute(normal,3));
            geometry.setAttribute('color',
                new THREE.Float32BufferAttribute(color,3));
            geometry.setAttribute('uv',
                new THREE.Float32BufferAttribute(uv,2));
            geometry.computeBoundingBox();geometry.computeBoundingSphere();
            return geometry;
        }
        function h4Gfx11c9BuildFunctionalIndustry(zone){
            if(h4Gfx11c9Root)return;
            if(!h4Gfx11c8Root||!h4Gfx11c4HeroRoot ||
                h4Gfx11c7HeroMatrices.length!==2)
                throw new Error('NEXT11C9 requires C4/C7/C8 authored plants');
            const originalShells=zone.children.filter(m=>m.isMesh&&
                m.userData.h4Vis02Protected&&!!m.userData.h4Collider);
            if(originalShells.length!==34)
                throw new Error('NEXT11C9 expected 34 VIS02 shell records');
            const snapshots=originalShells.map(m=>({
                mesh:m,geometry:m.geometry,collider:m.userData.h4Collider
            }));
            const root=new THREE.Group();
            root.name='MAP4_GFX11C9_FUNCTIONAL_POWER_AND_ROOFS';
            root.userData.visualOnly=true;root.userData.noCollider=true;
            const families=[
                {name:'ROOFTOP_HEAT_EXCHANGERS',type:0,geo:H4_MESHES.structure},
                {name:'TOWER_EXHAUST_MANIFOLDS',type:1,geo:H4_MESHES.tower}
            ];
            for(const spec of families){
                const targets=originalShells.filter(m=>m.geometry===spec.geo);
                if(!targets.length)continue;
                const geometry=h4Gfx11c9BakeMachine(spec.type);
                const material=new THREE.MeshStandardMaterial({
                    name:'MAP4_GFX11C9_WEATHERED_MACHINE_'+spec.type,
                    map:h4Gfx11c5WeatherMap,bumpMap:h4Gfx11c5WeatherMap,
                    bumpScale:.010,vertexColors:true,color:0xb2bbba,
                    metalness:.50,roughness:.81,side:THREE.DoubleSide
                });
                const mesh=new THREE.InstancedMesh(
                    geometry,material,targets.length);
                mesh.name='MAP4_GFX11C9_'+spec.name;
                mesh.userData.visualOnly=true;mesh.userData.noCollider=true;
                mesh.frustumCulled=false;
                for(let i=0;i<targets.length;i++){
                    targets[i].updateMatrix();
                    mesh.setMatrixAt(i,targets[i].matrix);
                    mesh.setColorAt(i,new THREE.Color(
                        [0x91a4a9,0x9f988e,0x9daeb0][i%3]));
                }
                mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
                mesh.instanceMatrix.needsUpdate=true;
                if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
                root.add(mesh);
                h4Gfx11c9Stats.roofModules+=targets.length;
                if(spec.type===0)h4Gfx11c9Stats.roofBlocks+=targets.length;
                else h4Gfx11c9Stats.roofTowers+=targets.length;
                h4Gfx11c9Stats.roofBatches++;
            }
            // Two existing protected cross-beams per station. Add only a
            // nonphysical open machinery skin, never a new solid collision.
            const bridges=h4IndustrialGroups.flatMap(station=>
                station.children.filter(mesh=>mesh.isMesh&&
                    mesh.userData.h4Collider&&
                    (mesh.userData.w05Kind==='OVERHEAD_PIPE'||
                     mesh.userData.w05Kind==='TRANSFER_BRIDGE')));
            if(bridges.length!==12)
                throw new Error('NEXT11C9 original W05 truss count changed');
            const bridgeGeometry=h4Gfx11c9BakeMachine(3);
            const bridgeMaterial=new THREE.MeshStandardMaterial({
                name:'MAP4_GFX11C9_WEATHERED_TRUSS_AND_PIPING',
                map:h4Gfx11c5WeatherMap,
                bumpMap:h4Gfx11c5WeatherMap,bumpScale:.011,
                vertexColors:true,color:0x9cacae,
                metalness:.46,roughness:.84,side:THREE.DoubleSide
            });
            const bridgeBatch=new THREE.InstancedMesh(
                bridgeGeometry,bridgeMaterial,bridges.length);
            bridgeBatch.name='MAP4_GFX11C9_PHYSICAL_BEAM_VISUAL_SKIN';
            bridgeBatch.userData.visualOnly=true;
            bridgeBatch.userData.noCollider=true;
            bridgeBatch.frustumCulled=false;
            for(let i=0;i<bridges.length;i++){
                const source=bridges[i];
                const collider=source.userData.h4Collider;
                if(collider.mesh!==source||
                    !source.geometry.getAttribute('uv'))
                    throw new Error('NEXT11C9 W05 collider pointer changed');
                source.updateMatrix();
                bridgeBatch.setMatrixAt(i,source.matrix);
                bridgeBatch.setColorAt(i,new THREE.Color(
                    [0x8c9ca1,0xa29b94,0x8799a0][i%3]));
            }
            bridgeBatch.instanceMatrix.setUsage(THREE.StaticDrawUsage);
            bridgeBatch.instanceMatrix.needsUpdate=true;
            if(bridgeBatch.instanceColor)
                bridgeBatch.instanceColor.needsUpdate=true;
            root.add(bridgeBatch);
            h4Gfx11c9Stats.bridgeOverlays=bridges.length;
            h4Gfx11c9Stats.bridgeBatches=1;
            const exitGeometry=h4Gfx11c9BakeMachine(2);
            const exitMaterial=new THREE.MeshStandardMaterial({
                name:'MAP4_GFX11C9_FUNCTIONAL_EXIT_DISTRIBUTION_STEEL',
                map:h4Gfx11c5WeatherMap,bumpMap:h4Gfx11c5WeatherMap,
                bumpScale:.012,vertexColors:true,color:0xb7c4c2,
                metalness:.48,roughness:.84,side:THREE.DoubleSide
            });
            const replacement=new THREE.InstancedMesh(
                exitGeometry,exitMaterial,2);
            replacement.name='MAP4_GFX11C9_NO_RING_EXIT_MANIFOLDS';
            replacement.frustumCulled=false;
            replacement.userData.visualOnly=true;
            replacement.userData.noCollider=true;
            for(let i=0;i<2;i++){
                const legacy=h4Gfx11c7HeroMatrices[i];
                if(legacy.index!==2+i||!legacy.mesh.userData.noCollider)
                    throw new Error('NEXT11C9 must only replace C4 site6 art');
                replacement.setMatrixAt(i,legacy.styled);
                replacement.setColorAt(i,new THREE.Color(
                    i===0?0x90a3a9:0xaaa09a));
                const pos=new THREE.Vector3(),rot=new THREE.Quaternion(),
                    size=new THREE.Vector3();
                legacy.styled.decompose(pos,rot,size);
                const hidden=new THREE.Matrix4().compose(
                    pos,rot,size.multiplyScalar(.00001));
                h4Gfx11c9EnergyEntries.push({
                    legacy,hidden,c9Active:false,c7Active:legacy.active
                });
            }
            replacement.instanceMatrix.setUsage(THREE.StaticDrawUsage);
            replacement.instanceMatrix.needsUpdate=true;
            if(replacement.instanceColor)
                replacement.instanceColor.needsUpdate=true;
            root.add(replacement);
            h4Gfx11c9Stats.exitManifolds=2;
            h4Gfx11c9Stats.exitBatches=1;
            for(const item of snapshots)
                if(item.mesh.geometry!==item.geometry||
                    item.mesh.userData.h4Collider!==item.collider)
                    throw new Error('NEXT11C9 cannot change physical W02 body');
            zone.add(root);h4Gfx11c9Root=root;
            h4Gfx11c9UpdateQuality();
        }
        function h4Gfx11c9SetLook(enabled){
            h4Gfx11c9Stats.lookEnabled=!!enabled;
            h4Gfx11c9UpdateQuality();
        }
        function h4Gfx11c9UpdateQuality(){
            if(!h4Gfx11c9Root)return;
            const active=h4Gfx11c9Stats.lookEnabled &&
                h4Gfx11c7Stats.lookEnabled &&
                state.activeMap===MAP_MODES.MAP4 &&
                state.map4Phase===3 && h4Gfx10ProfileName!=='LOW';
            h4Gfx11c9Root.visible=active;
            for(const entry of h4Gfx11c9EnergyEntries){
                if(entry.c9Active!==active||
                    entry.c7Active!==entry.legacy.active){
                    entry.legacy.mesh.setMatrixAt(entry.legacy.index,
                        active?entry.hidden:
                            (entry.legacy.active?
                                entry.legacy.styled:entry.legacy.original));
                    entry.legacy.mesh.instanceMatrix.needsUpdate=true;
                    entry.c9Active=active;
                    entry.c7Active=entry.legacy.active;
                }
            }
            h4Gfx11c9Stats.active=active;
        }


        // NEXT11C10: independently authored industrial districts, purpose-built
        // for this game's route, NOT copied/imported from a third-party model.
        // Designs: open heat recovery, suspended materials transfer, staggered
        // sorting/reclamation. No portal/ring silhouette and no collision.
        const H4_GFX11C10_LOCATIONS=Object.freeze([
            {site:0,at:19300,side:-1220,altitude:-105,size:930,turn:.15},
            {site:1,at:20400,side:1540,altitude:-145,size:770,turn:-.18},
            {site:2,at:26100,side:-1240,altitude:-155,size:1060,turn:.14},
            {site:3,at:27500,side:1510,altitude:-140,size:800,turn:-.12},
            {site:4,at:33300,side:-1160,altitude:-135,size:830,turn:.10},
            {site:5,at:32700,side:1470,altitude:-185,size:750,turn:-.16}
        ]);
        const h4Gfx11c10Stats={
            originalFamilies:0,originalDistricts:0,drawBatches:0,
            serviceYards:0,serviceDraws:0,serviceTriangles:0,
            newColliders:0,newLights:0,newExternalAssets:0,
            closedRouteMarkersAltered:0,lookEnabled:true,
            artReviewApproved:false,nativeGpuVerified:false
        };
        let h4Gfx11c10Root=null;
        function h4Gfx11c10DistrictGeometry(family){
            // All silhouettes are composed here from new mathematical parts.
            // Every batch is an authored single geometry with bounded cost.
            const box=new THREE.BoxGeometry(1,1,1);
            const pipe=new THREE.CylinderGeometry(.5,.5,1,10);
            const taper=new THREE.CylinderGeometry(.25,.5,1,10);
            const geom=[box,pipe,taper];
            const positions=[],normals=[],colors=[],uvs=[];
            const transform=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3();
            const position=new THREE.Vector3(),scale=new THREE.Vector3();
            const rot=new THREE.Euler(),q=new THREE.Quaternion();
            const p=new THREE.Vector3(),n=new THREE.Vector3();
            const add=(kind,x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>{
                const source=geom[kind];
                const expanded=source.index?source.toNonIndexed():source;
                position.set(x,y,z);scale.set(w,h,d);
                rot.set(rx,ry,rz);q.setFromEuler(rot);
                transform.compose(position,q,scale);
                normalMatrix.getNormalMatrix(transform);
                const xyz=expanded.getAttribute('position');
                const nor=expanded.getAttribute('normal');
                const tex=expanded.getAttribute('uv');
                const tint=new THREE.Color(c);
                for(let i=0;i<xyz.count;i++){
                    p.fromBufferAttribute(xyz,i).applyMatrix4(transform);
                    n.fromBufferAttribute(nor,i).applyMatrix3(normalMatrix).normalize();
                    positions.push(p.x,p.y,p.z);
                    normals.push(n.x,n.y,n.z);
                    colors.push(tint.r,tint.g,tint.b);
                    uvs.push(tex.getX(i)*1.4,tex.getY(i)*1.4);
                }
                if(expanded!==source)expanded.dispose();
            };
            const dark=0x263842,steel=0x667d80,aged=0x8b7565,
                blade=0x8ca1a5,soot=0x303d44;
            // Unobstructed negative-space lower rig, with actual support feet.
            for(const x of [-.49,.49])
                for(const z of [-.34,.34]){
                    add(0,x,-.30,z,.065,.37,.09,dark);
                    add(0,x,-.49,z,.17,.035,.21,soot);
                }
            for(const z of [-.36,.36]){
                add(0,0,-.13,z,1.02,.065,.09,steel);
                for(const x of [-.38,.38])
                    add(0,x,-.30,z,.045,.56,.065,soot,0,0,x<0?-.23:.23);
            }
            if(family===0){
                // HEAT RECOVERY: offset cyclone separator + elevated six-bay
                // heat exchanger, porous rack and tall unequal exhaust pipes.
                for(const [j,x] of [-.36,-.09,.18].entries()){
                    add(1,x,.05,-.05,.22,.76-j*.12,.22,
                        j===0?aged:steel);
                    add(2,x,.42-j*.06,-.05,.27,.15,.27,dark);
                    add(1,x,.53-j*.06,-.05,.075,.35+j*.14,.075,soot);
                    add(0,x,-.14,-.23,.26,.055,.28,aged);
                }
                for(let bay=0;bay<6;bay++){
                    const x=.38+bay*.045;
                    add(0,x,.04,-.21,.024,.51,.41,bay%2?steel:blade);
                    add(0,x,.24,-.21,.065,.035,.43,dark);
                }
                add(0,0,.31,.32,.92,.07,.09,steel);
                for(const x of [-.38,-.14,.12,.36])
                    add(0,x,.19,.32,.025,.27,.065,dark);
                add(0,.20,.31,.11,.59,.09,.20,aged,0,0,-.17);
            }else if(family===1){
                // MATERIALS TRANSFER: angled lifting gantry, two tiered
                // container cassettes and visible belt/hoist mechanisms.
                for(const x of [-.36,.36]){
                    add(0,x,.06,-.12,.065,.82,.085,steel,0,0,x<0?-.18:.18);
                    add(0,x,.35,-.12,.08,.16,.10,dark);
                }
                add(0,0,.43,-.12,1.03,.065,.10,blade);
                add(0,.17,.32,-.12,.085,.23,.13,aged);
                add(0,.17,.17,-.12,.02,.29,.025,dark);
                add(0,.17,.02,-.12,.23,.08,.16,steel);
                for(let j=0;j<5;j++){
                    const x=-.39+j*.20;
                    add(0,x,-.22,.11,.17,.15,.30,
                        j%2?aged:steel);
                    add(0,x,-.12,.11,.13,.02,.33,dark);
                    add(0,x,-.39,.14,.14,.02,.29,soot);
                }
                for(const z of [-.19,.32])
                    add(1,0,-.24,z,.082,.87,.082,dark,0,0,Math.PI/2);
                for(const j of [-1,0,1])
                    add(0,j*.27,.09,-.33,.025,.48,.032,steel);
            }else{
                // RECLAMATION: staggered press beds, stepped crusher housing,
                // fluted outfeed chutes and small enclosed cyclone plenum.
                for(let j=0;j<4;j++){
                    const x=-.38+j*.22,y=-.18+j*.035;
                    add(0,x,y,.06,.19,.18+j*.03,.42,
                        j%2?steel:aged);
                    add(0,x,y+.18,.06,.14,.075,.41,dark);
                    for(const z of [-.22,.27])
                        add(0,x,y+.27,z,.03,.14,.055,blade);
                }
                for(const x of [-.43,.43])
                    add(0,x,.20,-.14,.09,.55,.12,soot,0,0,
                        x<0?-.13:.13);
                add(0,0,.43,-.14,.92,.07,.13,steel);
                add(2,.25,.30,.31,.24,.30,.24,aged);
                add(1,.25,.58,.31,.09,.26,.09,dark);
                add(0,-.21,.02,.37,.48,.085,.12,steel,0,0,-.15);
                for(let i=0;i<6;i++)
                    add(0,-.36+i*.13,.08,.39,.04,.09,.09,
                        i%2?blade:dark,0,0,-.15);
            }
            geom.forEach(g=>g.dispose());
            const result=new THREE.BufferGeometry();
            result.name=[
                'MAP4_GFX11C10_ORIGINAL_HEAT_RECOVERY_GEOMETRY',
                'MAP4_GFX11C10_ORIGINAL_TRANSFER_GEOMETRY',
                'MAP4_GFX11C10_ORIGINAL_RECLAMATION_GEOMETRY'
            ][family];
            result.setAttribute('position',
                new THREE.Float32BufferAttribute(positions,3));
            result.setAttribute('normal',
                new THREE.Float32BufferAttribute(normals,3));
            result.setAttribute('color',
                new THREE.Float32BufferAttribute(colors,3));
            result.setAttribute('uv',
                new THREE.Float32BufferAttribute(uvs,2));
            result.computeBoundingBox();result.computeBoundingSphere();
            return result;
        }

        // NEXT11C10 service/access roads. Their role is grounding the
        // factory site silhouettes and adding nonrepeated industrial context.
        // Flat visual-only surface ribbons: NO walls or collision promises.
        // Originate from our own route geometry; no source asset or texture.
        function h4Gfx11c10ServiceYards(){
            const vertices=[],colors=[];
            const tint={
                asphalt:new THREE.Color(0x485057),
                edge:new THREE.Color(0x687279),
                worn:new THREE.Color(0x67655f),
                oil:new THREE.Color(0x343d43)
            };
            const point=(progress,side)=>h4WorldPosition(
                progress,side,-433);
            const face=(points,color,factor)=>{
                const c=tint[color];
                for(const p of points){
                    vertices.push(p.x,p.y,p.z);
                    colors.push(
                        c.r*factor,c.g*factor,c.b*factor);
                }
            };
            const quad=(from,to,left,right,color,factor)=>{
                const a=point(from,left),b=point(from,right),
                    c=point(to,left),d=point(to,right);
                face([a,b,d],color,factor);
                face([a,d,c],color,factor*.989);
            };
            const regions=[
                [16800,21000], // 07 open recovery approach
                [23400,28400], // 08 transfer and production yards
                [30500,33700]  // 09 power distribution support
            ];
            for(let region=0;region<regions.length;region++){
                const [from,to]=regions[region];
                for(const side of [-1,1]){
                    const sideBase=side*(region===2?1260:1370);
                    const segments=Math.ceil((to-from)/190);
                    for(let k=0;k<segments;k++){
                        const at=from+(to-from)*k/segments,
                            bt=from+(to-from)*(k+1)/segments;
                        const bend=Math.sin(k*.33+region*2.3)*
                            (region===1?48:31);
                        const center=sideBase+side*bend;
                        const stripe=1+Math.sin(k*1.71+region*2.4)*.055;
                        // Dark asphalt. Four irregular narrow edge lines
                        // give utility roads visible manufactured identity.
                        quad(at,bt,center-115,center+115,
                            'asphalt',stripe);
                        quad(at,bt,center-117,center-107,
                            'edge',.94);
                        quad(at,bt,center+107,center+117,
                            'edge',.94);
                        if(k%3===1){
                            const end=Math.min(bt,at+15);
                            quad(at,end,center-105,center+105,
                                'oil',.91);
                        }
                        if(k%5===0){
                            // Irregular short loading apron, not endless
                            // prefabricated tiled runway segments.
                            const apron=side>0?1:-1;
                            const y=center+apron*169;
                            quad(at,Math.min(to,at+125),
                                y-68,y+68,'worn',.86);
                        }
                    }
                    h4Gfx11c10Stats.serviceYards++;
                }
            }
            const geometry=new THREE.BufferGeometry();
            geometry.name='MAP4_GFX11C10_ORIGINAL_SERVICE_ACCESS_BEDS';
            geometry.setAttribute('position',
                new THREE.Float32BufferAttribute(vertices,3));
            geometry.setAttribute('color',
                new THREE.Float32BufferAttribute(colors,3));
            geometry.computeVertexNormals();
            // Solid matte soot/asphalt. Unlit ground signage avoids the
            // overexposed, unnaturally white triangles found in real 07/08
            // Chromium screenshots under this map's cinematic sun rig.
            const material=new THREE.MeshBasicMaterial({
                name:'MAP4_GFX11C10_DIRT_STAINED_SERVICE_ROADS',
                vertexColors:true,color:0x829099,
                toneMapped:false,fog:true,
                depthTest:true,depthWrite:true,side:THREE.DoubleSide,
                polygonOffset:true,polygonOffsetFactor:-1
            });
            const surface=new THREE.Mesh(geometry,material);
            surface.name='MAP4_GFX11C10_FUNCTIONAL_SERVICE_YARDS';
            surface.userData.visualOnly=true;
            surface.userData.noCollider=true;
            surface.frustumCulled=false;
            h4Gfx11c10Stats.serviceDraws=1;
            h4Gfx11c10Stats.serviceTriangles=
                geometry.getAttribute('position').count/3;
            return surface;
        }

        function h4Gfx11c10BuildDistricts(zone){
            if(h4Gfx11c10Root)return;
            if(!h4Gfx11c9Root||!h4Gfx11c5WeatherMap)
                throw new Error('NEXT11C10 C9 plant and shared atlas missing');
            const physics=[h4CanyonColliders.length,
                h4IndustrialColliders.length,planetaryBuildingColliders.length];
            const markers=h4IndustrialGroups.flatMap(g=>
                g.children.filter(m=>m.userData.w05Kind==='BEACON'||
                    m.userData.w05Kind==='HIGH_MARKER'));
            const originalMarkers=markers.map(mesh=>({
                mesh,geometry:mesh.geometry,material:mesh.material,
                matrix:mesh.matrix.clone(),collider:mesh.userData.h4Collider
            }));
            const root=new THREE.Group();
            root.name='MAP4_GFX11C10_ORIGINAL_FUNCTIONAL_DISTRICTS';
            root.userData.visualOnly=true;root.userData.noCollider=true;
            const dummy=new THREE.Object3D();
            for(let family=0;family<3;family++){
                const geometry=h4Gfx11c10DistrictGeometry(family);
                const mat=new THREE.MeshStandardMaterial({
                    name:'MAP4_GFX11C10_UNIQUE_MATTE_FACTORY_'+family,
                    map:h4Gfx11c5WeatherMap,bumpMap:h4Gfx11c5WeatherMap,
                    bumpScale:.010,color:0xb3bab6,vertexColors:true,
                    metalness:.42,roughness:.85,
                    side:THREE.DoubleSide
                });
                const batch=new THREE.InstancedMesh(geometry,mat,2);
                batch.name=['MAP4_GFX11C10_OPEN_RECOVERY_WORKS',
                    'MAP4_GFX11C10_LIFT_AND_TRANSFER_YARD',
                    'MAP4_GFX11C10_STEP_CRUSHER_RECLAMATION'][family];
                batch.userData.visualOnly=true;
                batch.userData.noCollider=true;
                batch.frustumCulled=false;
                for(let i=0;i<2;i++){
                    const def=H4_GFX11C10_LOCATIONS[family*2+i];
                    const frame=getRaceFrameAtDistance(def.at);
                    dummy.position.copy(h4WorldPosition(
                        def.at,def.side,def.altitude));
                    dummy.quaternion.setFromUnitVectors(H4_UP,frame.up);
                    dummy.rotateY(def.turn);
                    dummy.scale.set(def.size,def.size*1.10,def.size*.82);
                    dummy.updateMatrix();
                    batch.setMatrixAt(i,dummy.matrix);
                    batch.setColorAt(i,new THREE.Color(
                        i===0?0xa5b3b6:0x8d9da4));
                    h4Gfx11c10Stats.originalDistricts++;
                }
                batch.instanceMatrix.setUsage(THREE.StaticDrawUsage);
                batch.instanceMatrix.needsUpdate=true;
                if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
                root.add(batch);
                h4Gfx11c10Stats.originalFamilies++;
                h4Gfx11c10Stats.drawBatches++;
            }
            root.add(h4Gfx11c10ServiceYards());
            if(markers.length!==24||
                physics[0]!==h4CanyonColliders.length||
                physics[1]!==h4IndustrialColliders.length||
                physics[2]!==planetaryBuildingColliders.length)
                throw new Error('NEXT11C10 changed historical physics counts');
            if(!originalMarkers.every(x=>
                x.mesh.geometry===x.geometry&&
                x.mesh.material===x.material&&
                x.mesh.userData.h4Collider===x.collider&&
                x.mesh.matrix.equals(x.matrix)))
                throw new Error('NEXT11C10 moved route marker');
            zone.add(root);
            h4Gfx11c10Root=root;
            h4Gfx11c10UpdateQuality();
        }
        function h4Gfx11c10SetLook(enabled){
            h4Gfx11c10Stats.lookEnabled=!!enabled;
            h4Gfx11c10UpdateQuality();
        }
        function h4Gfx11c10UpdateQuality(){
            if(!h4Gfx11c10Root)return;
            h4Gfx11c10Root.visible=h4Gfx11c10Stats.lookEnabled &&
                state.activeMap===MAP_MODES.MAP4 &&
                state.map4Phase===3 && h4Gfx10ProfileName!=='LOW';
        }


        // NEXT11C11: Near-field readability, not another remote city layer.
        // Original work: broad functional panel rhythm, cooling louvers and
        // exposed mounting ribs on the EXISTING physical W02 shells.
        // Asset provenance: self-authored math only, no external mesh/texture.
        const h4Gfx11c11Stats={
            facadeTargets:0,boxTargets:0,towerTargets:0,
            facadeBatches:0,physicalMaterialsRegraded:0,
            trianglesAdded:0,newTextures:0,newLights:0,newColliders:0,
            protectedNavUnchanged:true,physicsGeometryUnchanged:true,
            lookEnabled:true,nativeGpuVerified:false,artApproved:false
        };
        const h4Gfx11c11Entries=[];
        let h4Gfx11c11Root=null;
        function h4Gfx11c11NearFacadeGeometry(isTower){
            const primitive=new THREE.BoxGeometry(1,1,1);
            const plain=primitive.toNonIndexed();
            const v=plain.getAttribute('position'),
                n=plain.getAttribute('normal'),uv=plain.getAttribute('uv');
            const pos=[],normal=[],colors=[],tex=[];
            const matrix=new THREE.Matrix4(),norm=new THREE.Matrix3(),
                origin=new THREE.Vector3(),scale=new THREE.Vector3(),
                quat=new THREE.Quaternion(),euler=new THREE.Euler(),
                point=new THREE.Vector3(),direction=new THREE.Vector3();
            const add=(x,y,z,w,h,d,color,angle=0)=>{
                origin.set(x,y,z);scale.set(w,h,d);
                euler.set(0,angle,0);quat.setFromEuler(euler);
                matrix.compose(origin,quat,scale);
                norm.getNormalMatrix(matrix);
                const shade=new THREE.Color(color);
                for(let j=0;j<v.count;j++){
                    point.fromBufferAttribute(v,j).applyMatrix4(matrix);
                    direction.fromBufferAttribute(n,j).applyMatrix3(norm).normalize();
                    pos.push(point.x,point.y,point.z);
                    normal.push(direction.x,direction.y,direction.z);
                    colors.push(shade.r,shade.g,shade.b);
                    tex.push(uv.getX(j)*1.2,uv.getY(j)*1.2);
                }
            };
            const charcoal=0x233640,steel=0x788b8c,
                patina=0x9b8975,rim=0x4f646b,vent=0x384d53;
            if(!isTower){
                // Four wall faces carry readable vertical machinery bays.
                // Relief is thin relative to the existing collider shell;
                // large dark bays create depth, narrow slats suggest active
                // ventilation instead of flat decorative checkerboards.
                for(const front of [-1,1]){
                    const z=front*.513;
                    for(const x of [-.32,0,.32]){
                        add(x,-.005,z,.277,.76,.022,charcoal);
                        for(const y of [-.32,-.12,.08,.28])
                            add(x,y,z+front*.016,.242,.035,.014,
                                y===.28?patina:vent);
                        add(x,.385,z+front*.012,.270,.055,.032,steel);
                        add(x,-.385,z+front*.011,.270,.042,.032,rim);
                    }
                    for(const x of [-.475,.475])
                        add(x,-.003,z,.035,.87,.042,steel);
                    add(0,.445,z,.98,.036,.09,rim);
                    add(.33,-.452,z,.21,.045,.047,patina);
                }
                for(const sign of [-1,1]){
                    const x=sign*.512;
                    for(const z of [-.27,.27]){
                        add(x,0,z,.025,.75,.40,charcoal);
                        for(const y of [-.30,-.10,.10,.30])
                            add(x+sign*.014,y,z,.020,.025,.36,rim);
                    }
                    add(x,.445,0,.045,.045,.91,steel);
                }
                // Roof as an OPEN perimeter rail; no huge horizontal slab.
                for(const x of [-.45,.45])
                    add(x,.492,0,.045,.018,.83,steel);
                for(const z of [-.40,.40])
                    add(0,.492,z,.87,.018,.045,steel);
            }else{
                // Seven flat tower bays: huge readable intake panels in the
                // gaps between the earlier C8 vertical steel cooling flutes.
                // Mesh radius=1; original cylinder facets remain physical.
                for(let i=0;i<7;i++){
                    const angle=(i+.5)*Math.PI*2/7;
                    const radial=.962;
                    const x=Math.sin(angle)*radial,
                          z=Math.cos(angle)*radial;
                    add(x,-.035,z,.59,.69,.024,charcoal,angle);
                    for(const y of [-.29,-.15,-.01,.13,.27])
                        add(x,y,z,.52,.029,.035,
                            y===.27?patina:vent,angle);
                    add(x,.372,z,.62,.048,.045,steel,angle);
                    add(x,-.394,z,.62,.044,.039,rim,angle);
                }
                for(let i=0;i<7;i++){
                    const angle=(i+.5)*Math.PI*2/7;
                    const x=Math.sin(angle)*.92,z=Math.cos(angle)*.92;
                    add(x,.487,z,.48,.033,.075,steel,angle);
                }
            }
            plain.dispose();primitive.dispose();
            const geo=new THREE.BufferGeometry();
            geo.name=isTower?'MAP4_GFX11C11_SEVEN_SIDED_INTAKE':
                'MAP4_GFX11C11_FUNCTIONAL_WALL_BAYS';
            geo.setAttribute('position',
                new THREE.Float32BufferAttribute(pos,3));
            geo.setAttribute('normal',
                new THREE.Float32BufferAttribute(normal,3));
            geo.setAttribute('color',
                new THREE.Float32BufferAttribute(colors,3));
            geo.setAttribute('uv',
                new THREE.Float32BufferAttribute(tex,2));
            geo.computeBoundingSphere();
            return geo;
        }
        function h4Gfx11c11BuildRelief(zone){
            if(h4Gfx11c11Root)return;
            if(!h4Gfx11c10Root||!h4Gfx11c5WeatherMap)
                throw new Error('NEXT11C11 requires previous authored site');
            const shells=zone.children.filter(mesh=>
                mesh.isMesh&&mesh.userData.h4Vis02Protected&&
                mesh.userData.h4Collider &&
                mesh.userData.h4Collider.progress<29200);
            if(shells.length<12)
                throw new Error('NEXT11C11 missing early physical factories');
            const allOriginal=zone.children.filter(mesh=>
                mesh.isMesh&&mesh.userData.h4Vis02Protected&&
                mesh.userData.h4Collider);
            if(allOriginal.length!==34)
                throw new Error('NEXT11C11 physical protected contract');
            const root=new THREE.Group();
            root.name='MAP4_GFX11C11_NEARFIELD_FACADE_RELIEF';
            root.userData.visualOnly=true;root.userData.noCollider=true;
            const styledMaterials=[0x788a8b,0x8b8278,0x798d95].map(
                (color,index)=>new THREE.MeshStandardMaterial({
                    name:'MAP4_GFX11C11_SOURCE_BODIES_'+index,
                    map:h4Gfx11c5WeatherMap,
                    color,metalness:.31,roughness:.84,
                    side:THREE.DoubleSide,flatShading:false
                }));
            const sourceTable=h4Gfx11c3PhysicalMaterials;
            for(const [index,mesh] of shells.entries()){
                const baseline=sourceTable.find(e=>e.mesh===mesh);
                if(!baseline||
                    baseline.originalGeometry!==mesh.geometry||
                    baseline.collider!==mesh.userData.h4Collider)
                    throw new Error('NEXT11C11 cannot touch collider identity');
                const family=mesh.geometry===H4_MESHES.tower?1:0;
                const closest=H4_GFX11C_SITES.reduce((best,at,i)=>
                    Math.abs(at-mesh.userData.h4Collider.progress)<
                    Math.abs(H4_GFX11C_SITES[best]-
                        mesh.userData.h4Collider.progress)?i:best,0);
                h4Gfx11c11Entries.push({
                    mesh,original:mesh.material,
                    styled:styledMaterials[Math.floor(closest/2)],
                    geometry:mesh.geometry,
                    collider:mesh.userData.h4Collider,
                    family
                });
                h4Gfx11c11Stats.physicalMaterialsRegraded++;
            }
            for(const isTower of [false,true]){
                const group=h4Gfx11c11Entries.filter(x=>
                    x.family===(isTower?1:0));
                if(!group.length)continue;
                const geometry=h4Gfx11c11NearFacadeGeometry(isTower);
                const mat=new THREE.MeshStandardMaterial({
                    name:isTower?'MAP4_GFX11C11_BAKED_TOWER_PANEL':
                        'MAP4_GFX11C11_BAKED_FACTORY_WALL',
                    vertexColors:true,map:h4Gfx11c5WeatherMap,
                    bumpMap:h4Gfx11c5WeatherMap,bumpScale:.008,
                    color:0xc4cdca,metalness:.36,roughness:.86,
                    side:THREE.DoubleSide
                });
                const batch=new THREE.InstancedMesh(
                    geometry,mat,group.length);
                batch.name=isTower?'MAP4_GFX11C11_TOWER_INTAKES':
                    'MAP4_GFX11C11_MACHINERY_WALL_BAYS';
                batch.userData.visualOnly=true;
                batch.userData.noCollider=true;batch.frustumCulled=false;
                for(let i=0;i<group.length;i++){
                    const shell=group[i].mesh;
                    shell.updateMatrix();
                    batch.setMatrixAt(i,shell.matrix);
                    batch.setColorAt(i,new THREE.Color(
                        [0x879a9a,0xa2a7a5,0x9d9790][i%3]));
                }
                batch.instanceMatrix.setUsage(THREE.StaticDrawUsage);
                batch.instanceMatrix.needsUpdate=true;
                if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
                root.add(batch);
                h4Gfx11c11Stats.facadeBatches++;
                h4Gfx11c11Stats.trianglesAdded+=
                    geometry.getAttribute('position').count/3*group.length;
                if(isTower)h4Gfx11c11Stats.towerTargets=group.length;
                else h4Gfx11c11Stats.boxTargets=group.length;
            }
            h4Gfx11c11Stats.facadeTargets=shells.length;
            for(const entry of h4Gfx11c11Entries)
                if(entry.mesh.geometry!==entry.geometry ||
                   entry.mesh.userData.h4Collider!==entry.collider)
                    throw new Error('NEXT11C11 changed physical shell');
            zone.add(root);h4Gfx11c11Root=root;
            h4Gfx11c11UpdateQuality();
        }
        function h4Gfx11c11SetLook(enabled){
            h4Gfx11c11Stats.lookEnabled=!!enabled;
            h4Gfx11c11UpdateQuality();
        }
        function h4Gfx11c11UpdateQuality(){
            if(!h4Gfx11c11Root)return;
            const active=h4Gfx11c11Stats.lookEnabled &&
                state.activeMap===MAP_MODES.MAP4&&state.map4Phase===3 &&
                h4Gfx10ProfileName!=='LOW';
            h4Gfx11c11Root.visible=active;
            for(const item of h4Gfx11c11Entries){
                const target=active?item.styled:item.original;
                if(item.mesh.material!==target)item.mesh.material=target;
            }
        }


        // NEXT11C12: Original industrial depth system. No prefab references,
        // proprietary mesh imports, or free-standing flight-lane obstacles.
        // 07/08 gain asymmetric near/mid/far industrial silhouettes built
        // from purposeful ductwork, separators and lifted machine frames.
        const H4_GFX11C12_SITES=Object.freeze([
            // Shift open mechanical volumes beyond the two lateral racing
            // routes: FAST_LOW centre -800, HUNTER_FLANK centre +900.
            // Narrow silhouettes retain tall vertical scale and depth cues.
            {at:18850,side:-1600,size:1220,turn:.17,family:0},
            {at:20350,side:1840,size:1030,turn:-.19,family:1},
            {at:21650,side:-1660,size:810,turn:.11,family:0},
            {at:25850,side:1900,size:1250,turn:-.15,family:1},
            {at:25550,side:-1550,size:1040,turn:.21,family:0},
            {at:28650,side:1740,size:820,turn:-.10,family:1}
        ]);
        const h4Gfx11c12Stats={
            originalFamilies:0,sites:0,batches:0,
            triangles:0,mutedNonNavOrnaments:0,
            physicalMeshChanged:0,navigationMarkerChanged:0,
            newColliders:0,newLights:0,newTextures:0,newExternalModels:0,
            lookEnabled:true,artApproved:false,nativeGpuVerified:false
        };
        let h4Gfx11c12Root=null;
        const h4Gfx11c12Ornaments=[];
        function h4Gfx11c12BuildGeometry(family){
            const box=new THREE.BoxGeometry(1,1,1);
            const cylinder=new THREE.CylinderGeometry(.5,.5,1,10);
            const taper=new THREE.CylinderGeometry(.34,.5,1,10);
            const sources=[box,cylinder,taper];
            const xyz=[],normals=[],colors=[],uvs=[];
            const matrix=new THREE.Matrix4(),nm=new THREE.Matrix3();
            const p=new THREE.Vector3(),n=new THREE.Vector3(),
                o=new THREE.Vector3(),sc=new THREE.Vector3(),
                rotation=new THREE.Euler(),q=new THREE.Quaternion();
            const add=(type,x,y,z,w,h,d,tint,rx=0,ry=0,rz=0)=>{
                o.set(x,y,z);sc.set(w,h,d);rotation.set(rx,ry,rz);
                q.setFromEuler(rotation);matrix.compose(o,q,sc);
                nm.getNormalMatrix(matrix);
                const geo=sources[type],expanded=geo.index?
                    geo.toNonIndexed():geo;
                const pos=expanded.getAttribute('position'),
                    normal=expanded.getAttribute('normal'),
                    uv=expanded.getAttribute('uv');
                const c=new THREE.Color(tint);
                for(let j=0;j<pos.count;j++){
                    p.fromBufferAttribute(pos,j).applyMatrix4(matrix);
                    n.fromBufferAttribute(normal,j).applyMatrix3(nm).normalize();
                    xyz.push(p.x,p.y,p.z);
                    normals.push(n.x,n.y,n.z);
                    colors.push(c.r,c.g,c.b);
                    uvs.push(uv.getX(j)*1.3,uv.getY(j)*1.3);
                }
                if(expanded!==geo)expanded.dispose();
            };
            const dark=0x273b43,frame=0x526a71,
                warm=0x927963,iron=0x819397,shadow=0x1e343c;
            // All load-bearing visual framing is behind the actual outer
            // flight corridor, grounded at local y=-.50.
            for(const x of [-.47,.47])
                for(const z of [-.34,.34]){
                    add(0,x,-.20,z,.065,.57,.084,frame);
                    add(0,x,-.49,z,.15,.027,.17,shadow);
                }
            for(const z of [-.34,.34]){
                add(0,0,.08,z,.99,.072,.105,dark);
                add(0,0,-.37,z,.97,.048,.087,warm);
            }
            if(family===0){
                // DISTINCT SEPARATION RIDGE. Unequal functional fractionation
                // towers, flared top scrubbers, pressure headers, side-mounted
                // exchanger coils; no glowing rings or fake monolithic walls.
                const stacks=[
                    {x:-.30,h:.87,r:.18},
                    {x:.06,h:1.12,r:.11},
                    {x:.39,h:.72,r:.16}
                ];
                for(let i=0;i<stacks.length;i++){
                    const v=stacks[i],y=-.42+v.h/2;
                    add(1,v.x,y,-.05,v.r*2,v.h,v.r*2,
                        i===1?warm:iron);
                    add(2,v.x,-.42+v.h+.035,-.05,
                        v.r*2.6,.14,v.r*2.6,dark);
                    add(1,v.x,-.42+v.h+.185,-.05,
                        .075,.25+(i%2)*.06,.075,frame);
                    add(0,v.x,-.19,.19,.24,.06,.28,shadow);
                    for(const d of [-.18,.16])
                        add(0,v.x,d,.22,.075,.025,.12,warm);
                }
                // Large open, perforated heat-recovery wall, not a box.
                for(let j=0;j<7;j++){
                    const x=-.42+j*.14;
                    add(0,x,.10,.32,.028,.43,.035,j%2?frame:iron);
                    add(0,x,.32,.32,.12,.03,.06,dark);
                    add(0,x,-.12,.32,.12,.025,.07,dark);
                }
                for(const y of [-.15,.21]){
                    add(1,0,y,-.28,.065,.91,.065,
                        y<0?iron:warm,0,0,Math.PI/2);
                }
                add(0,.02,.41,-.27,.82,.04,.055,frame);
            }else{
                // OPEN TRANSSHIPMENT WORKS. Distinct sloping boom and service
                // cells create depth cues; machinery is visibly supported.
                for(const x of [-.41,.41]){
                    add(0,x,.08,-.06,.085,.81,.093,frame,0,0,
                        x<0?-.18:.18);
                    add(0,x,.47,-.06,.12,.10,.12,shadow);
                }
                add(0,0,.51,-.04,1.09,.075,.09,iron);
                add(0,-.18,.28,-.04,.11,.54,.12,warm,0,0,-.29);
                add(0,.16,.34,-.04,.17,.41,.10,frame,0,0,.24);
                add(0,.27,.36,.02,.085,.11,.66,iron);
                add(0,.39,.25,.06,.07,.25,.07,shadow);
                add(0,.39,.09,.07,.21,.06,.14,warm);
                for(let i=0;i<5;i++){
                    const x=-.39+i*.19;
                    add(0,x,-.23,.21,.17,.16,.28,i%2?warm:iron);
                    add(0,x,-.12,.22,.14,.032,.29,shadow);
                    add(0,x,-.36,.22,.12,.02,.28,dark);
                }
                // Diagonal bridge supports read as open braced geometry.
                for(const z of [-.33,.33]){
                    for(const x of [-.31,.31])
                        add(0,x,.02,z,.035,.68,.065,shadow,0,0,
                            x<0?-.38:.38);
                    add(0,0,.36,z,.80,.043,.07,frame);
                }
                for(let j=0;j<3;j++)
                    add(0,-.26+j*.26,.06,-.33,.035,.51,.04,iron);
            }
            sources.forEach(g=>g.dispose());
            const geo=new THREE.BufferGeometry();
            geo.name=family===0?'MAP4_GFX11C12_ORIGINAL_SEPARATION_RIDGE':
                'MAP4_GFX11C12_ORIGINAL_LIFTING_WORKS';
            geo.setAttribute('position',
                new THREE.Float32BufferAttribute(xyz,3));
            geo.setAttribute('normal',
                new THREE.Float32BufferAttribute(normals,3));
            geo.setAttribute('color',
                new THREE.Float32BufferAttribute(colors,3));
            geo.setAttribute('uv',
                new THREE.Float32BufferAttribute(uvs,2));
            geo.computeBoundingSphere();
            return geo;
        }
        function h4Gfx11c12BuildDepth(zone){
            if(h4Gfx11c12Root)return;
            if(!h4Gfx11c11Root||!h4Gfx11c5WeatherMap)
                throw new Error('NEXT11C12 missing authored C11 baseline');
            const originals=h4Gfx11c3PhysicalMaterials.map(x=>({
                mesh:x.mesh,geometry:x.originalGeometry,
                collider:x.collider
            }));
            const protectedMarkers=h4IndustrialGroups.flatMap(g=>
                g.children.filter(m=>m.userData.w05Kind==='BEACON'||
                    m.userData.w05Kind==='HIGH_MARKER')).map(m=>({
                    mesh:m,geometry:m.geometry,material:m.material,
                    collider:m.userData.h4Collider,matrix:m.matrix.clone()
                }));
            if(originals.length!==34||protectedMarkers.length!==24)
                throw new Error('NEXT11C12 missing protected W02/W05 baseline');
            const root=new THREE.Group();
            root.name='MAP4_GFX11C12_ORIGINAL_ARCHITECTURAL_DEPTH';
            root.userData.visualOnly=true;root.userData.noCollider=true;
            const dummy=new THREE.Object3D();
            for(let family=0;family<2;family++){
                const sites=H4_GFX11C12_SITES.filter(x=>x.family===family);
                const geo=h4Gfx11c12BuildGeometry(family);
                const mat=new THREE.MeshStandardMaterial({
                    name:'MAP4_GFX11C12_MUTED_WEATHERED_STRUCTURE_'+family,
                    vertexColors:true,map:h4Gfx11c5WeatherMap,
                    bumpMap:h4Gfx11c5WeatherMap,bumpScale:.008,
                    color:0xb2bfc0,metalness:.34,roughness:.86,
                    side:THREE.DoubleSide
                });
                const batch=new THREE.InstancedMesh(geo,mat,sites.length);
                batch.name=family===0?
                    'MAP4_GFX11C12_SEPARATION_SKYLINE':
                    'MAP4_GFX11C12_TRANSSHIPMENT_SKYLINE';
                batch.userData.visualOnly=true;
                batch.userData.noCollider=true;
                batch.frustumCulled=false;
                for(let i=0;i<sites.length;i++){
                    const def=sites[i];
                    const at=def.at,frame=getRaceFrameAtDistance(at);
                    // Local bottom y=-.50 sits at industrial ground -433.
                    dummy.position.copy(h4WorldPosition(
                        at,def.side,def.size*.5-433));
                    dummy.quaternion.setFromUnitVectors(H4_UP,frame.up);
                    dummy.rotateY(def.turn);
                    // Horizontal slimness protects the low FAST and
                    // HUNTER flight lanes while keeping skyline height.
                    dummy.scale.set(def.size*.65,def.size,def.size*.67);
                    dummy.updateMatrix();
                    batch.setMatrixAt(i,dummy.matrix);
                    batch.setColorAt(i,new THREE.Color(
                        i===0?0x8fa5aa:i===1?0xa4a7a0:0x7d8d96));
                    h4Gfx11c12Stats.sites++;
                }
                batch.instanceMatrix.setUsage(THREE.StaticDrawUsage);
                batch.instanceMatrix.needsUpdate=true;
                if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
                root.add(batch);h4Gfx11c12Stats.originalFamilies++;
                h4Gfx11c12Stats.batches++;
                h4Gfx11c12Stats.triangles+=
                    geo.getAttribute('position').count/3*sites.length;
            }
            // C5 already isolated these W01 decorations from navigational
            // markers. Don't move/hide BEACON/HIGH_MARKER or HUD route cues.
            for(const item of h4Gfx11c5DecorRings){
                if(item.mesh.userData.w05Kind ||
                    item.mesh.userData.h4Collider ||
                    item.mesh.material===H4_MATERIALS.marker)
                    throw new Error('NEXT11C12 attempted route ring edit');
                const faded=item.style.clone();
                faded.name='MAP4_GFX11C12_RECEDING_SKY_ORNAMENT';
                faded.transparent=true;faded.opacity=.095;
                faded.depthWrite=false;faded.color.multiplyScalar(.46);
                h4Gfx11c12Ornaments.push({
                    mesh:item.mesh,original:item.style,
                    beforeC5:item.old,faded
                });
                h4Gfx11c12Stats.mutedNonNavOrnaments++;
            }
            if(!originals.every(x=>x.mesh.geometry===x.geometry&&
                x.mesh.userData.h4Collider===x.collider))
                throw new Error('NEXT11C12 altered physical W02 identity');
            if(!protectedMarkers.every(x=>
                x.mesh.geometry===x.geometry &&
                x.mesh.material===x.material &&
                x.mesh.userData.h4Collider===x.collider &&
                x.mesh.matrix.equals(x.matrix)))
                throw new Error('NEXT11C12 touched W05 navigation');
            zone.add(root);h4Gfx11c12Root=root;
            h4Gfx11c12UpdateQuality();
        }
        function h4Gfx11c12SetLook(enabled){
            h4Gfx11c12Stats.lookEnabled=!!enabled;
            h4Gfx11c12UpdateQuality();
        }
        function h4Gfx11c12UpdateQuality(){
            if(!h4Gfx11c12Root)return;
            const active=h4Gfx11c12Stats.lookEnabled &&
                state.activeMap===MAP_MODES.MAP4 &&
                state.map4Phase===3 && h4Gfx10ProfileName!=='LOW';
            h4Gfx11c12Root.visible=active;
            for(const ring of h4Gfx11c12Ornaments){
                const target=active?ring.faded:
                    h4Gfx11c5Stats.lookEnabled?ring.original:
                        ring.beforeC5;
                if(ring.mesh.material!==target)ring.mesh.material=target;
            }
        }



        // NEXT11C17: 96 authored, visually detailed industry objects.
        // NO gameplay geometry: all additions are visual-only, on the outer
        // factory grounds far from the low/center/hunter/high flight lanes.
        // No externally sourced scene, mesh, or copied commercial silhouette.
        const H4_GFX11C17_STATIONS=Object.freeze([
            15750,18750,21850,24950,28150,31500
        ]);
        const H4_GFX11C17_MAJOR=Object.freeze(
            H4_GFX11C17_STATIONS.flatMap((at,s)=>[
                {at:at-620,side:-2240-(s%2)*180,
                    size:590+(s%3)*30,family:s%4,turn:.12},
                {at:at-185,side:2250+(s%3)*140,
                    size:550+(s%2)*40,family:(s+1)%4,turn:-.18},
                {at:at+350,side:-2670+(s%2)*110,
                    size:475+(s%3)*30,family:(s+2)%4,turn:.23},
                {at:at+735,side:2690-(s%2)*140,
                    size:520+(s%2)*45,family:(s+3)%4,turn:-.13}
            ])
        );
        const H4_GFX11C17_SERVICE=Object.freeze(
            H4_GFX11C17_STATIONS.flatMap((at,s)=>
                Array.from({length:12},(_,i)=>({
                    at:at-760+(i%6)*302+Math.floor(i/6)*94,
                    side:(i%2?1:-1)*(2070+((i*163+s*73)%660)),
                    size:95+(i*19+s*13)%66,
                    family:(i+s)%3,turn:(i%4-1.5)*.13
                }))
            )
        );
        const h4Gfx11c17Stats={
            uniqueFamilies:0,majorObjects:0,serviceObjects:0,
            batches:0,authoredTriangles:0,newColliders:0,
            newLights:0,newTextures:0,newExternalModels:0,
            markerMutation:0,physicalMutation:0,
            lookEnabled:true,artApproved:false,nativeGpuVerified:false
        };
        let h4Gfx11c17Root=null,h4Gfx11c17Fine=null;
        function h4Gfx11c17DetailedGeometry(family,service){
            // Baked multi-part 3D sculpture: not a collection of 96 cube
            // draw calls. Shared nonindexed geometry+vertex colors+steel map.
            const primitives=[
                new THREE.BoxGeometry(1,1,1).toNonIndexed(),
                new THREE.CylinderGeometry(.5,.5,1,10).toNonIndexed(),
                new THREE.CylinderGeometry(.29,.5,1,10).toNonIndexed()
            ];
            const xyz=[],normals=[],uvs=[],colors=[];
            const m=new THREE.Matrix4(),nm=new THREE.Matrix3(),
                pos=new THREE.Vector3(),scale=new THREE.Vector3(),
                p=new THREE.Vector3(),n=new THREE.Vector3(),
                quat=new THREE.Quaternion(),euler=new THREE.Euler(),
                a=new THREE.Vector3(),b=new THREE.Vector3(),
                delta=new THREE.Vector3(),mid=new THREE.Vector3(),
                up=new THREE.Vector3(0,1,0);
            const shade=[
                0x536775,0x87959a,0x3c4f5c,0xb68d66,
                0x36434b,0xc7bba2,0xd19a56,0x6e8793
            ];
            const emit=(type,x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>{
                pos.set(x,y,z);scale.set(w,h,d);
                euler.set(rx,ry,rz);
                quat.setFromEuler(euler);
                m.compose(pos,quat,scale);
                nm.getNormalMatrix(m);
                const g=primitives[type],v=g.getAttribute('position'),
                    normal=g.getAttribute('normal'),
                    uv=g.getAttribute('uv'),color=new THREE.Color(shade[c]);
                for(let k=0;k<v.count;k++){
                    p.fromBufferAttribute(v,k).applyMatrix4(m);
                    n.fromBufferAttribute(normal,k)
                        .applyMatrix3(nm).normalize();
                    xyz.push(p.x,p.y,p.z);
                    normals.push(n.x,n.y,n.z);
                    colors.push(color.r,color.g,color.b);
                    uvs.push(uv.getX(k)*1.4,uv.getY(k)*1.4);
                }
            };
            const beam=(x1,y1,z1,x2,y2,z2,r,c)=>{
                a.set(x1,y1,z1);b.set(x2,y2,z2);
                delta.subVectors(b,a);mid.addVectors(a,b).multiplyScalar(.5);
                quat.setFromUnitVectors(up,delta.clone().normalize());
                m.compose(mid,quat,scale.set(r,delta.length(),r));
                nm.getNormalMatrix(m);
                const g=primitives[1],v=g.getAttribute('position'),
                    normal=g.getAttribute('normal'),
                    uv=g.getAttribute('uv'),color=new THREE.Color(shade[c]);
                for(let k=0;k<v.count;k++){
                    p.fromBufferAttribute(v,k).applyMatrix4(m);
                    n.fromBufferAttribute(normal,k)
                        .applyMatrix3(nm).normalize();
                    xyz.push(p.x,p.y,p.z);
                    normals.push(n.x,n.y,n.z);
                    colors.push(color.r,color.g,color.b);
                    uvs.push(uv.getX(k),uv.getY(k));
                }
            };
            const frame=(x,z,w,h,d)=>{
                for(const s of [-1,1]){
                    emit(0,x+s*w/2,-.25+h/2,z, .018,h,.018,0);
                    emit(0,x,-.25+h,z+s*d/2,w,.02,.025,1);
                    beam(x+s*w/2,-.25,z-d/2,
                        x-s*w/2,-.25+h,z-d/2,.012,3);
                }
            };
            if(service){
                // Three distinct 10-40 part maintenance modules: pipe skids,
                // spare transformer cabinets and plated loading pods.
                emit(0,0,-.46,0,.94,.07,.70,4);
                if(family===0){
                    for(let i=0;i<3;i++){
                        const x=-.30+i*.30;
                        emit(1,x,-.20,0,.20,.48,.20,i%2?7:1);
                        emit(1,x,.045,0,.24,.044,.24,3);
                        beam(x,-.08,.0,x,.16,.26,.016,5);
                    }
                    emit(0,0,-.34,-.25,.84,.06,.08,3);
                    for(let i=0;i<8;i++)
                        emit(0,-.38+i*.11,-.39,.34,
                            .063,.10,.026,i%2?5:6);
                }else if(family===1){
                    emit(0,0,-.16,0,.80,.60,.52,0);
                    for(let i=0;i<9;i++)
                        emit(0,-.38+i*.095,-.04,.28,
                            .053,.35,.027,i%3?1:5);
                    emit(0,-.24,.21,0,.18,.11,.19,3);
                    emit(0,.20,.21,0,.25,.16,.22,2);
                    for(const x of [-.38,.38])
                        beam(x,-.39,-.29,x,.10,.29,.014,6);
                }else{
                    emit(0,0,-.25,0,.78,.37,.59,2);
                    for(const x of [-.35,.35]){
                        emit(0,x,-.01,0,.085,.12,.62,3);
                        emit(0,x,.075,0,.08,.035,.64,5);
                    }
                    for(let i=0;i<6;i++){
                        emit(0,-.28+(i%3)*.28,.04,
                            -.23+Math.floor(i/3)*.45,
                            .23,.17,.22,i%2?1:7);
                        emit(0,-.28+(i%3)*.28,.137,
                            -.23+Math.floor(i/3)*.45,
                            .16,.015,.16,6);
                    }
                    for(let i=0;i<6;i++)
                        emit(0,-.37+i*.15,-.19,.32,.022,.22,.02,5);
                }
            }else if(family===0){
                // Fractionation battery: stepped pressure towers, valves,
                // dense ladders, connection headers and twin exhausts.
                emit(0,0,-.43,0,.94,.14,.70,4);
                for(let t=0;t<3;t++){
                    const x=-.32+t*.29;
                    const height=.57+t*.17;
                    emit(1,x,-.31+height/2,.05,
                        .17,height,.17,t===1?3:0);
                    emit(2,x,.01+height*.55,.05,.22,.18,.22,1);
                    for(let ring=0;ring<4;ring++)
                        emit(1,x,-.28+ring*height/4,.05,
                            .205,.021,.205,5);
                    beam(x,-.25,.05,x+.09,.30,.05,.015,3);
                    for(let i=0;i<5;i++)
                        emit(0,x+.09,-.22+i*.095,.07,
                            .12,.018,.036,1);
                }
                for(let i=0;i<8;i++){
                    emit(0,-.43+i*.12,-.08,-.28,
                        .028,.65,.028,i%2?0:7);
                    emit(0,-.43+i*.12,-.13,-.29,
                        .06,.027,.03,3);
                }
                beam(-.44,.00,-.07,.42,.00,-.07,.040,3);
                beam(-.46,.26,.15,.47,.26,.15,.026,1);
                frame(.05,.28,.8,.58,.42);
            }else if(family===1){
                // Cooling/air handling: asymmetrical heat exchangers, duct
                // banks, radial fins, access walkways and braced stacks.
                emit(0,0,-.43,0,.98,.14,.84,4);
                for(let t=0;t<3;t++){
                    const x=-.34+t*.31;
                    emit(2,x,-.05,.06,
                        .25,.66-(t%2)*.15,.25,0);
                    emit(1,x,.27-(t%2)*.09,.06,.28,.08,.28,3);
                    for(let i=0;i<10;i++){
                        const ang=i*Math.PI*2/10;
                        emit(0,x+Math.cos(ang)*.16,-.09,
                            .06+Math.sin(ang)*.16,
                            .027,.46,.035,i%3?1:5,0,ang);
                    }
                }
                for(let j=0;j<7;j++){
                    const z=-.35+j*.105;
                    emit(0,-.01,-.30,z,.86,.027,.060,j%2?1:7);
                }
                frame(0,-.29,.92,.71,.38);
                beam(-.47,.16,.36,.45,.16,.36,.025,6);
                for(let i=0;i<6;i++)
                    emit(0,-.35+i*.14,.20,.37,
                        .05,.08,.055,3);
            }else if(family===2){
                // Open crane/depot: no closed slab. Trussed braced columns,
                // suspended track, cargo racks and gantry service decks.
                emit(0,0,-.45,0,.98,.11,.85,4);
                for(const x of [-.42,.42])for(const z of [-.34,.34]){
                    emit(0,x,.03,z,.045,.90,.045,0);
                    beam(x,-.39,z,-x,.43,z,.020,3);
                }
                emit(0,0,.46,0,.94,.054,.74,1);
                emit(0,0,.39,-.35,.86,.035,.05,5);
                emit(0,0,.39,.35,.86,.035,.05,5);
                emit(0,0,.27,0,.66,.030,.60,7);
                for(let i=0;i<6;i++){
                    const x=-.34+i*.135;
                    emit(0,x,.435,0,.025,.024,.70,3);
                    emit(0,x,-.18,-.38,.024,.56,.029,7);
                }
                emit(0,.16,.29,.0,.24,.12,.26,3);
                beam(.16,.26,0,.16,-.18,0,.012,5);
                emit(0,.16,-.22,0,.26,.028,.28,6);
                for(let j=0;j<3;j++)for(let i=0;i<3;i++){
                    emit(0,-.28+i*.26,-.37+j*.15,-.02,
                        .23,.12,.27,(i+j)%2?1:2);
                    emit(0,-.28+i*.26,-.30+j*.15,.12,
                        .21,.018,.02,3);
                }
                frame(0,0,.80,.65,.55);
            }else{
                // Grid conditioning power works: transformer legs, vent
                // fields, insulated power leads, maintenance test panels.
                emit(0,0,-.44,0,.98,.12,.79,4);
                for(let i=0;i<3;i++){
                    const x=-.33+i*.33;
                    emit(0,x,-.14,0,.27,.56,.51,i%2?0:2);
                    emit(1,x,.17,0,.14,.30,.14,3);
                    emit(0,x,.35,0,.24,.06,.23,5);
                    for(let r=0;r<8;r++)
                        emit(0,x-.14,-.36+r*.057,.27,
                            .28,.020,.027,r%2?1:7);
                    for(let r=0;r<5;r++)
                        emit(0,x-.13+r*.064,.02,-.275,
                            .030,.18,.026,r%2?6:5);
                }
                for(let j=0;j<3;j++){
                    beam(-.45,.10,-.32,.45,.10,-.32+j*.018,.030,3);
                    emit(0,0,.40,-.25+j*.19,.85,.017,.026,1);
                }
                frame(0,.30,.90,.53,.44);
                for(let i=0;i<5;i++)
                    emit(0,-.35+i*.18,-.41,.38,.1,.045,.052,6);
            }
            const out=new THREE.BufferGeometry();
            out.setAttribute('position',
                new THREE.Float32BufferAttribute(xyz,3));
            out.setAttribute('normal',
                new THREE.Float32BufferAttribute(normals,3));
            out.setAttribute('uv',
                new THREE.Float32BufferAttribute(uvs,2));
            out.setAttribute('color',
                new THREE.Float32BufferAttribute(colors,3));
            out.computeBoundingSphere();
            primitives.forEach(g=>g.dispose());
            return out;
        }
        function h4Gfx11c17BuildDensity(zone){
            if(h4Gfx11c17Root)return;
            if(!h4Gfx11c12Root||!h4Gfx11c5WeatherMap)
                throw new Error('NEXT11C17 requires C12 and shared texture');
            const before=[h4CanyonColliders.length,
                h4IndustrialColliders.length,planetaryBuildingColliders.length];
            const protectedMarkers=h4IndustrialGroups.flatMap(g=>
                g.children.filter(m=>m.userData.w05Kind==='BEACON'||
                    m.userData.w05Kind==='HIGH_MARKER')).map(m=>({
                    mesh:m,geometry:m.geometry,material:m.material,
                    matrix:m.matrix.clone(),collider:m.userData.h4Collider
                }));
            const protectedShells=h4Gfx11c3PhysicalMaterials.map(e=>({
                mesh:e.mesh,geometry:e.originalGeometry,collider:e.collider
            }));
            if(protectedMarkers.length!==24||protectedShells.length!==34)
                throw new Error('NEXT11C17 cannot resolve protected bodies');
            const root=new THREE.Group(),
                fine=new THREE.Group();
            root.name='MAP4_GFX11C17_96_AUTHORED_INDUSTRIAL_UNITS';
            fine.name='MAP4_GFX11C17_FIDDLE_DETAIL_SKIDS';
            root.userData.visualOnly=true;root.userData.noCollider=true;
            fine.userData.visualOnly=true;fine.userData.noCollider=true;
            const dummy=new THREE.Object3D();
            const buildBatch=(family,service)=>{
                const items=(service?H4_GFX11C17_SERVICE:
                    H4_GFX11C17_MAJOR).filter(s=>s.family===family);
                const geometry=h4Gfx11c17DetailedGeometry(family,service);
                const material=new THREE.MeshStandardMaterial({
                    name:'MAP4_GFX11C17_WEATHERED_ASYMMETRIC_METAL',
                    vertexColors:true,map:h4Gfx11c5WeatherMap,
                    bumpMap:h4Gfx11c5WeatherMap,
                    bumpScale:.008,color:0xb4bec0,
                    metalness:.48,roughness:.83,
                    side:THREE.DoubleSide
                });
                const batch=new THREE.InstancedMesh(
                    geometry,material,items.length);
                batch.name='MAP4_GFX11C17_'+
                    (service?'SERVICE_':'MAJOR_')+family;
                batch.userData.visualOnly=true;
                batch.userData.noCollider=true;
                batch.userData.h4Gfx11c17Family=family;
                batch.userData.h4Gfx11c17Service=service;
                batch.frustumCulled=false;
                for(let i=0;i<items.length;i++){
                    const site=items[i],frame=getRaceFrameAtDistance(site.at);
                    // Geometric bottom at -0.5: factory foundation=-433.
                    dummy.position.copy(h4WorldPosition(
                        site.at,site.side,site.size*.5-433));
                    dummy.quaternion.setFromUnitVectors(H4_UP,frame.up);
                    dummy.rotateY(site.turn);
                    dummy.scale.set(site.size,site.size,site.size*.72);
                    dummy.updateMatrix();
                    batch.setMatrixAt(i,dummy.matrix);
                    batch.setColorAt(i,new THREE.Color(
                        i%3===0?0x8398a2:i%3===1?0xb3a99a:0x8a8f94));
                    if(service)h4Gfx11c17Stats.serviceObjects++;
                    else h4Gfx11c17Stats.majorObjects++;
                }
                batch.instanceMatrix.setUsage(THREE.StaticDrawUsage);
                batch.instanceMatrix.needsUpdate=true;
                if(batch.instanceColor)
                    batch.instanceColor.needsUpdate=true;
                (service?fine:root).add(batch);
                h4Gfx11c17Stats.batches++;
                h4Gfx11c17Stats.uniqueFamilies++;
                h4Gfx11c17Stats.authoredTriangles+=
                    geometry.getAttribute('position').count/3*items.length;
            };
            for(let family=0;family<4;family++)buildBatch(family,false);
            for(let family=0;family<3;family++)buildBatch(family,true);
            root.add(fine);
            if(before[0]!==h4CanyonColliders.length||
                before[1]!==h4IndustrialColliders.length||
                before[2]!==planetaryBuildingColliders.length)
                throw new Error('NEXT11C17 changed collision counts');
            if(!protectedMarkers.every(x=>x.mesh.geometry===x.geometry&&
                x.mesh.material===x.material&&
                x.mesh.matrix.equals(x.matrix)&&
                x.mesh.userData.h4Collider===x.collider))
                throw new Error('NEXT11C17 moved protected navigation');
            if(!protectedShells.every(x=>
                x.mesh.geometry===x.geometry&&
                x.mesh.userData.h4Collider===x.collider))
                throw new Error('NEXT11C17 mutated physical W02 body');
            zone.add(root);
            h4Gfx11c17Root=root;h4Gfx11c17Fine=fine;
            h4Gfx11c17UpdateQuality();
        }
        function h4Gfx11c17SetLook(enabled){
            h4Gfx11c17Stats.lookEnabled=!!enabled;
            h4Gfx11c17UpdateQuality();
        }
        function h4Gfx11c17UpdateQuality(){
            if(!h4Gfx11c17Root)return;
            const active=h4Gfx11c17Stats.lookEnabled&&
                state.activeMap===MAP_MODES.MAP4&&
                state.map4Phase===3;
            h4Gfx11c17Root.visible=active;
            h4Gfx11c17Fine.visible=active&&
                h4Gfx10ProfileName!=='LOW';
        }

        // NEXT11C13: read-only provenance & moving-view audit.
        // NEVER auto-hide a torus. An identical silhouette may be a route
        // beacon, a machine component, or a composite hero asset.
        const h4Gfx11c13AuditStats={
            auditCalls:0,protectedMarkersExpected:24,
            visualEdits:0,newColliders:0,newLights:0,newTextures:0,
            movingPilotAcceptance:false,artAcceptance:false
        };
        function h4Gfx11c13RingProvenance(){
            if(!planetaryWorldRegions.length)return null;
            const region=planetaryWorldRegions[2];
            const markerObjects=h4IndustrialGroups.flatMap(g=>
                g.children.filter(m=>m.userData.w05Kind==='BEACON'||
                    m.userData.w05Kind==='HIGH_MARKER'));
            const results=[],position=new THREE.Vector3();
            const look=new THREE.Vector3();
            const isVisible=(obj)=>{
                for(let node=obj;node;node=node.parent)
                    if(!node.visible)return false;
                return true;
            };
            const sourceFor=obj=>{
                if(markerObjects.includes(obj))
                    return 'W05_PROTECTED_NAVIGATION';
                for(const marker of markerObjects){
                    if(marker===obj||marker.getObjectById(obj.id))
                        return 'W05_PROTECTED_NAVIGATION';
                }
                for(const site of h4WorldLandmarks)
                    if(site.zone===2 &&
                        (site.group===obj||site.group.getObjectById(obj.id)))
                        return 'W01_INDUSTRIAL_LANDMARK';
                if(h4Gfx11c4HeroRoot&&
                    (obj===h4Gfx11c4HeroRoot||
                    h4Gfx11c4HeroRoot.getObjectById(obj.id)))
                    return 'GFX11C4_BAKED_ARCHITECTURAL_HERO';
                for(const station of h4IndustrialGroups)
                    if(station===obj||station.getObjectById(obj.id))
                        return 'W05_OR_GFX06_STATION_ART';
                return 'UNCLASSIFIED_DO_NOT_EDIT';
            };
            const originAndScreen=mesh=>{
                mesh.getWorldPosition(position);
                look.copy(position).project(camera);
                return {
                    world:[position.x,position.y,position.z].map(v=>
                        Math.round(v*10)/10),
                    ndc:[look.x,look.y,look.z].map(v=>
                        Math.round(v*10000)/10000),
                    inScreen:look.z>=-1&&look.z<=1&&
                        Math.abs(look.x)<=1&&Math.abs(look.y)<=1,
                    visible:isVisible(mesh)
                };
            };
            region.updateWorldMatrix(true,true);
            camera.updateWorldMatrix(true,false);
            region.traverse(mesh=>{
                if(!mesh.isMesh)return;
                const geometry=mesh.geometry;
                const torus=geometry?.type==='TorusGeometry';
                const designated=mesh.userData.w05Kind==='BEACON'||
                    mesh.userData.w05Kind==='HIGH_MARKER';
                const ringName=/ring|portal|toroid|energy/i.test(mesh.name);
                if(!torus&&!designated&&!ringName)return;
                // A buffer geometry with baked toroids is classified by
                // architecture source, not as a safe editable loose ring.
                const source=sourceFor(mesh);
                const display=originAndScreen(mesh);
                results.push({
                    id:mesh.id,name:mesh.name||'(unnamed)',
                    kind:mesh.userData.w05Kind||null,
                    source,geometryType:geometry?.type||null,
                    geometryName:geometry?.name||null,
                    torus,instanced:!!mesh.isInstancedMesh,
                    instanceCount:mesh.isInstancedMesh?mesh.count:1,
                    collider:!!mesh.userData.h4Collider,
                    safeToAutoHide:false,
                    ...display
                });
            });
            const sourceCounts={};
            for(const item of results)
                sourceCounts[item.source]=(sourceCounts[item.source]||0)+1;
            h4Gfx11c13AuditStats.auditCalls++;
            return {
                counts:{
                    total:results.length,
                    torus:results.filter(x=>x.torus).length,
                    visible:results.filter(x=>x.visible).length,
                    onScreen:results.filter(x=>x.visible&&x.inScreen).length,
                    protectedNav:results.filter(x=>
                        x.source==='W05_PROTECTED_NAVIGATION').length,
                    actualW05:markerObjects.length,
                    bySource:sourceCounts
                },
                phase:state.map4Phase,
                progress:state.routeProgress,
                laneX:state.laneX,laneY:state.laneY,
                visualEdits:h4Gfx11c13AuditStats.visualEdits,
                items:results
            };
        }


        // NEXT11C14: definitive, READ-ONLY collision corridor survey.
        // Uses h4SegmentBoxHit + the SAME active collider arrays and
        // coarse lookahead as the real player impact code above. This is
        // diagnostic only: no relocation, invisible collision, lane rules,
        // route markers, or AI avoidance changes without user approval.
        const h4Gfx11c14Stats={
            surveys:0,realCollisionChecks:0,modifiedPhysics:0,
            modifiedRoutes:0,modifiedModels:0,approvalRequired:true
        };
        const H4_GFX11C14_TRACKS=Object.freeze([
            Object.freeze({id:'FAST_LOW',x:-800,y:-100}),
            Object.freeze({id:'CENTRAL',x:0,y:350}),
            Object.freeze({id:'HUNTER_FLANK',x:900,y:310}),
            Object.freeze({id:'SAFE_UPPER',x:0,y:760})
        ]);
        function h4Gfx11c14ScanCorridors(options={}){
            const from=Math.max(H4_INDUSTRY.from+5,
                Math.min(H4_INDUSTRY.to-500,
                Number.isFinite(options.from)?options.from:14080));
            const to=Math.max(from+100,Math.min(H4_INDUSTRY.to-5,
                Number.isFinite(options.to)?options.to:33940));
            const step=Math.max(20,Math.min(220,
                Number.isFinite(options.step)?options.step:60));
            const padding=12; // player impact padding, not AI/pilot approximation
            const sampleCount=Math.ceil((to-from)/step);
            if(sampleCount>1100)throw new Error('C14 bounded collision audit');
            const colliders=planetaryBuildingColliders.concat(h4IndustrialColliders);
            const owner=new Map();
            const region=planetaryWorldRegions[2];
            // A few real W01 volumes cross the arena/industry border:
            // buildingPhysics includes them despite their owners living in
            // region1. Scan the entire Map4 scene hierarchy, not just
            // the region2 industrial group, before claiming missing owners.
            planetaryWorldGroup.traverse(mesh=>{
                if(mesh.isMesh&&mesh.userData.h4Collider)
                    owner.set(mesh.userData.h4Collider,mesh);
            });
            const markerCount=h4IndustrialGroups.flatMap(g=>
                g.children.filter(mesh=>
                    mesh.userData.w05Kind==='BEACON'||
                    mesh.userData.w05Kind==='HIGH_MARKER')).length;
            if(markerCount!==24||h4IndustrialColliders.length!==36||
                planetaryBuildingColliders.length!==200)
                throw new Error('C14 requires original protected physics');
            const identify=(volume,index)=>{
                const mesh=owner.get(volume);
                const names=[];let p=mesh;
                let visiblyRendered=!!mesh;
                let hiddenBy=null;
                while(p){
                    if(!p.visible || (p.isMesh && p.material &&
                        !Array.isArray(p.material)&&!p.material.visible)){
                        visiblyRendered=false;
                        if(!hiddenBy)hiddenBy=p.name||p.type;
                    }
                    if(names.length<4)names.push(p.name||p.type);
                    p=p.parent;
                }
                return {
                    index,id:mesh?mesh.id:null,
                    geometry:mesh?.geometry?.name||mesh?.geometry?.type||null,
                    label:mesh?.name||volume.kind||'UNNAMED_COLLIDER',
                    parentPath:names.join(' <- '),
                    visiblyRendered,hiddenBy,
                    source:index<planetaryBuildingColliders.length?
                        'W01_BUILDING_COLLIDER':'W05_INDUSTRIAL_COLLIDER',
                    progress:volume.progress,side:volume.side,
                    altitude:volume.altitude,
                    halfDepth:volume.halfDepth,
                    halfSide:volume.halfSide,halfUp:volume.halfUp
                };
            };
            const entries=colliders.map(identify);
            const sample=(current,previous)=>{
                const lower=Math.min(previous.routeProgress,
                    current.routeProgress)-25;
                const upper=Math.max(previous.routeProgress,
                    current.routeProgress)+25;
                const collisions=[];
                for(let index=0;index<colliders.length;index++){
                    const c=colliders[index];
                    if(c.progress+c.halfDepth<lower||
                        c.progress-c.halfDepth>upper)continue;
                    h4Gfx11c14Stats.realCollisionChecks++;
                    if(h4SegmentBoxHit(previous,current,c,padding))
                        collisions.push(index);
                }
                return collisions;
            };
            const profiles=[];
            for(const track of H4_GFX11C14_TRACKS){
                const intervals=[],obstacleTally=new Map();
                let open=null,hitSegments=0;
                for(let i=0;i<sampleCount;i++){
                    const a=from+i*(to-from)/sampleCount;
                    const b=from+(i+1)*(to-from)/sampleCount;
                    const previous={routeProgress:a,
                        laneX:track.x,laneY:track.y};
                    const current={routeProgress:b,
                        laneX:track.x,laneY:track.y};
                    const hits=sample(current,previous);
                    if(hits.length){
                        hitSegments++;
                        for(const id of hits)
                            obstacleTally.set(id,(obstacleTally.get(id)||0)+1);
                        if(!open)open={from:a,to:b,hits:new Set(hits)};
                        else{open.to=b;for(const id of hits)open.hits.add(id);}
                    }else if(open){
                        intervals.push(open);open=null;
                    }
                }
                if(open)intervals.push(open);
                const riskSpans=intervals.map(v=>({
                    from:Math.round(v.from*10)/10,
                    to:Math.round(v.to*10)/10,
                    length:Math.round((v.to-v.from)*10)/10,
                    colliderIds:[...v.hits],
                    colliderNames:[...v.hits].map(id=>entries[id].label)
                }));
                const ranked=[...obstacleTally].sort((a,b)=>b[1]-a[1]);
                profiles.push({
                    ...track,
                    actualRoute:h4IndustrialRoute(
                        (from+to)/2,track.x,track.y),
                    sampledSegments:sampleCount,
                    collidingSegments:hitSegments,
                    blockedFraction:hitSegments/sampleCount,
                    riskSpans,
                    primaryObstacles:ranked.slice(0,20).map(([id,count])=>
                        ({...entries[id],collidingSegments:count}))
                });
            }
            const pointHits=(progress,track)=>{
                const point={routeProgress:progress,
                    laneX:track.x,laneY:track.y};
                return sample(point,point).map(id=>entries[id]);
            };
            h4Gfx11c14Stats.surveys++;
            return {
                // Visibility is camera/fade/LOD dependent: NEVER call an
                // offscreen region's hidden mesh a phantom collision. The
                // following evidence is valid only at this exact camera pose.
                visibilityProbe:{
                    routeProgress:state.routeProgress,
                    laneX:state.laneX,laneY:state.laneY,
                    phase:state.map4Phase,
                    activeRegionVisible:!!region?.visible
                },
                hiddenAtCurrentCamera:entries.filter(e=>
                    e.id!==null&&!e.visiblyRendered).map(e=>({
                    index:e.index,label:e.label,
                    parentPath:e.parentPath,hiddenBy:e.hiddenBy
                })),
                // A collider with no matching mesh REF is NOT proof that
                // an existing wall is hidden. Treat broken/legacy owner
                // references as their own traceability issue.
                unresolvedOwnerColliders:entries.filter(e=>
                    e.id===null).map(e=>({
                    index:e.index,label:e.label,source:e.source,
                    progress:e.progress,side:e.side,altitude:e.altitude
                })),
                constraints:{from,to,step,segments:sampleCount,
                    padding,markerCount,
                    physics:[h4CanyonColliders.length,
                        h4IndustrialColliders.length,
                        planetaryBuildingColliders.length],
                    collisionMethod:'h4SegmentBoxHit swept route AABB',
                    readOnly:true,approvalRequired:true},
                tracks:profiles,
                factory08:H4_GFX11C14_TRACKS.map(track=>({
                    track:track.id,
                    progress:23800,
                    obstacles:pointHits(23800,track)
                })),
                stats:{...h4Gfx11c14Stats}
            };
        }

        function updatePlanetaryBuildingContacts(previousPlayer,previousRivals) {
            if(state.activeMap!==MAP_MODES.MAP4 || (state.map4Phase!==2 && state.map4Phase!==3))return;
            const check=(ship,previous,isPlayer)=>{
                if(!previous || ship.finished || ship.dnf ||
                    (isPlayer && state.playerDNF))return;
                if((ship.map4ImpactCooldown||0)>state.raceTime)return;
                const current={routeProgress:ship.routeProgress,laneX:ship.laneX,laneY:ship.laneY};
                const lower=Math.min(previous.routeProgress,ship.routeProgress)-25;
                const upper=Math.max(previous.routeProgress,ship.routeProgress)+25;
                const activeColliders=state.map4Phase===2 ?
                    h4CityArenaColliders : planetaryBuildingColliders.concat(h4IndustrialColliders);
                for(const c of activeColliders){
                    if(c.progress+c.halfDepth<lower || c.progress-c.halfDepth>upper)continue;
                    if(!h4SegmentBoxHit(previous,current,c,isPlayer?12:(ship.radius||13)))continue;
                    ship.map4ImpactCooldown=state.raceTime+0.9;
                    if(isPlayer) {
                        applyPlayerDamage(12);
                        if(!state.playerDNF){
                            ship.currentSpeed*=0.68;
                            spawnFloatingText(state.pos,'YAPI ÇARPIŞMASI -12 KALKAN','#ffae80');
                        }
                    }else{
                        ship.shield=Math.max(0,ship.shield-12);
                        ship.currentSpeed*=0.68;
                        if(ship.shield<=0){ship.dnf=true;ship.currentSpeed=0;}
                    }
                    break;
                }
            };
            if(!state.finished&&!state.playerDNF)
                check(state,previousPlayer,true);
            racers.forEach((r,i)=>check(r,previousRivals[i],false));
        }

        // W02: large, repeatable silhouettes and mid-range scenery. Visual only.
        // Fixed arrays, shared materials and geometries; Map4 scenery is never an
        // invisible hitbox. Physical canyon hazards are a separate W03 deliverable.

        // NEXT-07 / GFX07: final-sector composition cleanup, NOT physics.
        // 28 old flight-corridor boxes + 58 W02 near/far skyline meshes are
        // replaced IN PLACE by five original single-drawcall silhouette kits.
        // Existing landmark art, 12 waypoints, ship AI and colliders remain.
        const h4Gfx07Stats={corridor:0,near:0,far:0,replaced:0,
            families:5,heroShadows:0,localLights:0,addedColliders:0,
            activeLights:0,finalAtmosphereWeight:0,groundAtlasCount:0};
        const h4Gfx07Styled=[];
        const h4Gfx07Lights=[];
        const h4Gfx07Shadows=[];
        const h4Gfx07Palette=Object.freeze({
            steel:new THREE.Color(0x72808a),
            armor:new THREE.Color(0x9aa4a9),
            graphite:new THREE.Color(0x334451),
            copper:new THREE.Color(0x9f8067),
            concrete:new THREE.Color(0x827b7a)
        });
        function h4Gfx07SilhouetteGeometry(kind){
            const box=new THREE.BoxGeometry(1,1,1);
            const tower=new THREE.CylinderGeometry(.38,.47,1,10);
            const roof=new THREE.CylinderGeometry(.27,.50,1,10);
            const dish=new THREE.SphereGeometry(.5,12,8);
            const pole=new THREE.CylinderGeometry(.06,.09,1,8);
            const arch=H4_GFX06E_GEO.frame;
            const pieces=[],palette=h4Gfx07Palette;
            const add=(base,x,y,z,w,h,d,color,angle=0)=>{
                let g=base.clone();
                if(g.index){const raw=g;g=raw.toNonIndexed();raw.dispose()}
                g.scale(w,h,d);if(angle)g.rotateZ(angle);g.translate(x,y,z);
                const a=g.attributes.position,rgba=[];
                for(let i=0;i<a.count;i++)rgba.push(color.r,color.g,color.b);
                g.setAttribute('color',
                    new THREE.Float32BufferAttribute(rgba,3));
                pieces.push(g);
            };
            // Coordinates normalized to original mesh bounds (about 1x1x1).
            // Type 0: stepped military depot / perimeter bunker.
            if(kind===0){
                add(box,0,-.31,0,.92,.32,.83,palette.concrete);
                add(box,0,-.04,0,.75,.35,.66,palette.steel);
                add(box,0,.24,0,.88,.13,.72,palette.graphite);
                add(box,-.37,.32,-.27,.20,.28,.20,palette.copper);
                add(box,.37,.32,-.27,.20,.28,.20,palette.copper);
            // Type 1: genuinely open hangar building.
            }else if(kind===1){
                add(arch,0,-.04,0,1.03,.94,.76,palette.armor);
                add(box,0,-.44,0,1.02,.10,.90,palette.graphite);
                add(box,0,.43,-.17,1.09,.09,.64,palette.copper);
                add(box,0,-.09,.37,.94,.43,.09,palette.steel);
            // Type 2: radome, bridge and radar mast.
            }else if(kind===2){
                add(tower,0,-.20,0,.51,.66,.52,palette.steel);
                add(box,0,.20,0,.75,.09,.75,palette.graphite);
                add(dish,0,.39,0,.72,.31,.74,palette.armor);
                add(pole,.23,.37,-.22,.08,.33,.08,palette.copper);
            // Type 3: logistics gantry with readable open negative space.
            }else if(kind===3){
                add(arch,0,-.02,0,1.12,.96,.62,palette.steel);
                add(box,0,.45,0,1.17,.09,.75,palette.graphite);
                add(box,-.23,-.35,0,.19,.12,.73,palette.copper);
                add(box,.23,-.35,0,.19,.12,.73,palette.copper);
                add(pole,0,.04,.21,.09,.47,.09,palette.copper);
            // Type 4: comms/control spire with dish, not a plain cylinder.
            }else{
                add(roof,0,-.19,0,.64,.65,.64,palette.concrete);
                add(tower,0,.18,0,.25,.55,.25,palette.steel);
                add(box,0,.41,0,.54,.09,.54,palette.graphite);
                add(dish,0,.48,0,.36,.22,.42,palette.armor);
                add(pole,.17,.33,-.10,.08,.30,.08,palette.copper);
            }
            const xyz=[],rgb=[];
            for(const g of pieces){
                const position=g.attributes.position,color=g.attributes.color;
                for(let i=0;i<position.count;i++){
                    xyz.push(position.getX(i),position.getY(i),position.getZ(i));
                    rgb.push(color.getX(i),color.getY(i),color.getZ(i));
                }
                g.dispose();
            }
            for(const g of [box,tower,roof,dish,pole])g.dispose();
            const result=new THREE.BufferGeometry();
            result.setAttribute('position',
                new THREE.Float32BufferAttribute(xyz,3));
            result.setAttribute('color',
                new THREE.Float32BufferAttribute(rgb,3));
            result.computeVertexNormals();
            result.name='MAP4_GFX07_FINAL_SKYLINE_FAMILY_'+kind;
            return result;
        }
        const H4_GFX07_KITS=Object.freeze([0,1,2,3,4].map(
            h4Gfx07SilhouetteGeometry));
        const h4Gfx07SkylineMaterial=new THREE.MeshStandardMaterial({
            vertexColors:true,color:0x677482,metalness:.52,roughness:.70,
            side:THREE.DoubleSide,flatShading:false
        });
        function h4Gfx07GroundTexture(){
            // Fewer visible checker/grid repeats: broad dusty metal-rich
            // earth/landing-pad gradations and fine low-alpha erosion.
            const n=512,canvas=document.createElement('canvas');
            canvas.width=canvas.height=n;
            const ctx=canvas.getContext('2d'),data=ctx.createImageData(n,n);
            const tau=Math.PI*2;
            let random=0x4a156c0d;
            const rng=()=>{
                random^=random<<13;random^=random>>>17;random^=random<<5;
                return (random>>>0)/4294967295;
            };
            for(let y=0;y<n;y++)for(let x=0;x<n;x++){
                const u=x/n,v=y/n,o=(y*n+x)*4;
                const large=Math.sin(tau*(2*u+v*.65))*.082+
                    Math.cos(tau*(u*1.3-v*2.6))*.061;
                const grit=(rng()-.5)*.062;
                const scratches=Math.sin(tau*(34*u+5*v))*.012;
                const weather=large+grit+scratches;
                data.data[o]=Math.round(165*(.96+weather));
                data.data[o+1]=Math.round(172*(.96+weather));
                data.data[o+2]=Math.round(180*(.96+weather));
                data.data[o+3]=255;
            }
            ctx.putImageData(data,0,0);
            const tex=new THREE.CanvasTexture(canvas);
            tex.name='MAP4_GFX07_512_FINAL_GROUND_MATTE_ATLAS';
            tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
            tex.encoding=THREE.sRGBEncoding;
            tex.anisotropy=Math.min(8,
                renderer.capabilities.getMaxAnisotropy());
            tex.generateMipmaps=true;
            h4Gfx07Stats.groundAtlasCount++;
            return tex;
        }
        const h4Gfx07GroundMap=h4Gfx07GroundTexture();
        function h4Gfx07DressFinalSector(zone){
            if(zone.userData.h4Gfx07Applied)return;
            const wide=zone.getObjectByName('MAP4_W02_WIDE_SCENERY_3');
            if(!wide)throw new Error('GFX07 final-sector W02 missing');
            const near=wide.getObjectByName('NEAR_TERRAIN_AND_SETTLEMENT');
            const far=wide.getObjectByName('HORIZON_SILHOUETTE');
            const corridor=zone.children.filter(obj=>
                obj.isMesh&&!obj.userData.h4Collider&&
                (obj.geometry===H4_MESHES.structure||
                 obj.geometry===H4_MESHES.tower)&&obj.scale.y>=200);
            const style=(mesh,kind,category)=>{
                if(mesh.userData.h4Collider)throw new Error(
                    'GFX07 cannot swap collider mesh');
                mesh.userData.h4Gfx07OriginalGeometry=mesh.geometry;
                mesh.userData.h4Gfx07OriginalMaterial=mesh.material;
                mesh.geometry=H4_GFX07_KITS[kind];
                mesh.material=h4Gfx07SkylineMaterial;
                mesh.userData.h4Gfx07Styled=true;
                mesh.userData.h4Gfx07Kind=kind;
                mesh.userData.visualOnly=true;
                mesh.name='MAP4_GFX07_'+category+'_STRUCTURE';
                h4Gfx07Styled.push(mesh);
                h4Gfx07Stats.replaced++;
                h4Gfx07Stats[category.toLowerCase()]++;
            };
            corridor.forEach((m,i)=>style(m,(i*3+2)%5,'CORRIDOR'));
            near.children.filter(m=>m.isMesh)
                .forEach((m,i)=>style(m,(i*2+1)%5,'NEAR'));
            far.children.filter(m=>m.isMesh)
                .forEach((m,i)=>style(m,(i*3+4)%5,'FAR'));
            // Soft pre-existing transparent contact-shadow texture, no
            // costly whole-scene shadowMap flip or fake collision walls.
            for(const landmark of h4WorldLandmarks.filter(l=>l.zone===3)){
                const art=landmark.group.children.find(m=>m.userData.h4Gfx06e);
                if(!art)throw new Error('GFX07 missing final hero '+landmark.kind);
                const shadow=new THREE.Mesh(h4ShadowPlane,h4ShadowMat);
                shadow.name='MAP4_GFX07_SOFT_HERO_CONTACT_'+landmark.kind;
                shadow.position.copy(h4WorldPosition(landmark.at,
                    art.userData.anchorSide,-432));
                shadow.quaternion.setFromUnitVectors(H4_DECAL_UP,
                    getRaceFrameAtDistance(landmark.at).up);
                shadow.scale.set(2000,1400,1);
                shadow.userData.visualOnly=true;
                landmark.group.add(shadow);
                h4Gfx07Shadows.push(shadow);
                h4Gfx07Stats.heroShadows++;
                const light=new THREE.PointLight(
                    landmark.kind==='outpost'?0xffbc86:
                    landmark.kind==='spaceport'?0xa2d8f2:0xc4c0ff,
                    landmark.kind==='launch'?1.7:1.5,
                    2700,2);
                light.name='MAP4_GFX07_HERO_BOUNCE_'+landmark.kind;
                light.position.copy(h4WorldPosition(landmark.at,
                    art.userData.anchorSide,
                    landmark.kind==='launch'?870:480));
                light.userData.h4Gfx07=true;
                // The anchor never moves. Avoid searching all landmarks per frame.
                light.userData.h4Gfx07AnchorAt=landmark.at;
                landmark.group.add(light);
                h4Gfx07Lights.push(light);
                h4Gfx07Stats.localLights++;
            }
            zone.userData.h4Gfx07Applied=true;
        }
        function h4Gfx07UpdateLighting(){
            // Zone is already hidden for Map1; additionally gate the three
            // local lights by range to avoid waste in the canyon/industry.
            if(state.activeMap!==MAP_MODES.MAP4)return;
            let visible=0;
            for(const light of h4Gfx07Lights){
                const anchor=light.userData.h4Gfx07AnchorAt;
                const delta=Number.isFinite(anchor)?
                    Math.abs(anchor-state.routeProgress):Infinity;
                light.visible=h4Gfx10CurrentProfile().localLights&&delta<3500&&state.map4Phase===4;
                if(light.visible)visible++;
            }
            h4Gfx07Stats.activeLights=visible;
        }
        const h4WideScenery={byRegion:[0,0,0,0],total:0};
        const h4SceneryGroups=[];
        function h4PopulateWideScenery(zone,regionIndex,def){
            const scenery=new THREE.Group();
            scenery.name='MAP4_W02_WIDE_SCENERY_'+regionIndex;
            const near=new THREE.Group(),far=new THREE.Group();
            near.name='NEAR_TERRAIN_AND_SETTLEMENT';
            far.name='HORIZON_SILHOUETTE';
            scenery.add(far,near);
            const make=(progress,side,height,geometry,material,scale,target)=>{
                const m=new THREE.Mesh(geometry,material);
                m.position.copy(h4WorldPosition(progress,side,-440+height));
                m.quaternion.setFromUnitVectors(H4_UP,getRaceFrameAtDistance(progress).up);
                m.scale.set(scale[0],scale[1],scale[2]);
                target.add(m);
                if(regionIndex===0 && target===near){
                    const sightline=[
                        {at:1950,x:-2080},{at:6100,x:2300},{at:10100,x:-2260}
                    ];
                    if(sightline.some(point=>
                        Math.abs(progress-point.at)<780 &&
                        Math.abs(side-point.x)<850)){
                        m.visible=false;
                        h4Gfx03bCompositionStats.sightlineProps++;
                    }
                }
                h4WideScenery.total++;
                h4WideScenery.byRegion[regionIndex]++;
            };
            const count=regionIndex===1?16:30;
            for(let i=0;i<count;i++){
                const length=def.to-def.from;
                const progress=def.from+(i+0.3)*length/count;
                const sign=i%2===0?-1:1;
                const side=sign*(1680+(i*151)%1510);
                const tall=270+(i*79)%710;
                const geom=regionIndex===0?h4Gfx02RockVariants[(i*3)%8]:
                    regionIndex===1?(i%3===0?H4_GFX04_GEO.brokenPlate:H4_GFX04_GEO.charredCore):
                    regionIndex===2?(i%3?H4_MESHES.structure:H4_MESHES.tower):
                    (i%3?H4_MESHES.structure:H4_MESHES.tower);
                const material=regionIndex===0?h4Gfx02RockMaterial:
                    regionIndex===1?(i%2?H4_GFX04_MAT.soot:H4_GFX04_MAT.armor):
                    regionIndex===2?(i%2?H4_MATERIALS.steel:H4_DETAIL_MAT.oxidized):
                    (i%3?H4_MATERIALS.wall:H4_DETAIL_MAT.armor);
                const h=regionIndex===1?100+(i*17)%150:tall;
                make(progress,side,h*0.5,geom,material,
                    [regionIndex===1?190:180+(i%4)*75,h,170+(i%3)*60],near);
            }
            // Distant skyline reads even when pilots use the expanded flight zone.
            for(let i=0;i<28;i++){
                const progress=def.from+(i+0.4)*(def.to-def.from)/28;
                const sign=i%2===0?-1:1;
                const side=sign*(3850+(i*103)%950);
                const size=regionIndex===0?450+(i*117)%750:
                    regionIndex===1?250+(i*43)%310:
                    regionIndex===2?580+(i*83)%880:500+(i*67)%920;
                const geometry=regionIndex===0?h4Gfx02RockVariants[(i*5)%8]:
                    regionIndex===1?(i%4===0?H4_GFX04_GEO.fracturedCarrier:
                        H4_GFX04_GEO.brokenPlate):
                    regionIndex===2?H4_MESHES.tower:H4_MESHES.structure;
                const material=regionIndex===0?h4Gfx02RockMaterial:
                    regionIndex===1?(i%2?H4_GFX04_MAT.armor:H4_GFX04_MAT.soot):
                    regionIndex===2?H4_MATERIALS.steel:H4_MATERIALS.wall;
                make(progress,side,size*0.5,geometry,material,
                    [220+(i%3)*100,size,250+(i%4)*60],far);
            }
            // A memorable opening panorama: large formations flank the launch area
            // but never block its central takeoff path.
            if(regionIndex===0){
                for(let i=0;i<8;i++){
                    const side=(i%2?1:-1)*(1100+(i%4)*390);
                    const d=250+Math.floor(i/2)*620;
                    const h=360+(i%3)*210;
                    make(d,side,h*0.5,h4Gfx02RockVariants[(i*5)%8],
                        h4Gfx02RockMaterial,
                        [200+(i%3)*90,h,190+(i%2)*100],near);
                }
            }
            zone.add(scenery);
            h4SceneryGroups.push({near,far,regionIndex});
        }

        // H4-CITY01: three combat pockets within the 60-second navigable city sphere.
        // The 8 shared fighters still require REAL physical projectile hits.
        // Slots 3 and 7 are elites assigned to the dangerous defense wing.
        const H4_ARENA_POCKETS=Object.freeze([
            {id:'CENTER',name:'ACIK MERKEZ',side:0,altitude:120,
                minAhead:330,maxAhead:890,rangeX:310,rangeY:165,slots:[0,1,2]},
            {id:'WRECK',name:'KRUVAZOR ENKAZI',side:-1250,altitude:300,
                minAhead:380,maxAhead:1140,rangeX:255,rangeY:195,slots:[4,5,6]},
            {id:'DEFENSE',name:'ELIT SAVUNMA HATTI',side:1250,altitude:380,
                minAhead:470,maxAhead:1300,rangeX:330,rangeY:215,slots:[3,7]}
        ]);
        const h4ArenaWarfrontGroups=[];
        const h4ArenaWarfrontStats={geometryCount:0,groups:0,byPocket:[0,0,0]};
        function h4ArenaPocketForSlot(slot) {
            return H4_ARENA_POCKETS.find(p=>p.slots.includes(slot))||H4_ARENA_POCKETS[0];
        }
        function h4ArenaPocketForLane(laneX) {
            if(laneX<-570)return H4_ARENA_POCKETS[1];
            if(laneX>570)return H4_ARENA_POCKETS[2];
            return H4_ARENA_POCKETS[0];
        }

        // GFX04: Three purpose-built warfront silhouettes, each built once.
        // Original W04 decorative meshes stay as hidden fallback groups. None
        // of these parts registers collision volumes, damage or a new hunter.
        const h4Gfx04Stats={sites:0,parts:0,partsByPocket:{CENTER:0,WRECK:0,DEFENSE:0},
            hiddenOldPockets:0,hiddenOldLandmarks:0,
            customHullFaces:0,materials:9};
        function h4Gfx04CarrierGeometry(){
            // Custom fractured spacecraft footprint; not a scaled primitive.
            const shape=new THREE.Shape();
            shape.moveTo(-.54,-.20);shape.lineTo(-.39,.16);
            shape.lineTo(-.21,.43);shape.lineTo(-.10,.31);
            shape.lineTo(.10,.34);shape.lineTo(.34,.22);
            shape.lineTo(.47,.31);shape.lineTo(.55,-.17);
            shape.lineTo(.35,-.39);shape.lineTo(.14,-.28);
            shape.lineTo(-.06,-.43);shape.lineTo(-.30,-.27);
            shape.closePath();
            const geometry=new THREE.ExtrudeGeometry(shape,{
                steps:1,depth:.22,bevelEnabled:true,
                bevelThickness:.018,bevelSize:.026,bevelSegments:2,curveSegments:1
            });
            geometry.translate(0,0,-.11);
            geometry.computeVertexNormals();
            return geometry;
        }
        function h4Gfx04JaggedPlateGeometry(){
            const shape=new THREE.Shape();
            shape.moveTo(-.50,-.20);shape.lineTo(-.46,.19);
            shape.lineTo(-.21,.42);shape.lineTo(.11,.34);
            shape.lineTo(.28,.12);shape.lineTo(.5,-.16);
            shape.lineTo(.21,-.32);shape.lineTo(-.10,-.27);
            shape.closePath();
            const geo=new THREE.ExtrudeGeometry(shape,{
                depth:.10,steps:1,bevelEnabled:true,
                bevelThickness:.013,bevelSize:.013,bevelSegments:1
            });
            geo.translate(0,0,-.05);geo.computeVertexNormals();
            return geo;
        }
        const H4_GFX04_GEO=Object.freeze({
            fracturedCarrier:h4Gfx04CarrierGeometry(),
            brokenPlate:h4Gfx04JaggedPlateGeometry(),
            deck:new THREE.BoxGeometry(1,1,1),
            support:new THREE.CylinderGeometry(.08,.11,1,6,1),
            cannon:new THREE.CylinderGeometry(.2,.31,1,10,2),
            engine:new THREE.TorusGeometry(.50,.10,9,24),
            charredCore:new THREE.IcosahedronGeometry(.50,1),
            radar:new THREE.SphereGeometry(.5,20,12,0,Math.PI*2,0,Math.PI*.43),
            beacon:new THREE.SphereGeometry(.5,10,8)
        });
        const H4_GFX04_MAT=Object.freeze({
            armor:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.darkSteel,normalMap:h4MicroMaps.metal.normal,
                roughnessMap:h4MicroMaps.metal.roughness,color:0x788895,
                roughness:.72,metalness:.48,flatShading:true}),
            exposed:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.steel,normalMap:h4MicroMaps.metal.normal,
                color:0xa7a69c,roughness:.66,metalness:.60}),
            soot:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.armor,color:0x363941,roughness:.95,
                metalness:.14,flatShading:true}),
            rock:new THREE.MeshStandardMaterial({
                map:h4NaturalRockMap,normalMap:h4MicroMaps.rock.normal,
                color:0x938173,roughness:1,flatShading:true}),
            copper:new THREE.MeshStandardMaterial({
                color:0xb28b6c,metalness:.71,roughness:.48}),
            defense:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.armor,normalMap:h4MicroMaps.metal.normal,
                color:0x8397a6,roughness:.50,metalness:.58}),
            ember:new THREE.MeshBasicMaterial({color:0xe88551}),
            red:new THREE.MeshBasicMaterial({color:0xf0524d}),
            blue:new THREE.MeshBasicMaterial({color:0x91cfe6})
        });

        // GFX-04B: a complete textured GLB flagship substitutes ONLY the
        // redundant GFX04 hull/engine pieces after all 3 LODs are parsed.
        // Fragments, exposed ribs, nearby scene and W04 targets remain intact.
        const h4Gfx04CarrierStats={scheduled:0,mounted:0,failed:0,
            fallback:0,hiddenLegacy:0,distinctLOD:0};
        const h4Gfx04CarrierLegacyNames=new Set([
            'MAP4_GFX04_CARRIER_FRACTURED_HULL',
            'MAP4_GFX04_CARRIER_AFT_BREAK',
            'MAP4_GFX04_CARRIER_BROKEN_WING',
            'MAP4_GFX04_CARRIER_ENGINE_RING',
            'MAP4_GFX04_CARRIER_CORE'
        ]);
        function h4MountGfx04Carrier(artist,pocket){
            if(artist.userData.h4Gfx04CarrierRequested)return;
            artist.userData.h4Gfx04CarrierRequested=true;
            h4Gfx04CarrierStats.scheduled++;
            const provider=window.Map4ArtAssets;
            const ids=['wreck_carrier','wreck_carrier_lod1','wreck_carrier_lod2'];
            if(!provider||ids.some(id=>!provider.has(id))){
                h4Gfx04CarrierStats.fallback++;
                return;
            }
            Promise.all(ids.map(id=>provider.load(id))).then(roots=>{
                if(roots.some(x=>!x||!x.children.length))
                    throw new Error('Invalid GFX04 carrier LOD');
                const frameDistance=MAP4_PHASES.introEnd+675;
                const holder=new THREE.Group();
                holder.name='MAP4_GFX04B_CARRIER_GLB';
                holder.position.copy(h4WorldPosition(frameDistance,
                    pocket.side-80,-240));
                holder.quaternion.setFromUnitVectors(H4_UP,
                    getRaceFrameAtDistance(frameDistance).up);
                holder.scale.set(660,340,670);
                holder.userData.h4Gfx01Model='wreck_carrier';
                holder.userData.h4Gfx01LOD=0;
                holder.userData.h4Gfx04Carrier=true;
                holder.userData.visualOnly=true;
                roots.forEach((root,lod)=>{
                    root.name='MAP4_GFX04B_CARRIER_LOD'+lod;
                    root.visible=lod===0;
                    root.traverse(obj=>{
                        obj.userData.visualOnly=true;
                        obj.userData.h4Gfx04CarrierArt=true;
                    });
                    holder.add(root);
                });
                // Mount before hiding previous art. No new collider or targets.
                artist.add(holder);
                h4Gfx01LODGroups.push(holder);
                h4Gfx01Stats.lodGroups++;
                h4Gfx01Stats.activeLevels.wreck_carrier=0;
                h4Gfx04CarrierStats.distinctLOD=roots.length;
                for(const mesh of artist.children){
                    if(mesh===holder)continue;
                    if(h4Gfx04CarrierLegacyNames.has(mesh.name) &&
                        mesh.visible){
                        mesh.visible=false;
                        h4Gfx04CarrierStats.hiddenLegacy++;
                    }
                }
                h4Gfx04CarrierStats.mounted++;
            }).catch(err=>{
                h4Gfx04CarrierStats.failed++;
                h4Gfx04CarrierStats.fallback++;
                console.warn('GFX04 carrier fallback remains available:',err);
            });
        }

        // GFX-04C: two independent fortified battery placements share a single
        // loaded GLB asset family (LOD0/LOD1/LOD2). The old eight large defence
        // primitives stay visible until ALL replacements have loaded.
        const h4Gfx04DefenseStats={scheduled:0,mounted:0,failed:0,
            fallback:0,hiddenLegacy:0,lodGroups:0,scorchDecals:0,
            noNewColliders:true};
        const h4Gfx04DefenseOldNames=new Set([
            'MAP4_GFX04_DEFENSE_TAPERED_TOWER',
            'MAP4_GFX04_DEFENSE_BATTERY_PLATFORM',
            'MAP4_GFX04_DEFENSE_RADAR_DISH',
            'MAP4_GFX04_DEFENSE_TARGET_RING'
        ]);
        const h4Gfx04BurnCanvas=document.createElement('canvas');
        h4Gfx04BurnCanvas.width=h4Gfx04BurnCanvas.height=128;
        const h4Gfx04BurnCtx=h4Gfx04BurnCanvas.getContext('2d');
        const h4Gfx04BurnData=h4Gfx04BurnCtx.createImageData(128,128);
        for(let y=0;y<128;y++)for(let x=0;x<128;x++){
            const dx=(x-64)/64,dy=(y-64)/64;
            const r=Math.sqrt(dx*dx+dy*dy);
            const angle=Math.atan2(dy,dx);
            const textureNoise=Math.sin(x*.163+y*.087)*
                Math.cos(y*.171-x*.062);
            const irregular=.78+.095*Math.sin(angle*7.0+.4)+
                .045*Math.cos(angle*13.0)+textureNoise*.035;
            const darkness=Math.max(0,1-r/irregular);
            // Uneven soot saturation rather than one perfect gradient circle.
            const alpha=Math.pow(darkness,1.42)*(.39+.10*textureNoise)+
                Math.pow(darkness,4.0)*.31;
            const k=(y*128+x)*4;
            h4Gfx04BurnData.data[k]=30;
            h4Gfx04BurnData.data[k+1]=25;
            h4Gfx04BurnData.data[k+2]=22;
            h4Gfx04BurnData.data[k+3]=Math.round(alpha*255);
        }
        h4Gfx04BurnCtx.putImageData(h4Gfx04BurnData,0,0);
        const h4Gfx04BurnTexture=new THREE.CanvasTexture(h4Gfx04BurnCanvas);
        const h4Gfx04BurnMaterial=new THREE.MeshBasicMaterial({
            map:h4Gfx04BurnTexture,transparent:true,depthWrite:false,
            side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,
            opacity:.75
        });
        function h4MountGfx04Defense(artist,pocket){
            if(artist.userData.h4Gfx04DefenseRequested)return;
            artist.userData.h4Gfx04DefenseRequested=true;
            h4Gfx04DefenseStats.scheduled++;
            const provider=window.Map4ArtAssets;
            const ids=['elite_battery','elite_battery_lod1','elite_battery_lod2'];
            if(!provider||ids.some(id=>!provider.has(id))){
                h4Gfx04DefenseStats.fallback++;
                return;
            }
            Promise.all([-1,1].map(()=>Promise.all(ids.map(id=>provider.load(id)))))
                .then(wingRoots=>{
                    if(wingRoots.some(roots=>roots.some(root=>
                        !root||!root.children.length)))
                        throw new Error('Incomplete elite battery LODs');
                    const holders=[];
                    for(let wing=0;wing<wingRoots.length;wing++){
                        const side=wing===0?-1:1;
                        const progress=MAP4_PHASES.introEnd+600;
                        const holder=new THREE.Group();
                        holder.name=side<0?'MAP4_GFX04C_LEFT_BATTERY_GLB':
                            'MAP4_GFX04C_RIGHT_BATTERY_GLB';
                        holder.position.copy(h4WorldPosition(progress,
                            pocket.side+side*445,-145));
                        holder.quaternion.setFromUnitVectors(H4_UP,
                            getRaceFrameAtDistance(progress).up);
                        holder.scale.set(470,600,460);
                        holder.userData.h4Gfx01Model=
                            side<0?'elite_battery_left':'elite_battery_right';
                        holder.userData.h4Gfx01LOD=0;
                        holder.userData.h4Gfx04Defense=true;
                        holder.userData.visualOnly=true;
                        wingRoots[wing].forEach((root,lod)=>{
                            root.name='MAP4_GFX04C_DEFENSE_LOD'+lod;
                            root.visible=lod===0;
                            root.traverse(obj=>{
                                obj.userData.h4Gfx04DefenseArt=true;
                                obj.userData.visualOnly=true;
                            });
                            holder.add(root);
                        });
                        holders.push(holder);
                    }
                    for(const holder of holders){
                        artist.add(holder);
                        h4Gfx01LODGroups.push(holder);
                        h4Gfx01Stats.lodGroups++;
                        h4Gfx01Stats.activeLevels[holder.userData.h4Gfx01Model]=0;
                        h4Gfx04DefenseStats.lodGroups++;
                        h4Gfx04DefenseStats.mounted++;
                    }
                    // Apply new non-colliding burn decals to the actual bases.
                    for(const side of [-1,1]){
                        const progress=MAP4_PHASES.introEnd+600;
                        const ground=new THREE.Mesh(h4ShadowPlane,h4Gfx04BurnMaterial);
                        ground.name='MAP4_GFX04C_SCORCHED_PAD';
                        ground.position.copy(h4WorldPosition(progress,
                            pocket.side+side*445,-434));
                        ground.quaternion.setFromUnitVectors(H4_DECAL_UP,
                            getRaceFrameAtDistance(progress).up);
                        ground.scale.set(650,850,1);
                        ground.userData.visualOnly=true;
                        artist.add(ground);
                        h4Gfx04DefenseStats.scorchDecals++;
                    }
                    for(const old of artist.children){
                        if(h4Gfx04DefenseOldNames.has(old.name)&&old.visible){
                            old.visible=false;
                            h4Gfx04DefenseStats.hiddenLegacy++;
                        }
                    }
                }).catch(err=>{
                    h4Gfx04DefenseStats.failed++;
                    h4Gfx04DefenseStats.fallback++;
                    console.warn('GFX04C legacy defense remains visible:',err);
                });
        }

        function h4BuildGfx04Pocket(group,pocket,index){
            const artist=new THREE.Group();
            artist.name='MAP4_GFX04_'+pocket.id+'_ART';
            artist.userData.h4Gfx04Pocket=pocket.id;
            artist.userData.visualOnly=true;
            group.add(artist);
            const g=H4_GFX04_GEO,m=H4_GFX04_MAT;
            const put=(distance,dx,alt,geo,mat,scale,rotation=0,name='')=>{
                const obj=h4PlaceStructure(artist,
                    MAP4_PHASES.introEnd+distance,pocket.side+dx,
                    alt,geo,mat,scale);
                if(rotation)obj.rotateZ(rotation);
                if(name)obj.name='MAP4_GFX04_'+name;
                obj.userData.w04VisualOnly=true;
                obj.userData.visualOnly=true;
                h4Gfx04Stats.parts++;
                h4Gfx04Stats.partsByPocket[pocket.id]++;
                return obj;
            };
            if(pocket.id==='CENTER'){
                // Sparse, readable centre: two sides of broken cover and a
                // wide open view to all three ordinary hunter patrols.
                for(const side of [-1,1]){
                    const x=side*780;
                    put(440,x,-355,g.brokenPlate,m.rock,[270,95,220],
                        side*.16,'CENTER_SHATTERED_WALL');
                    put(720,x+side*120,-370,g.deck,m.armor,[210,85,290],
                        side*.09,'CENTER_LOW_COVER');
                    put(870,x-side*95,-320,g.support,m.exposed,[30,250,30],
                        side*.18,'CENTER_DAMAGED_PYLON');
                    put(870,x-side*95,-190,g.beacon,m.blue,[25,25,25],0,
                        'CENTER_GUIDE_LAMP');
                }
                put(670,0,-432,g.engine,m.soot,[300,300,220],.12,
                    'CENTER_CRATER_RIM');
                put(675,0,-427,g.charredCore,m.soot,[240,22,220],0,
                    'CENTER_BURNT_IMPACT');
                for(let i=0;i<4;i++){
                    const a=i*1.57;
                    put(560+i*95,Math.cos(a)*380,-422,
                        g.brokenPlate,i%2?m.rock:m.soot,
                        [135+i*13,25,110+i*12],a*.14,'CENTER_GROUND_DEBRIS');
                }
                // From the default straight-ahead camera, make the battle
                // visibly occupied while leaving the aircraft shooting lane
                // clear. The two markers indicate west wreck/east elite flank.
                for(const side of [-1,1]){
                    put(820,side*520,-195,g.support,m.exposed,
                        [38,410,38],side*.11,'CENTER_FLANK_SIGNAL_MAST');
                    put(820,side*520,36,g.beacon,
                        side<0?m.ember:m.red,[43,43,43],
                        0,'CENTER_FLANK_SIGNAL_LAMP');
                }
                put(1070,0,-332,g.fracturedCarrier,m.soot,
                    [520,105,400],.04,'CENTER_DISTANT_CRUISER_FRAGMENT');
            }else if(pocket.id==='WRECK'){
                // An actual visibly fractured carrier with an angular bow,
                // detached flight decks, exposed ribs and twin exhaust pods.
                const bow=put(675,-80,-240,g.fracturedCarrier,m.armor,
                    [820,360,660],-.19,'CARRIER_FRACTURED_HULL');
                bow.userData.gfx04HeroHull=true;
                h4Gfx04Stats.customHullFaces=
                    g.fracturedCarrier.attributes.position.count;
                put(930,10,-304,g.fracturedCarrier,m.soot,
                    [555,195,390],.16,'CARRIER_AFT_BREAK');
                for(const side of [-1,1]){
                    put(710,side*455,-295,g.brokenPlate,m.armor,
                        [530,105,360],side*.24,'CARRIER_BROKEN_WING');
                    put(470,side*380,-355,g.brokenPlate,m.soot,
                        [360,63,215],side*.19,'CARRIER_WING_TIP');
                    put(840,side*170,-235,g.engine,m.copper,
                        [172,172,172],.10,'CARRIER_ENGINE_RING');
                    put(846,side*170,-228,g.charredCore,m.ember,
                        [56,56,56],0,'CARRIER_CORE');
                    for(let rib=0;rib<3;rib++){
                        put(535+rib*115,side*(116+rib*48),-260+rib*25,
                            g.support,m.exposed,[30,200+rib*23,30],
                            side*(.22+rib*.06),'CARRIER_EXPOSED_RIB');
                    }
                }
                for(let i=0;i<5;i++){
                    put(390+i*172,(i%2?-1:1)*(410+i*32),-419+i*12,
                        g.brokenPlate,i%3?m.soot:m.exposed,
                        [170+(i%3)*34,46,145+(i%2)*30],
                        (i-2)*.13,'CARRIER_FRAGMENT');
                }
            }else{
                // Fortified command battery: radar domes and real layered
                // armored towers flank the open elite hunter approach.
                put(930,0,-393,g.fracturedCarrier,m.defense,
                    [700,160,330],.01,'DEFENSE_COMMAND_BUNKER');
                for(const side of [-1,1]){
                    const x=side*445;
                    put(600,x,-210,g.cannon,m.defense,
                        [200,500,195],side*.07,'DEFENSE_TAPERED_TOWER');
                    put(600,x,80,g.deck,m.exposed,
                        [255,58,230],0,'DEFENSE_BATTERY_PLATFORM');
                    const dish=put(580,x,224,g.radar,m.copper,
                        [230,160,200],side*.11,'DEFENSE_RADAR_DISH');
                    dish.rotation.x=-.45;
                    put(570,x,278,g.engine,m.red,
                        [165,165,165],.15,'DEFENSE_TARGET_RING');
                    put(390,x+side*185,-349,g.brokenPlate,m.defense,
                        [260,140,340],side*.18,'DEFENSE_ANGLED_WALL');
                    put(880,x-side*135,-410,g.deck,m.armor,
                        [250,60,360],side*.12,'DEFENSE_TRENCH_COVER');
                    for(let i=0;i<3;i++){
                        put(550+i*180,x+side*(60+i*48),-428,
                            g.deck,m.soot,[95,35,120],0,'DEFENSE_ARMOR_SLAB');
                    }
                }
                put(1040,0,-240,g.support,m.defense,[65,520,65],
                    0,'DEFENSE_CONTROL_MAST');
                put(1040,0,50,g.beacon,m.red,[44,44,44],
                    0,'DEFENSE_WARNING_LAMP');
            }
            if(pocket.id==='WRECK')h4MountGfx04Carrier(artist,pocket);
            if(pocket.id==='DEFENSE')h4MountGfx04Defense(artist,pocket);
            h4Gfx04Stats.sites++;
        }
