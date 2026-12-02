            function buildFinalCity(){
                const from=MAP2_SPEEDWAY.to, to=MAP2_DISTANCE;
                const floor=window.starbladeMap2WorldCity.floorY;
                const scale=map2RouteCurve.getLength()/MAP2_DISTANCE;
                const gateAtEntry=map2Gates.find(g=>g.distance>=from);
                const gap=(x,y,hx=150,hy=104)=>({x,y,hx,hy});
                // The approach lights on the apron point at these original two mouths.
                const districts=[
                    ['viaduct',[
                        [gateAtEntry.distance,gateAtEntry.depth,...gateAtEntry.openings],
                        [117100,520,gap(200,-82)], [119850,340,gap(-228,-65)],
                        [121450,280,gap(186,30)], [123750,425,gap(86,-105,164,86)]]],
                    ['archive',[
                        [126100,740,gap(-175,56,136,93)], [128450,500,gap(-205,-85)],
                        [130180,325,gap(225,-14,143,112)],
                        [132750,570,gap(-193,68,118,88),gap(166,-88,134,95)],
                        [135420,625,gap(190,72,145,93)], [137050,310,gap(-220,-68)]]],
                    ['terrace',[
                        [139500,440,gap(-146,90,155,90)], [141380,390,gap(212,-108,149,84)],
                        [143150,370,gap(-201,95,148,88)], [145500,620,gap(124,-90,168,92)],
                        [147820,315,gap(224,62,144,94)]]],
                    ['observatory',[
                        [150150,540,gap(-186,-58)], [152420,380,gap(215,61,148,94)],
                        [154950,475,gap(-195,-72,123,94),gap(168,77,137,91)],
                        [157620,360,gap(-218,38)], [159230,310,gap(217,-80)],
                        [161400,540,gap(78,68,168,92)]]],
                    ['stadium',[
                        [163680,410,gap(-221,50,140,102)], [165270,290,gap(204,-62)],
                        [167650,440,gap(113,54,143,94)], [169350,320,gap(-222,-67)],
                        [171000,300,gap(188,46)], [172900,350,gap(-120,-34,163,110)],
                        [174180,225,gap(0,0,215,144)]]]
                ];
                const surface=(base,color,emissive)=>{
                    const mat=base.clone();
                    mat.color.setHex(color);mat.emissive.setHex(emissive);
                    return mat;
                };
                const stone=surface(equipmentShell,0x72838d,0x111b22);
                const ribMetal=surface(equipmentShell,0x435b68,0x0d1d26);
                const archiveShell=surface(equipmentShell,0x617590,0x0e1725);
                const archiveVault=surface(equipmentShell,0x344957,0x111e2b);
                const terraceShell=surface(equipmentShell,0x788c86,0x13231e);
                const terraceGlass=surface(equipmentShell,0x527a71,0x0c2622);
                terraceGlass.roughness=.43;
                const trim=surface(equipmentShell,0x889b9f,0x151d22);
                const garden=surface(equipmentShell,0x668274,0x13271e);
                const glass=surface(equipmentShell,0x59718a,0x132333);
                glass.roughness=.43;
                const seats=surface(equipmentShell,0x536772,0x15232b);
                const lamp=map2VisualMats.signal, gold=map2VisualMats.signalWarm;
                const facades={viaduct:stone,archive:archiveShell,terrace:terraceShell,observatory:glass,stadium:seats};
                const cityKinds=[...MAP2_CIVIC_DISTRICTS.map(([,kind])=>kind),'observatory','stadium'];
                const cityRoofs=Object.fromEntries(cityKinds.map(kind=>[
                    kind,map2HullGeometry(facilities[kind].profile.map(([y,x,w,z,d])=>[y-.5,(x-.5)*.34,z*.3,w,d]))
                ]));
                const stadiumFin=map2HullGeometry([
                    [-.5,0,0,.96,.91],[-.31,-.032,0,.91,.91],[.37,.086,-.04,.64,.76],[.50,.109,-.04,.46,.65]
                ]);
                const skyBridge=map2HullGeometry([
                    [-.5,0,0,.70,.94],[-.19,0,0,.95,.95],[.22,0,.01,.94,.92],[.5,0,.025,.62,.70]
                ]);
                const skyGuide=new THREE.MeshBasicMaterial({color:0x9dc5ef});
                const chequerMaterial=new THREE.MeshBasicMaterial();
                function finishBadge(d,x,y,width){
                    const group=makeCourseLocalGroup(d,x,y);
                    const badge=new THREE.InstancedMesh(H4_MESHES.structure,chequerMaterial,24);
                    const dummy=new THREE.Object3D(),tint=new THREE.Color(),tile=width/12;
                    for(let i=0;i<24;i++){
                        const row=Math.floor(i/12),col=i%12;
                        dummy.position.set((col-5.5)*tile,(row-.5)*11,0);
                        dummy.scale.set(tile*.91,9,7);
                        dummy.updateMatrix();
                        badge.setMatrixAt(i,dummy.matrix);
                        badge.setColorAt(i,tint.setHex((row+col)%2===0?0xe3e9e8:0x293d49));
                    }
                    badge.instanceMatrix.needsUpdate=true;badge.instanceColor.needsUpdate=true;
                    badge.frustumCulled=false;
                    group.add(badge);sectionAt(d).add(group);
                }
                const girder=map2HullGeometry([
                    [-.5,0,0,.82,.89],[-.22,0,0,.97,.96],[.28,0,0,.96,.94],[.5,0,0,.71,.79]
                ]);
                const growPod=map2HullGeometry([
                    [-.5,0,0,.88,.95],[-.23,0,0,.94,.96],[.19,.04,.03,.83,.89],[.5,.09,.04,.48,.67]
                ]);
                const dataCassette=map2HullGeometry([
                    [-.5,0,0,.71,.81],[-.26,0,.02,.94,.96],[.20,.03,.052,.91,.89],[.5,.06,.09,.69,.68]
                ]);
                function archRib(halfX,rise,width){
                    const shape=new THREE.Shape(),steps=14;
                    for(let i=0;i<=steps;i++){
                        const angle=i*Math.PI/steps;
                        const x=(halfX+width)*Math.cos(angle),y=(rise+width*.64)*Math.sin(angle);
                        if(!i)shape.moveTo(x,y);else shape.lineTo(x,y);
                    }
                    for(let i=steps;i>=0;i--){
                        const angle=i*Math.PI/steps;
                        shape.lineTo(halfX*Math.cos(angle),rise*Math.sin(angle));
                    }
                    shape.closePath();
                    return new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}).translate(0,0,-.5);
                }
                const anchors=[{distance:from,x:0,y:0}];
                const gates=[];
                for(const [kind,stations] of districts){
                    for(const [index,[at,depth,...openings]] of stations.entries()){
                        const leading=at-depth/2;
                        const solid=(left,right,low,high,length,material,name)=>
                            districtSolid(at,left,right,low,high,length,material,name);
                        const ornament=(d,x,y,geo,mat,w,h,z,tilt=0)=>{
                            const root=makeCourseLocalGroup(d,x,y);
                            const mesh=new THREE.Mesh(geo,mat);
                            mesh.scale.set(w,h,z);mesh.rotation.z=tilt;
                            root.add(mesh);sectionAt(d).add(root);
                        };
                        const wallMat=facades[kind];
                        // In an open court the stepped seating/planters rise away from the pilot.
                        // In the galleries the jambs instead continue for the length of the room.
                        let left=-850;
                        for(let i=0;i<=openings.length;i++){
                            const right=i===openings.length?850:openings[i].x-openings[i].hx;
                            const width=right-left,center=(left+right)/2;
                            const top=kind==='stadium'?126:kind==='terrace'?176:kind==='viaduct'?260:326;
                            solid(left,right,floor,top,depth,wallMat,kind+'_FACADE');
                            if(kind==='terrace'){
                                for(const y of [10,112]){
                                    ornament(leading-13,center,y,growPod,terraceGlass,width*.82,32,48);
                                    addVisualBlock(leading-20,center,y-10,width*.68,4,8,lamp,'BALCONY_LIP');
                                }
                                solid(center-width*.39,center+width*.39,top,top+55,depth*.83,garden,'PLANTED_TERRACE');
                                for(const dx of [-.24,.24])
                                    ornament(at,center+dx*width,top+78,growPod,terraceGlass,width*.28,63,depth*scale*.56);
                            }else if(kind==='observatory'){
                                ornament(leading-11,center,top-22,skyBridge,glass,width*.81,39,46);
                                addVisualBlock(leading-16,center,top-22,width*.66,6,8,skyGuide,'OBSERVATORY_GLAZING');
                            }else if(kind==='stadium'){
                                for(const dx of [-.28,.28]){
                                    ornament(leading-6,center+dx*width,38,stadiumFin,trim,
                                        Math.min(width*.18,72),165,58,dx*.40);
                                }
                                for(let tier=0;tier<4;tier++){
                                    const inset=width*(tier+1)*.085, y=top+tier*27;
                                    solid(left+inset,right-inset,y,y+27,depth*(1-tier*.1),tier%2?trim:seats,'GRANDSTAND_TIER');
                                }
                            }
                            if(i<openings.length)left=openings[i].x+openings[i].hx;
                        }
                        for(const [branch,g] of openings.entries()){
                            const l=g.x-g.hx,r=g.x+g.hx,base=g.y-g.hy,cap=g.y+g.hy;
                            solid(l,r,floor,base,depth,wallMat,kind+'_FOUNDATION');
                            if(kind==='viaduct'){
                                // Recessed arch crown. The stepped shoulders leave the full rectangular clearance below.
                                const arch=2*g.hx/7;
                                for(let k=0;k<7;k++){
                                    const rise=55*Math.sqrt(1-((k-3)/3)**2);
                                    solid(l+arch*k,l+arch*(k+1),cap+rise,260,depth,stone,'VIADUCT_VAULT');
                                }
                                // Continuous ribs follow the existing opening at both shoulders.
                                const signal=openings.length===2&&branch===0?gold:lamp;
                                ornament(leading-10,g.x,cap+8,archRib(g.hx,61,23),ribMetal,1,1,28);
                                ornament(leading-26,g.x,cap+9,archRib(g.hx+4,65,6),signal,1,1,6);
                                ornament(at,g.x,272,girder,ribMetal,2*g.hx+4,24,depth*scale+12);
                            }else if(kind==='archive'){
                                solid(l,r,cap,cap+100,depth,archiveVault,'ARCHIVE_READING_ROOM');
                                ornament(leading-6,g.x,cap+55,dataCassette,
                                    archiveShell,(r-l)*.96,84,58);
                                const signal=branch===0?gold:lamp;
                                for(const side of [-1,1])
                                    addVisualBlock(at,g.x+side*(g.hx-6),cap-.7,5,3.2,depth*scale*.90,signal,'READING_LIGHT');
                            }else if(kind==='terrace'){
                                // Walk beneath the hanging garden, then rise over the next terrace.
                                if(index%2){
                                    solid(l,r,cap,cap+44,depth*.78,terraceShell,'GARDEN_WALK');
                                    solid(l+8,r-8,cap+44,cap+66,depth*.64,garden,'GARDEN_BED');
                                    ornament(at-depth*.39-4,g.x,cap+23,growPod,terraceGlass,(r-l)*.88,37,37);
                                }
                            }else if(kind==='observatory'){
                                solid(l,r,cap,cap+38,depth*.58,glass,'SKYBRIDGE');
                                const signal=openings.length===2&&branch===1?gold:skyGuide;
                                for(const side of [-1,1]){
                                    const frame=at+side*depth*.29;
                                    ornament(frame,g.x,cap+20,skyBridge,glass,(r-l)*.94,33,23);
                                    addVisualBlock(frame-side*5,g.x,cap+21,(r-l)*.75,5,7,signal,'SKYBRIDGE_WINDOW');
                                }
                            }else if(index===stations.length-1){
                                solid(l,r,cap,cap+30,depth*.56,trim,'FINISH_BALCONY');
                                finishBadge(at-depth*.28-5,g.x,cap+16,(r-l)*.86);
                            }
                        }
                        const main=openings[0];
                        const gate={distance:at,depth,kind,mode:'CENTER_ONLY',flowStage:'TECH',transferHall:true,finalCity:true,
                            laneX:main.x,laneY:main.y,clearX:main.hx,clearY:main.hy,openings};
                        gates.push(gate);
                        for(const distance of [leading-65,at+depth/2+65])
                            anchors.push({distance,x:main.x,y:main.y,moduleId:kind+'_'+at,kind});
                    }
                }
                anchors.push({distance:to,x:0,y:0});
                map2ReplaceDistrictAnchors(from,to,anchors);
                // Extend the outside facade down the approach to each turn.
                // These longitudinal wings leave sightlines across the inside corner open.
                for(let i=1;i<gates.length;i++){
                    const gate=gates[i],previous=gates[i-1];
                    const side=gate.laneX>=previous.laneX?-1:1;
                    const at=previous.distance+(gate.distance-previous.distance)*.53;
                    const x=side*516, span=Math.min(1100,(gate.distance-previous.distance)*.48);
                    const roof=gate.kind==='terrace'?15:gate.kind==='stadium'?58:154;
                    const wing=districtSolid(at,x-82,x+82,floor,roof,span,facades[gate.kind],'CITY_CORNER_WING');
                    wing.parent.userData.map2FacilityKind=gate.kind;
                    const roofGroup=makeCourseLocalGroup(at,x,roof+5);
                    const roofShell=new THREE.Mesh(cityRoofs[gate.kind],facades[gate.kind]);
                    roofShell.scale.set(164,10,span*scale*.95);
                    roofGroup.add(roofShell);
                    sectionAt(at).add(roofGroup);
                }
                map2Gates.splice(map2Gates.indexOf(gateAtEntry),Infinity,...gates);
                for(const g of gates)if(g.openings.length>1)map2RegisterDistrictFork(g,'FINAL');
                map2BuildFinishPortal(floor,equipmentShell);
            }



            function addTerminalHangar(from,hangar,roofHeight,bevelAt,deckHalfWidth,roofMaterial,uvOrigin=from){
                const {name,profile}=hangar;
                const floor=window.starbladeMap2WorldCity.floorY;
                const armor=new THREE.Color(0x626d7c), wall=new THREE.Color(0x464b59);
                const shadow=new THREE.Color(0x373d4b), bevel=new THREE.Color(0x9695a0);
                const {right,tangent}=getRaceFrameAtDistance(uvOrigin);
                const along=(p,axis)=>p[0]*axis.x+p[2]*axis.z;
                const rows=[profile[0]];
                // Follow both the widening apron and the actual curve in world space.
                for(let i=1;i<profile.length;i++){
                    const [a,leftA,rightA]=profile[i-1], [b,leftB,rightB]=profile[i];
                    const steps=Math.ceil((b-a)/130);
                    for(let step=1;step<=steps;step++){
                        const t=step/steps;
                        rows.push([THREE.MathUtils.lerp(a,b,t),
                            THREE.MathUtils.lerp(leftA,leftB,t),THREE.MathUtils.lerp(rightA,rightB,t)]);
                    }
                }
                const rings=rows.map(([d,left,right])=>{
                    const frame=getRaceFrameAtDistance(from+d), width=deckHalfWidth(from+d);
                    const y=roofHeight(d);
                    const vertices=(height,inset)=>{
                        const margin=Math.min(inset,(right-left)*width*.22);
                        return [left*width+margin,right*width-margin].map(x=>
                            [frame.center.x+frame.right.x*x,height,frame.center.z+frame.right.z*x]);
                    };
                    const edgeBevel=bevelAt(d);
                    return [vertices(floor+.5,36),vertices(y-124,28),vertices(y-61,0),
                        vertices(y-15,0),vertices(y,edgeBevel)];
                });
                const positions=[], colors=[], uvs=[];
                const quad=(a,b,c,d,tint,surface)=>{
                    for(const p of [a,b,c,a,c,d]){
                        positions.push(...p);
                        colors.push(tint.r,tint.g,tint.b);
                        if(surface==='top')uvs.push(along(p,right)/470,along(p,tangent)/515);
                        else uvs.push(along(p,surface==='side'?tangent:right)/295,p[1]/225);
                    }
                };
                const top=new THREE.Color(hangar.color), bandColors=[wall,shadow,armor,bevel];
                for(let row=1;row<rings.length;row++){
                    const a=rings[row-1],b=rings[row];
                    quad(a[4][0],a[4][1],b[4][1],b[4][0],top,'top');
                    quad(a[0][1],a[0][0],b[0][0],b[0][1],wall,'top');
                    bandColors.forEach((tint,level)=>{
                        quad(a[level][0],a[level+1][0],b[level+1][0],b[level][0],tint,'side');
                        quad(a[level+1][1],a[level][1],b[level][1],b[level+1][1],tint,'side');
                    });
                }
                bandColors.forEach((tint,level)=>{
                    const first=rings[0],last=rings.at(-1);
                    quad(first[level][0],first[level][1],first[level+1][1],first[level+1][0],tint,'end');
                    quad(last[level][1],last[level][0],last[level+1][0],last[level+1][1],tint,'end');
                });
                const geometry=new THREE.BufferGeometry();
                geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
                geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
                geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
                geometry.computeVertexNormals();
                const roof=new THREE.Mesh(geometry,roofMaterial);
                roof.name=(from<firstTechnicalStart?'MAP2_ARRIVAL_TERMINAL_':'MAP2_ORBITAL_TERMINAL_')+name;
                sectionAt(from+(profile[0][0]+profile.at(-1)[0])*.5).add(roof);

                return rows;
            }

            function buildOrbitalCargoTerminal(from,to,deckHalfWidth,roofMaterial,place){
                const length=to-from;
                const hangars=[
                    {name:'TRANSFER', drop:0, color:0x72798b, profile:[
                        [0,-1,1],[600,-1,1],[770,-1,.92],[900,-.83,.62],
                        [1200,-.39,.42],[1450,-.28,.29],[1580,-.19,.13],[1640,-.11,.08]
                    ], radiators:[[435,-.52],[565,.50],[1080,.10]]},
                    {name:'PORT', drop:56, color:0x7c7d8a, profile:[
                        [1040,-1,-.94],[1190,-1,-.72],[1380,-1,-.56],[1570,-1,-.42],
                        [1790,-1,.08],[2030,-1,.08],[2220,-1,-.21],[2450,-1,-.21],
                        [2670,-1,.19],[2870,-1,.19],[3070,-1,-.12],[3290,-1,-.12],
                        [3490,-1,.04],[3610,-1,.01],[length,-1,0]
                    ], radiators:[[1840,-.61],[2590,-.48],[3150,-.59]]},
                    {name:'STARBOARD', drop:106, color:0x697383, profile:[
                        [1040,.94,1],[1200,.69,1],[1400,.64,1],[1610,.46,1],
                        [1790,.36,1],[2030,.36,1],[2220,.07,1],[2450,.07,1],
                        [2670,.47,1],[2870,.47,1],[3070,.16,1],[3290,.16,1],
                        [3490,.31,1],[3610,.17,1],[length,0,1]
                    ], radiators:[[1670,.76],[2300,.60],[3000,.67]]}
                ];
                const roofHeight=(hangar,d)=>roadSurfaceY-
                    hangar.drop*(1-THREE.MathUtils.smoothstep(d,length-410,length));
                const floor=window.starbladeMap2WorldCity.floorY;
                const bevelAt=d=>14*(1-THREE.MathUtils.smoothstep(d,length-300,length));
                for(const hangar of hangars){
                    const {name}=hangar;
                    const rows=addTerminalHangar(from,hangar,d=>roofHeight(hangar,d),bevelAt,
                        deckHalfWidth,roofMaterial);
                    for(const [d,side] of hangar.radiators){
                        const at=from+d, x=deckHalfWidth(at)*side, y=roofHeight(hangar,d);
                        place('TRIM',at,x,y+2,112,5,192,0x252d3a);
                        for(let rib=-2;rib<=2;rib++)
                            place('TRIM',at,x+rib*17,y+6,5,4,177,0x4a5261);
                        place('MARKERS',at-84,x,y+6,49,3,7,0x75becd);
                    }
                    for(const [d,left,right] of rows.filter((row,i)=>i%3===1)){
                        if(d<155||d>length-150||(right-left)<.19)continue;
                        const at=from+d, width=deckHalfWidth(at);
                        const y=roofHeight(hangar,d), side=name==='STARBOARD'?-1:1;
                        const x=(side<0?left:right)*width-side*27;
                        place('MARKERS',at,x,y+2,10,3,42,0x7ad7de);
                        place('TRIM',at,x+side*28,y-45,22,46,28,0x88909b);
                    }
                }

                // Docking hardware sits on the inner walls, with the open slots
                // still visible on either side of the single low service link.
                for(const [d,left,right] of [[1920,.08,.36],[2340,-.21,.07],[2760,.19,.47],[3170,-.12,.16]]){
                    const at=from+d,width=deckHalfWidth(at);
                    for(const [side,fraction,drop] of [[1,left,56],[-1,right,106]]){
                        const x=fraction*width+side*9, y=roadSurfaceY-drop-111;
                        place('PIT_SHELL',at,x,y,67,85,113,0x717989);
                        place('MARKERS',at,x+side*30,y+6,9,10,78,0xf2aa69);
                    }
                    const x=(left+right)*width*.5;
                    place('TRIM',at,x,floor+42,136,83,150,0x3a424f);
                    place('MARKERS',at,x,floor+85,66,3,6,0xa58a65);
                    place('TRIM',at+110,x+37,floor+26,87,51,58,0x4d5260);
                    place('MARKERS',at+110,x+37,floor+53,31,3,5,0xd2a16c);
                }
                const link=from+2780, width=deckHalfWidth(link);
                place('TRIM',link,.33*width,roadSurfaceY-236,.34*width,33,48,0x69727e);
                place('MARKERS',link,.33*width,roadSurfaceY-217,.25*width,3,5,0xdba56f);
            }

            function buildOrbitalTerminalExpansion(from,to,deckHalfWidth,roofMaterial,place){
                const length=to-from;
                const hangars=[
                    // Loading lanes split into two diverging piers with diagonal open berths.
                    {name:'SORTING_FAN', use:'sorting', drop:0, fall:38, color:0x7b8291, profile:[
                        [0,-1,1],[340,-1,1],[620,-.97,.83],[960,-.88,.37],
                        [1230,-.82,-.04],[1560,-.72,-.21],[1780,-.65,-.34]
                    ]},
                    {name:'SORTING_EXPORT', use:'sorting', drop:91, fall:12, color:0x767e8b, profile:[
                        [860,.81,1],[1080,.58,1],[1440,.37,1],[1740,.26,1],[2040,.04,.95],
                        [2300,-.02,.9],[2510,.08,.9],[2740,.27,.86],[3010,.47,.71]
                    ]},
                    {name:'SORTING_FEEDER', use:'sorting', drop:129, fall:0, color:0x747988, profile:[
                        [1920,-1,-.9],[2220,-1,-.53],[2590,-.96,-.38],[2940,-.96,-.28],
                        [3200,-.92,-.29],[3470,-.85,-.38],[3820,-.72,-.5],[4010,-.62,-.55]
                    ]},
                    // The repair locks have separate crosswise air slots for service cranes.
                    {name:'SERVICE_DRY_DOCK', use:'service', drop:64, fall:66, color:0x7b7581, profile:[
                        [4320,-.69,.66],[4450,-.93,.82],[4740,-.98,.95],[5010,-.98,.95],
                        [5220,-.84,.93],[5440,-.58,.71]
                    ]},
                    {name:'SERVICE_LIFT_TRAY', use:'service', drop:163, fall:-22, color:0x737181, profile:[
                        [5730,-1,.18],[5900,-1,.35],[6170,-.89,.59],[6550,-.72,.63],
                        [6910,-.83,.58],[7230,-.89,.4]
                    ]},
                    {name:'SERVICE_COOLING', use:'service', drop:104, fall:34, color:0x817b87, profile:[
                        [7550,-.2,.98],[7710,-.55,1],[8000,-.87,1],[8440,-.86,.84],
                        [8720,-.73,.91],[9040,-.44,.74]
                    ]},
                    // Long, offset quays frame a widening central launch basin.
                    {name:'DISPATCH_CONTROL_QUAY', use:'dispatch', drop:75, fall:46, color:0x758494, profile:[
                        [9310,-1,-.89],[9580,-1,-.57],[9960,-1,-.34],[10420,-1,-.13],
                        [11060,-1,-.23],[11850,-1,-.43],[12570,-1,-.59],[13180,-1,-.49],
                        [13520,-.87,-.42],[length,-.74,-.44]
                    ]},
                    {name:'DISPATCH_LAUNCH_QUAY', use:'dispatch', drop:136, fall:-38, color:0x687588, profile:[
                        [9810,.76,1],[10110,.47,1],[10480,.35,1],[10840,.41,1],[11580,.55,1],
                        [12240,.75,1],[12740,.68,1],[13210,.49,.99],[13580,.38,.88],[length,.46,.78]
                    ]}
                ];
                const signals={sorting:0x7ed4d7,service:0xe7a77b,dispatch:0xf1c28c};
                const roofEquipment={
                    sorting(at,x,y,w,signal){
                        place('TRIM',at,x,y+3,w,8,174,0x3c4859);
                        for(let row=-1;row<=1;row++){
                            place('TRIM',at+row*45,x,y+8,w*.84,7,26,0x566775);
                            place('MARKERS',at+row*45,x,y+13,w*.64,2,4,signal);
                        }
                    },
                    service(at,x,y,w,signal){
                        place('TRIM',at,x,y+4,w,10,235,0x2d3542);
                        for(let fin=-2;fin<=2;fin++)
                            place('TRIM',at,x+fin*w*.15,y+11,w*.078,14,213,0x515762);
                        place('MARKERS',at-105,x,y+12,w*.78,3,7,signal);
                    },
                    dispatch(at,x,y,w,signal){
                        place('TRIM',at,x,y+4,w,9,154,0x455566);
                        place('PIT_SHELL',at,x,y+13,w*.68,23,134,0x596d7d);
                        for(const side of [-1,1])
                            place('MARKERS',at,x+side*w*.40,y+10,7,3,112,signal);
                    }
                };
                for(const hangar of hangars){
                    const start=hangar.profile[0][0], end=hangar.profile.at(-1)[0];
                    const roofHeight=d=>roadSurfaceY-hangar.drop-
                        hangar.fall*THREE.MathUtils.smoothstep(d,start,end);
                    const bevelAt=d=>18*THREE.MathUtils.smoothstep(d,0,220);
                    const rows=addTerminalHangar(from,hangar,roofHeight,bevelAt,deckHalfWidth,
                        roofMaterial,from+start);
                    const signal=signals[hangar.use];
                    for(const position of [.25,.51,.77]){
                        const [d,left,right]=rows[Math.floor((rows.length-1)*position)];
                        const at=from+d,width=deckHalfWidth(at);
                        const x=(left+right)*width*.5,y=roofHeight(d);
                        roofEquipment[hangar.use](at,x,y,Math.min(240,(right-left)*width*.54),signal);
                    }
                    for(let row=2;row<rows.length-2;row+=3){
                        const [d,left,right]=rows[row];
                        if(right-left<.20)continue;
                        const at=from+d,width=deckHalfWidth(at),y=roofHeight(d);
                        for(const [side,edge] of [[-1,left],[1,right]]){
                            const x=edge*width-side*37;
                            place('MARKERS',at,x,y+2,12,3,67,signal);
                            place('TRIM',at,x+side*37,y-43,24,44,35,0x768494);
                        }
                    }
                }
                // Machinery and service decks sit well below the openings and support the quays.
                const floor=window.starbladeMap2WorldCity.floorY;
                for(const [d,side,w,h,depth] of [
                    [1160,.24,178,96,260],[2150,-.25,240,87,164],[2960,.05,300,78,290],
                    [3650,.33,258,106,208],[4160,-.18,245,83,156],[5580,.20,305,105,139],
                    [7390,-.04,318,121,152],
                    [9190,.26,225,95,132],[10580,.16,220,84,278],[11640,.05,185,105,242],
                    [12780,.13,255,97,205],[13460,-.10,193,89,162]
                ]){
                    const at=from+d,x=deckHalfWidth(at)*side;
                    const bank=side<0?1:-1;
                    place('TRIM',at,x,floor+h*.5,w,h,depth,0x4a5260);
                    place('TRIM',at,x+w*.24,floor+h+5,w*.32,10,depth*.62,0x637582);
                    for(const edge of [-1,1])
                        place('MARKERS',at,x+edge*w*.31,floor+h+2,6,3,depth*.58,0xc6976f);
                    const serviceX=x+bank*w*.68, towerH=h+63;
                    place('TRIM',at+42,serviceX,floor+towerH*.5,w*.42,towerH,depth*.70,0x525e6b);
                    place('TRIM',at-95,serviceX+bank*w*.32,floor+24,w*.44,48,depth*.51,0x3b4757);
                    place('MARKERS',at+42,serviceX,floor+towerH+1,w*.32,3,5,0xdaa879);
                    place('MARKERS',at-95,serviceX+bank*w*.32,floor+49,w*.36,2,6,0x99b2bb);
                }
            }

            function buildOrbitalTerminals(){
                const {from,to}=MAP2_SPEEDWAY;
                const expansionFrom=100000;
                const transferLength=3750;
                const cladding=architectureSurfaces.metal.clone();
                cladding.wrapS=cladding.wrapT=THREE.RepeatWrapping;
                cladding.needsUpdate=true;
                const roofMaterial=new THREE.MeshStandardMaterial({
                    vertexColors:true,map:cladding,roughness:.86,metalness:.26,emissive:0x111a23
                });
                const deckHalfWidth=d=>BOUNDARY_RULES.maxRadius*map2LateralScale(d)+80;
                const firstFastStart=MAP2_SEGMENTS[1].from*MAP2_DISTANCE;
                const arrivalHalfWidth=d=>560+100*THREE.MathUtils.smoothstep(d,firstFastStart-550,firstFastStart+950);

                const metal=new THREE.MeshStandardMaterial({
                    map:architectureSurfaces.metal,metalness:.31,roughness:.67
                });
                const light=new THREE.MeshBasicMaterial();
                const block=H4_MESHES.structure;
                const parts={
                    PIT_SHELL:{material:metal,geometry:map2HullGeometry([
                        [-.50,0,0,.88,.94],[-.25,0,-.02,.96,.97],[.12,.06,-.03,.76,.84],
                        [.35,.02,.044,.91,.84],[.50,.08,.11,.57,.63]
                    ])},
                    TRIM:{material:metal,geometry:block},
                    MARKERS:{material:light,geometry:block}
                };
                const bays=new Map(),tint=new THREE.Color();
                function place(name,d,x,y,w,h,depth,color){
                    const section=sectionAt(d);
                    if(!bays.has(section))bays.set(section,new Map());
                    const layers=bays.get(section);
                    if(!layers.has(name))layers.set(name,[]);
                    const at=makeCourseLocalGroup(d,x,y);
                    at.scale.set(w,h,depth);
                    at.updateMatrix();
                    layers.get(name).push({matrix:at.matrix,color});
                }

                // Reuse the complete terminal layout twice across the longer opening.
                const arrivalMidpoint=firstTechnicalStart*.5;
                for(const start of [0,arrivalMidpoint]){
                    const transferEnd=start+transferLength;
                    buildOrbitalCargoTerminal(start,transferEnd,arrivalHalfWidth,roofMaterial,place);
                    buildOrbitalTerminalExpansion(transferEnd,start+arrivalMidpoint,arrivalHalfWidth,roofMaterial,place);
                }
                buildOrbitalCargoTerminal(from,expansionFrom,deckHalfWidth,roofMaterial,place);
                buildOrbitalTerminalExpansion(expansionFrom,to,deckHalfWidth,roofMaterial,place);
                for(const [section,layers] of bays){
                    for(const [name,entries] of layers){
                        const {geometry,material}=parts[name];
                        const boundedGeometry=map2StaticBatchGeometry(geometry,entries.map(entry=>entry.matrix));
                        const mesh=new THREE.InstancedMesh(boundedGeometry,material,entries.length);
                        entries.forEach(({matrix,color},i)=>{
                            mesh.setMatrixAt(i,matrix);
                            mesh.setColorAt(i,tint.setHex(color));
                        });
                        mesh.instanceMatrix.needsUpdate=true;
                        mesh.instanceColor.needsUpdate=true;
                        mesh.frustumCulled=true;
                        mesh.name='MAP2_SPEEDWAY_'+name;
                        section.add(mesh);
                    }
                }
            }

