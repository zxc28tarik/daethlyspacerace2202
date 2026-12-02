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


