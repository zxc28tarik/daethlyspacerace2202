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
