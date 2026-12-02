            function buildPassageFacades(){
                const batches=new Map();
                const scale=map2RouteCurve.getLength()/MAP2_DISTANCE;
                const box=new THREE.BoxGeometry(1,1,1).toNonIndexed();
                const plate=map2ArmorPlate();
                const shield=map2HullGeometry([
                    [-.5,.0,0,.76,1],[-.37,0,.02,.94,.98],[.19,0,.075,1,.92],
                    [.50,.11,-.06,.63,.72]
                ]);
                const collar=new THREE.CylinderGeometry(.5,.48,1,8).rotateX(Math.PI/2).toNonIndexed();
                const openingsAt=new Map(map2Gates.map(gate=>[gate.distance,gate.openings]));
                const entranceHulls=new Map();
                const tint=new THREE.Color();
                const point=new THREE.Vector3(), normal=new THREE.Vector3();
                const angles=new THREE.Euler(0,0,0,'YXZ'),orientation=new THREE.Quaternion();

                const industrialKinds={
                    TRANSFER_HALL:'transfer',TRANSFER_WING:'transfer',SERVICE_GALLERY:'transfer',
                    QUARRY_CUT:'quarry',FREIGHT_STACK:'cargo',COOLING_BASIN:'cooling',
                    PRESS_ABUTMENT:'forge',LOCK_CHAMBER:'locks',SWITCH_HOUSE:'power'
                };
                // Face equipment in normalized bay space. Width follows the wall span;
                // height follows its bulkhead, with a cap for slender center piers.
                // Each row gives shape, offset, size, depth, material, rotation and light.
                const facilityPanels={
                    quarry:[
                        [shield,-.24,.08,.13,.60,40,'steel',-.09],
                        [shield,.24,.08,.13,.60,40,'steel',.09],
                        [plate,0,.16,.37,.094,24,'armor',-.09],
                        [box,0,.16,.31,.012,12,'accent',-.09,.58]
                    ],
                    cargo:[
                        [plate,0,-.16,.62,.12,34,'steel'],
                        [plate,0,.15,.62,.12,34,'steel'],
                        [box,0,-.12,.56,.013,14,'accent',0,.64],
                        [box,0,.19,.56,.013,14,'accent',0,.64],
                        [box,0,.026,.045,.19,28,'armor']
                    ],
                    cooling:[
                        [box,-.29,.03,.035,.33,24,'accent',0,.53],
                        [box,.29,.03,.035,.33,24,'accent',0,.53],
                        ...[-.096,-.045,.006,.057,.108].map(y=>[plate,0,y,.50,.028,26,'steel',-.045])
                    ],
                    forge:[
                        [shield,0,.125,.61,.19,38,'armor'],
                        [plate,0,-.078,.46,.105,26,'steel'],
                        [box,0,-.08,.43,.017,15,'accent',0,.67],
                        [box,-.27,.015,.035,.21,24,'accent',-.10,.47],
                        [box,.27,.015,.035,.21,24,'accent',.10,.47]
                    ],
                    locks:[
                        [collar,0,.071,.47,.22,32,'steel'],
                        [collar,0,.071,.35,.165,20,'core'],
                        [box,-.285,.035,.023,.26,28,'accent',0,.55],
                        [box,.285,.035,.023,.26,28,'accent',0,.55],
                        [box,0,.066,.19,.019,27,'accent',0,.47]
                    ],
                    power:[
                        [plate,0,.035,.29,.43,34,'armor',.09],
                        [box,0,.035,.038,.34,28,'accent',.09,.66],
                        ...[-.14,.02,.17].map(y=>[plate,0,y,.55,.042,30,'steel',-.07])
                    ],
                    viaduct:[
                        [shield,-.254,.075,.12,.61,39,'steel',-.095],
                        [shield,.254,.075,.12,.61,39,'steel',.095],
                        [plate,0,.17,.48,.105,29,'armor'],
                        [box,0,.159,.39,.013,11,'accent',0,.58],
                        [box,0,.065,.039,.19,17,'accent',0,.46]
                    ],
                    archive:[
                        ...[-.168,.018,.195].flatMap(y=>[
                            [shield,0,y,.58,.068,42,'steel'],
                            [box,0,y+.007,.48,.011,12,'accent',0,.62]
                        ])
                    ],
                    terrace:[
                        [shield,0,.17,.65,.11,36,'steel'],
                        [plate,0,.064,.57,.135,34,'armor'],
                        [box,0,.02,.46,.011,20,'accent',0,.51],
                        [shield,0,-.113,.56,.11,38,'armor'],
                        [box,0,-.095,.46,.011,18,'accent',0,.51]
                    ],
                    stadium:[
                        [shield,0,.164,.68,.095,42,'steel',-.08],
                        [shield,0,.012,.58,.079,36,'armor',-.06],
                        [shield,0,-.133,.48,.072,29,'steel',-.04],
                        [box,0,.152,.58,.012,13,'accent',-.08,.60],
                        [box,0,-.141,.40,.010,12,'accent',-.04,.51]
                    ]
                };
                const alternateSignal={
                    transfer:0x87e5df,quarry:0x93d9e1,cargo:0xa6def6,forge:0xa6d7eb,
                    locks:0xffcf92,viaduct:0x8cd6dd,archive:0x9dcdf1,observatory:0xe6be85
                };
                for(const solid of map2Obstacles){
                    const {mesh,routeProgress,halfX,halfY,halfDepth}=solid;
                    const name=mesh.name;
                    if(!solid.map2BuildingDerived||!name?.startsWith('MAP2_')||halfX<44||halfY<120)continue;
                    const label=name.slice(5);
                    const kind=mesh.userData.map2FacilityKind||industrialKinds[label]||
                        (label.endsWith('_FACADE')?label.slice(0,-7):null);
                    const facility=facilities[kind];
                    if(!facility)continue;
                    const section=sectionAt(routeProgress);
                    if(!batches.has(section))batches.set(section,{positions:[],normals:[],uvs:[],colors:[],powers:[]});
                    const batch=batches.get(section);
                    const width=2*halfX,height=2*halfY,face=halfDepth*scale;
                    const {armor,core,steel,accent}=facility;
                    if(!entranceHulls.has(kind)){
                        entranceHulls.set(kind,map2HullGeometry(facility.profile.map(([alt,x,w,z,d])=>[
                            alt-.5,(x-.5)*.62,z*.23,w,.60+d*.38
                        ])));
                    }
                    const entranceHull=entranceHulls.get(kind);
                    function part(geometry,x,y,z,w,h,depth,color,{roll=0,yaw=0,pitch=0,glow=0}={}){
                        tint.setHex(color);
                        const attrs=geometry.attributes;
                        orientation.setFromEuler(angles.set(pitch,yaw,roll));
                        for(let i=0;i<attrs.position.count;i++){
                            point.set(attrs.position.getX(i)*w,attrs.position.getY(i)*h,attrs.position.getZ(i)*depth)
                                .applyQuaternion(orientation);
                            point.x+=x;point.y+=y;point.z+=z;
                            point.applyQuaternion(mesh.quaternion).add(mesh.position);
                            normal.set(attrs.normal.getX(i)/w,attrs.normal.getY(i)/h,attrs.normal.getZ(i)/depth)
                                .normalize().applyQuaternion(orientation).applyQuaternion(mesh.quaternion);
                            batch.positions.push(point.x,point.y,point.z);
                            batch.normals.push(normal.x,normal.y,normal.z);
                            batch.uvs.push(attrs.uv.getX(i),attrs.uv.getY(i));
                            batch.colors.push(tint.r,tint.g,tint.b);
                            batch.powers.push(glow);
                        }
                    }
                    // Batch the facing and its full-size physical support together.
                    // The unchanged static obstacle still supplies the swept hit volume.
                    const wall=mesh.children[0];
                    const panelLayout=facilityPanels[kind];
                    const baseColor=new THREE.Color(armor).lerp(new THREE.Color(steel),panelLayout ? .28 : .40).getHex();
                    part(box,0,0,0,width,height,wall.scale.z,baseColor);
                    wall.visible=false;
                    if(label==='YARD_FLANK'||label==='CITY_CORNER_WING'){
                        part(entranceHull,0,height*.062,face+4,width*.82,height*.68,46,armor);
                        part(plate,0,height*.053,face+29,width*.64,height*.42,20,core);
                        part(box,0,height*.097,face+42,width*.54,6,6,accent,{glow:.54});
                        continue;
                    }

                    // Expand the main building outward from its roof. The entire new volume
                    // lies outside the flight ellipse, including at the lowest profile deck.
                    // The original jamb is still the visible support beside each aperture.
                    const outer=Math.abs(solid.laneX)+halfX;
                    if(outer>=849&&width>=235){
                        const roof=solid.laneY+halfY;
                        const rootY=roof-12,guardRadius=BOUNDARY_RULES.maxRadius+25;
                        const safeY=Math.min(guardRadius,Math.max(0,rootY-15));
                        const safeX=2.08*Math.sqrt(guardRadius**2-safeY**2)+14;
                        const side=Math.sign(solid.laneX);
                        const inner=Math.max(Math.abs(solid.laneX)-halfX+14,safeX);
                        const span=Math.min(550,Math.max(300,outer-inner+245));
                        const rise=facility.rise+(Math.round(routeProgress/140)%3)*21;
                        const length=2*face+112;
                        const levels=facility.profile.map(([alt,x,w,z,d])=>[
                            alt-.5,side*(x-.5),z,w,d
                        ]);
                        const roofHull=map2HullGeometry(levels);
                        const x=side*(inner+span*.5)-solid.laneX;
                        const y=halfY-12+rise*.5;
                        part(roofHull,x,y,0,span,rise,length,armor);
                        roofHull.dispose();

                        // The outrigger joins the underside of the loft to the original wall.
                        // Any overhang beyond the physical wall starts outboard of lane 850.
                        const footing=facility.profile[0];
                        const center=inner+span*footing[1];
                        const supportStart=Math.min(outer-32,center-56);
                        const supportWidth=center-supportStart+span*footing[2]*.24;
                        part(box,side*(supportStart+supportWidth*.5)-solid.laneX,halfY-23,
                            length*footing[3],supportWidth,46,Math.min(face*1.30,length*.52),core);

                        const top=facility.profile.at(-1);
                        const crownX=x+side*(top[1]-.5)*span,crownY=y+rise*.5;
                        const belt=kind==='observatory'?.54:.65;
                        const deck=facility.profile.findIndex(([alt])=>alt>=belt);
                        const low=facility.profile[deck-1],high=facility.profile[deck];
                        const mix=(belt-low[0])/(high[0]-low[0]);
                        const atBelt=i=>THREE.MathUtils.lerp(low[i],high[i],mix);
                        const fasciaX=x+side*(atBelt(1)-.5)*span,fasciaY=y+(belt-.5)*rise;
                        const fasciaZ=(atBelt(3)+atBelt(4)*.5)*length;
                        if(kind==='observatory'){
                            const lens=Math.min(span*atBelt(2)*.48,rise*.69);
                            const swivel=-side*.23;
                            part(collar,fasciaX,fasciaY,fasciaZ-12,lens*1.04,lens*1.04,86,steel,{yaw:swivel});
                            part(collar,fasciaX,fasciaY,fasciaZ+31,lens*.77,lens*.77,31,core,{yaw:swivel});
                            part(collar,fasciaX,fasciaY,fasciaZ+47,lens*.42,lens*.42,12,accent,{yaw:swivel,glow:.62});
                            for(const end of [-1,1]){
                                part(box,fasciaX+end*lens*.38,fasciaY,fasciaZ-5,
                                    15,lens*.87,54,armor,{roll:end*.13});
                            }
                        }else if(kind==='power'){
                            const fin=rise*.46;
                            part(shield,crownX+side*span*.135,crownY-fin*.22,-length*.10,
                                span*.185,fin,length*.37,steel,{roll:-side*.16});
                            part(box,crownX,crownY-fin*.30,fasciaZ*.46,7,fin*.62,13,accent,{glow:.65});
                        }else if(kind==='forge'||kind==='cooling'){
                            const topWidth=span*top[2],ventZ=length*top[3];
                            const bore=topWidth*.24;
                            for(const offset of [-.18,.18]){
                                const ventX=crownX+offset*topWidth,ventY=crownY+41;
                                part(collar,ventX,ventY,ventZ,bore,bore,91,core,{pitch:Math.PI/2});
                                part(collar,ventX,ventY+40,ventZ,bore*1.12,bore*1.12,15,steel,{pitch:Math.PI/2});
                            }
                        }else{
                            // Tie the cap to its entrance with a deep, forward-facing fascia.
                            const trim=span*atBelt(2)*.51;
                            part(box,fasciaX,fasciaY,fasciaZ,trim,14,16,core);
                            part(box,fasciaX,fasciaY,fasciaZ+9,trim*.88,4,6,accent,{glow:.64});
                        }
                    }

                    // The entrance composition follows the equipment behind it. Keep the
                    // narrow seams at the jambs clear so the route reads at racing speed.
                    const bays=width>=480?2:1;
                    for(let i=0;i<bays;i++){
                        const span=width/bays,x=width*((i+.5)/bays-.5);
                        const mirror=i%2?-1:1;
                        const frameWidth=span*.83,frameHeight=height*.64;
                        part(entranceHull,x,height*.052,face+17,span*.94,height*.87,96,steel);
                        part(plate,x,height*.018,face+58,frameWidth*.65,frameHeight*.79,23,core);
                        if(panelLayout){
                            for(const [geometry,dx,dy,w,h,depth,key,roll=0,glow=0] of panelLayout){
                                const z=face+76+(key==='accent'?14:key==='core'?11:0);
                                part(geometry,x+dx*span,dy*height,z,w*span,Math.min(h*height,268),depth,
                                    facility[key],{roll:roll*mirror,glow});
                            }
                        }else if(facility.face==='transfer'){
                            const lean=mirror*.13;
                            part(plate,x,height*.09,face+68,span*.54,Math.min(height*.42,210),34,core,{roll:lean});
                            for(const level of [-.15,.14]){
                                part(box,x,height*level,face+83,span*.46,10,9,steel,{roll:lean});
                                part(box,x,height*level,face+89,span*.37,5,6,accent,{roll:lean,glow:.68});
                            }
                            part(box,x,height*.002,face+91,span*.34,8,9,0x85ddd9,{roll:lean,glow:.57});
                        }else if(facility.face==='vents'){
                            const length=span*.55;
                            for(const level of [-.11,-.055,0,.055,.11])
                                part(box,x,height*(.07+level),face+70,length,7,18,steel,{roll:mirror*.10});
                            part(box,x-span*.30,height*.074,face+69,5,height*.28,9,accent,{glow:.52});
                        }else if(facility.face==='optics'){
                            const lens=Math.min(175,span*.57,height*.28);
                            part(collar,x,height*.056,face+66,lens,lens,36,steel);
                            part(collar,x,height*.056,face+82,lens*.72,lens*.72,26,core);
                            part(collar,x,height*.056,face+94,lens*.35,lens*.35,9,accent,{glow:.62});
                            for(const end of [-1,1]){
                                part(box,x+end*lens*.34,height*.056,face+83,5,lens*.57,12,accent,
                                    {roll:end*.23,glow:.44});
                            }
                        }else if(facility.face==='buttress'){
                            const rake=Math.min(.12,span*.22/frameHeight);
                            for(const end of [-1,1]){
                                part(shield,x+end*span*.25,height*.071,face+64,span*.15,frameHeight*.82,44,steel,
                                    {roll:end*rake});
                            }
                            part(box,x,height*.203,face+70,span*.37,7,6,accent,{glow:.55});
                        }else{
                            const tilt=kind==='power'?mirror*.14:0;
                            for(const level of [-.09,.04,.17]){
                                part(plate,x,height*level,face+69,span*.59,20,23,steel,{roll:tilt});
                                part(box,x,height*level,face+82,span*.50,4,7,accent,{roll:tilt,glow:.57});
                            }
                        }
                    }
                    // The interior dressing is inset against the solid boundary of each mouth.
                    const openings=openingsAt.get(routeProgress)||[];
                    const primary=kind==='viaduct'&&openings.length===2?0xe8af72:accent;
                    for(const [branch,opening] of openings.entries()){
                        const guide=branch===1?(alternateSignal[kind]??accent):primary;
                        for(const side of [-1,1]){
                            const wall=solid.laneX-side*halfX;
                            if(Math.abs(opening.x+side*opening.hx-wall)>.5)continue;
                            const x=wall-solid.laneX+side*4,y=opening.y-solid.laneY;
                            if((panelLayout||kind==='observatory')&&openings.length>1)
                                part(box,x+side*7,y,face+5,8,Math.min(136,opening.hy*1.58),8,guide,{glow:.62});
                            const pitch=face*.61,yaw=-side*Math.PI/2;
                            const panelHeight=Math.min(114,opening.hy*.96);
                            for(const z of [-pitch,0,pitch]){
                                part(plate,x,y,z,pitch*.79,panelHeight,9,core,{yaw});
                                part(plate,x-side*2,y-panelHeight*.29,z,pitch*.65,14,7,steel,{yaw});
                                part(box,x-side*4,y+panelHeight*.23,z,pitch*.49,4,5,guide,{yaw,glow:.48});
                            }
                        }
                    }
                }
                box.dispose();plate.dispose();shield.dispose();collar.dispose();
                for(const hull of entranceHulls.values())hull.dispose();
                const material=new THREE.MeshStandardMaterial({
                    vertexColors:true,map:architectureSurfaces.metal,roughness:.67,metalness:.25
                });
                material.onBeforeCompile=shader=>{
                    shader.vertexShader=shader.vertexShader
                        .replace('#include <common>','#include <common>\n attribute float facadePower; varying float vFacadePower;')
                        .replace('#include <begin_vertex>','#include <begin_vertex>\n vFacadePower=facadePower;');
                    shader.fragmentShader=shader.fragmentShader
                        .replace('#include <common>','#include <common>\n varying float vFacadePower;')
                        .replace('#include <emissivemap_fragment>',
                            '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * vFacadePower;');
                };
                for(const [section,{positions,normals,uvs,colors,powers}] of batches){
                    const geometry=new THREE.BufferGeometry();
                    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
                    geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
                    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
                    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
                    geometry.setAttribute('facadePower',new THREE.Float32BufferAttribute(powers,1));
                    const facade=new THREE.Mesh(geometry,material);
                    facade.name='MAP2_PASSAGE_FACADE_PANELS';
                    section.add(facade);
                }
            }


            function finishDistricts(from,to){
                // Put each retained pickup on its new flyable centreline.
                for(const item of map2Items){
                    if(item.routeProgress<from||item.routeProgress>=to)continue;
                    const point=map2ThroughRouteTargetAt(item.routeProgress);
                    item.laneX=point.x;item.laneY=point.y;
                    item.mesh.position.copy(makeCourseLocalGroup(item.routeProgress,point.x,point.y).position);
                }
                map2ContactIndex=null;
                Object.assign(window.starbladeMap2Layout,{
                    structures:map2Obstacles.length,gates:map2Gates.length,
                    openings:map2Gates.reduce((sum,g)=>sum+g.openings.length,0)
                });
            }
            queueMicrotask(()=>queueMicrotask(()=>queueMicrotask(()=>{
                map2SealWideUrbanEscapePaths();
                clearDistrict(firstTechnicalStart,96250);
                buildTransferDistrict();
                buildIndustrialWorks();
                clearDistrict(MAP2_SPEEDWAY.to,MAP2_DISTANCE);
                buildFinalCity();
                buildPassageFacades();
                buildOrbitalTerminals();
                finishDistricts(MAP2_SPEEDWAY.to,MAP2_DISTANCE);
                finishDistricts(firstTechnicalStart,96250);
            })));

            window.starbladeMap2Layout={distance:MAP2_DISTANCE,actualArc:map2RouteCurve.getLength(),
                map1Arc:RACE_ROUTE_TOTAL_ARC_LENGTH,segments:MAP2_SEGMENTS,structures:map2Obstacles.length,
                gates:map2Gates.length,items:map2Items.length,gateKinds:gateKinds.slice(),kitCounts:kitCounts.slice(),openings:map2Gates.reduce((n,g)=>n+g.openings.length,0),apertureGuides:apertureGuideCount,
                visualStage:{...map2VisualStageStats},
                closure:map2RouteCurve.getPointAt(0).distanceTo(map2RouteCurve.getPointAt(1))};
        }

