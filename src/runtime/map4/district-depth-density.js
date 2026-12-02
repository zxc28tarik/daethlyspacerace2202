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

