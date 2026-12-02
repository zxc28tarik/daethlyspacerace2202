        function h4AddSignatureArchitecture(group,regionIndex,plan){
            const content=new THREE.Group();
            content.name='VQ02_SIGNATURE_'+plan.kind.toUpperCase();
            content.userData.signature=plan.kind;
            group.add(content);
            const g=H4_HERO_GEOMETRY,m=H4_HERO_MATERIAL;
            const add=(d,x,height,geo,mat,w,h,l,rotate=0)=>{
                const child=h4PlaceStructure(content,plan.at+d,plan.side+x,
                    -440+height,geo,mat,[w,h,l]);
                if(rotate)child.rotateZ(rotate);
                child.userData.vq02SceneryOnly=true;
                h4SignatureStats.parts++;
                return child;
            };
            const ring=(d,x,y,radius,color)=>{
                const child=add(d,x,y,g.turbine,color,radius,radius,radius);
                child.rotateX(Math.PI/2);
            };
            switch(plan.kind){
                case 'stonegate':{
                    // Staggered eroded arch and layered cliff, not a box bridge.
                    for(let i=0;i<7;i++){
                        const a=Math.PI*(i/6);
                        const x=Math.cos(a)*210;
                        const y=215+Math.sin(a)*205;
                        add(-130,x,y,g.mesaShelf,
                            i%2?m.deepRock:m.weatheredRock,125,90,155,.12*Math.cos(a));
                    }
                    add(-260,-370,220,g.taperedBlock,m.deepRock,180,430,180,-.17);
                    add(-260,370,300,g.taperedBlock,m.weatheredRock,220,600,170,.13);
                    break;
                }
                case 'mesa':
                    for(let i=0;i<5;i++){
                        const h=130+i*76;
                        add((i-2)*48,0,h,g.mesaShelf,
                            i%2?m.weatheredRock:m.deepRock,
                            540-i*67,42,420-i*49,.06*i);
                    }
                    add(0,0,465,g.taperedBlock,m.deepRock,155,150,138);
                    break;
                case 'observation':
                    add(40,0,545,g.column,m.shadowSteel,64,425,64);
                    add(40,0,765,g.dish,m.paintedSteel,240,65,220,.25);
                    add(40,0,798,g.dome,m.atmosphereGlass,88,64,95);
                    for(const x of [-150,150]){
                        add(85,x,400,g.truss,m.paintedSteel,22,350,22);
                        ring(85,x,600,100,m.cyanLight);
                    }
                    break;
                case 'crash':
                    // Visible triangular carrier prow, fractured lateral wings,
                    // exhaust rings and exposed bright plasma core.
                    add(0,0,260,g.carvedHull,m.shadowSteel,850,420,360,-.28);
                    for(const sign of [-1,1]){
                        add(-145,sign*490,165,g.carvedHull,m.paintedSteel,
                            440,210,215,sign*.18);
                        ring(250,sign*185,230,130,m.amberLight);
                    }
                    add(300,0,185,g.dome,m.atmosphereGlass,195,90,180);
                    break;
                case 'defense':
                    for(const sign of [-1,1]){
                        add(0,sign*250,400,g.column,m.shadowSteel,165,720,165);
                        add(0,sign*250,775,g.dish,m.paintedSteel,195,64,205,sign*.23);
                        ring(0,sign*250,810,92,m.emergencyLight);
                    }
                    add(220,0,180,g.carvedHull,m.shadowSteel,550,210,235);
                    break;
                case 'wreck':
                    for(let i=0;i<6;i++){
                        add((i-2)*120,(i%2?1:-1)*(75+i*48),115+i*28,
                            g.carvedHull,i%2?m.shadowSteel:m.paintedSteel,
                            230+i*34,120+i*11,170+i*15,(i%2?-.34:.25));
                    }
                    ring(-250,0,290,125,m.amberLight);
                    break;
                case 'refinery':
                    for(const sign of [-1,1]){
                        add(40,sign*280,300,g.column,m.shadowSteel,200,680,200);
                        for(let i=0;i<3;i++)
                            ring(40,sign*280,180+i*190,190,m.copper);
                    }
                    add(-240,0,275,g.mesaShelf,m.paintedSteel,420,90,280);
                    ring(-240,0,420,240,m.cyanLight);
                    break;
                case 'factory':
                    for(let i=0;i<3;i++){
                        const x=(i-1)*270;
                        add(0,x,335,g.taperedBlock,m.shadowSteel,225,630,195);
                        add(0,x,672,g.mesaShelf,m.copper,255,45,230);
                        ring(0,x,730,135,i===1?m.cyanLight:m.amberLight);
                    }
                    break;
                case 'power':
                    for(const sign of [-1,1]){
                        add(0,sign*350,375,g.column,m.paintedSteel,100,760,105);
                        ring(0,sign*350,735,240,m.cyanLight);
                    }
                    add(0,0,400,g.dome,m.atmosphereGlass,400,470,300);
                    ring(0,0,680,380,m.cyanLight);
                    break;
                case 'outpost':
                    for(const sign of [-1,1]){
                        add(-110,sign*265,315,g.taperedBlock,m.shadowSteel,230,580,230);
                        ring(-110,sign*265,640,155,m.emergencyLight);
                    }
                    add(120,0,220,g.carvedHull,m.paintedSteel,520,210,360);
                    break;
                case 'spaceport':
                    for(let i=0;i<3;i++){
                        const x=(i-1)*310;
                        add(0,x,74,g.mesaShelf,m.shadowSteel,260,32,260);
                        ring(0,x,130,230,i===1?m.cyanLight:m.amberLight);
                    }
                    add(-190,0,445,g.carvedHull,m.paintedSteel,700,430,300);
                    break;
                case 'launch':
                    add(0,0,920,g.taperedBlock,m.shadowSteel,175,1830,175);
                    for(let i=0;i<4;i++){
                        const h=230+i*440;
                        add(0,0,h,g.mesaShelf,m.paintedSteel,440-i*36,44,440-i*36);
                        ring(0,0,h+75,420-i*38,i===3?m.cyanLight:m.amberLight);
                    }
                    for(const sign of [-1,1]){
                        add(0,sign*380,600,g.column,m.paintedSteel,75,1190,75);
                        add(0,sign*380,1150,g.dish,m.atmosphereGlass,160,82,160);
                    }
                    break;
            }
            h4SignatureStats.sites++;
            h4SignatureStats.byRegion[regionIndex]++;
            h4SignatureStats.types.push(plan.kind);
        }

        // GFX-01: art asset loading is optional in the source index.html and
        // enabled in the self-contained release by Map4ArtAssets. The old
        // procedural geometry remains a deterministic, visible error fallback.
        const h4Gfx01Stats={scheduled:0,mounted:0,failed:0,fallback:0,
            mountedKinds:[],requestsBySite:{},lodGroups:0,lodSwitches:0,
            activeLevels:{},lodUpdates:0};
        const h4Gfx01LODGroups=[];
        const H4_GFX01_MOUNTS=Object.freeze({
            stonegate:{id:'canyon_arch',dp:-115,side:-1320,height:375,
                scale:[900,740,370]},
            observation:{id:'observatory_module',dp:15,side:-1500,height:830,
                scale:[400,260,360]},
            spaceport:{id:'patrol_fighter',dp:120,side:0,height:130,
                scale:[275,205,450]}
        });
        function h4MountGfx01Model(group,plan){
            const spec=H4_GFX01_MOUNTS[plan.kind];
            if(!spec)return;
            if(group.userData.h4Gfx01Requested)return;
            group.userData.h4Gfx01Requested=true;
            h4Gfx01Stats.scheduled++;
            h4Gfx01Stats.requestsBySite[plan.kind]=spec.id;
            const provider=window.Map4ArtAssets;
            const ids=[spec.id,spec.id+'_lod1',spec.id+'_lod2'];
            if(!provider || ids.some(id=>!provider.has(id))){
                h4Gfx01Stats.fallback++;
                return;
            }
            Promise.all(ids.map(id=>provider.load(id))).then(roots=>{
                if(roots.some(root=>!root||!root.children.length))
                    throw new Error('Empty imported LOD scene: '+spec.id);
                const holder=new THREE.Group();
                holder.name='MAP4_GFX01_IMPORTED_'+spec.id.toUpperCase();
                holder.position.copy(h4WorldPosition(
                    plan.at+spec.dp,plan.side+spec.side,-440+spec.height));
                holder.quaternion.setFromUnitVectors(H4_UP,
                    getRaceFrameAtDistance(plan.at+spec.dp).up);
                holder.scale.set(spec.scale[0],spec.scale[1],spec.scale[2]);
                roots.forEach((root,lod)=>{
                    root.name='MAP4_GFX01_LOD'+lod;
                    root.visible=lod===0;
                    root.traverse(obj=>{
                        obj.userData.h4Gfx01VisualOnly=true;
                        obj.userData.visualOnly=true;
                    });
                    holder.add(root);
                });
                holder.userData.h4Gfx01Model=spec.id;
                holder.userData.h4Gfx01LOD=0;
                holder.userData.visualOnly=true;
                group.add(holder);
                h4Gfx01LODGroups.push(holder);
                h4Gfx01Stats.lodGroups++;
                h4Gfx01Stats.activeLevels[spec.id]=0;
                if(plan.kind==='stonegate'){
                    group.traverse(obj=>{
                        if(obj.name==='MAP4_GFX03_CARVED_PORTAL_OPENING')
                            obj.visible=false;
                    });
                }else if(plan.kind==='observation'){
                    group.traverse(obj=>{
                        if(obj.userData.h4Gfx01Replaced==='observation'){
                            obj.visible=false;
                            h4Gfx03bCompositionStats.radarReplacements++;
                        }
                    });
                }
                h4Gfx01Stats.mounted++;
                h4Gfx01Stats.mountedKinds.push(spec.id);
            }).catch(err=>{
                h4Gfx01Stats.failed++;
                h4Gfx01Stats.fallback++;
                console.warn('GFX01 original procedural fallback:',spec.id,err);
            });
        }
        // LOD selection runs on existing scene objects. Screenspace distance
        // thresholds include a hysteresis band so fast movement cannot thrash
        // the GPU between two levels every frame. No glTF is decoded per frame.
        function h4UpdateGfx01LOD(){
            if(state.activeMap!==MAP_MODES.MAP4 || !h4Gfx01LODGroups.length)return;
            for(const holder of h4Gfx01LODGroups){
                const distance=holder.position.distanceTo(camera.position);
                const previous=holder.userData.h4Gfx01LOD;
                // GFX10B: stable scalar hysteresis, no per-frame arrays/callbacks.
                const near=previous===0?2000:1450;
                const far=previous===2?3200:3750;
                const level=distance<near?0:distance<far?1:2;
                if(level!==previous){
                    for(let i=0;i<holder.children.length;i++)
                        holder.children[i].visible=i===level;
                    holder.userData.h4Gfx01LOD=level;
                    h4Gfx01Stats.activeLevels[holder.userData.h4Gfx01Model]=level;
                    h4Gfx01Stats.lodSwitches++;
                }
            }
            h4Gfx01Stats.lodUpdates++;
        }

        const h4Gfx03bCompositionStats={
            hiddenLegacy:0,hiddenSignatures:0,
            sightlineProps:0,radarReplacements:0,
            shadowOffsets:{stonegate:-1320,mesa:1450,observation:-1500}
        };

        // NEXT-06 / LM-10..12: a bespoke final-sector silhouette language.
        // Each hero stays OUTSIDE the central ascent corridor and is visual
        // only. The 12 landmark positions, map rules and all physics stay.
        const h4Gfx06eStats={sites:0,byKind:{},parts:0,legacyHidden:0,
            signatureHidden:0,physicsAdded:0,drawGroups:0};
        const h4Gfx06eFineArt=[];
