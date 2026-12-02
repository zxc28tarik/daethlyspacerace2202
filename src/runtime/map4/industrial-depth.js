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
                appendBakedGeometryVertices(pos,normal,uv,matrix,nm,c,
                    xyz,normals,colors,uvs,1.3,p,n);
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



