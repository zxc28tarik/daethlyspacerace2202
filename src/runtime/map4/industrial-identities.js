        function h4Gfx11cBuildIndustryIdentities(zone){
            if(zone.userData.h4Gfx11cIdentityBuilt)return;
            const root=new THREE.Group();
            root.name='MAP4_GFX11C_SIX_FACTORY_IDENTITIES';
            root.userData.visualOnly=true;
            const hero=new THREE.Group();
            hero.name='MAP4_GFX11C_HERO_SILHOUETTES';
            hero.userData.visualOnly=true;
            const detail=new THREE.Group();
            detail.name='MAP4_GFX11C_FACTORY_FINE_DETAIL';
            detail.userData.visualOnly=true;
            const specs=[
                {name:'DISTILLATION',geo:H4_GFX11C_GEO.separator,mat:H4_GFX11C_MAT.patina,detail:false,entries:[]},
                {name:'COOLING_FUNNELS',geo:H4_GFX11C_GEO.cooling,mat:H4_GFX11C_MAT.steel,detail:false,entries:[]},
                {name:'POWER_ACCUMULATORS',geo:H4_GFX11C_GEO.accumulator,mat:H4_GFX11C_MAT.cobalt,detail:false,entries:[]},
                {name:'EXHAUST_STACKS',geo:H4_GFX11C_GEO.stack,mat:H4_GFX11C_MAT.brace,detail:false,entries:[]},
                {name:'HORIZONTAL_GANTRIES',geo:H4_GFX11C_GEO.gantry,mat:H4_GFX11C_MAT.steel,detail:false,entries:[]},
                {name:'SERVICE_COLLARS',geo:H4_GFX11C_GEO.collar,mat:H4_GFX11C_MAT.light,detail:true,entries:[]},
                {name:'BROKEN_HEAT_FINS',geo:H4_GFX11C_GEO.blade,mat:H4_GFX11C_MAT.brace,detail:true,entries:[]},
                {name:'SIGNAL_CORES',geo:H4_GFX11C_GEO.signal,mat:H4_GFX11C_MAT.warning,detail:true,entries:[]}
            ];
            const entry=(id,progress,side,alt,scale,rot=0,tint=null)=>{
                specs[id].entries.push({progress,side,alt,scale,rot,tint});
            };
            for(let i=0;i<H4_GFX11C_SITES.length;i++){
                const at=H4_GFX11C_SITES[i];
                const family=Math.floor(i/2); // two distinct facilities per family
                const direction=i%2?1:-1;
                const side=direction*(1050+family*120);
                const height=710+(i%3)*125;
                entry(family,at+210,side,-435+height/2,
                    [430+family*60,height,430+family*60],i*.04);
                // Visually balance the forward approach on BOTH sides;
                // the partner plant is 25% lower and farther down the road.
                const partnerHeight=Math.round(height*.76);
                entry(family,at+520,-side*.82,-435+partnerHeight/2,
                    [315+family*40,partnerHeight,340+family*35],-i*.07);
                // Thin exhaust funnels give a different long-range silhouette
                // than rectangular towers, placed well off the central lane.
                const chimney=direction*(1800+family*100);
                entry(3,at+540,chimney,-440+(890+i*25)/2,
                    [170,890+i*25,170],-.10+i*.03);
                entry(3,at+640,-chimney*.86,-440+(690+i*31)/2,
                    [132,690+i*31,132],.12-i*.03);
                entry(4,at+400,side+direction*180,255+(i%2)*70,
                    [870,46,90],(i%2?-.18:.18));
                // NEXT-22D: large readable roof crowns and paired service spans.
                // Everything is world decoration well outside the flight lanes.
                for(const flank of [-1,1]){
                    const roofY=-435+height+75+(flank+1)*33;
                    entry(4,at+220+flank*82,side+flank*210,roofY,
                        [280+family*35,32,115],flank*.12);
                    entry(3,at+175+flank*115,side+flank*(145+family*28),
                        roofY+145,[78+family*12,290,78+family*12],flank*.045);
                    h4Gfx11cIndustrialStats.crownGantryParts++;
                    h4Gfx11cIndustrialStats.ventStackParts++;
                }
                // Three small direction signals define a recognizable skyline rhythm.
                for(let light=0;light<3;light++){
                    entry(7,at+190+light*75,side+(light-1)*175,
                        -435+height+90+(light%2)*40,
                        [29,29,29],0,light===1?0xffac72:0x8bd7e6);
                    h4Gfx11cIndustrialStats.signalParts++;
                }
                // High-contrast service rings break uninterrupted vertical walls.
                for(let j=0;j<3;j++)
                    entry(5,at+210,side,
                        -435+height*(.20+j*.25),
                        [430+family*60,430+family*60,1],0,
                        j===2?0x9edbec:0x73bccb);
                for(let j=0;j<2;j++){
                    const dir=j?1:-1;
                    entry(6,at+330+j*170,side+dir*240,
                        -280+j*210,[260,135,380],dir*.35);
                    entry(7,at+510+j*60,chimney+dir*115,
                        180+(i%3)*60,[42,42,42],0,
                        j===0?0xffb15f:0x8ee0ee);
                }
                h4Gfx11cIndustrialStats.stations++;
            }
            const dummy=new THREE.Object3D();
            for(const spec of specs){
                if(spec.entries.length===0)continue;
                const mesh=new THREE.InstancedMesh(
                    spec.geo,spec.mat,spec.entries.length);
                mesh.name='MAP4_GFX11C_'+spec.name;
                mesh.frustumCulled=false; // static world-space pooled instances
                mesh.userData.visualOnly=true;
                mesh.userData.h4Gfx11cIdentity=true;
                spec.entries.forEach((e,i)=>{
                    dummy.position.copy(h4WorldPosition(
                        e.progress,e.side,e.alt));
                    dummy.quaternion.setFromUnitVectors(
                        H4_UP,getRaceFrameAtDistance(e.progress).up);
                    if(e.rot)dummy.rotateY(e.rot);
                    dummy.scale.set(...e.scale);
                    dummy.updateMatrix();
                    mesh.setMatrixAt(i,dummy.matrix);
                    if(e.tint)mesh.setColorAt(i,new THREE.Color(e.tint));
                });
                mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
                mesh.instanceMatrix.needsUpdate=true;
                if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
                (spec.detail?detail:hero).add(mesh);
                h4Gfx11cIndustrialStats.instances+=spec.entries.length;
                if(spec.detail)h4Gfx11cIndustrialStats.detailBatches++;
                else h4Gfx11cIndustrialStats.heroBatches++;
            }
            root.add(hero,detail);
            zone.add(root);
            h4Gfx11cIndustryDetail=detail;
            zone.userData.h4Gfx11cIdentityBuilt=true;
        }
        function h4Gfx11cUpdateIndustryDetail(){
            if(!h4Gfx11cIndustryDetail)return;
            // Low quality: retain large distinct silhouettes, drop fine accents.
            h4Gfx11cIndustryDetail.visible=
                state.activeMap===MAP_MODES.MAP4 &&
                state.map4Phase===3 &&
                h4Gfx10ProfileName!=='LOW';
        }


        // NEXT11C2: contrast composition, not more floating structures.
        // Re-grade only authored W05 industrial mesh materials once. Original
        // solid hitboxes, transforms, geometry, routes and industrial assets
        // are NEVER moved/rebuilt/deleted. Enables exact same-camera A/B QA.
        const H4_GFX11C2_FACTORY_COLORS=Object.freeze([
            {shell:0x805a4c,structure:0x334a56,signal:0xffa65b}, // warm distillation
            {shell:0x3e7180,structure:0x304958,signal:0x6cdbdf}, // coolant
            {shell:0x505b80,structure:0x283b51,signal:0xb5b2ff}  // energy
        ]);
        const H4_GFX11C2_MATS=H4_GFX11C2_FACTORY_COLORS.map((palette,family)=>({
            shell:new THREE.MeshStandardMaterial({
                name:'GFX11C2_'+family+'_OXIDIZED_SHELL',
                map:h4SurfaceMaps.steel,
                normalMap:h4MicroMaps.metal.normal,
                color:palette.shell,metalness:.52,roughness:.78,
                flatShading:true
            }),
            structure:new THREE.MeshStandardMaterial({
                name:'GFX11C2_'+family+'_SHADOW_STEEL',
                map:h4SurfaceMaps.darkSteel,
                normalMap:h4MicroMaps.metal.normal,
                color:palette.structure,metalness:.62,roughness:.70,
                flatShading:true
            }),
            signal:new THREE.MeshBasicMaterial({
                name:'GFX11C2_'+family+'_INDUSTRIAL_SIGNAL',
                color:palette.signal
            })
        }));
        const h4Gfx11c2Stats={
            curated:0,physicalRecolored:0,visualRecolored:0,
            paletteFamilies:3,colorsPerFamily:3,
            newMeshes:0,newColliders:0,addedDrawCalls:0,active:true
        };
        const h4Gfx11c2OriginalMaterials=[];
