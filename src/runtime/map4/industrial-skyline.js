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
                appendBakedGeometryVertices(p,n,uv,mat,normalMat,c,
                    points,normals,colors,uvs,1.6,vertex,normal);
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


