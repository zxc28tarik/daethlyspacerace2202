        function h4ArchitecturalDetail(mesh,kind){
            if(mesh.userData.h4Detailed)return;
            mesh.userData.h4Detailed=true;
            const detail=(x,y,z,sx,sy,sz,material)=>{
                const panel=new THREE.Mesh(h4FacadeGeometry,material);
                panel.position.set(x,y,z);panel.scale.set(sx,sy,sz);
                mesh.add(panel);return panel;
            };
            // Two vertical ribs and narrow reflective windows break big flat faces.
            for(const x of [-.37,.37]){
                detail(x,0,.516,.045,.80,.023,h4FacadeMetal);
                detail(x*.62,.05,.521,.10,.32,.025,h4FacadeGlass);
            }
            for(const y of [-.26,.02,.30]){
                detail(0,y,.532,.69,.028,.025,h4FacadeMetal);
            }
            detail(0,.42,.531,.48,.029,.030,h4FacadeEmission);
            if(kind==='hangar'||kind==='tower'){
                detail(0,.535,0,.71,.08,.76,h4FacadeMetal);
            }
        }
        const h4CloudGroups=[];
        const h4Clouds=[];
        const h4CloudGeometry=new THREE.SphereGeometry(1,12,8);
        const h4CloudMaterials=[
            new THREE.MeshBasicMaterial({color:0xf1cbb0,transparent:true,opacity:.13,depthWrite:false}),
            new THREE.MeshBasicMaterial({color:0xb8b1b1,transparent:true,opacity:.095,depthWrite:false}),
            new THREE.MeshBasicMaterial({color:0xdfc4ac,transparent:true,opacity:.075,depthWrite:false})
        ];
        function h4AddCloudLayer(zone,regionIndex,def){
            if(h4CloudGroups.length>regionIndex)return;
            const clouds=new THREE.Group();
            clouds.name='MAP4_VOLUMETRIC_CLOUD_SILHOUETTES_'+regionIndex;
            for(let i=0;i<9;i++){
                const progress=def.from+(def.to-def.from)*(i+.4)/9;
                const side=(i%2?1:-1)*(1100+(i*337)%1720);
                const altitude=1180+(i*157+regionIndex*83)%780;
                const m=new THREE.Mesh(h4CloudGeometry,
                    h4CloudMaterials[(i+regionIndex)%3]);
                m.position.copy(h4WorldPosition(progress,side,altitude));
                // More varied cloud banks: broad, thin, staggered silhouettes.
                m.scale.set(670+(i%4)*265,48+(i%3)*27,390+(i%5)*95);
                m.rotation.y=i*.31+regionIndex*.12;
                m.rotation.z=Math.sin(i*1.7+regionIndex)*.045;
                m.userData.visualOnly=true;
                clouds.add(m);
                h4Clouds.push(m);
            }
            zone.add(clouds);
            h4CloudGroups.push(clouds);
        }

        // VQ04: four independent deterministic dust/embers/industrial haze/ice
        // fields. One draw call per sector, no invisible collision geometry.
        const h4AtmosphericFields=[];
        const h4DustCanvas=document.createElement('canvas');
        h4DustCanvas.width=h4DustCanvas.height=64;
        const h4DustCtx=h4DustCanvas.getContext('2d');
        const h4DustGradient=h4DustCtx.createRadialGradient(32,32,0,32,32,32);
        h4DustGradient.addColorStop(0,'rgba(255,255,255,.85)');
        h4DustGradient.addColorStop(.27,'rgba(255,255,255,.33)');
        h4DustGradient.addColorStop(1,'rgba(255,255,255,0)');
        h4DustCtx.fillStyle=h4DustGradient;
        h4DustCtx.fillRect(0,0,64,64);
        const h4DustTex=new THREE.CanvasTexture(h4DustCanvas);
        const H4_AIR_COLORS=[0xd8ab80,0xc1a49c,0xb5bec8,0xa2c6eb];
        function h4AddAtmosphericField(zone,index,def){
            if(h4AtmosphericFields[index])return;
            let seed=(0x71f3c1a5+index*0x9e3779b9)>>>0;
            const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
                return (seed>>>0)/4294967295;};
            const count=[460,360,430,290][index];
            const positions=new Float32Array(count*3);
            for(let i=0;i<count;i++){
                const progress=def.from+100+rnd()*Math.max(10,def.to-def.from-200);
                const side=(rnd()-.5)*(index===1?5200:6500);
                const altitude=index===3?180+rnd()*1620:
                    index===2?-320+rnd()*850:-300+rnd()*740;
                const point=h4WorldPosition(progress,side,altitude);
                positions[i*3]=point.x;positions[i*3+1]=point.y;
                positions[i*3+2]=point.z;
            }
            const geometry=new THREE.BufferGeometry();
            geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
            geometry.computeBoundingSphere();
            const material=new THREE.PointsMaterial({
                map:h4DustTex,color:H4_AIR_COLORS[index],
                size:[40,29,34,19][index],opacity:[.32,.24,.19,.27][index],
                transparent:true,depthWrite:false,sizeAttenuation:true,
                alphaTest:.012,fog:true
            });
            const field=new THREE.Points(geometry,material);
            field.name='MAP4_VQ04_ATMOSPHERIC_FIELD_'+index;
            field.userData.visualOnly=true;
            zone.add(field);
            h4AtmosphericFields[index]=field;
            h4VQ04Stats.particleFields++;
            h4VQ04Stats.particleCount+=count;
        }
        // Ground contact on authored landmarks: cheap baked radial decals,
        // not high-cost dynamic shadow maps or fake hitboxes.
        const h4ShadowCanvas=document.createElement('canvas');
        h4ShadowCanvas.width=h4ShadowCanvas.height=128;
        const h4ShadowCtx=h4ShadowCanvas.getContext('2d');
        const h4Radial=h4ShadowCtx.createRadialGradient(64,64,6,64,64,63);
        h4Radial.addColorStop(0,'rgba(15,16,22,.67)');
        h4Radial.addColorStop(.48,'rgba(15,16,22,.38)');
        h4Radial.addColorStop(1,'rgba(15,16,22,0)');
        h4ShadowCtx.fillStyle=h4Radial;
        h4ShadowCtx.fillRect(0,0,128,128);
        const h4ShadowAtlas=new THREE.CanvasTexture(h4ShadowCanvas);
        const h4ShadowPlane=new THREE.PlaneGeometry(1,1);
        const h4ShadowMat=new THREE.MeshBasicMaterial({map:h4ShadowAtlas,
            transparent:true,opacity:.52,depthWrite:false,side:THREE.DoubleSide,
            polygonOffset:true,polygonOffsetFactor:-1});
        const H4_DECAL_UP=new THREE.Vector3(0,0,1);
        function h4AddContactShadow(group,plan){
            const shadow=new THREE.Mesh(h4ShadowPlane,h4ShadowMat);
            shadow.name='MAP4_VQ04_CONTACT_SHADOW';
            const compositionSide=plan.kind==='stonegate'?-1320:
                plan.kind==='mesa'?1450:plan.kind==='observation'?-1500:0;
            shadow.position.copy(h4WorldPosition(plan.at,plan.side+compositionSide,-434));
            shadow.quaternion.setFromUnitVectors(H4_DECAL_UP,
                getRaceFrameAtDistance(plan.at).up);
            shadow.scale.set(930,620,1);
            shadow.userData.visualOnly=true;
            group.add(shadow);
            h4VQ04Stats.contactShadows++;
        }

        function h4PlaceStructure(group,progress,side,altitude,geometry,material,scale) {
            const mesh=new THREE.Mesh(geometry,material);
            mesh.position.copy(h4WorldPosition(progress,side,altitude));
            mesh.quaternion.setFromUnitVectors(H4_UP,getRaceFrameAtDistance(progress).up);
            mesh.scale.set(scale[0],scale[1],scale[2]);
            group.add(mesh);
            if(geometry===H4_MESHES.structure&&scale[1]>=180&&scale[0]>=75)
                h4ArchitecturalDetail(mesh,scale[1]>430?'tower':'building');
            if((progress>=MAP4_PHASES.arenaEnd &&
                progress<MAP4_PHASES.industryEnd) &&
                geometry!==H4_MESHES.beacon && geometry!==H4_MESHES.dome){
                const collider={
                    progress,side,altitude,
                    halfSide:Math.max(25,scale[0]*0.5),
                    halfUp:Math.max(20,scale[1]*0.5),
                    halfDepth:Math.max(35,scale[2]*0.5)
                };
                mesh.userData.h4Collider=collider;
                planetaryBuildingColliders.push(collider);
            }
            return mesh;
        }

        // W01 World content: deterministic, reusable low-poly landmark clusters.
        // Content is generated once at world initialization, never each race.
        const h4WorldLandmarks = [];
        const h4WorldContentStats = {landmarks:0,decorMeshes:0,byRegion:[0,0,0,0]};
        const H4_DETAIL_GEO = Object.freeze({
            plate:new THREE.CylinderGeometry(1,1,0.13,12),
            mast:new THREE.CylinderGeometry(0.19,0.30,1,7),
            wedge:new THREE.TetrahedronGeometry(1,0),
            ring:new THREE.TorusGeometry(1,0.1,6,24),
            hull:new THREE.OctahedronGeometry(1,0),
            sphere:new THREE.SphereGeometry(1,9,6)
        });
        const H4_DETAIL_MAT = Object.freeze({
            sandstone:new THREE.MeshStandardMaterial({map:h4SurfaceMaps.sandstone,color:0xd0b095,roughness:.97,flatShading:true}),
            cliffShadow:new THREE.MeshStandardMaterial({map:h4SurfaceMaps.rock,color:0x78615c,roughness:1,flatShading:true}),
            oxidized:new THREE.MeshStandardMaterial({map:h4SurfaceMaps.steel,color:0x8fa7aa,roughness:.65,metalness:.38,flatShading:true}),
            armor:new THREE.MeshStandardMaterial({map:h4SurfaceMaps.armor,color:0x818d99,roughness:.62,metalness:.49,flatShading:true}),
            warning:new THREE.MeshBasicMaterial({color:0xffb25a}),
            hazard:new THREE.MeshBasicMaterial({color:0xff5b61}),
            cyan:new THREE.MeshBasicMaterial({color:0x64d9ed}),
            energy:new THREE.MeshBasicMaterial({color:0x77cce3}),
            purple:new THREE.MeshBasicMaterial({color:0x9d91ff})
        });
        for(const k of ['sandstone','cliffShadow'])h4PbrDetails(H4_DETAIL_MAT[k],'rock');
        for(const k of ['oxidized','armor'])h4PbrDetails(H4_DETAIL_MAT[k],'metal');
        const H4_LANDMARK_PLANS = Object.freeze([
            [
                {at:1950,side:-760,name:'KIZIL KAYA KAPISI',kind:'stonegate'},
                {at:6100,side:850,name:'KIRIK MESA SIRTI',kind:'mesa'},
                {at:10100,side:-760,name:'KANYON GOZLEME',kind:'observation'}
            ],
            [
                {at:12640,side:-570,name:'DUSMUS KRUVAZOR',kind:'crash'},
                {at:13220,side:650,name:'HAVA SAVUNMA HATTI',kind:'defense'},
                {at:13770,side:-540,name:'SAVAS ALANI YIKINTISI',kind:'wreck'}
            ],
            [
                {at:17200,side:690,name:'TASFIYE RAFINERISI',kind:'refinery'},
                {at:23800,side:-770,name:'MAKINE KULELERI',kind:'factory'},
                {at:31600,side:580,name:'ENERJI AKTARIM ISTASYONU',kind:'power'}
            ],
            [
                {at:36200,side:-790,name:'HUDUT KARAKOLU',kind:'outpost'},
                {at:42600,side:820,name:'ASKERI UZAY LIMANI',kind:'spaceport'},
                {at:48300,side:-600,name:'YORUNGE FIRLATMA KOMPLEKSI',kind:'launch'}
            ]
        ]);

