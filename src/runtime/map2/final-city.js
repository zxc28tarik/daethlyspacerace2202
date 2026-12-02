        function buildFinalCity({facilities,equipmentShell,districtSolid,map2VisualMats,addVisualBlock}){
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
                group.add(badge);map2CourseSectionAt(d).add(group);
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
                        root.add(mesh);map2CourseSectionAt(d).add(root);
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
                map2CourseSectionAt(at).add(roofGroup);
            }
            map2Gates.splice(map2Gates.indexOf(gateAtEntry),Infinity,...gates);
            for(const g of gates)if(g.openings.length>1)map2RegisterDistrictFork(g,'FINAL');
            map2BuildFinishPortal(floor,equipmentShell);
        }



