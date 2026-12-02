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


