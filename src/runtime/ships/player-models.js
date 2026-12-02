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

