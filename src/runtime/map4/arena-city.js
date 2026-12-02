        function h4BuildArenaCity(zone){
            if(h4CityArenaBuildings.length)return;
            const district=new THREE.Group();
            district.name='MAP4_CITY02_REAL_URBAN_DISTRICT';
            district.userData.h4CityDistrict=true;
            district.userData.realCollision=true;
            zone.add(district);
            h4City02DistrictGroup=district;
            // CITY05: restrained cyan guidance lights and paired roadside pylons.
            // Their geometry is visual only, leaving the main flight corridor open.
            const curbGuides=[],streetPylons=[],streetLanterns=[];
            // Segmented road follows the curved planetary route; unlike one
            // giant plane it cannot turn into a vertical wall at a bend.
            for(let row=0;row<10;row++){
                const progress=MAP4_PHASES.introEnd+55+row*148;
                const avenue=h4PlaceStructure(district,progress,0,-436,
                    H4_CITY02_BOX,H4_CITY02_ROAD,[1060,7,155]);
                avenue.name='H4_CITY02_DRIVABLE_MAIN_AVENUE_'+row;
                avenue.userData.visualOnly=true;
                for(const sign of [-1,1]){
                    // Guidance strips sit just inside the road's outer edge.
                    curbGuides.push({progress,side:sign*496,y:-428,
                        sx:7,sy:3,sz:125});
                    // Slim pylons give stable distance cues at street junctions.
                    streetPylons.push({progress,side:sign*557,y:-404,
                        sx:6,sy:70,sz:6});
                    streetLanterns.push({progress,side:sign*557,y:-362,
                        sx:19,sy:7,sz:19});
                }
                if(row===2||row===5||row===8){
                    const cross=h4PlaceStructure(district,progress,0,-433,
                        H4_CITY02_BOX,H4_CITY02_ROAD,[2740,5,80]);
                    cross.name='H4_CITY02_CROSS_STREET_'+row;
                    cross.userData.visualOnly=true;
                }
            }
            // The 600m+ central corridor is open. Towers are close enough to
            // frame the player, with transversal gaps for genuine dogfighting.
            const columns=[-1390,-1010,-650,650,1010,1390];
            const windows=[];
            // CITY03: decorative details are instanced, not physical obstacles.
            const roofMachines=[],facadeRibs=[],setbackTiers=[],antennaMasts=[],streetTrims=[];
            for(let row=0;row<9;row++)for(let col=0;col<columns.length;col++){
                // Open real side streets: no tower blocks across the two
                // inner corners of the three east/west intersections.
                if((row===2||row===5||row===8)&&(col===2||col===3))continue;
                const index=row*columns.length+col;
                const progress=MAP4_PHASES.introEnd+135+row*165+(col%2)*12;
                const side=columns[col]+(row%2?23:-23);
                const width=120+(index*17)%64;
                const depth=108+(index*21)%53;
                const height=280+(row*59+col*69)%480;
                const altitude=-440+height*.5;
                const base=h4PlaceStructure(district,progress,side,altitude,
                    H4_CITY02_BOX,H4_CITY02_MATERIALS[index%H4_CITY02_MATERIALS.length],
                    [width,height,depth]);
                base.name='H4_CITY02_PHYSICAL_BUILDING_'+index;
                const collider={progress,side,altitude,
                    halfSide:width*.5,halfUp:height*.5,halfDepth:depth*.5};
                base.userData.h4Collider=collider;
                base.userData.h4CityPhysical=true;
                h4CityArenaColliders.push(collider);
                h4CityArenaBuildings.push(base);
                const crown=h4PlaceStructure(district,progress,side,
                    -440+height+13,H4_CITY02_BOX,H4_CITY02_ROOF,
                    [width*.78,23,depth*.83]);
                crown.name='H4_CITY02_TOWER_CROWN_'+index;
                crown.userData.visualOnly=true;
                // Vertical facade ribs and variable rooftop silhouettes.
                const faceSide=side>0?side-width*.5-3:side+width*.5+3;
                for(const offset of [-.29,.29]){
                    facadeRibs.push({progress:progress+depth*offset,
                        side:faceSide,y:-440+height*.46,
                        sx:5,sy:height*.76,sz:5});
                }
                // Three distinct silhouettes: stepped tower, antenna tower,
                // and streamlined slab. Decorative crowns do not affect hitboxes.
                if(index%3===0){
                    setbackTiers.push({progress,side,y:-440+height+42,
                        sx:width*.59,sy:45,sz:depth*.62});
                    setbackTiers.push({progress,side,y:-440+height+75,
                        sx:width*.34,sy:24,sz:depth*.4});
                }else if(index%3===1){
                    antennaMasts.push({progress,side,y:-440+height+69,
                        sx:5,sy:99,sz:5});
                    antennaMasts.push({progress,side,y:-440+height+120,
                        sx:24,sy:4,sz:24});
                }
                // Slim contrasting horizontal strips improve depth cues as
                // the ship travels through street-level buildings.
                for(const fraction of [.19,.57,.84]){
                    streetTrims.push({progress,side:faceSide,
                        y:-440+height*fraction,sx:4,sy:5,sz:depth*.8});
                }
                roofMachines.push({progress:progress+depth*.19,
                    side:side+width*.12,y:-440+height+24,
                    sx:width*.21,sy:20+(index%4)*7,sz:depth*.28});
                if(index%7===0){
                    const light=h4PlaceStructure(district,progress,side,
                        -440+height+32,H4_CITY02_BOX,H4_CITY02_STREETLIGHT,
                        [22,5,22]);
                    light.userData.visualOnly=true;
                }
                // Emissive windows, all buildings batched into one draw call.
                // Lighted inner facades make the navigable city street legible.
                const face=side>0?side-width*.5-1.8:side+width*.5+1.8;
                for(let y=0;y<3;y++)for(let z=-1;z<=1;z++){
                    const floor=-440+height*(.25+.22*y);
                    windows.push({progress:progress+z*depth*.26,
                        face,y:floor,seed:index+y*17+z});
                }
            }
            function h4City02DetailBatch(name,material,items){
                const mesh=new THREE.InstancedMesh(H4_CITY02_BOX,material,items.length);
                const dummy=new THREE.Object3D();
                items.forEach((item,i)=>{
                    const frame=getRaceFrameAtDistance(item.progress);
                    dummy.position.copy(h4WorldPosition(item.progress,item.side,item.y));
                    dummy.quaternion.setFromUnitVectors(H4_UP,frame.up);
                    dummy.scale.set(item.sx,item.sy,item.sz);
                    dummy.updateMatrix();
                    mesh.setMatrixAt(i,dummy.matrix);
                });
                mesh.instanceMatrix.needsUpdate=true;
                mesh.frustumCulled=false;
                mesh.name=name;
                mesh.userData.visualOnly=true;
                district.add(mesh);
            }
            h4City02DetailBatch('H4_CITY03_BATCHED_ROOFTOP_MACHINERY',
                H4_CITY02_ROOF,roofMachines);
            h4City02DetailBatch('H4_CITY03_BATCHED_FACADE_RIBS',
                H4_CITY02_ROOF,facadeRibs);
            h4City02DetailBatch('H4_CITY05_ROADSIDE_PYLONS',
                H4_CITY02_ROOF,streetPylons);
            h4City02DetailBatch('H4_CITY05_LIT_PYLON_HEADS',
                H4_CITY02_STREETLIGHT,streetLanterns);
            h4City02DetailBatch('H4_CITY05_AVENUE_EDGE_GUIDES',
                H4_CITY02_STREETLIGHT,curbGuides);
            h4City02DetailBatch('H4_CITY04_STEPPED_TOWER_TOPS',
                H4_CITY02_MATERIALS[1],setbackTiers);
            h4City02DetailBatch('H4_CITY04_ANTENNA_TOWER_MASTS',
                H4_CITY02_ROOF,antennaMasts);
            h4City02DetailBatch('H4_CITY04_HORIZONTAL_FACADE_TRIMS',
                H4_CITY02_MATERIALS[3],streetTrims);
            const batch=new THREE.InstancedMesh(H4_CITY02_BOX,
                H4_CITY02_WINDOW,windows.length);
            const dummy=new THREE.Object3D();
            windows.forEach((w,i)=>{
                const frame=getRaceFrameAtDistance(w.progress);
                dummy.position.copy(h4WorldPosition(w.progress,w.face,w.y));
                dummy.quaternion.setFromUnitVectors(H4_UP,frame.up);
                dummy.scale.set(3.5,15+(w.seed%3)*5,19);
                dummy.updateMatrix();
                batch.setMatrixAt(i,dummy.matrix);
            });
            batch.instanceMatrix.needsUpdate=true;
            batch.frustumCulled=false;
            batch.name='H4_CITY02_INSTANCED_STREET_WINDOWS';
            batch.userData.visualOnly=true;
            district.add(batch);
        }
        function h4CitySegmentBlocked(from,to){
            if(!map4CityArenaActive()||!h4CityArenaColliders.length)return false;
            // Local route/right/up projection is a consistent approximation for
            // the short 1.5 km urban section; projectile collision remains swept.
            const frame=getRaceFrameAtDistance(MAP4_CITY_ARENA.centerProgress);
            const project=w=>{
                const delta=w.clone().sub(frame.center);
                return {routeProgress:MAP4_CITY_ARENA.centerProgress+delta.dot(frame.tangent),
                    laneX:delta.dot(frame.right),laneY:delta.dot(frame.up)};
            };
            const a=project(from),b=project(to);
            return h4CityArenaColliders.some(c=>h4SegmentBoxHit(a,b,c,0));
        }
        function h4BuildArenaWarfront(zone){
            if(h4ArenaWarfrontGroups.length)return;
            // Each pocket has its own readable silhouettes, ground-level cover
            // and colored navigation. W04 set pieces are visual, not hitboxes.
            for(let index=0;index<H4_ARENA_POCKETS.length;index++){
                const pocket=H4_ARENA_POCKETS[index];
                const group=new THREE.Group();
                group.name='W04_'+pocket.id+'_WARFRONT';
                group.userData.pocketId=pocket.id;
                zone.add(group);
                const add=(d,side,altitude,geometry,material,scale)=>{
                    const obj=h4PlaceStructure(group,MAP4_PHASES.introEnd+d,
                        pocket.side+side,altitude,geometry,material,scale);
                    obj.userData.w04VisualOnly=true;
                    h4ArenaWarfrontStats.geometryCount++;
                    h4ArenaWarfrontStats.byPocket[index]++;
                    return obj;
                };
                const signal=index===0?H4_DETAIL_MAT.cyan:
                    index===1?H4_DETAIL_MAT.warning:H4_DETAIL_MAT.hazard;
                // A three-dimensional guidance silhouette above each pocket.
                const ring=add(280,0,pocket.altitude+50,H4_DETAIL_GEO.ring,
                    signal,[118,118,118]);
                ring.rotateX(Math.PI*0.5);
                const beacon=add(340,0,pocket.altitude+80,H4_DETAIL_GEO.hull,
                    signal,[27,27,27]);
                beacon.userData.w04Signal=true;
                if(index===0){
                    // Open central airspace remains unobstructed.
                    for(let k=0;k<6;k++){
                        const side=(k%2?-1:1)*(540+(k%3)*145);
                        const h=70+(k*29)%95;
                        add(260+k*155,side,-440+h/2,H4_MESHES.structure,
                            k%2?H4_MATERIALS.sand:H4_DETAIL_MAT.oxidized,
                            [115,h,115]);
                        if(k%2===0)
                            add(260+k*155,side,-355+h,H4_DETAIL_GEO.mast,
                                signal,[17,55,17]);
                    }
                }else if(index===1){
                    // Wreck zone: broken carrier fuselage, fractured wings and
                    // engine pods; flies above cover toward normal fighters.
                    add(720,0,-240,H4_MESHES.structure,H4_DETAIL_MAT.armor,
                        [420,155,245]);
                    for(let k=0;k<8;k++){
                        const side=(k%2?-1:1)*(150+(k%4)*95);
                        const length=115+(k*21)%120;
                        add(280+k*105,side,-405+length*0.35,
                            k%3?H4_DETAIL_GEO.wedge:H4_DETAIL_GEO.hull,
                            k%2?H4_DETAIL_MAT.oxidized:H4_MATERIALS.wreck,
                            [78+(k%3)*30,length,68+(k%2)*45]);
                    }
                    for(const side of [-1,1]){
                        add(680,side*340,-290,H4_MESHES.tower,
                            H4_DETAIL_MAT.armor,[115,215,115]);
                        add(680,side*340,-145,H4_DETAIL_GEO.ring,
                            signal,[57,57,57]);
                    }
                }else{
                    // Defense line: armored positions and two elite signal towers.
                    add(750,0,-390,H4_MESHES.structure,H4_MATERIALS.wall,
                        [620,100,135]);
                    for(const side of [-1,1]){
                        add(470,side*300,-250,H4_MESHES.structure,
                            H4_DETAIL_MAT.armor,[155,380,175]);
                        add(470,side*300,10,H4_MESHES.tower,
                            H4_MATERIALS.steel,[64,180,64]);
                        add(470,side*300,130,H4_DETAIL_GEO.sphere,
                            signal,[52,52,52]);
                    }
                    for(let k=0;k<5;k++){
                        const side=(k-2)*172;
                        add(890,side,-310,H4_MESHES.structure,
                            H4_MATERIALS.wall,[145,225,120]);
                    }
                }
                // Replace repetitive W04 boxes with bespoke visible art,
                // keeping old meshes as hidden, deterministic fallback data.
                const oldChildren=group.children.slice();
                oldChildren.forEach(obj=>{obj.visible=false;});
                h4Gfx04Stats.hiddenOldPockets+=oldChildren.length;
                h4BuildGfx04Pocket(group,pocket,index);
                h4ArenaWarfrontGroups.push(group);
                h4ArenaWarfrontStats.groups++;
            }
            h4Gfx11bBuildArenaSkyline(zone);
        }

        // GFX-04D: four authored wreck/fortification smoke columns as ONE
        // shared Points draw call and one bounded, pooled hunter-hit spark mesh.
        // No smoke/spark sprites, textures or buffers allocated per render frame.
        const H4_GFX04D_PLUMES=Object.freeze([
            {progress:13140,side:-1580,alt:-195,seed:1},
            {progress:13350,side:-980,alt:-240,seed:2},
            {progress:13070,side:1700,alt:-140,seed:3},
            {progress:13290,side:790,alt:-310,seed:4}
        ]);
        // GFX04E visual-only diagnostic budget, reused across restarts.
        const h4Gfx04EStats={shaderSmokeFields:0,smokeUniforms:0,
            scorchDecals:0,warmLights:0,coreGlows:0,lightUpdates:0,
            smokeShadeUpdates:0,activeLights:0,decorativeOnly:true};
        const h4Gfx04EState={lights:[],glows:[]};
        const H4_GFX04D_SPARK_CAP=96;
        const h4Gfx04DStats={plumes:0,smokePoints:0,smokeFields:0,
            sparkCapacity:H4_GFX04D_SPARK_CAP,sparkDrawCalls:0,
            sparkEvents:0,sparksEmitted:0,sparksActive:0,
            resets:0,updates:0,smokeUpdates:0,decorativeOnly:true};
        const h4Gfx04DState={smoke:null,spark:null,anchors:[],
            sparkVel:new Float32Array(H4_GFX04D_SPARK_CAP*3),
            sparkLife:new Float32Array(H4_GFX04D_SPARK_CAP),
            sparkCursor:0};
