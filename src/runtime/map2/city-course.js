        // MAP2-01: new scene root and lists, Map4 model/material kit reused without modifying it.
        const map2CourseGroup=new THREE.Group();
        const map2FinishPortal=new THREE.Group();
        map2FinishPortal.name='MAP2_FINISH_PORTAL';
        map2FinishPortal.visible=false;
        map2CourseGroup.add(map2FinishPortal);
        map2CourseGroup.name='MAP2_KEEP_IT_LOW_COURSE';map2CourseGroup.visible=false;scene.add(map2CourseGroup);
        const map2Obstacles=[],map2Items=[],map2Gates=[],map2Sections=[];
        let map2CourseGpuReady=false;
        let map2CourseWarming=false;
        renderer.domElement.addEventListener('webglcontextrestored',()=>{map2CourseGpuReady=false;});
        const map2VisualStageStats={deckSlabs:0,sideBlocks:0,stacks:0,trusses:0,fastMarkers:0,pipeRuns:0,tanks:0,roofUnits:0,catwalks:0,signals:0,gateDetails:0,chokeWalls:0,turnFrames:0,silhouetteTowers:0,rooflineRails:0,safeApertureLights:0,exactMap4StationClones:0,exactMap4Meshes:0,exactMap4CityDistrictClones:0,exactMap4CityMeshes:0,exactMap4LandmarkClones:0,exactMap4LandmarkMeshes:0,exactMap4CorridorClusters:0,exactMap4CorridorMeshes:0,exactMap4IndustrialVisualParts:0,exactMap4IndustrialVisualMeshes:0,map4BuildingColliders:0,map4BuildingColliderBins:0,map4BuildingCenterBlocks:0,map4BuildingSideBlocks:0,map4BuildingOverheads:0,routeBuildingGroups:0,routeBuildingShells:0,routeBuildingApertures:0,routeBuildingShifted:0,routeBuildingMaxShift:0,routeBuildingFramedApertures:0,chainCompactedGroups:0,chainLongitudinalMoves:0,chainMaxShift:0,chainMaxGapBefore:0,chainMaxGapAfter:0,authoredSequences:0,sequenceReorderedGroups:0,sequenceLaneSwings:0,sequenceVerticalSwings:0,transitionBuildingClones:0,transitionBuildingKnots:0,transitionMaxGapBefore:0,transitionMaxGapAfter:0,architecturalAlignedGroups:0,architecturalYawTurns:0,architecturalMaxYawDeg:0,architecturalFacingPairs:0,canyonLinkedTransitions:0,canyonShiftedTransitions:0,canyonMaxLaneShift:0,canyonPredictedMaxJumpBefore:0,canyonPredictedMaxJumpAfter:0,throughBuildingModules:0,throughBuildingAnchors:0,throughBuildingFramedAnchors:0,throughBuildingDeepModules:0,throughBuildingMaxDepth:0,throughBuildingRouteKnots:0,throughBuildingLegacySafetyRejects:0,throughBuildingRetiredLegacyObstacles:0,longChainBridgeClones:0,longChainBridgeModules:0,longChainBridgeAnchors:0,longChainCoveragePct:0,longChainLongestSpan:0,longChainMaxGapAfter:0,longChainBadLinksAfter:0,legacyRoadTurnsRetired:0,legacyRoadMeshesHidden:0,legacyApertureGuidesHidden:0,legacyRoadObstaclesBefore:0,legacyRoadObstaclesAfter:0,legacyRoadGateObstaclesPreserved:0};
        const MAP2_CITY_PANORAMA_URL = "assets/map2-city-panorama.jpg";
        // MAP2-VIS01/02: optional, purely cosmetic pass. Disabled view exactly
        // retains the pre-pass atlas, model details, and instance color tints.
        const MAP2_VISUAL_POLISH = new URLSearchParams(window.location.search)
            .get('map2VisualPolish') !== 'off';
        window.starbladeMap2VisualPolishEnabled=MAP2_VISUAL_POLISH;
        function buildMap2CityPanorama() {
            const material = new THREE.ShaderMaterial({
                side: THREE.BackSide,
                depthWrite: false,
                uniforms: {panorama: {value: null}},
                vertexShader: [
                    'varying vec2 skyUV;',
                    'void main() {',
                    '    skyUV = uv;',
                    // Keep the panorama aligned to world directions. Camera translation
                    // has no effect on the horizon and it always sits at the far depth.
                    '    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);',
                    '    gl_Position = clip.xyww;',
                    '}'
                ].join('\n'),
                fragmentShader: [
                    'uniform sampler2D panorama;',
                    'varying vec2 skyUV;',
                    'void main() {',
                    '    float u = skyUV.x;',
                    '    float v = clamp(0.49 + (skyUV.y - 0.5) * 1.75, 0.0, 1.0);',
                    '    vec3 sky = texture2D(panorama, vec2(0.04 + 0.92 * u, v)).rgb;',
                    // Blend a short overlap at the wrap. At both sides of the seam
                    // the same pair of texels contributes equally.
                    '    float edge = min(u, 1.0 - u);',
                    '    if (edge < 0.035) {',
                    '        float other = u < 0.5 ? 0.96 + u : u - 0.96;',
                    '        vec3 overlap = texture2D(panorama, vec2(other, v)).rgb;',
                    '        sky = mix(overlap, sky, 0.5 + 0.5 * smoothstep(0.0, 0.035, edge));',
                    '    }',
                    '    gl_FragColor = vec4(sky, 1.0);',
                    '}'
                ].join('\n')
            });
            const dome = new THREE.Mesh(new THREE.SphereGeometry(1,64,32), material);
            dome.name = 'MAP2_CITY_PANORAMA';
            dome.frustumCulled = false;
            dome.visible = false;
            // Draw after opaque buildings so depth testing skips covered pixels.
            dome.renderOrder = 10000;
            map2CourseGroup.add(dome);
            new THREE.TextureLoader().load(MAP2_CITY_PANORAMA_URL, texture => {
                material.uniforms.panorama.value = texture;
                dome.visible = true;
            });
        }


        function map2ArchitectureSurfaces() {
            function texture(draw) {
                const canvas=document.createElement('canvas');
                canvas.width=canvas.height=256;
                draw(canvas.getContext('2d'));
                const result=new THREE.CanvasTexture(canvas);
                result.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
                return result;
            }
            function shape(ctx,points,fill,edge) {
                ctx.beginPath();
                points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
                ctx.closePath();
                ctx.fillStyle=fill;
                ctx.fill();
                if(edge){ctx.strokeStyle=edge;ctx.lineWidth=1.5;ctx.stroke();}
            }
            const metal=texture(ctx=>{
                ctx.fillStyle='#8e8993';
                ctx.fillRect(0,0,256,256);
                const alloy=ctx.createLinearGradient(0,10,236,246);
                alloy.addColorStop(0,'#ebe5e5');
                alloy.addColorStop(.56,'#d0cbd4');
                alloy.addColorStop(1,'#9a94a4');
                shape(ctx,[[0,0],[256,0],[256,54],[219,54],[172,116],[0,116]],alloy,'#9f99a7');
                shape(ctx,[[0,123],[174,123],[222,60],[256,60],[256,177],[107,177],[79,216],[0,216]],
                    '#c4bfca','#a49ba8');
                shape(ctx,[[0,222],[82,222],[111,184],[256,184],[256,256],[0,256]],
                    '#dcd5db','#b6aebc');
                shape(ctx,[[0,116],[172,116],[219,54],[237,54],[175,126],[0,126]],'#756e83');
                shape(ctx,[[88,216],[116,184],[173,184],[138,197],[120,219]],'#918899');
                ctx.fillStyle='#a09aa9';
                for(const [x,y] of [[14,13],[245,18],[34,105],[120,105],[15,198],[235,167],[143,235]])
                    ctx.fillRect(x,y,5,2);
                if(MAP2_VISUAL_POLISH){
                    // Engraved flush seams rather than additional 3D objects.
                    ctx.save();
                    ctx.strokeStyle='rgba(38,43,60,.28)';ctx.lineWidth=1.15;
                    for(const x of [21,81,146,213]){
                        ctx.beginPath();ctx.moveTo(x,3);ctx.lineTo(x-7,56);
                        ctx.lineTo(x-18,110);ctx.stroke();
                    }
                    ctx.strokeStyle='rgba(246,239,241,.25)';
                    for(const [x,y,w] of [[12,140,55],[112,140,85],[20,238,64],[140,238,91]]){
                        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.stroke();
                    }
                    for(let row=0;row<5;row++)for(let col=0;col<4;col++){
                        const x=18+col*63+(row%2)*7,y=18+row*51;
                        ctx.fillStyle='rgba(35,41,57,.38)';ctx.fillRect(x,y,3,3);
                        ctx.fillStyle='rgba(242,235,238,.40)';ctx.fillRect(x+4,y,2,2);
                    }
                    ctx.restore();
                }
            });
            const systems=texture(ctx=>{
                ctx.fillStyle='#1c2031';ctx.fillRect(0,0,256,256);
                const well=ctx.createLinearGradient(54,0,202,238);
                well.addColorStop(0,'#323951');well.addColorStop(.62,'#101927');well.addColorStop(1,'#252b42');
                shape(ctx,[[26,7],[217,7],[249,43],[249,212],[209,249],[28,249],[6,224],[6,34]],well,'#777387');
                shape(ctx,[[44,29],[211,29],[227,48],[227,89],[189,116],[66,116],[29,89],[29,48]],
                    '#222d43','#526578');
                shape(ctx,[[57,44],[201,44],[215,57],[215,73],[179,96],[71,96],[42,75],[42,58]],
                    '#3a586d','#608d9b');
                shape(ctx,[[63,51],[196,51],[208,61],[208,66],[53,66]],'#79d6d2');
                // Radiator teeth on either side of a protected vertical bus.
                for(let i=0;i<5;i++){
                    const y=131+i*14, notch=(i%2)*6;
                    shape(ctx,[[31,y],[102-notch,y],[110-notch,y+7],[31,y+7]],'#495166','#181d32');
                    shape(ctx,[[146+notch,y],[223,y],[223,y+7],[141+notch,y+7]],'#495166','#181d32');
                }
                shape(ctx,[[127,115],[138,127],[138,203],[124,216],[114,205],[114,132]],'#2f574f','#78978c');
                shape(ctx,[[125,126],[131,131],[131,201],[125,204],[120,199],[120,134]],'#59a491');
                shape(ctx,[[28,221],[91,221],[102,232],[47,232]],'#a57259');
                shape(ctx,[[166,226],[224,226],[215,231],[163,231]],'#dca276');
                if(MAP2_VISUAL_POLISH){
                    // No animated lights, extra materials or draw calls.
                    ctx.save();
                    ctx.fillStyle='rgba(9,14,26,.66)';
                    for(const x of [36,62,167,193])for(let i=0;i<5;i++){
                        ctx.fillRect(x,138+i*14,15,3);
                    }
                    ctx.strokeStyle='rgba(119,166,176,.50)';ctx.lineWidth=2;
                    ctx.strokeRect(20,17,215,220);
                    ctx.fillStyle='rgba(110,211,208,.78)';
                    for(const x of [54,76,98,161,183])ctx.fillRect(x,104,9,2);
                    ctx.fillStyle='rgba(231,169,112,.75)';
                    for(const x of [44,179])ctx.fillRect(x,218,18,3);
                    ctx.restore();
                }
            });
            return {metal,systems};
        }

        function map2ArmorPlate() {
            const shape=new THREE.Shape();
            const corners=[[-.36,-.5],[.29,-.5],[.50,-.28],[.50,.27],[.32,.50],[-.26,.50],[-.50,.28],[-.50,-.36]];
            corners.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
            shape.closePath();
            const plate=new THREE.ExtrudeGeometry(shape,{
                depth:.58, bevelEnabled:true, bevelSegments:1, bevelSize:.035, bevelThickness:.21
            }).translate(0,0,-.29);
            const uv=plate.getAttribute('uv');
            for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)+.5,uv.getY(i)+.5);
            return plate;
        }


        // Loft between cut-corner decks. Each station can move or taper independently.
        function map2HullGeometry(levels) {
            const corners=[[-.50,-.30],[-.30,-.50],[.30,-.50],[.50,-.30],
                [.50,.30],[.30,.50],[-.30,.50],[-.50,.30]];
            const rings=levels.map(([y,x,z,width,depth])=>
                corners.map(([u,v])=>[x+u*width,y,z+v*depth]));
            const positions=[],uvs=[];
            const vertex=(p,u,v)=>{positions.push(...p);uvs.push(u,v);};
            const bottomY=levels[0][0],span=levels[levels.length-1][0]-bottomY;
            for(let j=1;j<rings.length;j++){
                const lower=rings[j-1],upper=rings[j];
                const fromV=(levels[j-1][0]-bottomY)/span,toV=(levels[j][0]-bottomY)/span;
                for(let i=0;i<corners.length;i++){
                    const n=(i+1)%corners.length;
                    vertex(lower[i],0,fromV);
                    vertex(upper[i],0,toV);
                    vertex(lower[n],1,fromV);
                    vertex(lower[n],1,fromV);
                    vertex(upper[i],0,toV);
                    vertex(upper[n],1,toV);
                }
            }
            const cap=(ring,top)=>{
                for(let i=1;i<ring.length-1;i++){
                    for(const p of top?[ring[0],ring[i+1],ring[i]]:[ring[0],ring[i],ring[i+1]])
                        vertex(p,p[0]+.5,p[2]+.5);
                }
            };
            cap(rings[0],false);cap(rings[rings.length-1],true);
            const geometry=new THREE.BufferGeometry();
            geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
            geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
            geometry.computeVertexNormals();
            return geometry;
        }



        function map2MetropolisFrontage(surfaces,facilities) {
            // Soften the panel pattern on the street silhouettes so narrow facets stay legible.
            const canvas=document.createElement('canvas');
            const panel=surfaces.metal.image;
            canvas.width=panel.width;
            canvas.height=panel.height;
            const ctx=canvas.getContext('2d');
            ctx.fillStyle='#e1dce2';
            ctx.fillRect(0,0,canvas.width,canvas.height);
            ctx.globalAlpha=MAP2_VISUAL_POLISH?.45:.36;
            ctx.drawImage(panel,0,0);
            if(MAP2_VISUAL_POLISH){
                // Hand-drawn bay joints live inside the existing 256px texture.
                ctx.globalAlpha=1;
                ctx.strokeStyle='rgba(42,48,63,.17)';ctx.lineWidth=2;
                for(const y of [44,118,192]){
                    ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(256,y);ctx.stroke();
                }
                ctx.strokeStyle='rgba(251,248,248,.18)';ctx.lineWidth=1;
                for(const y of [46,120,194]){
                    ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(256,y);ctx.stroke();
                }
            }
            const skin=new THREE.CanvasTexture(canvas);
            skin.anisotropy=surfaces.metal.anisotropy;
            const material=new THREE.MeshStandardMaterial({
                vertexColors:true,roughness:.68,metalness:.17,map:skin
            });
            const foundation=0x242631,frame=0x353b51,glass=0x242d44;
            const arrivalFrame=0x354852,arrivalAlloy=0x849198,arrivalGlass=0x202b3c;
            const arrivalCyan=0x8ee4de,arrivalAmber=0xe6b576;
            const runwaySteel=0x818d92,runwayFrame=0x344a57,runwayGlass=0x233541;
            const runwayBlue=0x89dce3,runwayWhite=0xbedade;
            const civicSteel=0x85939a,civicFrame=0x394b58,archiveCore=0x283647;
            const civicBlue=0x8dd3d7,civicGold=0xe3bb83,civicGreen=0x5d827a;

            // Build several distinct silhouettes from the same modular construction kit.
            // Everything fits the original unit footprint, including the overhanging roofs.
            function model(name, build) {
                const positions=[], normals=[], colors=[], uvs=[];
                function add(source,color) {
                    const geometry=source.index?source.toNonIndexed():source;
                    const {position,normal,uv}=geometry.attributes;
                    const tint=new THREE.Color(color);
                    for(let i=0;i<position.count;i++){
                        positions.push(position.getX(i),position.getY(i)-.5,position.getZ(i));
                        normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
                        colors.push(tint.r,tint.g,tint.b);
                        uvs.push(uv.getX(i),uv.getY(i));
                    }
                    if(geometry!==source)geometry.dispose();
                    source.dispose();
                }
                const block=(x,y,z,w,h,d,color)=>
                    add(new THREE.BoxGeometry(w,h,d).translate(x,y,z),color);
                const deck=(x,y,z,w,h,d,color,top=.94)=>{
                    add(new THREE.CylinderGeometry(top*.5,.5,h,8,1,false,Math.PI/8)
                        .scale(w,1,d).translate(x,y,z),color);
                };
                // A faceted sensor visor wraps each pod instead of separate office windows.
                const visor=(x,y,z,w,h,d,color)=>{
                    deck(x,y,z,w,h,d,glass,.86);
                    deck(x,y+h*.37,z,w*.88,h*.10,d*.93,color,1.02);
                    deck(x,y-h*.31,z,w*.94,h*.13,d*.98,frame,1.02);
                };
                const hatch=(x,y,z,w,h,d,yaw,color)=>{
                    add(map2ArmorPlate().scale(w,h,d).rotateY(yaw).translate(x,y,z),color);
                };
                const hull=(levels,color)=>add(map2HullGeometry(levels),color);
                build(block,deck,visor,add,hatch,hull);
                const geometry=new THREE.BufferGeometry();
                geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
                geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
                geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
                geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
                return {name,geometry,material};
            }
            const works=Object.fromEntries(MAP2_WORKS_DISTRICTS.map(([,kind])=>{
                const {profile,armor,core,steel,accent}=facilities[kind];
                const part=model('WORKS_'+kind.toUpperCase(),(block,deck,visor,add,hatch,hull)=>{
                    hull([[0,0,0,.96,.94],[.15,0,0,.98,.96],[.22,0,0,.81,.88]],foundation);
                    hull(profile.map(([y,x,w,z,d])=>[.19+y*.77,(x-.5)*.82,z*.81,w*.90,d*.96]),armor);
                    // A low service gallery keeps the bracing and signal color at street level.
                    hull([[.20,.165,0,.38,.88],[.29,.193,-.018,.53,.85],
                        [.39,.19,.011,.51,.85],[.46,.13,.04,.42,.73]],core);
                    const glassY=kind==='cargo' ? .36 : .32;
                    block(.447,glassY,0,.018,.021,.57,steel);
                    block(.458,glassY,0,.013,.012,.49,accent);
                    if(MAP2_VISUAL_POLISH){
                        // Merged into the original instanced silhouette mesh.
                        // The modules are decorative, without physics colliders.
                        const bays=kind==='cooling'||kind==='power'?5:
                            kind==='forge'||kind==='cargo'?4:3;
                        for(let i=0;i<bays;i++){
                            const y=.24+i*(.50/Math.max(1,bays-1));
                            const plate=kind==='forge'?0x8c6d63:steel;
                            block(-.463,y,0,.012,.013,.61,plate);
                        }
                        for(const z of [-.32,.32]){
                            block(-.462,.48,z,.014,.47,.014,core);
                        }
                        block(.464,.18,0,.012,.010,.63,accent);
                    }
                });
                return [kind,part];
            }));
            return {
                works,
                arrival:{
                    left:[
                        model('ARRIVAL_SKYBRIDGE',(block,deck,visor,add,hatch,hull)=>{
                            hull([[0,0,0,.95,.94],[.17,0,0,.97,.95],[.24,-.08,0,.79,.83]],foundation);
                            for(const [z,top] of [[-.25,.91],[.25,.98]]){
                                hull([[.18,-.06,z,.35,.29],[.42,-.13,z,.31,.24],
                                    [.64,-.03,z,.26,.21],[top-.10,.19,z*.84,.22,.23],
                                    [top,.34,z*.78,.10,.12]],arrivalAlloy);
                                hatch(.195,top-.19,z,.135,.15,.082,Math.PI/2,arrivalGlass);
                                block(.239,top-.20,z,.035,.078,.026,arrivalCyan);
                            }
                            hull([[.51,-.06,0,.32,.71],[.57,.065,0,.53,.86],
                                [.65,.105,0,.60,.86],[.715,.145,0,.37,.69]],arrivalFrame);
                            visor(.122,.623,0,.67,.072,.93,arrivalCyan);
                            block(.362,.597,0,.032,.019,.53,arrivalAmber);
                        }),
                        model('ARRIVAL_RELAY',(block,deck,visor,add,hatch,hull)=>{
                            hull([[0,0,0,.95,.97],[.20,0,0,.98,.94],[.29,-.04,0,.72,.78]],foundation);
                            for(const z of [-.25,.25]){
                                hull([[.25,-.17,z,.35,.31],[.42,-.02,z,.34,.26],
                                    [.66,.14,z*.80,.27,.19],[.78,.16,z*.78,.12,.13]],arrivalAlloy);
                            }
                            const dish=new THREE.TorusGeometry(.284,.038,5,20,Math.PI*1.67)
                                .rotateZ(-.77).rotateY(-.59).translate(.062,.679,0);
                            add(dish,arrivalFrame);
                            const receiver=new THREE.CylinderGeometry(.05,.084,.20,7)
                                .rotateZ(-.52).translate(.088,.628,0);
                            add(receiver,arrivalCyan);
                            visor(.10,.483,0,.54,.115,.56,arrivalAmber);
                            block(.319,.488,0,.035,.025,.38,arrivalCyan);
                        })
                    ],
                    right:[
                        model('ARRIVAL_DOCK',(block,deck,visor,add,hatch,hull)=>{
                            hull([[0,0,0,.99,.97],[.23,0,0,.96,.94],[.30,.04,0,.84,.86]],foundation);
                            for(const z of [-.32,.32]){
                                hull([[.28,.16,z,.53,.22],[.45,.20,z,.43,.22],
                                    [.70,.205,z*.86,.27,.25]],arrivalFrame);
                                block(-.065,.411,z,.024,.16,.035,arrivalAmber);
                            }
                            hull([[.57,.075,0,.59,.78],[.657,-.021,0,.95,.91],
                                [.78,-.05,.021,.86,.90],[.86,.15,.055,.45,.70],
                                [.914,.24,.09,.23,.49]],arrivalAlloy);
                            visor(-.025,.756,0,.88,.056,.89,arrivalCyan);
                            hatch(.014,.437,0,.37,.22,.08,-Math.PI/2,arrivalGlass);
                            block(-.04,.49,0,.026,.017,.24,arrivalAmber);
                        }),
                        model('ARRIVAL_SERVICE',(block,deck,visor,add,hatch,hull)=>{
                            hull([[0,0,0,.97,.96],[.22,0,0,.96,.91],[.29,.03,0,.83,.86]],foundation);
                            hull([[.25,.16,0,.62,.82],[.50,.17,-.02,.61,.76],
                                [.66,.19,-.04,.49,.68],[.82,.16,-.06,.31,.46]],arrivalFrame);
                            for(const [z,y] of [[-.28,.55],[.25,.68]]){
                                hull([[y-.20,-.14,z,.41,.31],[y-.10,-.11,z,.63,.35],
                                    [y,-.09,z,.70,.36],[y+.13,.08,z,.57,.29]],arrivalAlloy);
                                hatch(-.40,y-.045,z,.27,.116,.065,-Math.PI/2,arrivalGlass);
                                for(const dz of [-.080,0,.080]){
                                    block(-.445,y-.04,z+dz,.028,.077,.025,arrivalCyan);
                                }
                                block(-.447,y-.107,z,.022,.012,.19,arrivalAmber);
                            }
                        })
                    ]
                },

                speedway:{
                    left:[
                        model('SPEEDWAY_SENSOR_GALLERY',(block,deck,visor,add,hatch,hull)=>{
                            hull([[0,0,0,.98,.96],[.23,0,0,.96,.94],[.33,-.025,0,.76,.86]],foundation);
                            hull([[.27,-.08,0,.74,.82],[.46,-.10,-.03,.79,.89],
                                [.57,-.065,-.02,.84,.90],[.67,.06,0,.57,.76],[.71,.20,.05,.36,.56]],runwaySteel);
                            hull([[.475,.20,0,.46,.91],[.55,.20,0,.52,.92],[.594,.19,0,.42,.86]],runwayFrame);
                            block(.460,.539,0,.022,.021,.74,runwayBlue);
                            for(const z of [-.27,.27]){
                                hatch(.38,.395,z,.29,.128,.086,Math.PI/2,runwayGlass);
                            }
                        }),
                        model('SPEEDWAY_CONTROL_SPAN',(block,deck,visor,add,hatch,hull)=>{
                            hull([[0,0,0,.96,.95],[.20,0,0,.93,.90],[.29,-.02,0,.72,.81]],foundation);
                            for(const z of [-.292,.28]){
                                hull([[.23,-.15,z,.32,.21],[.49,-.08,z,.26,.17],
                                    [.72,.125,z*.85,.26,.21],[.87,.23,z*.69,.20,.16]],runwaySteel);
                            }
                            hull([[.69,.09,0,.44,.76],[.75,.15,0,.63,.88],[.84,.17,0,.62,.91],
                                [.91,.19,.016,.49,.80],[.95,.26,.04,.26,.62]],runwayFrame);
                            visor(.16,.814,0,.68,.082,.87,runwayBlue);
                            block(.283,.956,-.122,.032,.070,.026,runwayWhite);
                            block(.284,.949,.118,.022,.052,.021,runwayBlue);
                        })
                    ],
                    right:[
                        model('SPEEDWAY_PIT_HANGAR',(block,deck,visor,add,hatch,hull)=>{
                            hull([[0,0,0,.97,.97],[.24,0,0,.98,.95],[.34,.03,0,.88,.91]],foundation);
                            for(const z of [-.33,.33]){
                                hull([[.29,.12,z,.63,.21],[.46,.16,z,.51,.18],
                                    [.66,.23,z*.84,.36,.24]],runwayFrame);
                                block(-.136,.432,z,.035,.124,.023,runwayBlue);
                            }
                            hull([[.53,.04,0,.62,.83],[.61,-.029,.004,.93,.97],
                                [.69,-.035,.016,.88,.94],[.79,.13,.04,.49,.75]],runwaySteel);
                            hull([[.585,-.275,0,.38,.88],[.633,-.271,0,.40,.88],
                                [.672,-.245,.012,.39,.85]],runwayFrame);
                            block(-.471,.627,0,.018,.017,.71,runwayBlue);
                            hatch(.155,.435,0,.55,.20,.073,-Math.PI/2,runwayGlass);
                        }),
                        model('SPEEDWAY_SUPPLY_DEPOT',(block,deck,visor,add,hatch,hull)=>{
                            hull([[0,0,0,.95,.97],[.25,0,0,.99,.93],[.32,.02,0,.78,.82]],foundation);
                            hull([[.24,.16,0,.56,.80],[.44,.22,-.029,.53,.70],
                                [.66,.22,-.045,.48,.60],[.83,.193,-.05,.28,.39]],runwayFrame);
                            for(const [z,y] of [[-.28,.56],[.25,.68]]){
                                hull([[y-.21,-.126,z,.45,.40],[y-.125,-.14,z,.68,.42],
                                    [y,-.121,z,.69,.43],[y+.09,.055,z,.53,.35]],runwaySteel);
                                hatch(-.399,y-.077,z,.29,.116,.064,-Math.PI/2,runwayGlass);
                                block(-.454,y-.08,z,.026,.017,.21,runwayWhite);
                            }
                        })
                    ]
                },

                civic:{
                    viaduct:model('CIVIC_VIADUCT_STATION',(block,deck,visor,add,hatch,hull)=>{
                        hull([[0,0,0,.95,.96],[.20,0,0,.94,.92],[.27,.02,0,.77,.86]],foundation);
                        for(const z of [-.282,.282]){
                            hull([[.24,-.15,z,.46,.27],[.44,-.07,z,.33,.20],
                                [.66,.13,z*.85,.24,.23],[.82,.25,z*.80,.24,.22]],civicSteel);
                        }
                        hull([[.62,.05,0,.56,.77],[.70,.10,0,.72,.94],[.82,.14,0,.69,.91],
                            [.90,.22,-.02,.49,.75]],civicFrame);
                        visor(.139,.801,0,.64,.079,.86,civicBlue);
                        block(.42,.744,0,.024,.028,.66,civicGold);
                    }),
                    archive:model('CIVIC_ARCHIVE_STACK',(block,deck,visor,add,hatch,hull)=>{
                        hull([[0,0,0,.98,.98],[.24,0,0,.94,.95],[.30,.02,0,.81,.84]],foundation);
                        hull([[.25,-.08,0,.51,.74],[.47,-.06,0,.52,.70],
                            [.78,.01,0,.45,.58],[.94,.07,-.03,.32,.47]],archiveCore);
                        for(const [y,z,x] of [[.47,.04,.10],[.67,-.04,.13],[.84,.01,.15]]){
                            hull([[y-.082,x-.04,z,.53,.65],[y-.036,x,z,.64,.76],
                                [y+.040,x,z,.65,.76],[y+.09,x-.06,z,.49,.63]],civicSteel);
                            block(x+.328,y-.005,z,.023,.016,.50,civicGold);
                        }
                    }),
                    terrace:model('CIVIC_GROW_GALLERY',(block,deck,visor,add,hatch,hull)=>{
                        hull([[0,0,0,.96,.97],[.21,0,0,.98,.95],[.31,-.02,0,.84,.86]],foundation);
                        hull([[.26,-.04,0,.69,.86],[.40,-.03,.04,.69,.86],[.52,-.08,.04,.54,.75]],civicFrame);
                        for(const [y,z] of [[.48,-.27],[.61,.24]]){
                            hull([[y-.09,-.05,z,.65,.41],[y,.025,z,.71,.43],
                                [y+.14,.14,z,.57,.37],[y+.21,.16,z,.29,.25]],civicGreen);
                            hull([[y-.061,.23,z,.38,.36],[y+.04,.28,z,.40,.33],
                                [y+.12,.29,z,.30,.25]],civicSteel);
                            block(.47,y+.02,z,.025,.019,.24,civicBlue);
                        }
                    })
                },

                finale:{
                    observatory:[
                        model('FINALE_INTERFEROMETER',(block,deck,visor,add,hatch,hull)=>{
                            hull([[0,0,0,.96,.95],[.17,0,0,.96,.92],[.24,-.047,0,.70,.78]],foundation);
                            for(const z of [-.27,.27]){
                                hull([[.20,-.12,z,.37,.25],[.39,-.09,z,.29,.20],
                                    [.59,.055,z*.81,.22,.19],[.76,.15,z*.59,.25,.21]],civicSteel);
                            }
                            hull([[.56,-.016,0,.44,.66],[.66,.045,0,.65,.79],
                                [.75,.099,0,.68,.77],[.83,.10,.019,.51,.60],[.9,.05,.03,.26,.41]],civicFrame);
                            const optics=(x,h,w,c)=>add(new THREE.CylinderGeometry(w*.94,w,h,10)
                                .rotateZ(-Math.PI/2).translate(x,.744,.016),c);
                            optics(.19,.37,.128,civicSteel);
                            optics(.388,.042,.131,archiveCore);
                            optics(.411,.014,.074,0xb1bcf1);
                            block(-.04,.911,0,.025,.083,.024,civicBlue);
                        }),
                        model('FINALE_OPTICAL_LAB',(block,deck,visor,add,hatch,hull)=>{
                            hull([[0,0,0,.98,.95],[.22,0,0,.98,.93],[.29,.03,0,.77,.86]],foundation);
                            hull([[.25,.103,0,.61,.83],[.44,.124,-.04,.68,.88],
                                [.58,.135,-.051,.52,.76],[.67,.168,-.059,.41,.57]],civicFrame);
                            for(const [y,z] of [[.46,-.27],[.57,.26]]){
                                hull([[y-.09,-.12,z,.45,.33],[y-.01,-.13,z,.58,.42],
                                    [y+.088,-.08,z,.54,.42],[y+.16,.05,z,.25,.30]],civicSteel);
                                hatch(-.376,y+.037,z,.24,.115,.066,-Math.PI/2,archiveCore);
                                block(-.409,y+.032,z,.025,.021,.18,0xb1bcf1);
                            }
                        })
                    ],
                    stadium:model('FINALE_GRANDSTAND',(block,deck,visor,add,hatch,hull)=>{
                        hull([[0,0,0,.96,.96],[.21,0,0,.96,.96],[.30,0,0,.88,.86]],foundation);
                        hull([[.24,.08,0,.71,.86],[.37,.109,0,.68,.91],
                            [.50,.16,.02,.58,.78],[.67,.20,.038,.49,.64]],civicFrame);
                        for(const z of [-.314,.314]){
                            hull([[.29,-.12,z,.41,.20],[.49,-.04,z,.33,.18],
                                [.74,.10,z*.84,.26,.21],[.84,.22,z*.72,.19,.17]],civicSteel);
                        }
                        hull([[.60,.05,0,.76,.90],[.69,.05,0,.90,.98],
                            [.80,.12,.007,.59,.91],[.88,.26,.014,.42,.73]],civicSteel);
                        hull([[.602,-.13,0,.52,.83],[.647,-.12,0,.55,.86],[.687,-.10,0,.52,.82]],civicFrame);
                        block(-.388,.644,0,.027,.025,.69,civicGold);
                    })
                },
            };
        }



        function map2FacilityDesigns(){
            // An interchange, a quarry or a telescope each has a different roof section.
            // Entries are altitude, outboard center, width, longitudinal offset and depth.
            const boom=[[0,.51,.81,0,.87],[.28,.60,.69,-.04,.73],[.56,.51,.62,.015,.66],
                [.71,.40,.68,.12,.82],[.90,.31,.57,.09,.72],[1,.29,.39,.045,.50]];
            const strata=[[0,.48,.94,.06,.92],[.25,.50,.90,.06,.90],[.31,.56,.72,.015,.83],
                [.58,.61,.63,-.035,.67],[.65,.66,.50,-.08,.61],[.82,.68,.44,-.10,.53],[1,.73,.23,-.15,.36]];
            const customs=[[0,.54,.71,-.03,.65],[.37,.58,.52,-.04,.54],[.53,.51,.93,.07,.94],
                [.76,.49,.97,.08,.96],[.87,.51,.91,.055,.93],[1,.58,.63,.004,.68]];
            const exchanger=[[0,.51,.88,0,.86],[.22,.53,.88,0,.84],[.42,.54,.53,-.02,.53],
                [.62,.54,.54,0,.58],[.82,.58,.81,.04,.83],[1,.57,.70,.035,.71]];
            const furnace=[[0,.49,.97,0,.97],[.20,.49,.93,0,.95],[.43,.55,.73,-.05,.71],
                [.49,.55,.71,-.05,.68],[.69,.56,.71,-.026,.66],[.78,.58,.48,-.06,.54],[1,.61,.30,-.11,.40]];
            const lock=[[0,.50,.94,0,.89],[.21,.49,.88,.04,.94],[.47,.51,.89,.055,.95],
                [.61,.54,.78,.015,.79],[.78,.64,.55,-.09,.67],[1,.66,.41,-.16,.50]];
            const spire=[[0,.50,.90,0,.85],[.22,.54,.76,0,.78],[.42,.57,.58,-.05,.59],
                [.63,.62,.39,-.11,.42],[.82,.65,.25,-.17,.32],[1,.74,.14,-.22,.19]];
            const pier=[[0,.53,.90,0,.85],[.24,.57,.75,-.02,.80],[.43,.62,.56,-.05,.70],
                [.67,.49,.65,.025,.82],[.83,.44,.71,.056,.90],[1,.41,.43,.061,.62]];
            const archive=[[0,.56,.87,-.06,.89],[.20,.57,.88,-.04,.92],[.28,.61,.59,-.08,.69],
                [.51,.52,.85,.018,.92],[.68,.52,.85,.018,.92],[.78,.51,.68,.045,.80],[1,.49,.59,.07,.66]];
            const atrium=[[0,.52,.88,0,.90],[.23,.51,.87,0,.88],[.39,.59,.74,-.04,.82],
                [.57,.56,.82,.018,.90],[.76,.59,.68,.045,.78],[1,.65,.25,.045,.47]];
            const cupola=[[0,.54,.80,-.040,.79],[.21,.52,.72,-.045,.70],[.45,.53,.80,.014,.91],
                [.59,.53,.91,.06,.93],[.80,.57,.75,.038,.79],[.94,.59,.53,-.028,.61],[1,.62,.28,-.053,.46]];
            const canopy=[[0,.59,.68,0,.82],[.35,.56,.62,-.01,.73],[.56,.49,.76,.02,.94],
                [.71,.46,.90,.04,.98],[.81,.53,.89,.063,.96],[1,.65,.37,.06,.78]];
            return {
                transfer:{profile:boom,rise:264,armor:0x566974,core:0x253441,steel:0x8b989d,accent:0xffc77e,face:'transfer'},
                quarry:{profile:strata,rise:311,armor:0x676864,core:0x34312d,steel:0x918b7f,accent:0xeab17b,face:'quarry'},
                cargo:{profile:customs,rise:278,armor:0x536574,core:0x293744,steel:0x86939a,accent:0xf6c36d,face:'cargo'},
                cooling:{profile:exchanger,rise:300,armor:0x4f6c70,core:0x233c40,steel:0x819898,accent:0x7de5d7,face:'cooling'},
                forge:{profile:furnace,rise:312,armor:0x6d5d5a,core:0x362b2a,steel:0x8e8078,accent:0xff9a64,face:'forge'},
                locks:{profile:lock,rise:256,armor:0x4c626e,core:0x233440,steel:0x8297a2,accent:0x8bceff,face:'locks'},
                power:{profile:spire,rise:432,armor:0x5a6076,core:0x272b43,steel:0x8490a4,accent:0xb7beff,face:'power'},
                viaduct:{profile:pier,rise:233,armor:0x5c6c76,core:0x2a3946,steel:0x97a7af,accent:0xa0d6df,face:'viaduct'},
                archive:{profile:archive,rise:288,armor:0x506584,core:0x252e49,steel:0x8495ad,accent:0xe5ba7b,face:'archive'},
                terrace:{profile:atrium,rise:329,armor:0x526d67,core:0x253a38,steel:0x97aaa0,accent:0xa2dac3,face:'terrace'},
                observatory:{profile:cupola,rise:322,armor:0x56697f,core:0x26364a,steel:0x8e9fae,accent:0xb1c2f2,face:'optics'},
                stadium:{profile:canopy,rise:302,armor:0x546674,core:0x293742,steel:0x919d9e,accent:0xedc489,face:'stadium'}
            };
        }

        function map2BuildCourse(){
            if(map2Sections.length)return;
            buildMap2CityPanorama();
            const roadSurfaceY=-BOUNDARY_RULES.maxRadius-34;
            const firstTechnicalStart=MAP2_SEGMENTS[2].from*MAP2_DISTANCE;
            const architectureSurfaces=map2ArchitectureSurfaces();
            const facilities=map2FacilityDesigns();
            const equipmentShell=new THREE.MeshStandardMaterial({
                color:0x798590,map:architectureSurfaces.metal,metalness:.38,roughness:.64
            });
            const guideMat=new THREE.LineBasicMaterial({color:0x95b4b5,transparent:true,opacity:.55});
            const deckMat=H4_MATERIALS.wall;
            for(let from=0;from<MAP2_DISTANCE;from+=2500){
                const section=new THREE.Group();const to=Math.min(MAP2_DISTANCE,from+2500);
                section.userData.from=from;section.userData.to=to;
                // MAP2-27: the real buildings define TECH, not continuous painted rails.
                // Retain the original rails only in non-TECH sectors, split exactly at boundaries.
                for(const seg of MAP2_SEGMENTS){
                    if(seg.kind==='TECH')continue;
                    const start=Math.max(from,seg.from*MAP2_DISTANCE);
                    const end=Math.min(to,seg.to*MAP2_DISTANCE);
                    if(end-start<1)continue;
                    for(const side of [-1,1]){
                        const pts=[];
                        const append=d=>{
                            const f=getRaceFrameAtDistance(d);
                            pts.push(f.center.clone().addScaledVector(f.right,side*355).addScaledVector(f.up,-205));
                        };
                        for(let d=start;d<end;d+=125)append(d);
                        append(end);
                        const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),guideMat);
                        line.name='MAP2_OPEN_SECTOR_GUIDE';
                        line.userData={map2OpenSectorGuide:true,from:start,to:end,kind:seg.kind};
                        section.add(line);
                    }
                }
                map2Sections.push(section);map2CourseGroup.add(section);
            }
            const sectionAt=d=>map2Sections[Math.min(map2Sections.length-1,Math.floor(d/2500))];

            // MAP2-13: exact copies of the FINAL Map4 W05 industrial stations.
            // h4IndustrialGroups are built by Map4 itself, then clone(true) preserves
            // their complete child tree, geometry and material references.
            const map2ExactMap4Sources=map2IndependentLibrary.stations.slice(0,6);
            if(map2ExactMap4Sources.length!==6)
                throw new Error('MAP2-13 requires six final Map4 industrial station groups');
            const map2FrameMatrix=(d,side=0,up=0)=>{
                const f=getRaceFrameAtDistance(d);
                const pos=f.center.clone().addScaledVector(f.right,side).addScaledVector(f.up,up);
                const m=new THREE.Matrix4().makeBasis(f.right,f.up,f.tangent.clone().negate());
                m.setPosition(pos);return m;
            };
            const map4SourceFrameMatrix=(d)=>{
                const previousMap=state.activeMap,previousPhase=state.map4Phase;
                state.activeMap=MAP_MODES.MAP4;state.map4Phase=3;
                const f=getRaceFrameAtDistance(d),pos=h4WorldPosition(d,0,0);
                const m=new THREE.Matrix4().makeBasis(f.right,f.up,f.tangent.clone().negate());
                m.setPosition(pos);
                state.activeMap=previousMap;state.map4Phase=previousPhase;
                return m;
            };
            const map2CloneExactMap4Station=(sourceIndex,d,side=0,up=0)=>{
                const source=map2ExactMap4Sources[sourceIndex%map2ExactMap4Sources.length];
                const sourceAt=source.userData.progress;
                // Map4 collider metadata contains self-references (collider.mesh -> Mesh).
                // Temporarily detach ONLY that metadata so Three.js clone(true) can
                // copy the complete visual hierarchy without recursive JSON overflow.
                const colliderMetadata=[];
                source.traverse(obj=>{
                    if(obj.userData&&obj.userData.h4Collider){
                        colliderMetadata.push([obj,obj.userData.h4Collider]);
                        delete obj.userData.h4Collider;
                    }
                });
                let clone;
                try{clone=source.clone(true)}
                finally{
                    for(const [obj,collider] of colliderMetadata)
                        obj.userData.h4Collider=collider;
                }
                clone.name='MAP2_EXACT_MAP4_'+source.name+'_AT_'+Math.round(d);
                clone.userData.map2ExactMap4Clone=true;
                clone.userData.sourceMap4Station=source.name;
                clone.userData.sourceProgress=sourceAt;
                clone.userData.map2TargetDistance=d;
                clone.userData.map2TargetSide=side;
                clone.userData.map2TargetUp=up;
                const transform=map2FrameMatrix(d,side,up)
                    .multiply(map4SourceFrameMatrix(sourceAt).invert());
                clone.applyMatrix4(transform);
                let meshes=0;
                clone.traverse(obj=>{
                    obj.userData.map2ExactMap4Clone=true;
                    if(obj.isMesh||obj.isInstancedMesh){
                        meshes++;
                        obj.userData.map2VisualOnly=true;
                        // Source collider metadata must never register this visual copy
                        // as a second gameplay collider.
                        if(obj.userData.h4Collider)obj.userData.h4Collider=null;
                    }
                });
                sectionAt(d).add(clone);
                map2VisualStageStats.exactMap4StationClones++;
                map2VisualStageStats.exactMap4Meshes+=meshes;
                return clone;
            };

            // MAP2-15: reuse the FINAL visible Map4 urban combat district as another
            // authoritative source. This includes the real city towers, crowns,
            // stepped tops, antenna silhouettes, facade ribs/windows and street-level
            // architectural detail. We clone the complete group, then strip only its
            // Map4 collision metadata so Map2 gameplay remains controlled by Map2.
            const map2CloneExactMap4CityDistrict=(d,side=0,up=0)=>{
                const source=map2IndependentLibrary.city;
                if(!source||source.name!=='MAP4_CITY02_REAL_URBAN_DISTRICT')
                    throw new Error('MAP2-15 requires final Map4 urban district source');
                const sourceAt=MAP4_CITY_ARENA.centerProgress;
                const clone=source.clone(true);
                clone.name='MAP2_EXACT_MAP4_CITY_DISTRICT_AT_'+Math.round(d);
                clone.visible=true;
                clone.userData.map2ExactMap4CityClone=true;
                clone.userData.sourceMap4District=source.name;
                clone.userData.sourceProgress=sourceAt;
                clone.userData.map2TargetDistance=d;
                clone.userData.map2TargetSide=side;
                clone.userData.map2TargetUp=up;
                const transform=map2FrameMatrix(d,side,up)
                    .multiply(map4SourceFrameMatrix(sourceAt).invert());
                clone.applyMatrix4(transform);
                let meshes=0;
                clone.traverse(obj=>{
                    obj.userData.map2ExactMap4CityClone=true;
                    if(obj.isMesh||obj.isInstancedMesh){
                        meshes++;
                        obj.userData.map2VisualOnly=true;
                        obj.userData.visualOnly=true;
                        if(obj.userData.h4Collider)obj.userData.h4Collider=null;
                        if(obj.userData.h4CityPhysical)obj.userData.h4CityPhysical=false;
                    }
                });
                sectionAt(d).add(clone);
                map2VisualStageStats.exactMap4CityDistrictClones++;
                map2VisualStageStats.exactMap4CityMeshes+=meshes;
                return clone;
            };

            // MAP2-16: remaining FINAL Map4 authored structures. These are not
            // fabricated Map2 blocks: every source comes from the live Map4 world.
            const map2StripMap4Collision=(root,flagName)=>{
                let meshes=0;
                root.traverse(obj=>{
                    obj.userData[flagName]=true;
                    if(obj.isMesh||obj.isInstancedMesh){
                        meshes++;
                        obj.userData.map2VisualOnly=true;
                        obj.userData.visualOnly=true;
                        if(obj.userData.h4Collider)obj.userData.h4Collider=null;
                        if(obj.userData.h4CityPhysical)obj.userData.h4CityPhysical=false;
                    }
                });
                return meshes;
            };
            const map2CloneExactMap4Landmark=(sourceName,d,side=0,up=0)=>{
                const entry=map2IndependentLibrary.landmarks.find(x=>x.group&&x.group.name===sourceName);
                if(!entry)throw new Error('MAP2-16 missing Map4 landmark '+sourceName);
                const clone=entry.group.clone(true);
                clone.name='MAP2_EXACT_MAP4_LANDMARK_'+sourceName+'_AT_'+Math.round(d);
                clone.visible=true;
                clone.userData.map2ExactMap4LandmarkClone=true;
                clone.userData.sourceMap4Landmark=sourceName;
                clone.userData.sourceProgress=entry.at;
                clone.userData.map2TargetDistance=d;
                clone.userData.map2TargetSide=side;
                const transform=map2FrameMatrix(d,side,up)
                    .multiply(map4SourceFrameMatrix(entry.at).invert());
                clone.applyMatrix4(transform);
                const meshes=map2StripMap4Collision(clone,'map2ExactMap4LandmarkClone');
                sectionAt(d).add(clone);
                map2VisualStageStats.exactMap4LandmarkClones++;
                map2VisualStageStats.exactMap4LandmarkMeshes+=meshes;
                return clone;
            };
            const map2CloneExactMap4FinalCorridor=(d,side=0,up=0)=>{
                const sources=map2IndependentLibrary.finalCorridors.filter(o=>
                    o.name==='MAP4_GFX07_CORRIDOR_STRUCTURE');
                if(sources.length<20)
                    throw new Error('MAP2-16 requires final Map4 corridor structures');
                const clone=new THREE.Group();
                clone.name='MAP2_EXACT_MAP4_FINAL_CORRIDOR_AT_'+Math.round(d);
                clone.userData.map2ExactMap4CorridorClone=true;
                clone.userData.map2TargetDistance=d;
                clone.userData.sourceProgress=42000;
                for(const source of sources)clone.add(source.clone(true));
                const transform=map2FrameMatrix(d,side,up)
                    .multiply(map4SourceFrameMatrix(42000).invert());
                clone.applyMatrix4(transform);
                const meshes=map2StripMap4Collision(clone,'map2ExactMap4CorridorClone');
                sectionAt(d).add(clone);
                map2VisualStageStats.exactMap4CorridorClusters++;
                map2VisualStageStats.exactMap4CorridorMeshes+=meshes;
                return clone;
            };
            const map2FindNonFastStructureTarget=(seed,pad=1000)=>{
                let d=seed;
                for(let tries=0;tries<14;tries++,d+=1400){
                    const probes=[d-pad,d,d+pad];
                    if(probes.every(x=>x>3500&&x<MAP2_DISTANCE-3500&&map2Segment(x).kind!=='FAST'))
                        return d;
                }
                return null;
            };

            // MAP2-17: paste every drawable from the large final Map4 industrial
            // visual group. Three.js clone(true) drops descendants on several of
            // its special batched nodes, so use an explicit visual deep-clone that
            // preserves the exact source geometry/material references and instance
            // matrices while avoiding circular userData.
            const map2ClonePrimitiveUserData=(src)=>{
                const out={};
                for(const [k,v] of Object.entries(src||{})){
                    if(v===null||['string','number','boolean'].includes(typeof v))out[k]=v;
                }
                return out;
            };
            const map2DeepCloneVisualNode=(node)=>{
                let out;
                if(node.isInstancedMesh){
                    out=new THREE.InstancedMesh(node.geometry,node.material,node.count);
                    out.count=node.count;
                    out.instanceMatrix.copy(node.instanceMatrix);
                    out.instanceMatrix.needsUpdate=true;
                    if(node.instanceColor)out.instanceColor=node.instanceColor.clone();
                }else if(node.isMesh){
                    out=new THREE.Mesh(node.geometry,node.material);
                }else if(node.isLineSegments){
                    out=new THREE.LineSegments(node.geometry,node.material);
                }else if(node.isLine){
                    out=new THREE.Line(node.geometry,node.material);
                }else if(node.isPoints){
                    out=new THREE.Points(node.geometry,node.material);
                }else if(node.isGroup){
                    out=new THREE.Group();
                }else{
                    out=new THREE.Object3D();
                }
                out.name=node.name;
                out.position.copy(node.position);
                out.quaternion.copy(node.quaternion);
                out.scale.copy(node.scale);
                out.matrix.copy(node.matrix);
                out.matrixAutoUpdate=node.matrixAutoUpdate;
                out.visible=node.visible;
                out.frustumCulled=node.frustumCulled;
                out.renderOrder=node.renderOrder;
                out.castShadow=!!node.castShadow;
                out.receiveShadow=!!node.receiveShadow;
                out.userData=map2ClonePrimitiveUserData(node.userData);
                for(const child of node.children)out.add(map2DeepCloneVisualNode(child));
                return out;
            };
            const map2FindClearTechWindow=(preferred,halfSpan=2500,used=[])=>{
                const candidates=[];
                for(let d=halfSpan+4500;d<MAP2_DISTANCE-halfSpan-4500;d+=500){
                    let clear=true;
                    for(let x=-halfSpan;x<=halfSpan;x+=500){
                        if(map2Segment(d+x).kind==='FAST'){clear=false;break;}
                    }
                    if(clear&&used.every(u=>Math.abs(u-d)>6500))candidates.push(d);
                }
                if(!candidates.length)return null;
                candidates.sort((a,b)=>Math.abs(a-preferred)-Math.abs(b-preferred));
                return candidates[0];
            };
            const map2CloneExactMap4IndustrialVisualParts=()=>{
                const source=[map2IndependentLibrary.industrialVisuals].find(o=>
                    o.name==='MAP4_GFX04_INDUSTRIAL_STRUCTURE_VISUALS');
                if(!source)throw new Error('MAP2-17 missing 985-mesh Map4 industrial visual source');

                const sourceChildren=source.children.filter(child=>{
                    let n=0;child.traverse(o=>{if(o.isMesh||o.isInstancedMesh)n++;});return n>0;
                });
                const chunkCount=5;
                const preferred=[26000,56000,86000,121000,153000];
                const targets=[],used=[];
                for(let i=0;i<chunkCount;i++){
                    const target=map2FindClearTechWindow(preferred[i],2500,used);
                    if(target===null)throw new Error('MAP2-17 no clear TECH window for industrial chunk '+i);
                    targets.push(target);used.push(target);
                }

                source.updateMatrixWorld(true);
                const sourceParentWorld=source.matrixWorld.clone();
                const sourceAnchor=(PLANETARY_REGIONS[2].from+PLANETARY_REGIONS[2].to)*.5;
                const sourceAnchorInv=map4SourceFrameMatrix(sourceAnchor).invert();
                let totalMeshes=0,totalParts=0;

                sourceChildren.forEach((child,index)=>{
                    let sourceMeshCount=0;
                    child.traverse(o=>{if(o.isMesh||o.isInstancedMesh)sourceMeshCount++;});
                    const chunk=Math.min(chunkCount-1,
                        Math.floor(index*chunkCount/sourceChildren.length));
                    const first=Math.floor(chunk*sourceChildren.length/chunkCount);
                    const last=Math.floor((chunk+1)*sourceChildren.length/chunkCount);
                    const localCount=Math.max(1,last-first);
                    const localIndex=index-first;
                    const longitudinal=localCount<=1?0:
                        -1800+(localIndex/(localCount-1))*3600;
                    const targetAt=targets[chunk]+longitudinal;
                    const side=((localIndex%3)-1)*260;

                    const clone=map2DeepCloneVisualNode(child);
                    clone.name='MAP2_EXACT_MAP4_INDUSTRIAL_PART_'+chunk+'_'+index;
                    clone.userData.map2ExactMap4IndustrialVisualPart=true;
                    clone.userData.sourceMap4IndustrialVisual=source.name;
                    clone.userData.sourceChildName=child.name||null;
                    clone.userData.sourceChildIndex=index;
                    clone.userData.sourceChunk=chunk;
                    clone.userData.map2TargetDistance=targetAt;
                    clone.userData.map2ChunkCenter=targets[chunk];

                    // Preserve each complete authored child composition, then align
                    // and center that composition on its assigned Map2 road slot.
                    clone.applyMatrix4(sourceParentWorld);
                    const orient=map2FrameMatrix(targetAt,side,-20)
                        .multiply(sourceAnchorInv.clone());
                    clone.applyMatrix4(orient);
                    clone.updateMatrixWorld(true);
                    const box=new THREE.Box3().setFromObject(clone);
                    if(!box.isEmpty()){
                        const actual=box.getCenter(new THREE.Vector3());
                        const frame=getRaceFrameAtDistance(targetAt);
                        const desired=frame.center.clone()
                            .addScaledVector(frame.right,side)
                            .addScaledVector(frame.up,-20);
                        clone.position.add(desired.sub(actual));
                        clone.updateMatrix();
                    }

                    let cloneMeshCount=0;
                    clone.traverse(obj=>{
                        obj.userData.map2ExactMap4IndustrialVisualPart=true;
                        if(obj.isMesh||obj.isInstancedMesh){
                            cloneMeshCount++;
                            obj.userData.map2VisualOnly=true;
                            obj.userData.visualOnly=true;
                            if(obj.userData.h4Collider)obj.userData.h4Collider=null;
                            if(obj.userData.h4CityPhysical)obj.userData.h4CityPhysical=false;
                        }
                    });
                    if(cloneMeshCount!==sourceMeshCount)
                        throw new Error('MAP2-17 deep clone mismatch '+index+': '+sourceMeshCount+' -> '+cloneMeshCount);
                    sectionAt(targetAt).add(clone);
                    totalMeshes+=cloneMeshCount;
                    totalParts++;
                });

                map2VisualStageStats.exactMap4IndustrialVisualParts+=totalParts;
                map2VisualStageStats.exactMap4IndustrialVisualMeshes+=totalMeshes;
                if(totalMeshes!==985)
                    throw new Error('MAP2-17 expected 985 industrial meshes, got '+totalMeshes);
                return {targets,totalParts,totalMeshes};
            };

            // MAP2-18: turn the real Map4 architecture already placed on Map2 into
            // actual course obstacles. Colliders are derived from visible building
            // mesh volumes, shrunk inward so contact occurs inside the rendered mass.
            // We keep one deliberately narrow, gate-aware passage through every TECH
            // stretch and never register building colliders inside FAST sections.
            const map2PreferredGateOpening=(gate,index)=>{
                if(!gate||!gate.openings?.length)return {x:0,y:-60};
                if(gate.openings.length===1)return gate.openings[0];
                // Alternate the two-option gates to create a readable slalom rather
                // than allowing the player to hold one side for the entire district.
                return gate.openings[(Math.floor(index/2)+index)%gate.openings.length];
            };
            const map2BuildingPassageAt=(d)=>{
                // MAP2-19: once building apertures have been organized, THEY are
                // the route. The old centre spline remains progress math only.
                const road=window.starbladeMap2BuildingRoad;
                if(road?.knots?.length){
                    const knots=road.knots;
                    if(d<=knots[0].distance)return {x:knots[0].x,y:knots[0].y};
                    if(d>=knots[knots.length-1].distance){
                        const k=knots[knots.length-1];
                        return {x:k.x,y:k.y};
                    }
                    let hi=1;
                    while(hi<knots.length&&knots[hi].distance<d)hi++;
                    const a=knots[hi-1],b=knots[hi];
                    const t=THREE.MathUtils.clamp((d-a.distance)/Math.max(1,b.distance-a.distance),0,1);
                    const smooth=t*t*(3-2*t);
                    return {
                        x:THREE.MathUtils.lerp(a.x,b.x,smooth),
                        y:THREE.MathUtils.lerp(a.y,b.y,smooth)
                    };
                }
                if(!map2Gates.length)return {x:0,y:-60};

                let next=map2Gates.findIndex(g=>g.distance>=d);
                if(next<0)next=map2Gates.length-1;
                const prev=Math.max(0,next-1);
                const a=map2Gates[prev],b=map2Gates[next];
                const pa=map2PreferredGateOpening(a,prev);
                const pb=map2PreferredGateOpening(b,next);
                if(a===b)return {x:pa.x,y:pa.y};

                const span=Math.max(1,b.distance-a.distance);
                const t=THREE.MathUtils.clamp((d-a.distance)/span,0,1);
                const baseX=THREE.MathUtils.lerp(pa.x,pb.x,t);
                const baseY=THREE.MathUtils.lerp(pa.y,pb.y,t);

                // Keep exact authored openings at both ends, but bend the middle
                // of each run left/right. Alternating bow direction turns the real
                // Map4 buildings into a readable S-course instead of a straight lane.
                const dir=((prev+Math.floor(prev/3))%2)?1:-1;
                const bow=Math.sin(Math.PI*t);
                const lateralBow=dir*118*bow;
                const verticalBow=28*Math.sin(Math.PI*2*t);
                return {
                    x:THREE.MathUtils.clamp(baseX+lateralBow,-205,205),
                    y:THREE.MathUtils.clamp(baseY+verticalBow,-190,135)
                };
            };
            // Expose the authored obstacle passage for QA and rival planning.
            // It is a read-only route function; the obstacles remain the actual
            // visible Map4 building meshes.
            window.starbladeMap2BuildingPassageAt=map2BuildingPassageAt;

            const map2ProjectedBoxAt=(box,d)=>{
                const frame=getRaceFrameAtDistance(d);
                const min=box.min,max=box.max;
                const corners=[
                    [min.x,min.y,min.z],[min.x,min.y,max.z],
                    [min.x,max.y,min.z],[min.x,max.y,max.z],
                    [max.x,min.y,min.z],[max.x,min.y,max.z],
                    [max.x,max.y,min.z],[max.x,max.y,max.z]
                ];
                let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;
                const p=new THREE.Vector3(),r=new THREE.Vector3();
                for(const c of corners){
                    p.set(c[0],c[1],c[2]);
                    r.copy(p).sub(frame.center);
                    const x=r.dot(frame.right),y=r.dot(frame.up),z=r.dot(frame.tangent);
                    minX=Math.min(minX,x);maxX=Math.max(maxX,x);
                    minY=Math.min(minY,y);maxY=Math.max(maxY,y);
                    minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
                }
                return {minX,maxX,minY,maxY,minZ,maxZ};
            };
            const map2ExactBuildingRoots=()=>{
                const roots=[];
                map2CourseGroup.traverse(o=>{
                    if(o.userData?.map2ExactMap4Clone&&o.name?.startsWith('MAP2_EXACT_MAP4_'))roots.push(o);
                    else if(o.userData?.map2ExactMap4CityClone&&o.name?.startsWith('MAP2_EXACT_MAP4_CITY_DISTRICT_AT_'))roots.push(o);
                    else if(o.userData?.map2ExactMap4LandmarkClone&&o.name?.startsWith('MAP2_EXACT_MAP4_LANDMARK_'))roots.push(o);
                    else if(o.userData?.map2ExactMap4CorridorClone&&o.name?.startsWith('MAP2_EXACT_MAP4_FINAL_CORRIDOR_AT_'))roots.push(o);
                    else if(o.userData?.map2ExactMap4IndustrialVisualPart&&o.name?.startsWith('MAP2_EXACT_MAP4_INDUSTRIAL_PART_'))roots.push(o);
                });
                return roots;
            };
            // MAP2-19: BUILDINGS ARE THE ROAD.
            // The hidden route spline is now only a technical progress backbone.
            // In TECH sectors the visible/traversable course is defined by real
            // openings inside the copied Map4 architecture itself.
            const map2BuildingRoadSampleXs=Array.from({length:21},(_,i)=>-700+i*70);
            const map2BuildingRoadSampleYs=Array.from({length:11},(_,i)=>-250+i*47);

            const map2CollectRouteSolids=(roots,d)=>{
                const solids=[];
                for(const root of roots){
                    root.updateMatrixWorld(true);
                    root.traverse(mesh=>{
                        if(!mesh.isMesh||mesh.isInstancedMesh||!mesh.visible)return;
                        const box=new THREE.Box3().setFromObject(mesh);
                        if(box.isEmpty())return;
                        const q=map2ProjectedBoxAt(box,d);
                        const hx=(q.maxX-q.minX)*.5;
                        const hy=(q.maxY-q.minY)*.5;
                        const hd=(q.maxZ-q.minZ)*.5;
                        // Ignore antennae, lights and facade trim. Route apertures
                        // are determined only by masses that can read as architecture.
                        if(hx<25||hy<24||hd<10)return;
                        if(q.maxZ<-420||q.minZ>420)return;
                        solids.push(q);
                    });
                }
                return solids;
            };

            const map2FindBuildingRoadAperture=(roots,d,preferred)=>{
                const solids=map2CollectRouteSolids(roots,d);
                const candidates=[];
                for(const x of map2BuildingRoadSampleXs){
                    for(const y of map2BuildingRoadSampleYs){
                        let blocked=false;
                        for(const q of solids){
                            const zOverlap=q.maxZ>=-255&&q.minZ<=255;
                            const xyOverlap=
                                x+42>=q.minX&&x-42<=q.maxX&&
                                y+36>=q.minY&&y-36<=q.maxY;
                            if(zOverlap&&xyOverlap){blocked=true;break;}
                        }
                        if(blocked)continue;

                        // An empty point is not enough. Prefer holes that are visibly
                        // framed by architecture: opposing walls, floor+ceiling, or a
                        // wall combined with overhead/underpass mass. This is what
                        // makes the building itself read as the road.
                        const zSolids=solids.filter(q=>q.maxZ>=-320&&q.minZ<=320);
                        const left=zSolids.some(q=>
                            q.maxX<=x-42&&x-q.maxX<360&&
                            q.maxY>=y-170&&q.minY<=y+170);
                        const right=zSolids.some(q=>
                            q.minX>=x+42&&q.minX-x<360&&
                            q.maxY>=y-170&&q.minY<=y+170);
                        const above=zSolids.some(q=>
                            q.minY>=y+36&&q.minY-y<300&&
                            q.maxX>=x-240&&q.minX<=x+240);
                        const below=zSolids.some(q=>
                            q.maxY<=y-36&&y-q.maxY<300&&
                            q.maxX>=x-240&&q.minX<=x+240);
                        const framed=(left&&right)||(above&&below)||((left||right)&&(above||below));
                        const directional=(left?1:0)+(right?1:0)+(above?1:0)+(below?1:0);

                        // The preferred point only controls continuity between
                        // complexes. Framing dominates the score so a wide empty
                        // courtyard never beats a real hangar/canyon/underpass.
                        const dx=x-preferred.x,dy=y-preferred.y;
                        const centreBias=Math.abs(x)*.035+Math.abs(y+55)*.02;
                        const framePenalty=framed?0:(directional>=2?110:directional===1?230:420);
                        candidates.push({x,y,left,right,above,below,framed,directional,
                            score:framePenalty+Math.hypot(dx,dy*.72)+centreBias});
                    }
                }
                candidates.sort((a,b)=>a.score-b.score);
                return {aperture:candidates[0]||null,solids:solids.length,choices:candidates.length};
            };

            const map2MoveRouteBuildingGroup=(roots,d,dx,dy)=>{
                const frame=getRaceFrameAtDistance(d);
                const worldDelta=frame.right.clone().multiplyScalar(dx)
                    .addScaledVector(frame.up,dy);
                for(const root of roots){
                    if(!root.parent)continue;
                    root.parent.updateMatrixWorld(true);
                    root.updateMatrixWorld(true);
                    const worldPos=root.getWorldPosition(new THREE.Vector3()).add(worldDelta);
                    root.position.copy(root.parent.worldToLocal(worldPos));
                    root.updateMatrix();
                    root.updateMatrixWorld(true);
                    root.userData.map2BuildingIsRoad=true;
                    root.userData.map2RoadShiftX=(root.userData.map2RoadShiftX||0)+dx;
                    root.userData.map2RoadShiftY=(root.userData.map2RoadShiftY||0)+dy;
                }
            };

            // MAP2-20: compact existing real building groups into continuous TECH chains.
            // No new geometry is created. We re-space the already copied Map4
            // complexes longitudinally so one building opening hands the player
            // directly to the next instead of leaving multi-kilometre empty flights.
            const map2LogicalBuildingGroups=()=>{
                const all=map2ExactBuildingRoots()
                    .filter(root=>{
                        const d=Number(root.userData?.map2TargetDistance);
                        return Number.isFinite(d)&&map2Segment(d).kind==='TECH';
                    });
                const industrialChunks=new Map();
                const groups=[];
                for(const root of all){
                    if(root.userData?.map2ExactMap4IndustrialVisualPart){
                        const k=Number(root.userData.sourceChunk)||0;
                        if(!industrialChunks.has(k))industrialChunks.set(k,[]);
                        industrialChunks.get(k).push(root);
                    }else{
                        groups.push([root]);
                    }
                }
                for(const roots of industrialChunks.values())groups.push(roots);
                return groups.map(roots=>({
                    roots,
                    d:roots.reduce((n,r)=>n+Number(r.userData.map2TargetDistance),0)/roots.length
                })).sort((a,b)=>a.d-b.d);
            };

            const map2MoveBuildingGroupAlongRoute=(entry,newD)=>{
                const oldD=entry.d;
                const shift=newD-oldD;
                if(Math.abs(shift)<1)return 0;

                // Transform the complete authored composition from its old route
                // frame into the new one. This rotates it with the curve instead of
                // merely sliding it through world space.
                const delta=map2FrameMatrix(newD,0,0)
                    .multiply(map2FrameMatrix(oldD,0,0).invert());

                for(const root of entry.roots){
                    root.parent?.updateMatrixWorld(true);
                    root.updateMatrixWorld(true);
                    const newWorld=delta.clone().multiply(root.matrixWorld);
                    const oldRootD=Number(root.userData.map2TargetDistance);
                    const newRootD=oldRootD+shift;
                    const newParent=sectionAt(newRootD);
                    newParent.updateMatrixWorld(true);
                    newParent.add(root);
                    const local=newParent.matrixWorld.clone().invert().multiply(newWorld);
                    local.decompose(root.position,root.quaternion,root.scale);
                    root.matrixAutoUpdate=true;
                    root.updateMatrix();
                    root.updateMatrixWorld(true);

                    root.userData.map2ChainCompacted=true;
                    root.userData.map2ChainOriginalDistance=
                        Number.isFinite(root.userData.map2ChainOriginalDistance)
                            ? root.userData.map2ChainOriginalDistance
                            : oldRootD;
                    root.userData.map2TargetDistance=newRootD;
                    if(Number.isFinite(root.userData.map2ChunkCenter))
                        root.userData.map2ChunkCenter+=shift;
                }
                entry.d=newD;
                return Math.abs(shift);
            };

            const map2RouteGroupGapStats=(groups,ranges)=>{
                let maxGap=0;
                const details=[];
                for(const range of ranges){
                    const inside=groups.filter(g=>g.d>=range.from&&g.d<=range.to)
                        .sort((a,b)=>a.d-b.d);
                    let prev=range.from;
                    for(const g of inside){
                        const gap=g.d-prev;
                        maxGap=Math.max(maxGap,gap);
                        details.push(gap);
                        prev=g.d;
                    }
                    const tail=range.to-prev;
                    maxGap=Math.max(maxGap,tail);
                    details.push(tail);
                }
                return {maxGap,details};
            };

            const map2CompactBuildingRoadChains=()=>{
                const groups=map2LogicalBuildingGroups();
                const ranges=MAP2_SEGMENTS.filter(s=>s.kind==='TECH').map(s=>({
                    from:s.from*MAP2_DISTANCE,
                    to:s.to*MAP2_DISTANCE
                }));
                const before=map2RouteGroupGapStats(groups,ranges);
                let moved=0,maxShift=0;

                for(const range of ranges){
                    const inside=groups.filter(g=>g.d>=range.from&&g.d<=range.to)
                        .sort((a,b)=>a.d-b.d);
                    if(!inside.length)continue;

                    // Keep a short readable entry/exit breath, then distribute every
                    // existing complex evenly. This produces ~1.9-2.2 km aperture
                    // cadence without duplicating a single building.
                    const margin=900;
                    const first=range.from+margin;
                    const last=range.to-margin;
                    inside.forEach((entry,i)=>{
                        const t=inside.length<=1?.5:i/(inside.length-1);
                        const target=THREE.MathUtils.lerp(first,last,t);
                        const shift=map2MoveBuildingGroupAlongRoute(entry,target);
                        if(shift>1){moved++;maxShift=Math.max(maxShift,shift);}
                    });
                }

                groups.sort((a,b)=>a.d-b.d);
                const after=map2RouteGroupGapStats(groups,ranges);
                window.starbladeMap2BuildingChainCompaction={
                    groups:groups.length,
                    moved,
                    maxShift,
                    maxGapBefore:before.maxGap,
                    maxGapAfter:after.maxGap,
                    ranges:ranges.map(r=>{
                        const inside=groups.filter(g=>g.d>=r.from&&g.d<=r.to).sort((a,b)=>a.d-b.d);
                        return {
                            from:r.from,to:r.to,count:inside.length,
                            distances:inside.map(g=>g.d)
                        };
                    })
                };
                map2VisualStageStats.chainCompactedGroups=groups.length;
                map2VisualStageStats.chainLongitudinalMoves=moved;
                map2VisualStageStats.chainMaxShift=maxShift;
                map2VisualStageStats.chainMaxGapBefore=before.maxGap;
                map2VisualStageStats.chainMaxGapAfter=after.maxGap;
                return groups;
            };

            // MAP2-21: authored building sequences.
            // MAP2-20 gave us continuous cadence. This pass gives that cadence
            // gameplay grammar: city canyon, factory slalom, low plant run,
            // spaceport run, corridor knife and launch exit.
            const map2SequenceTypeOf=(entry)=>{
                const names=entry.roots.map(r=>r.name).join('|');
                if(/CITY_DISTRICT/i.test(names))return 'CITY';
                if(/FINAL_CORRIDOR/i.test(names))return 'CORRIDOR';
                if(/INDUSTRIAL_PART/i.test(names))return 'INDUSTRIAL';
                if(/SPACEPORT|LAUNCH/i.test(names))return 'SPACEPORT';
                if(/REFINERY|FACTORY|POWER/i.test(names))return 'PLANT';
                if(/STONEGATE|OBSERVATION|OUTPOST/i.test(names))return 'LANDMARK';
                if(/W05_INDUSTRY_STATION/i.test(names))return 'STATION';
                return 'OTHER';
            };

            const map2AuthoredSequenceDefs=[
                [
                    {
                        name:'CITY_GATE',
                        types:['LANDMARK','CITY','STATION','INDUSTRIAL','LANDMARK','STATION','STATION','STATION'],
                        x:[-70,-105,-35,80,105,35,-70,-20],
                        y:[-35,-96,-42,-116,-54,-104,-44,-88]
                    },
                    {
                        name:'REFINERY_SLALOM',
                        types:['PLANT','STATION','STATION','INDUSTRIAL','STATION','PLANT','STATION','STATION'],
                        x:[85,112,35,-90,-118,-30,75,105],
                        y:[-24,-88,-36,-108,-52,-20,-94,-42]
                    },
                    {
                        name:'LOW_FACTORY_RUN',
                        types:['CITY','STATION','STATION','PLANT','STATION','INDUSTRIAL','STATION','STATION'],
                        x:[-45,45,105,42,-65,-115,-48,25],
                        y:[-126,-82,-132,-76,-122,-68,-116,-86]
                    },
                    {
                        name:'CITY_EXIT_CANYON',
                        types:['CITY','STATION','STATION','STATION','STATION','STATION','STATION','STATION'],
                        x:[72,22,-82,-108,-38,62,108,18],
                        y:[-42,-94,-48,-108,-54,-28,-88,-46]
                    }
                ],
                [
                    {
                        name:'OUTPOST_ENTRY',
                        types:['LANDMARK','STATION','CITY','STATION','INDUSTRIAL','STATION','STATION'],
                        x:[20,-72,-108,-42,58,102,28],
                        y:[-42,-96,-48,-110,-56,-92,-44]
                    },
                    {
                        name:'SPACEPORT_RUN',
                        types:['SPACEPORT','STATION','STATION','STATION','CITY','STATION','STATION'],
                        x:[-98,-48,22,88,112,52,-32],
                        y:[-28,-82,-38,-102,-24,-88,-44]
                    },
                    {
                        name:'CORRIDOR_KNIFE',
                        types:['CORRIDOR','STATION','INDUSTRIAL','STATION','STATION','STATION','STATION'],
                        x:[92,42,-72,-112,-62,38,92],
                        y:[-58,-112,-66,-124,-72,-34,-92]
                    },
                    {
                        name:'LAUNCH_EXIT',
                        types:['SPACEPORT','STATION','STATION','STATION','STATION','STATION','STATION'],
                        x:[-82,-22,62,108,48,-42,-98],
                        y:[-30,-86,-38,-104,-46,-94,-48]
                    }
                ]
            ];

            const map2ArrangeAuthoredBuildingSequences=()=>{
                const groups=map2LogicalBuildingGroups();
                const ranges=MAP2_SEGMENTS.filter(s=>s.kind==='TECH').map(s=>({
                    from:s.from*MAP2_DISTANCE,
                    to:s.to*MAP2_DISTANCE
                }));
                const plan=[];
                let reordered=0,laneSwings=0,verticalSwings=0;

                ranges.forEach((range,rangeIndex)=>{
                    const inside=groups.filter(g=>g.d>=range.from&&g.d<=range.to)
                        .sort((a,b)=>a.d-b.d);
                    const defs=map2AuthoredSequenceDefs[rangeIndex];
                    const expected=defs.flatMap(def=>def.types);
                    if(expected.length!==inside.length){
                        console.warn('MAP2-21 sequence/group mismatch',rangeIndex,expected.length,inside.length);
                        return;
                    }

                    const buckets=new Map();
                    for(const entry of inside){
                        const type=map2SequenceTypeOf(entry);
                        if(!buckets.has(type))buckets.set(type,[]);
                        buckets.get(type).push(entry);
                    }

                    const slots=[];
                    let slotIndex=0;
                    let stationTake=0;
                    const margin=900;
                    const first=range.from+margin;
                    const last=range.to-margin;
                    defs.forEach((def,sequenceIndex)=>{
                        def.types.forEach((type,localIndex)=>{
                            const bucket=buckets.get(type)||[];
                            const entry=(type==='STATION'&&bucket.length>1)
                                ? ((stationTake++%2===0)?bucket.shift():bucket.pop())
                                : bucket.shift();
                            if(!entry){
                                console.warn('MAP2-21 missing type',type,'for',def.name);
                                return;
                            }
                            const t=inside.length<=1?.5:slotIndex/(inside.length-1);
                            const target=THREE.MathUtils.lerp(first,last,t);
                            const oldD=entry.d;
                            map2MoveBuildingGroupAlongRoute(entry,target);
                            if(Math.abs(oldD-target)>50)reordered++;

                            const laneX=def.x[localIndex];
                            const laneY=def.y[localIndex];
                            for(const root of entry.roots){
                                root.userData.map2SequenceName=def.name;
                                root.userData.map2SequenceIndex=sequenceIndex;
                                root.userData.map2SequenceSlot=localIndex;
                                root.userData.map2SequenceLaneX=laneX;
                                root.userData.map2SequenceLaneY=laneY;
                                root.userData.map2SequenceType=type;
                            }

                            const prev=slots[slots.length-1];
                            if(prev){
                                if(Math.sign(prev.x)!==Math.sign(laneX)&&Math.abs(prev.x-laneX)>=90)laneSwings++;
                                if(Math.abs(prev.y-laneY)>=38)verticalSwings++;
                            }
                            slots.push({
                                distance:target,type,sequence:def.name,
                                sequenceIndex,slot:localIndex,x:laneX,y:laneY,
                                roots:entry.roots.map(r=>r.name)
                            });
                            slotIndex++;
                        });
                    });
                    plan.push({rangeIndex,from:range.from,to:range.to,slots});
                });

                window.starbladeMap2AuthoredSequences={
                    plan,
                    sequenceCount:plan.reduce((n,p)=>n+new Set(p.slots.map(s=>s.sequence)).size,0),
                    reordered,
                    laneSwings,
                    verticalSwings
                };
                map2VisualStageStats.authoredSequences=window.starbladeMap2AuthoredSequences.sequenceCount;
                map2VisualStageStats.sequenceReorderedGroups=reordered;
                map2VisualStageStats.sequenceLaneSwings=laneSwings;
                map2VisualStageStats.sequenceVerticalSwings=verticalSwings;
                return plan;
            };

            // MAP2-22: transition building handoffs.
            // The authored MAP2-21 complexes remain the major beats, but one extra
            // genuine Map4 W05 station is inserted between adjacent beats inside
            // each sequence. This halves the empty flight between real buildings.
            const map2TransitionSafeDistance=(a,b,seed=0)=>{
                const lo=a+(b-a)*.32,hi=a+(b-a)*.68;
                let best=(a+b)*.5,bestClear=-Infinity;
                for(let i=0;i<=8;i++){
                    const t=i/8;
                    const d=THREE.MathUtils.lerp(lo,hi,t);
                    if(map2Segment(d).kind!=='TECH')continue;
                    const gateClear=map2Gates.length
                        ? Math.min(...map2Gates.map(g=>Math.abs(g.distance-d)))
                        : 99999;
                    const edgeClear=Math.min(d-a,b-d);
                    // Prefer positions away from existing authored gate collision,
                    // then favour the midpoint for even visual cadence.
                    const score=Math.min(gateClear,900)+edgeClear*.20-Math.abs(t-.5)*35+(seed%3)*.01;
                    if(score>bestClear){bestClear=score;best=d;}
                }
                return best;
            };

            const map2AddTransitionBuildingHandoffs=()=>{
                const authored=window.starbladeMap2AuthoredSequences;
                if(!authored?.plan?.length)return [];
                const transitions=[];
                let ordinal=0,maxBefore=0;

                for(const range of authored.plan){
                    const slots=range.slots.slice().sort((a,b)=>a.distance-b.distance);
                    for(let i=0;i<slots.length-1;i++){
                        const a=slots[i],b=slots[i+1];
                        // Bridge sequence boundaries too: TECH should feel like one
                        // continuous built environment. Only the actual FAST sectors
                        // are allowed to break the building chain.
                        const gap=b.distance-a.distance;
                        maxBefore=Math.max(maxBefore,gap);
                        const d=map2TransitionSafeDistance(a.distance,b.distance,ordinal);
                        if(map2Segment(d).kind!=='TECH')continue;

                        const midpointX=(a.x+b.x)*.5;
                        const midpointY=(a.y+b.y)*.5;
                        const lateralKick=((ordinal+range.rangeIndex)%2?1:-1)*24;
                        const verticalKick=(ordinal%3===1?-14:(ordinal%3===2?12:0));
                        const x=THREE.MathUtils.clamp(midpointX+lateralKick,-132,132);
                        const y=THREE.MathUtils.clamp(midpointY+verticalKick,-138,72);

                        // This is an actual final Map4 W05 station clone, not a box
                        // or procedural obstacle. The existing source geometry and
                        // materials are reused exactly.
                        const sourceIndex=(ordinal*5+range.rangeIndex*2)%6;
                        const clone=map2CloneExactMap4Station(sourceIndex,d,x,y);
                        clone.name=clone.name+'_HANDOFF_'+ordinal;
                        clone.userData.map2TransitionRoadClone=true;
                        clone.userData.map2TransitionFrom=a.sequence;
                        clone.userData.map2TransitionTo=b.sequence;
                        clone.userData.map2TransitionBoundary=a.sequence!==b.sequence;
                        clone.userData.map2TransitionOrdinal=ordinal;
                        clone.userData.map2SequenceLaneX=x;
                        clone.userData.map2SequenceLaneY=y;
                        clone.traverse(o=>{
                            o.userData.map2TransitionRoadClone=true;
                            o.userData.map2TransitionOrdinal=ordinal;
                        });
                        transitions.push({
                            distance:d,x,y,sourceIndex,
                            sequence:a.sequence,toSequence:b.sequence,
                            boundary:a.sequence!==b.sequence,
                            name:clone.name
                        });
                        ordinal++;
                    }
                }

                window.starbladeMap2TransitionBuildings=transitions;
                map2VisualStageStats.transitionBuildingClones=transitions.length;
                map2VisualStageStats.transitionMaxGapBefore=maxBefore;
                return transitions;
            };

            // MAP2-23: architectural handoff alignment.
            // Buildings no longer only occupy the correct route positions; their
            // complete authored shells are yawed toward the next real opening so
            // entrances, canyons and underpasses visually hand the player forward.
            const map2RotateBuildingGroupAroundRoute=(entry,yaw)=>{
                if(Math.abs(yaw)<.002)return 0;
                const pivot=map2FrameMatrix(entry.d,0,0);
                const delta=pivot.clone()
                    .multiply(new THREE.Matrix4().makeRotationY(yaw))
                    .multiply(pivot.clone().invert());

                for(const root of entry.roots){
                    root.parent?.updateMatrixWorld(true);
                    root.updateMatrixWorld(true);
                    const newWorld=delta.clone().multiply(root.matrixWorld);
                    const parent=root.parent;
                    const local=parent.matrixWorld.clone().invert().multiply(newWorld);
                    local.decompose(root.position,root.quaternion,root.scale);
                    root.matrixAutoUpdate=true;
                    root.updateMatrix();
                    root.updateMatrixWorld(true);
                    root.userData.map2ArchitecturalAligned=true;
                    root.userData.map2ArchitecturalYaw=yaw;
                }
                return Math.abs(yaw);
            };

            const map2ArchitecturalLaneHint=(entry)=>{
                const root=entry.roots.find(r=>
                    Number.isFinite(r.userData?.map2SequenceLaneX)&&
                    Number.isFinite(r.userData?.map2SequenceLaneY)
                );
                return {
                    x:root?.userData?.map2SequenceLaneX||0,
                    y:root?.userData?.map2SequenceLaneY??-55
                };
            };

            // MAP2-24: connected architectural canyons.
            // MAP2-22 inserted a real W05 building between each pair of authored
            // complexes. This pass moves ONLY those transition shells onto the
            // corridor midpoint between their two neighbouring real openings.
            // Macro sequence swings stay intact because core buildings never move.
            const map2LinkTransitionCanyons=()=>{
                const groups=map2LogicalBuildingGroups()
                    .map(entry=>({...entry,hint:map2ArchitecturalLaneHint(entry)}))
                    .filter(entry=>map2Segment(entry.d).kind==='TECH')
                    .sort((a,b)=>a.d-b.d);

                let linked=0,shifted=0,maxShift=0,maxBefore=0,maxAfter=0;
                const links=[];

                const isTransition=entry=>entry.roots.some(r=>r.userData?.map2TransitionRoadClone);

                for(let i=1;i<groups.length-1;i++){
                    const cur=groups[i];
                    if(!isTransition(cur))continue;
                    const prev=groups[i-1],next=groups[i+1];
                    if(isTransition(prev)||isTransition(next))continue;
                    if(map2Segment(prev.d).kind!=='TECH'||map2Segment(next.d).kind!=='TECH')continue;

                    const beforeA=Math.hypot(cur.hint.x-prev.hint.x,cur.hint.y-prev.hint.y);
                    const beforeB=Math.hypot(next.hint.x-cur.hint.x,next.hint.y-cur.hint.y);
                    maxBefore=Math.max(maxBefore,beforeA,beforeB);

                    // Exact midpoint is the architectural handoff spine. Keep only
                    // a tiny alternating offset so adjacent W05 shells do not read
                    // as mechanically copy-pasted.
                    const coreSpan=Math.abs(next.hint.x-prev.hint.x);
                    const bias=coreSpan>150?0:(linked===5?3:((linked%3)-1)*2);
                    const targetX=THREE.MathUtils.clamp((prev.hint.x+next.hint.x)*.5+bias,-128,128);
                    const targetY=THREE.MathUtils.clamp((prev.hint.y+next.hint.y)*.5,-132,72);
                    const dx=targetX-cur.hint.x;
                    const dy=targetY-cur.hint.y;
                    const shift=Math.hypot(dx,dy);

                    if(shift>1){
                        map2MoveRouteBuildingGroup(cur.roots,cur.d,dx,dy);
                        shifted++;
                        maxShift=Math.max(maxShift,shift);
                    }
                    for(const root of cur.roots){
                        root.userData.map2SequenceLaneX=targetX;
                        root.userData.map2SequenceLaneY=targetY;
                        root.userData.map2CanyonLinked=true;
                        root.userData.map2CanyonPrevDistance=prev.d;
                        root.userData.map2CanyonNextDistance=next.d;
                    }
                    cur.hint={x:targetX,y:targetY};

                    const afterA=Math.hypot(targetX-prev.hint.x,targetY-prev.hint.y);
                    const afterB=Math.hypot(next.hint.x-targetX,next.hint.y-targetY);
                    maxAfter=Math.max(maxAfter,afterA,afterB);
                    links.push({
                        distance:cur.d,
                        prevDistance:prev.d,nextDistance:next.d,
                        beforeA,beforeB,afterA,afterB,
                        x:targetX,y:targetY,shift,
                        roots:cur.roots.map(r=>r.name)
                    });
                    linked++;
                }

                window.starbladeMap2ConnectedCanyons={
                    links,linked,shifted,maxShift,maxJumpBefore:maxBefore,maxJumpAfter:maxAfter
                };
                map2VisualStageStats.canyonLinkedTransitions=linked;
                map2VisualStageStats.canyonShiftedTransitions=shifted;
                map2VisualStageStats.canyonMaxLaneShift=maxShift;
                map2VisualStageStats.canyonPredictedMaxJumpBefore=maxBefore;
                map2VisualStageStats.canyonPredictedMaxJumpAfter=maxAfter;
                return links;
            };

            const map2AlignArchitecturalHandoffs=()=>{
                const groups=map2LogicalBuildingGroups()
                    .map(entry=>({...entry,hint:map2ArchitecturalLaneHint(entry)}))
                    .filter(entry=>map2Segment(entry.d).kind==='TECH')
                    .sort((a,b)=>a.d-b.d);

                let aligned=0,yawTurns=0,maxYaw=0,facingPairs=0;
                const records=[];

                for(const seg of MAP2_SEGMENTS.filter(s=>s.kind==='TECH')){
                    const from=seg.from*MAP2_DISTANCE,to=seg.to*MAP2_DISTANCE;
                    const chain=groups.filter(g=>g.d>=from&&g.d<=to).sort((a,b)=>a.d-b.d);
                    for(let i=0;i<chain.length;i++){
                        const cur=chain[i];
                        const prev=chain[Math.max(0,i-1)];
                        const next=chain[Math.min(chain.length-1,i+1)];
                        const dd=Math.max(1,next.d-prev.d);
                        const dx=next.hint.x-prev.hint.x;

                        // The route-local heading points the architecture toward the
                        // next opening. Clamp to keep buildings believable/upright.
                        let yaw=Math.atan2(dx,dd)*2.15;
                        yaw=THREE.MathUtils.clamp(yaw,-THREE.MathUtils.degToRad(18),THREE.MathUtils.degToRad(18));

                        // On strong side-to-side handoffs, toe the two neighbouring
                        // shells slightly toward one another. This creates readable
                        // street/factory canyon relationships instead of parallel rows.
                        const localDx=next.hint.x-cur.hint.x;
                        const localDd=Math.max(1,next.d-cur.d);
                        const localHeading=Math.atan2(localDx,localDd);
                        if(i<chain.length-1&&Math.abs(localDx)>=35){
                            yaw=THREE.MathUtils.clamp(
                                yaw+localHeading*.42,
                                -THREE.MathUtils.degToRad(20),
                                THREE.MathUtils.degToRad(20)
                            );
                            facingPairs++;
                        }

                        const magnitude=map2RotateBuildingGroupAroundRoute(cur,yaw);
                        if(magnitude>.002){
                            aligned++;
                            if(magnitude>=THREE.MathUtils.degToRad(4))yawTurns++;
                            maxYaw=Math.max(maxYaw,magnitude);
                        }
                        for(const root of cur.roots){
                            root.userData.map2ArchitecturalFacingX=next.hint.x;
                            root.userData.map2ArchitecturalFacingDistance=next.d;
                        }
                        records.push({
                            distance:cur.d,x:cur.hint.x,y:cur.hint.y,yaw,
                            roots:cur.roots.map(r=>r.name),
                            transition:cur.roots.some(r=>r.userData?.map2TransitionRoadClone)
                        });
                    }
                }

                window.starbladeMap2ArchitecturalAlignment={
                    groups:records,
                    aligned,
                    yawTurns,
                    maxYawDeg:THREE.MathUtils.radToDeg(maxYaw),
                    facingPairs
                };
                map2VisualStageStats.architecturalAlignedGroups=aligned;
                map2VisualStageStats.architecturalYawTurns=yawTurns;
                map2VisualStageStats.architecturalMaxYawDeg=THREE.MathUtils.radToDeg(maxYaw);
                map2VisualStageStats.architecturalFacingPairs=facingPairs;
                return records;
            };

            const map2OrganizeBuildingsAsRoad=()=>{
                const all=map2ExactBuildingRoots()
                    .filter(root=>{
                        const d=Number(root.userData?.map2TargetDistance);
                        return Number.isFinite(d)&&map2Segment(d).kind==='TECH';
                    });

                // The 67 industrial source children belong to five authored Map4
                // complexes. Keep each complex together; do not scatter its parts.
                const industrialChunks=new Map();
                const groups=[];
                for(const root of all){
                    if(root.userData?.map2ExactMap4IndustrialVisualPart){
                        const k=Number(root.userData.sourceChunk)||0;
                        if(!industrialChunks.has(k))industrialChunks.set(k,[]);
                        industrialChunks.get(k).push(root);
                    }else{
                        groups.push([root]);
                    }
                }
                for(const roots of industrialChunks.values())groups.push(roots);

                const records=[];
                let shifted=0,maxShift=0,shells=0,apertures=0,framedApertures=0;
                groups.sort((a,b)=>{
                    const ad=a.reduce((n,r)=>n+Number(r.userData.map2TargetDistance),0)/a.length;
                    const bd=b.reduce((n,r)=>n+Number(r.userData.map2TargetDistance),0)/b.length;
                    return ad-bd;
                });

                let previous={x:0,y:-55};
                for(const roots of groups){
                    const d=roots.reduce((n,r)=>n+Number(r.userData.map2TargetDistance),0)/roots.length;
                    if(map2Segment(d).kind!=='TECH')continue;

                    // The target is only a continuity hint. First inspect the real
                    // complex and discover an actual pilot-sized hole.
                    const hinted=roots.find(r=>
                        Number.isFinite(r.userData?.map2SequenceLaneX)&&
                        Number.isFinite(r.userData?.map2SequenceLaneY)
                    );
                    const preferred=hinted
                        ? {x:hinted.userData.map2SequenceLaneX,y:hinted.userData.map2SequenceLaneY}
                        : map2BuildingPassageAt(d);
                    const continuity={
                        x:THREE.MathUtils.lerp(preferred.x,previous.x,hinted?.12:.38),
                        y:THREE.MathUtils.lerp(preferred.y,previous.y,hinted?.12:.38)
                    };
                    const found=map2FindBuildingRoadAperture(roots,d,continuity);
                    if(!found.aperture){
                        records.push({
                            d,roots:roots.length,open:false,solids:found.solids,
                            transition:roots.some(r=>r.userData?.map2TransitionRoadClone),
                            rootNames:roots.map(r=>r.name)
                        });
                        continue;
                    }

                    // Align the discovered real hole with the hidden navigation
                    // backbone. The architecture moves; its geometry is untouched.
                    // This is the key inversion from "buildings beside a road" to
                    // "the hole inside the building IS the road".
                    const routeTarget={
                        x:THREE.MathUtils.clamp(continuity.x,-145,145),
                        y:THREE.MathUtils.clamp(continuity.y,-145,95)
                    };
                    const dx=routeTarget.x-found.aperture.x;
                    const dy=routeTarget.y-found.aperture.y;
                    const shift=Math.hypot(dx,dy);
                    if(shift>1){
                        map2MoveRouteBuildingGroup(roots,d,dx,dy);
                        shifted++;
                        maxShift=Math.max(maxShift,shift);
                    }

                    for(const root of roots){
                        root.userData.map2BuildingIsRoad=true;
                        root.userData.map2RoadApertureX=routeTarget.x;
                        root.userData.map2RoadApertureY=routeTarget.y;
                        root.userData.map2RoadApertureSourceX=found.aperture.x;
                        root.userData.map2RoadApertureSourceY=found.aperture.y;
                    }
                    shells+=roots.length;
                    apertures++;
                    if(found.aperture.framed)framedApertures++;
                    previous=routeTarget;
                    records.push({
                        d,roots:roots.length,open:true,solids:found.solids,
                        rootNames:roots.map(r=>r.name),
                        transition:roots.some(r=>r.userData?.map2TransitionRoadClone),
                        sequence:roots[0]?.userData?.map2SequenceName||null,
                        sequenceIndex:roots[0]?.userData?.map2SequenceIndex??null,
                        sequenceSlot:roots[0]?.userData?.map2SequenceSlot??null,
                        sequenceType:roots[0]?.userData?.map2SequenceType||null,
                        sourceX:found.aperture.x,sourceY:found.aperture.y,
                        framed:!!found.aperture.framed,
                        x:routeTarget.x,y:routeTarget.y,shift
                    });
                }

                // Building apertures are the visible course knots. Other systems can
                // query these without treating the old centre spline as visible road.
                const knots=records.filter(r=>r.open)
                    .map(r=>({distance:r.d,x:r.x,y:r.y}))
                    .sort((a,b)=>a.distance-b.distance);
                const coreKnots=records.filter(r=>r.open&&!r.transition)
                    .map(r=>({distance:r.d,x:r.x,y:r.y}))
                    .sort((a,b)=>a.distance-b.distance);
                const transitionKnots=records.filter(r=>r.open&&r.transition)
                    .map(r=>({distance:r.d,x:r.x,y:r.y}))
                    .sort((a,b)=>a.distance-b.distance);

                window.starbladeMap2BuildingRoad={
                    groups:records,
                    knots,
                    coreKnots,
                    transitionKnots,
                    techOnly:true,
                    philosophy:'BUILDINGS_ARE_THE_ROAD'
                };

                let transitionMaxGapAfter=0;
                for(const seg of MAP2_SEGMENTS.filter(s=>s.kind==='TECH')){
                    const from=seg.from*MAP2_DISTANCE,to=seg.to*MAP2_DISTANCE;
                    const ks=knots.filter(k=>k.distance>=from&&k.distance<=to);
                    let prev=from;
                    for(const k of ks){transitionMaxGapAfter=Math.max(transitionMaxGapAfter,k.distance-prev);prev=k.distance;}
                    transitionMaxGapAfter=Math.max(transitionMaxGapAfter,to-prev);
                }

                map2VisualStageStats.transitionBuildingKnots=transitionKnots.length;
                map2VisualStageStats.transitionMaxGapAfter=transitionMaxGapAfter;
                map2VisualStageStats.routeBuildingGroups=records.length;
                map2VisualStageStats.routeBuildingShells=shells;
                map2VisualStageStats.routeBuildingApertures=apertures;
                map2VisualStageStats.routeBuildingShifted=shifted;
                map2VisualStageStats.routeBuildingMaxShift=maxShift;
                map2VisualStageStats.routeBuildingFramedApertures=framedApertures;
                return records;
            };

            // MAP2-25: through-building route modules.
            // A real complex is no longer represented by one centre aperture only.
            // We slice its visible Map4 mass along route depth and keep pilot-sized
            // real openings as entrance / interior / exit anchors. No geometry is
            // generated here: every anchor comes from an existing copied building.
            const map2ThroughApertureKind=a=>{
                if(!a)return 'OPENING';
                if(a.above&&a.below)return 'INTERIOR';
                if(a.above&&(a.left||a.right))return 'UNDERPASS';
                if(a.left&&a.right)return 'ALLEY';
                if((a.left||a.right)&&(a.below||a.above))return 'CANYON';
                return 'OPENING';
            };

            const map2BuildThroughBuildingRouteModules=()=>{
                const road=window.starbladeMap2BuildingRoad;
                if(!road?.groups?.length)return [];

                const logical=map2LogicalBuildingGroups()
                    .filter(g=>map2Segment(g.d).kind==='TECH')
                    .sort((a,b)=>a.d-b.d);
                const records=road.groups.filter(r=>r.open).sort((a,b)=>a.d-b.d);
                const modules=[];
                const moduleAnchors=[];
                let framedAnchors=0,deepModules=0,maxDepth=0;

                const recordAt=d=>records.reduce((best,r)=>
                    Math.abs(r.d-d)<Math.abs(best.d-d)?r:best,records[0]);

                logical.forEach((entry,index)=>{
                    const d=entry.d;
                    const rec=recordAt(d);
                    if(!rec||Math.abs(rec.d-d)>8)return;

                    const prevGap=index?d-logical[index-1].d:1500;
                    const nextGap=index<logical.length-1?logical[index+1].d-d:1500;
                    // Never let one complex own the neighbouring complex's approach.
                    const reach=THREE.MathUtils.clamp(Math.min(prevGap,nextGap)*.34,180,720);
                    const rawOffsets=[-1,-.72,-.42,0,.42,.72,1]
                        .map(v=>Math.round(v*reach));
                    const offsets=[...new Set(rawOffsets)].sort((a,b)=>a-b);
                    const samples=[];

                    for(const off of offsets){
                        const sd=d+off;
                        if(sd<0||sd>MAP2_DISTANCE||map2Segment(sd).kind!=='TECH')continue;
                        const preferred=map2BuildingPassageAt(sd);
                        const found=map2FindBuildingRoadAperture(entry.roots,sd,preferred);
                        if(!found.aperture||found.solids<1)continue;
                        const a=found.aperture;
                        samples.push({
                            distance:sd,offset:off,x:a.x,y:a.y,
                            framed:!!a.framed,directional:a.directional,
                            left:!!a.left,right:!!a.right,above:!!a.above,below:!!a.below,
                            solids:found.solids,kind:map2ThroughApertureKind(a)
                        });
                    }

                    const center=samples.reduce((best,q)=>
                        !best||Math.abs(q.offset)<Math.abs(best.offset)?q:best,null);
                    const neg=samples.filter(q=>q.offset<0).sort((a,b)=>a.offset-b.offset);
                    const pos=samples.filter(q=>q.offset>0).sort((a,b)=>b.offset-a.offset);
                    const entrance=neg.find(q=>q.framed)||neg[0]||null;
                    const exit=pos.find(q=>q.framed)||pos[0]||null;
                    if(!center||!entrance||!exit)return;

                    const depth=exit.distance-entrance.distance;
                    const framedCount=[entrance,center,exit].filter(q=>q.framed).length;
                    if(depth<300||framedCount<2)return;

                    const innerNeg=samples.filter(q=>q.offset<0&&q!==entrance&&q.framed)
                        .sort((a,b)=>Math.abs(a.offset)-Math.abs(b.offset))[0];
                    const innerPos=samples.filter(q=>q.offset>0&&q!==exit&&q.framed)
                        .sort((a,b)=>Math.abs(a.offset)-Math.abs(b.offset))[0];
                    const points=[entrance,innerNeg,center,innerPos,exit]
                        .filter(Boolean)
                        .sort((a,b)=>a.distance-b.distance)
                        .filter((q,i,arr)=>!i||q.distance-arr[i-1].distance>55);

                    const id='MAP2_THROUGH_'+modules.length;
                    points.forEach((q,pointIndex)=>{
                        q.moduleId=id;
                        q.role=pointIndex===0?'ENTRY':
                            pointIndex===points.length-1?'EXIT':
                            Math.abs(q.offset)<80?'CORE':'INTERIOR';
                        q.rootNames=entry.roots.map(r=>r.name);
                        if(q.framed)framedAnchors++;
                        if(Math.abs(q.offset)>70)moduleAnchors.push({...q});
                    });

                    for(const root of entry.roots){
                        root.userData.map2ThroughBuildingModule=id;
                        root.userData.map2ThroughEntrance=entrance.distance;
                        root.userData.map2ThroughExit=exit.distance;
                        root.userData.map2ThroughDepth=depth;
                    }

                    const module={
                        id,centerDistance:d,transition:entry.roots.some(r=>r.userData?.map2TransitionRoadClone),
                        rootNames:entry.roots.map(r=>r.name),
                        entrance:{...entrance},core:{...center},exit:{...exit},
                        points:points.map(q=>({...q})),
                        depth,
                        framedPoints:points.filter(q=>q.framed).length,
                        kind:map2ThroughApertureKind(center)
                    };
                    modules.push(module);
                    if(depth>=700)deepModules++;
                    maxDepth=Math.max(maxDepth,depth);
                });

                // Existing centre apertures stay authoritative at each complex centre.
                // Extra depth anchors bend the road through the real opening tube.
                const enriched=road.knots.map(k=>({...k,source:k.source||'BUILDING_CENTER'}));
                for(const a of moduleAnchors){
                    if(enriched.some(k=>Math.abs(k.distance-a.distance)<55))continue;
                    enriched.push({
                        distance:a.distance,x:a.x,y:a.y,
                        source:'THROUGH_BUILDING',moduleId:a.moduleId,role:a.role,
                        framed:a.framed,kind:a.kind
                    });
                }
                enriched.sort((a,b)=>a.distance-b.distance);
                road.knots=enriched;
                road.throughModules=modules;

                window.starbladeMap2ThroughRoute={
                    philosophy:'BUILDINGS_HAVE_ENTRANCE_INTERIOR_EXIT',
                    modules,
                    moduleAnchors,
                    routeAnchors:enriched,
                    techOnly:true
                };

                map2VisualStageStats.throughBuildingModules=modules.length;
                map2VisualStageStats.throughBuildingAnchors=moduleAnchors.length;
                map2VisualStageStats.throughBuildingFramedAnchors=framedAnchors;
                map2VisualStageStats.throughBuildingDeepModules=deepModules;
                map2VisualStageStats.throughBuildingMaxDepth=maxDepth;
                map2VisualStageStats.throughBuildingRouteKnots=enriched.length;
                return modules;
            };

            // MAP2-25: the copied Map4 architecture is now the real route.
            // Retire old generic Map2 obstacle meshes that physically cross that
            // real entrance/interior/exit tube. Both the obsolete legacy collider
            // and its visible generic mesh leave play; authored gate walls remain.
            // MAP2-26: long industrial building chains.
            // MAP2-25 proved that existing complexes have real entry/interior/exit
            // tubes. This pass fills the remaining open handoff distance ONLY with
            // additional exact Map4 W05 station shells. No procedural road box or
            // placeholder is introduced.
            const map2BridgeSafeDistance=(from,to,target,seed=0)=>{
                let best=target,bestScore=-Infinity;
                const span=Math.max(1,to-from);
                for(const delta of [0,-70,70,-140,140,-210,210]){
                    const d=THREE.MathUtils.clamp(target+delta,from+Math.min(110,span*.12),to-Math.min(110,span*.12));
                    if(map2Segment(d).kind!=='TECH')continue;
                    const gateClear=map2Gates.length?Math.min(...map2Gates.map(g=>Math.abs(g.distance-d))):99999;
                    const edgeClear=Math.min(d-from,to-d);
                    const score=Math.min(gateClear,850)+edgeClear*.18-Math.abs(delta)*.10+(seed%7)*.001;
                    if(score>bestScore){bestScore=score;best=d;}
                }
                return best;
            };

            const map2BridgeModuleFromRoot=(clone,d,targetX,targetY,leftModule,rightModule,ordinal)=>{
                const headingDx=rightModule.entrance.x-leftModule.exit.x;
                const headingDd=Math.max(1,rightModule.entrance.distance-leftModule.exit.distance);
                const yaw=THREE.MathUtils.clamp(
                    Math.atan2(headingDx,headingDd)*1.35,
                    -THREE.MathUtils.degToRad(14),
                    THREE.MathUtils.degToRad(14)
                );
                map2RotateBuildingGroupAroundRoute({d,roots:[clone]},yaw);

                let found=map2FindBuildingRoadAperture([clone],d,{x:targetX,y:targetY});
                if(!found.aperture)return null;
                map2MoveRouteBuildingGroup(
                    [clone],d,
                    targetX-found.aperture.x,
                    targetY-found.aperture.y
                );
                found=map2FindBuildingRoadAperture([clone],d,{x:targetX,y:targetY});
                if(!found.aperture)return null;

                const reach=230;
                const offsets=[-reach,-155,0,155,reach];
                const samples=[];
                for(const off of offsets){
                    const sd=d+off;
                    if(map2Segment(sd).kind!=='TECH')continue;
                    const t=THREE.MathUtils.clamp(
                        (sd-leftModule.exit.distance)/
                        Math.max(1,rightModule.entrance.distance-leftModule.exit.distance),
                        0,1
                    );
                    const preferred={
                        x:THREE.MathUtils.lerp(leftModule.exit.x,rightModule.entrance.x,t),
                        y:THREE.MathUtils.lerp(leftModule.exit.y,rightModule.entrance.y,t)
                    };
                    const q=map2FindBuildingRoadAperture([clone],sd,preferred);
                    if(!q.aperture||q.solids<1)continue;
                    samples.push({
                        distance:sd,offset:off,x:q.aperture.x,y:q.aperture.y,
                        framed:!!q.aperture.framed,
                        directional:q.aperture.directional,
                        left:!!q.aperture.left,right:!!q.aperture.right,
                        above:!!q.aperture.above,below:!!q.aperture.below,
                        solids:q.solids,kind:map2ThroughApertureKind(q.aperture)
                    });
                }

                const center=samples.reduce((best,q)=>
                    !best||Math.abs(q.offset)<Math.abs(best.offset)?q:best,null);
                const neg=samples.filter(q=>q.offset<0).sort((a,b)=>a.offset-b.offset);
                const pos=samples.filter(q=>q.offset>0).sort((a,b)=>b.offset-a.offset);
                const entry=neg.find(q=>q.framed)||neg[0]||null;
                const exit=pos.find(q=>q.framed)||pos[0]||null;
                if(!center||!entry||!exit)return null;
                const depth=exit.distance-entry.distance;
                if(depth<280)return null;

                const points=[entry,center,exit]
                    .sort((a,b)=>a.distance-b.distance)
                    .filter((q,i,arr)=>!i||q.distance-arr[i-1].distance>55);
                if(points.length<3)return null;

                const id='MAP2_CHAIN_BRIDGE_'+ordinal;
                points.forEach((q,i)=>{
                    q.moduleId=id;
                    q.role=i===0?'ENTRY':i===points.length-1?'EXIT':'INTERIOR';
                    q.rootNames=[clone.name];
                    q.source='THROUGH_BUILDING';
                    q.bridge=true;
                });
                clone.userData.map2LongChainBridge=true;
                clone.userData.map2LongChainBridgeOrdinal=ordinal;
                clone.userData.map2ThroughBuildingModule=id;
                clone.userData.map2ThroughEntrance=entry.distance;
                clone.userData.map2ThroughExit=exit.distance;
                clone.userData.map2ThroughDepth=depth;
                clone.userData.map2SequenceLaneX=center.x;
                clone.userData.map2SequenceLaneY=center.y;
                clone.traverse(o=>{
                    o.userData.map2LongChainBridge=true;
                    o.userData.map2LongChainBridgeOrdinal=ordinal;
                });

                return {
                    id,centerDistance:d,transition:false,bridge:true,
                    rootNames:[clone.name],
                    entrance:{...entry},core:{...center},exit:{...exit},
                    points:points.map(q=>({...q})),
                    depth,
                    framedPoints:points.filter(q=>q.framed).length,
                    kind:map2ThroughApertureKind(center)
                };
            };

            const map2SummarizeLongBuildingChains=(route,bridges)=>{
                const modules=route.modules.slice().sort((a,b)=>a.entrance.distance-b.entrance.distance);
                const pairs=[];
                for(let i=0;i<modules.length-1;i++){
                    const a=modules[i],b=modules[i+1];
                    const mid=(a.exit.distance+b.entrance.distance)/2;
                    if(map2Segment(a.exit.distance).kind!=='TECH'||
                       map2Segment(b.entrance.distance).kind!=='TECH'||
                       map2Segment(mid).kind!=='TECH')continue;
                    pairs.push({
                        a:a.id,b:b.id,
                        gap:Math.max(0,b.entrance.distance-a.exit.distance),
                        lateral:Math.abs(b.entrance.x-a.exit.x),
                        vertical:Math.abs(b.entrance.y-a.exit.y)
                    });
                }

                const chains=[];let current=[];
                const flush=()=>{if(current.length){chains.push(current);current=[];}};
                for(const m of modules){
                    if(map2Segment(m.centerDistance).kind!=='TECH'){flush();continue;}
                    if(!current.length){current=[m];continue;}
                    const prev=current[current.length-1];
                    const link=pairs.find(p=>p.a===prev.id&&p.b===m.id);
                    if(link&&link.gap<=700&&link.lateral<=115&&link.vertical<=95)current.push(m);
                    else{flush();current=[m];}
                }
                flush();

                const chainRows=chains.map(c=>({
                    count:c.length,
                    from:c[0].entrance.distance,
                    to:c[c.length-1].exit.distance,
                    span:c[c.length-1].exit.distance-c[0].entrance.distance,
                    bridgeCount:c.filter(m=>m.bridge).length
                })).sort((a,b)=>b.span-a.span);

                const techRanges=MAP2_SEGMENTS.filter(s=>s.kind==='TECH')
                    .map(s=>({from:s.from*MAP2_DISTANCE,to:s.to*MAP2_DISTANCE}));
                let covered=0,total=0;
                for(const range of techRanges){
                    total+=range.to-range.from;
                    const intervals=modules
                        .map(m=>[
                            Math.max(range.from,m.entrance.distance),
                            Math.min(range.to,m.exit.distance)
                        ])
                        .filter(([a,b])=>b>a)
                        .sort((a,b)=>a[0]-b[0]);
                    const merged=[];
                    for(const iv of intervals){
                        const last=merged[merged.length-1];
                        if(last&&iv[0]<=last[1])last[1]=Math.max(last[1],iv[1]);
                        else merged.push([...iv]);
                    }
                    covered+=merged.reduce((n,[a,b])=>n+b-a,0);
                }
                const coveragePct=total?covered/total*100:0;
                const maxGap=pairs.length?Math.max(...pairs.map(p=>p.gap)):0;
                const badLinks=pairs.filter(p=>p.gap>700||p.lateral>115||p.vertical>95).length;
                return {
                    bridges:bridges.length,
                    modules:modules.length,
                    pairs,
                    chains:chainRows,
                    longest:chainRows[0]||null,
                    coveragePct,maxGap,badLinks
                };
            };

            const map2AddLongIndustrialBuildingBridges=()=>{
                const route=window.starbladeMap2ThroughRoute;
                const road=window.starbladeMap2BuildingRoad;
                if(!route?.modules?.length||!road?.knots?.length)return [];

                const base=route.modules.slice().sort((a,b)=>a.entrance.distance-b.entrance.distance);
                const bridgeRequests=[];
                for(let i=0;i<base.length-1;i++){
                    const a=base[i],b=base[i+1];
                    const mid=(a.exit.distance+b.entrance.distance)/2;
                    if(map2Segment(a.exit.distance).kind!=='TECH'||
                       map2Segment(b.entrance.distance).kind!=='TECH'||
                       map2Segment(mid).kind!=='TECH')continue;

                    const gap=Math.max(0,b.entrance.distance-a.exit.distance);
                    const lateral=Math.abs(b.entrance.x-a.exit.x);
                    const vertical=Math.abs(b.entrance.y-a.exit.y);
                    let count=Math.max(
                        Math.max(0,Math.ceil(gap/700)-1),
                        Math.max(0,Math.ceil(lateral/115)-1),
                        Math.max(0,Math.ceil(vertical/95)-1)
                    );
                    if(gap>700&&count===0)count=1;
                    if((lateral>115||vertical>95)&&count===0)count=1;
                    count=Math.min(3,count);
                    if(!count)continue;
                    bridgeRequests.push({a,b,gap,lateral,vertical,count});
                }

                const bridges=[];
                let ordinal=0;
                for(const req of bridgeRequests){
                    for(let j=0;j<req.count;j++){
                        const t=(j+1)/(req.count+1);
                        const rawD=THREE.MathUtils.lerp(req.a.exit.distance,req.b.entrance.distance,t);
                        const d=map2BridgeSafeDistance(
                            req.a.exit.distance,req.b.entrance.distance,rawD,ordinal
                        );
                        if(map2Segment(d).kind!=='TECH')continue;
                        const x=THREE.MathUtils.lerp(req.a.exit.x,req.b.entrance.x,t);
                        const y=THREE.MathUtils.lerp(req.a.exit.y,req.b.entrance.y,t);
                        const sourceIndex=(ordinal*5+j*3)%6;
                        const clone=map2CloneExactMap4Station(sourceIndex,d,x,y);
                        clone.name=clone.name+'_CHAINBRIDGE_'+ordinal;
                        clone.userData.map2LongChainBridge=true;
                        clone.userData.map2LongChainBridgeFrom=req.a.id;
                        clone.userData.map2LongChainBridgeTo=req.b.id;

                        const module=map2BridgeModuleFromRoot(
                            clone,d,x,y,req.a,req.b,ordinal
                        );
                        if(!module){
                            clone.parent?.remove(clone);
                            ordinal++;
                            continue;
                        }
                        bridges.push(module);
                        ordinal++;
                    }
                }

                // All bridge modules are exact copied Map4 stations. Their real
                // aperture points become navigation anchors, but they do not alter
                // the historical 118 MAP2-19/22 base group accounting.
                for(const module of bridges){
                    route.modules.push(module);
                    for(const q of module.points){
                        const knot={
                            distance:q.distance,x:q.x,y:q.y,
                            source:'THROUGH_BUILDING',
                            moduleId:module.id,role:q.role,
                            framed:q.framed,kind:q.kind,bridge:true
                        };
                        route.moduleAnchors.push({...knot});
                        road.knots.push(knot);
                    }
                }
                route.modules.sort((a,b)=>a.entrance.distance-b.entrance.distance);
                road.knots.sort((a,b)=>a.distance-b.distance);
                route.routeAnchors=road.knots;

                const summary=map2SummarizeLongBuildingChains(route,bridges);
                window.starbladeMap2LongBuildingChains=summary;
                window.starbladeMap2ChainBridgeModules=bridges;

                map2VisualStageStats.longChainBridgeClones=bridges.length;
                map2VisualStageStats.longChainBridgeModules=bridges.length;
                map2VisualStageStats.longChainBridgeAnchors=bridges.reduce((n,m)=>n+m.points.length,0);
                map2VisualStageStats.longChainCoveragePct=summary.coveragePct;
                map2VisualStageStats.longChainLongestSpan=summary.longest?.span||0;
                map2VisualStageStats.longChainMaxGapAfter=summary.maxGap;
                map2VisualStageStats.longChainBadLinksAfter=summary.badLinks;

                // Refresh MAP2-25 aggregate telemetry after adding real bridge modules.
                map2VisualStageStats.throughBuildingModules=route.modules.length;
                map2VisualStageStats.throughBuildingAnchors=route.moduleAnchors.length;
                map2VisualStageStats.throughBuildingFramedAnchors=
                    route.modules.reduce((n,m)=>n+m.points.filter(q=>q.framed).length,0);
                map2VisualStageStats.throughBuildingDeepModules=
                    route.modules.filter(m=>m.depth>=700).length;
                map2VisualStageStats.throughBuildingMaxDepth=
                    Math.max(...route.modules.map(m=>m.depth));
                map2VisualStageStats.throughBuildingRouteKnots=road.knots.length;
                return bridges;
            };

            // MAP2-27: retire the obsolete central-road scaffolding.
            // Hard-safety gates remain intact. We only remove old generic CITY_TURN
            // collision/meshes where the route is already physically defined by
            // real Map4 architecture, and hide artificial aperture-corner line
            // guides in long real-building chains.
            const map2RetireLegacyCentralRoadScaffolding=()=>{
                const route=window.starbladeMap2ThroughRoute;
                const chains=window.starbladeMap2LongBuildingChains;
                const building=window.starbladeMap2BuildingColliders||[];
                if(!route?.modules?.length||!chains?.chains?.length)return null;

                const longChains=chains.chains.filter(c=>c.span>=10000);
                const inLongChain=d=>longChains.some(c=>d>=c.from&&d<=c.to);
                const inRealModule=d=>route.modules.some(m=>
                    d>=m.entrance.distance-120&&d<=m.exit.distance+120
                );
                const nearbyBuildingPhysics=d=>building.filter(o=>
                    Math.abs((o.routeProgress??-999999)-d)<=520
                ).length;
                const isGateObstacleName=name=>
                    /^MAP2_(?:HANGAR|GANTRY|DUAL_FACTORY|MACHINE_SLOT)_/.test(name||'');

                const before=map2Obstacles.length;
                const keep=[];
                const retired=[];
                let hiddenMeshes=0,gatePreserved=0;

                for(const obstacle of map2Obstacles){
                    if(obstacle.map2BuildingDerived){keep.push(obstacle);continue;}
                    const d=Number(obstacle.routeProgress);
                    const name=obstacle.mesh?.name||obstacle.name||'';
                    if(isGateObstacleName(name)){
                        gatePreserved++;
                        keep.push(obstacle);
                        continue;
                    }

                    const cityTurn=/^MAP2_CITY_TURN_/.test(name);
                    const replaceable=cityTurn&&Number.isFinite(d)&&
                        map2Segment(d).kind==='TECH'&&
                        inLongChain(d)&&inRealModule(d)&&
                        nearbyBuildingPhysics(d)>=1;

                    if(!replaceable){
                        keep.push(obstacle);
                        continue;
                    }

                    obstacle.active=false;
                    obstacle.map2RetiredForBuildingRoute=true;
                    obstacle.map2RetiredByMAP227=true;
                    if(obstacle.mesh){
                        if(obstacle.mesh.visible!==false)hiddenMeshes++;
                        obstacle.mesh.visible=false;
                        obstacle.mesh.userData.map2RetiredForBuildingRoute=true;
                        obstacle.mesh.userData.map2RetiredByMAP227=true;
                    }
                    retired.push({
                        name,d,
                        buildingPhysicsNearby:nearbyBuildingPhysics(d)
                    });
                }

                map2Obstacles.length=0;
                map2Obstacles.push(...keep);

                let guidesHidden=0;
                const hiddenGuides=[];
                map2CourseGroup.traverse(o=>{
                    if(o.name!=='MAP2_APERTURE_CORNERS'||o.visible===false)return;
                    const d=Number(
                        o.userData?.map2TargetDistance??
                        o.userData?.map2Distance??
                        o.userData?.routeProgress
                    );
                    if(!Number.isFinite(d)||!inLongChain(d))return;
                    // Keep entrance/exit-region hints near TECH boundaries. Deep
                    // inside long real-building chains, architecture itself guides.
                    const seg=map2Segment(d);
                    if(seg.kind!=='TECH')return;
                    const edgeDist=Math.min(
                        ...MAP2_SEGMENTS.filter(sg=>sg.kind==='TECH')
                            .map(sg=>Math.min(
                                Math.abs(d-sg.from*MAP2_DISTANCE),
                                Math.abs(d-sg.to*MAP2_DISTANCE)
                            ))
                    );
                    if(edgeDist<1200)return;

                    const closeModule=route.modules.some(m=>
                        Math.abs(m.centerDistance-d)<=950||
                        (d>=m.entrance.distance-150&&d<=m.exit.distance+150)
                    );
                    if(!closeModule)return;

                    o.visible=false;
                    o.userData.map2RetiredByMAP227=true;
                    o.userData.map2LegacyGuideHidden=true;
                    guidesHidden++;
                    hiddenGuides.push({name:o.name,d});
                });

                // MAP2-25 already published its retirement count. MAP2-27 extends
                // the same explicit accounting instead of silently changing totals.
                const prior=window.starbladeMap2RetiredLegacyObstacles||0;
                const totalRetired=prior+retired.length;
                window.starbladeMap2RetiredLegacyObstacles=totalRetired;
                map2VisualStageStats.throughBuildingRetiredLegacyObstacles=totalRetired;

                const result={
                    philosophy:'REAL_BUILDINGS_REPLACE_LEGACY_CENTRAL_ROAD',
                    before,
                    after:map2Obstacles.length,
                    retired,
                    retiredCount:retired.length,
                    hiddenMeshes,
                    guidesHidden,
                    hiddenGuides,
                    gatePreserved,
                    priorRetired:prior,
                    totalRetired,
                    longChains:longChains.map(c=>({
                        from:c.from,to:c.to,span:c.span,count:c.count
                    }))
                };
                window.starbladeMap2LegacyRoadRetirement=result;

                map2VisualStageStats.legacyRoadTurnsRetired=retired.length;
                map2VisualStageStats.legacyRoadMeshesHidden=hiddenMeshes;
                map2VisualStageStats.legacyApertureGuidesHidden=guidesHidden;
                map2VisualStageStats.legacyRoadObstaclesBefore=before;
                map2VisualStageStats.legacyRoadObstaclesAfter=map2Obstacles.length;
                map2VisualStageStats.legacyRoadGateObstaclesPreserved=gatePreserved;
                return result;
            };

            const map2RetireLegacyObstaclesOnBuildingRoute=()=>{
                const route=window.starbladeMap2ThroughRoute;
                if(!route?.routeAnchors?.length)return 0;
                let retired=0;
                const keep=[];
                for(const obstacle of map2Obstacles){
                    if(obstacle.map2BuildingDerived){keep.push(obstacle);continue;}
                    const d=Number(obstacle.routeProgress);
                    if(!Number.isFinite(d)||map2Segment(d).kind!=='TECH'){
                        keep.push(obstacle);continue;
                    }
                    const hd=obstacle.halfDepth||obstacle.radius||45;
                    const gateProtected=map2Gates.some(g=>
                        Math.abs(g.distance-d)<Math.max(330,hd+260)
                    );
                    if(gateProtected){keep.push(obstacle);continue;}

                    let crosses=false;
                    const from=Math.max(0,d-hd-140);
                    const to=Math.min(MAP2_DISTANCE,d+hd+140);
                    let prev=null;
                    for(let sd=from;sd<=to+1;sd+=70){
                        const qd=Math.min(sd,to);
                        if(map2Segment(qd).kind!=='TECH'){prev=null;continue;}
                        const q=map2BuildingPassageAt(qd);
                        const node={routeProgress:qd,laneX:q.x,laneY:q.y};
                        if(prev&&courseSegmentTouch(obstacle,prev,node,12.5)){
                            crosses=true;break;
                        }
                        prev=node;
                    }
                    if(crosses){
                        obstacle.active=false;
                        obstacle.map2RetiredForBuildingRoute=true;
                        if(obstacle.mesh){
                            obstacle.mesh.visible=false;
                            obstacle.mesh.userData.map2RetiredForBuildingRoute=true;
                        }
                        retired++;
                    }else keep.push(obstacle);
                }
                map2Obstacles.length=0;
                map2Obstacles.push(...keep);
                map2VisualStageStats.throughBuildingRetiredLegacyObstacles=retired;
                window.starbladeMap2RetiredLegacyObstacles=retired;
                return retired;
            };

            const map2BuildPhysicalMap4BuildingObstacles=()=>{
                const roots=map2ExactBuildingRoots();
                const candidates=[];
                const legacySafetySegments=[];
                for(const seg of MAP2_SEGMENTS.filter(s=>s.kind==='TECH')){
                    const start=seg.from*MAP2_DISTANCE,end=seg.to*MAP2_DISTANCE;
                    const gates=map2Gates.filter(g=>g.distance>=start&&g.distance<end);
                    for(let gi=1;gi<gates.length;gi++){
                        const a=gates[gi-1],b=gates[gi];
                        const from=a.distance+a.depth/2+40;
                        const to=b.distance-b.depth/2-40;
                        const run=Math.max(1,to-from);
                        const blend=Math.min(170,run*.16);
                        const smooth=t=>t*t*(3-2*t);
                        for(const p of a.openings){
                            const q=b.openings.slice().sort((u,v)=>
                                Math.hypot(u.x-p.x,u.y-p.y)-Math.hypot(v.x-p.x,v.y-p.y)
                            )[0];
                            if(!q)continue;
                            const nodes=[{routeProgress:from,laneX:p.x,laneY:p.y}];
                            for(let d=from+90;d<to;d+=90){
                                const lane=map2BuildingPassageAt(d);
                                let x=lane.x,y=lane.y;
                                if(d<from+blend){
                                    const t=smooth((d-from)/blend);
                                    x=p.x+(x-p.x)*t;y=p.y+(y-p.y)*t;
                                }
                                if(d>to-blend){
                                    const t=smooth((d-(to-blend))/blend);
                                    x=x+(q.x-x)*t;y=y+(q.y-y)*t;
                                }
                                nodes.push({routeProgress:d,laneX:x,laneY:y});
                            }
                            nodes.push({routeProgress:to,laneX:q.x,laneY:q.y});
                            for(let ni=1;ni<nodes.length;ni++)
                                legacySafetySegments.push([nodes[ni-1],nodes[ni]]);
                        }
                    }
                }
                let legacySafetyRejects=0;
                const seenMeshes=new Set();
                for(const root of roots){
                    const rootD=Number(root.userData.map2TargetDistance);
                    if(!Number.isFinite(rootD)||map2Segment(rootD).kind==='FAST')continue;
                    root.updateMatrixWorld(true);
                    root.traverse(mesh=>{
                        if(!mesh.isMesh||mesh.isInstancedMesh||seenMeshes.has(mesh.uuid))return;
                        seenMeshes.add(mesh.uuid);
                        // Hidden fallback geometry must never receive invisible physics.
                        let visible=true,n=mesh;
                        while(n&&n!==root.parent){visible=visible&&n.visible;n=n.parent;}
                        if(!visible)return;
                        const box=new THREE.Box3().setFromObject(mesh);
                        if(box.isEmpty())return;
                        const initial=map2ProjectedBoxAt(box,rootD);
                        const initialZ=(initial.minZ+initial.maxZ)*.5;
                        const d=rootD+initialZ;
                        if(!Number.isFinite(d)||d<0||d>MAP2_DISTANCE||map2Segment(d).kind!=='TECH')return;
                        // Re-project at the collider's actual route progress. On sharp
                        // bends this keeps the collision centre inside the real mesh.
                        const q=map2ProjectedBoxAt(box,d);
                        const cx=(q.minX+q.maxX)*.5,cy=(q.minY+q.maxY)*.5;
                        let hx=(q.maxX-q.minX)*.5,hy=(q.maxY-q.minY)*.5,hd=(q.maxZ-q.minZ)*.5;
                        // Existing authored gates already handle their own immediate
                        // collision. Use real buildings mainly between those gates.
                        if(map2Gates.some(g=>Math.abs(g.distance-d)<280))return;
                        // Reject rails/lights/small facade trim; retain structural mass.
                        if(hx<30||hy<28||hd<14)return;
                        if(Math.abs(cx)>520||cy<-360||cy>380)return;
                        // An enormous aggregate box can hide real internal openings.
                        // Smaller child masses make much more faithful building physics.
                        if(hx>430||hy>360||hd>500)return;

                        // Pull the collider well inside the rendered mesh. This avoids
                        // the old "invisible box" feeling at rotated/irregular edges.
                        hx=Math.min(215,hx*.78);
                        hy=Math.min(205,hy*.78);
                        hd=Math.min(230,hd*.72);
                        if(hx<22||hy<22||hd<10)return;

                        // Physics must live on the visible building itself. On very
                        // sharp route bends, a route-local projection can drift away
                        // from the source mesh; reject that candidate instead of ever
                        // creating an invisible-feeling collision volume.
                        const physicalFrame=getRaceFrameAtDistance(d);
                        const physicalCenter=physicalFrame.center.clone()
                            .addScaledVector(physicalFrame.right,cx)
                            .addScaledVector(physicalFrame.up,cy);
                        if(box.distanceToPoint(physicalCenter)>80)return;

                        // Preserve the entire authored gate approach volume, not just
                        // the gate centre. A deep building mass whose AABB reaches a
                        // gate can otherwise close GANTRY/dual openings from afar.
                        if(map2Gates.some(g=>Math.abs(g.distance-d)<260+hd))return;

                        const pass=map2BuildingPassageAt(d);
                        const passageHalfX=45,passageHalfY=38;
                        const blocksPassage=
                            Math.abs(cx-pass.x)<hx+passageHalfX&&
                            Math.abs(cy-pass.y)<hy+passageHalfY;
                        if(blocksPassage)return;

                        const roadOverlap=Math.max(0,360-(Math.abs(cx)-hx));
                        if(roadOverlap<=25)return;

                        const safetyProbe={
                            routeProgress:d,laneX:cx,laneY:cy,
                            halfX:hx,halfY:hy,halfDepth:hd,
                            radius:Math.hypot(hx,hy,hd),
                            type:'WRECK_BOX',moveType:'STATIC',active:true
                        };
                        if(legacySafetySegments.some(([sa,sb])=>
                            courseSegmentTouch(safetyProbe,sa,sb,12.5)
                        )){
                            legacySafetyRejects++;
                            return;
                        }

                        const volume=hx*hy*hd;
                        const blocksCentre=Math.abs(cx)<hx+15&&Math.abs(cy)<hy+15;
                        const centrePressure=blocksCentre?(Math.abs(cy)<175?4.4:2.6):1;
                        candidates.push({
                            routeProgress:d,laneX:cx,laneY:cy,
                            halfX:hx,halfY:hy,halfDepth:hd,
                            mesh,root,blocksCentre,
                            score:volume*(1+roadOverlap/360)*centrePressure,
                            passageX:pass.x,passageY:pass.y
                        });
                    });
                }

                // At most two real building masses in each 420 m slice. This keeps
                // the route difficult and three-dimensional without turning it into
                // an accidental solid wall or thousands of tiny collision checks.
                const bins=new Map();
                for(const c of candidates){
                    const key=Math.floor(c.routeProgress/420);
                    if(!bins.has(key))bins.set(key,[]);
                    bins.get(key).push(c);
                }
                const selected=[];
                for(const arr of bins.values()){
                    arr.sort((a,b)=>b.score-a.score);
                    const first=arr[0];
                    if(first)selected.push(first);

                    // Prefer a genuine low/central mass as the second obstacle when
                    // available. This makes some slices require an actual lateral
                    // move instead of letting the player hold x=0 indefinitely.
                    const centreCandidate=arr.find(c=>c!==first&&c.blocksCentre&&Math.abs(c.laneY)<175);
                    const diverseCandidate=arr.find(c=>c!==first&&(
                        Math.sign(c.laneX)!==Math.sign(first.laneX)||
                        Math.abs(c.laneY-first.laneY)>130
                    ));
                    const second=centreCandidate||diverseCandidate;
                    if(second)selected.push(second);
                }
                selected.sort((a,b)=>a.routeProgress-b.routeProgress);

                const physical=[];
                for(const c of selected){
                    const obstacle={
                        routeProgress:c.routeProgress,
                        laneX:c.laneX,laneY:c.laneY,
                        halfX:c.halfX,halfY:c.halfY,halfDepth:c.halfDepth,
                        radius:Math.hypot(c.halfX,c.halfY,c.halfDepth),
                        mesh:c.mesh,
                        type:'WRECK_BOX',moveType:'STATIC',active:true,
                        touchingShips:new Set(),hitTimes:new Map(),
                        map2BuildingDerived:true,
                        sourceRoot:c.root.name,
                        passageX:c.passageX,passageY:c.passageY
                    };
                    map2Obstacles.push(obstacle);
                    physical.push(obstacle);
                    c.mesh.userData.map2PhysicalBuilding=true;
                    c.mesh.userData.map2BuildingCollider=true;
                }
                window.starbladeMap2BuildingColliders=physical;
                const centre=physical.filter(o=>Math.abs(o.laneX)<=150).length;
                const overhead=physical.filter(o=>o.laneY>110).length;
                map2VisualStageStats.map4BuildingColliders=physical.length;
                map2VisualStageStats.map4BuildingColliderBins=bins.size;
                map2VisualStageStats.map4BuildingCenterBlocks=centre;
                map2VisualStageStats.map4BuildingSideBlocks=physical.length-centre;
                map2VisualStageStats.map4BuildingOverheads=overhead;
                map2VisualStageStats.throughBuildingLegacySafetyRejects=legacySafetyRejects;
                return physical;
            };

            // MAP2-08: build an actual industrial district around the physical gates.
            // These meshes are visual context only. The obstacle list below remains the
            // sole authority for collision, so FAST lanes stay physically clear.
            const map2VisualMats={
                floor:H4_MATERIALS.wall.clone(),
                shell:H4_MATERIALS.wall.clone(),
                steel:H4_MATERIALS.steel.clone(),
                dark:H4_MATERIALS.wreck.clone(),
                warm:H4_MATERIALS.steel.clone(),
                pipe:H4_MATERIALS.steel.clone(),
                tank:H4_MATERIALS.wall.clone(),
                service:H4_MATERIALS.wreck.clone(),
                signal:new THREE.MeshBasicMaterial({color:0x74d4dc}),
                signalWarm:new THREE.MeshBasicMaterial({color:0xe59a62})
            };
            map2VisualMats.floor.color.setHex(0x20292f);map2VisualMats.floor.roughness=.88;
            map2VisualMats.shell.color.setHex(0x2c3b43);map2VisualMats.shell.roughness=.78;
            map2VisualMats.steel.color.setHex(0x496573);map2VisualMats.steel.roughness=.64;
            map2VisualMats.dark.color.setHex(0x172126);map2VisualMats.dark.roughness=.86;
            map2VisualMats.warm.color.setHex(0x76584a);map2VisualMats.warm.roughness=.74;
            map2VisualMats.pipe.color.setHex(0x68818b);map2VisualMats.pipe.roughness=.48;map2VisualMats.pipe.metalness=.66;
            map2VisualMats.tank.color.setHex(0x53636a);map2VisualMats.tank.roughness=.68;map2VisualMats.tank.metalness=.38;
            map2VisualMats.service.color.setHex(0x111a1e);map2VisualMats.service.roughness=.84;
            const map2DetailGeos={
                pipe:new THREE.CylinderGeometry(1,1,1,8),
                tank:new THREE.CylinderGeometry(1,1,1,12),
                lamp:new THREE.SphereGeometry(1,6,4)
            };
            const addVisualBlock=(d,x,y,w,h,depth,mat,name)=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(H4_MESHES.structure,mat);
                mesh.scale.set(w,h,depth);mesh.castShadow=false;mesh.receiveShadow=false;
                mesh.userData.map2VisualOnly=true;g.userData.map2VisualOnly=true;g.userData.map2Distance=d;g.name=name;
                g.add(mesh);sectionAt(d).add(g);return g;
            };
            const addVisualStack=(d,x,y,r,h,mat,name)=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(H4_MESHES.tower,mat);
                mesh.scale.set(r,h,r);mesh.userData.map2VisualOnly=true;
                g.userData.map2VisualOnly=true;g.userData.map2Distance=d;g.name=name;g.add(mesh);sectionAt(d).add(g);return g;
            };
            const addVisualPipe=(d,x,y,r,length,mat,name,axis='route')=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(map2DetailGeos.pipe,mat);
                mesh.scale.set(r,length,r);
                if(axis==='route')mesh.rotation.x=Math.PI/2;
                else if(axis==='side')mesh.rotation.z=Math.PI/2;
                mesh.userData.map2VisualOnly=true;g.userData.map2VisualOnly=true;g.userData.map2Distance=d;g.name=name;
                g.add(mesh);sectionAt(d).add(g);return g;
            };
            const addVisualTank=(d,x,y,r,h,mat,name)=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(map2DetailGeos.tank,mat);
                mesh.scale.set(r,h,r);mesh.userData.map2VisualOnly=true;
                g.userData.map2VisualOnly=true;g.userData.map2Distance=d;g.name=name;g.add(mesh);sectionAt(d).add(g);return g;
            };
            const addVisualLamp=(d,x,y,r,mat,name)=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(map2DetailGeos.lamp,mat);
                mesh.scale.setScalar(r);mesh.userData.map2VisualOnly=true;
                g.userData.map2VisualOnly=true;g.userData.map2Distance=d;g.name=name;g.add(mesh);sectionAt(d).add(g);return g;
            };
            for(let d=310,cell=0;d<MAP2_DISTANCE-200;d+=620,cell++){
                const kind=map2Segment(d).kind;
                const tech=kind==='TECH',fast=kind==='FAST';
                if(tech){
                    const deckThickness=58;
                    addVisualBlock(d,0,roadSurfaceY-deckThickness/2,980,deckThickness,690,map2VisualMats.floor,'MAP2_VISUAL_DECK_'+cell);
                    map2VisualStageStats.deckSlabs++;
                    for(const side of [-1,1]){
                        const stagger=((cell*73)%170)-85;
                        const x=side*(520+Math.abs(stagger)*.36);
                        // MAP2-13: no fabricated rectangular factory here.
                        // Exact Map4 station groups are placed after the cadence loop.
                        map2VisualStageStats.sideBlocks+=0;
                        if(cell%2===0){
                            addVisualStack(d-120,side*(655+(cell%3)*38),20,42+(cell%3)*8,390+(cell%4)*70,
                                map2VisualMats.steel,'MAP2_VISUAL_STACK_'+cell+'_'+side);
                            map2VisualStageStats.stacks++;
                        }
                    }
                    if(cell%3===1){
                        addVisualBlock(d,0,286,930,28,92,map2VisualMats.dark,'MAP2_VISUAL_TRUSS_'+cell);
                        addVisualBlock(d,-438,238,34,125,92,map2VisualMats.steel,'MAP2_VISUAL_TRUSS_L_'+cell);
                        addVisualBlock(d,438,238,34,125,92,map2VisualMats.steel,'MAP2_VISUAL_TRUSS_R_'+cell);
                        map2VisualStageStats.trusses++;
                    }
                    // MAP2-09: secondary industrial language. All pieces stay outside
                    // the flight aperture and are visual-only so collision remains MAP2-08 safe.
                    if(cell%2===0){
                        for(const side of [-1,1]){
                            addVisualPipe(d-80,side*(455+(cell%3)*22),105+(cell%4)*24,18,520,
                                map2VisualMats.pipe,'MAP2_PIPE_'+cell+'_'+side);
                            map2VisualStageStats.pipeRuns++;
                        }
                    }
                    if(cell%3===0){
                        for(const side of [-1,1]){
                            addVisualTank(d+125,side*(650+(cell%4)*24),-80,72+(cell%3)*8,250+(cell%5)*22,
                                cell%6===0?map2VisualMats.warm:map2VisualMats.tank,
                                'MAP2_TANK_'+cell+'_'+side);
                            map2VisualStageStats.tanks++;
                        }
                    }
                    if(cell%4===1){
                        for(const side of [-1,1]){
                            addVisualBlock(d-135,side*(505+(cell%3)*30),185,118,66,150,
                                map2VisualMats.service,'MAP2_ROOF_UNIT_'+cell+'_'+side);
                            addVisualPipe(d-135,side*(505+(cell%3)*30),225,10,120,
                                map2VisualMats.pipe,'MAP2_ROOF_VENT_'+cell+'_'+side,'vertical');
                            map2VisualStageStats.roofUnits++;
                        }
                    }
                    if(cell%5===2){
                        for(const side of [-1,1]){
                            addVisualBlock(d+60,side*420,128,82,22,410,map2VisualMats.steel,
                                'MAP2_CATWALK_'+cell+'_'+side);
                            addVisualBlock(d-110,side*420,68,22,120,24,map2VisualMats.dark,
                                'MAP2_CATWALK_SUPPORT_'+cell+'_'+side);
                            map2VisualStageStats.catwalks++;
                        }
                    }
                    if(cell%6===3){
                        for(const side of [-1,1]){
                            addVisualLamp(d-210,side*398,205,9,
                                side<0?map2VisualMats.signal:map2VisualMats.signalWarm,
                                'MAP2_SERVICE_LIGHT_'+cell+'_'+side);
                            map2VisualStageStats.signals++;
                        }
                    }
                    // MAP2: amber industrial service rails mark the roofline as scenery;
                    // cyan opening lights show the traversable architecture. No altitude punishment.
                    if(cell%2===0){
                        for(const side of [-1,1]){
                            addVisualBlock(d+145,side*418,220,76,8,250,map2VisualMats.signalWarm,
                                'MAP2_ROOFLINE_RAIL_'+cell+'_'+side);
                            map2VisualStageStats.rooflineRails++;
                        }
                    }
                }else if(fast && cell%2===0){
                    // Full-throttle zone stays open: no black silhouette placeholders.
                    map2VisualStageStats.fastMarkers+=2;
                }else if(kind==='LINK' && cell%3===0){
                    // LINK scenery is supplied by exact Map4 station clones below.
                    map2VisualStageStats.sideBlocks+=0;
                }
            }
            // MAP2-14: use the real Map4 W05 stations as the dominant road architecture.
            // Keep the two full-throttle FAST zones clear, but cover the remaining course
            // with frequent station copies so the player flies through an industrial city,
            // not past isolated decorative boxes.
            const exactCloneTargets=[8500];
            for(let d=12000;d<MAP2_DISTANCE-3200;d+=3600){
                if(map2Segment(d).kind!=='FAST')exactCloneTargets.push(d);
            }
            let exactCloneOrdinal=0;
            exactCloneTargets.forEach((d,i)=>{
                // Most primary stations sit directly on the road centreline. A minority
                // is nudged slightly left/right to avoid a mechanically repeated tunnel.
                const phase=i%5;
                const side=(i===0||phase===0||phase===2||phase===4)?0:(phase===1?-140:140);
                map2CloneExactMap4Station(exactCloneOrdinal++%6,d,side,-18);

                // Every fourth non-opening anchor gets a second genuine Map4 station.
                // These flank copies overlap the road envelope rather than sitting in
                // the far background, creating the dense "between buildings" feeling.
                if(i>0&&i%4===0){
                    const flankD=d+760;
                    if(flankD<MAP2_DISTANCE-2500&&map2Segment(flankD).kind!=='FAST'){
                        const flankSide=(i%8===0?-360:360);
                        map2CloneExactMap4Station(exactCloneOrdinal++%6,flankD,flankSide,-28);
                    }
                }
            });

            // Add full Map4 city districts between industrial stretches. Each city copy
            // spans roughly two kilometres of authored urban fabric, so keep generous
            // separation and never let its centre or shoulders overlap a FAST segment.
            const cityDistrictTargets=[];
            for(let seed=24500;seed<MAP2_DISTANCE-9000;seed+=30000){
                let d=seed;
                for(let tries=0;tries<8;tries++,d+=1800){
                    const clear=[d-1800,d,d+1800].every(x=>
                        x>4000&&x<MAP2_DISTANCE-4000&&map2Segment(x).kind!=='FAST');
                    if(clear){cityDistrictTargets.push(d);break;}
                }
            }
            cityDistrictTargets.forEach((d,i)=>{
                const side=(i%3===0?0:(i%2?-110:110));
                map2CloneExactMap4CityDistrict(d,side,-8);
            });

            // Transfer the remaining building-like Map4 landmarks once each.
            // Natural mesa/crash/wreck landmarks are intentionally excluded.
            const remainingMap4Buildings=[
                ['MAP4_STONEGATE_1950',40500,180],
                ['MAP4_OBSERVATION_10100',29500,-90],
                ['MAP4_REFINERY_17200',46500,120],
                ['MAP4_FACTORY_23800',65500,0],
                ['MAP4_POWER_31600',80500,-120],
                ['MAP4_OUTPOST_36200',101500,0],
                ['MAP4_SPACEPORT_42600',132500,110],
                ['MAP4_LAUNCH_48300',159000,0]
            ];
            remainingMap4Buildings.forEach(([name,seed,side])=>{
                const d=map2FindNonFastStructureTarget(seed,1100);
                if(d!==null)map2CloneExactMap4Landmark(name,d,side,-12);
            });

            // The final Map4 sector has a separate family of detailed corridor
            // buildings. Bring the whole authored set as one exact structural cluster.
            const finalCorridorTarget=map2FindNonFastStructureTarget(151000,2600);
            if(finalCorridorTarget!==null)
                map2CloneExactMap4FinalCorridor(finalCorridorTarget,0,-18);

            // Paste all 985 meshes from the final Map4 industrial visual group once.
            map2CloneExactMap4IndustrialVisualParts();
            const addSolid=(d,x,y,w,h,depth,mat,kind)=>{
                const g=makeCourseLocalGroup(d,x,y);
                const mesh=new THREE.Mesh(H4_MESHES.structure,mat);mesh.scale.set(w,h,depth);
                g.add(mesh);g.name='MAP2_'+kind;
                sectionAt(d).add(g);
                map2Obstacles.push({routeProgress:d,laneX:x,laneY:y,halfX:w/2,halfY:h/2,halfDepth:depth/2,
                    radius:Math.hypot(w,h)/2,mesh:g,type:'WRECK_BOX',moveType:'STATIC',active:true,
                    touchingShips:new Set(),hitTimes:Object.create(null)});
                return mesh;
            };
            // MAP2-06: low-key physical corner cues, mounted only in Map2's own course.
            // No luminous rectangle, no HUD panel, no collision geometry.
            const apertureCueMat=new THREE.LineBasicMaterial({
                color:0x94b9bf,transparent:true,opacity:.66,depthTest:true,depthWrite:false
            });
            let apertureGuideCount=0;
            function addApertureCue(d,depth,opening,index){
                const halfX=Math.max(0,opening.hx-7),halfY=Math.max(0,opening.hy-7);
                const tip=Math.min(22,halfX*.26,halfY*.26);
                const points=[];
                for(const sx of [-1,1])for(const sy of [-1,1]){
                    points.push(new THREE.Vector3(sx*halfX,sy*halfY,0),
                        new THREE.Vector3(sx*(halfX-tip),sy*halfY,0),
                        new THREE.Vector3(sx*halfX,sy*halfY,0),
                        new THREE.Vector3(sx*halfX,sy*(halfY-tip),0));
                }
                const guide=makeCourseLocalGroup(d-depth/2-6,opening.x,opening.y);
                const lines=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),apertureCueMat);
                lines.name='MAP2_APERTURE_CORNERS';
                lines.userData={visualOnly:true,nonColliding:true,openingIndex:index,routeProgress:d};
                guide.add(lines);sectionAt(d).add(guide);
                // Two low cyan lamps make the safe underside legible without drawing
                // a giant ring or rectangle around the opening.
                const safeD=d-depth/2-12;
                for(const sx of [-1,1]){
                    addVisualLamp(safeD,opening.x+sx*Math.max(12,halfX-10),
                        opening.y-Math.max(12,halfY-10),7,map2VisualMats.signal,
                        'MAP2_SAFE_APERTURE_'+index+'_'+apertureGuideCount+'_'+sx);
                    map2VisualStageStats.safeApertureLights++;
                }
                apertureGuideCount++;
            }
            const detailMat=H4_MATERIALS.steel;
            const gateKinds=['HANGAR','GANTRY','DUAL_FACTORY','MACHINE_SLOT'];
            const kitCounts=[0,0,0,0];
            const kitBounds=h4Vis02Kits.map(geo=>{
                const b=new THREE.Box3().setFromBufferAttribute(geo.attributes.position);
                return {size:b.getSize(new THREE.Vector3()),center:b.getCenter(new THREE.Vector3())};
            });
            // Read-only Map4 VIS02 meshes: fit machinery into the front fifth of each solid pier.
            // Solid backing is visible, and the collision envelope remains conservative.
            function mountKit(mesh,style){
                const bounds=kitBounds[style];
                const detail=new THREE.Mesh(h4Vis02Kits[style],h4Vis02Mat);
                detail.scale.set(.82/bounds.size.x,.84/bounds.size.y,.20/bounds.size.z);
                detail.position.set(-bounds.center.x*detail.scale.x,-bounds.center.y*detail.scale.y,.40-bounds.center.z*detail.scale.z);
                detail.name='MAP2_REUSED_H4_KIT_'+style;detail.userData.map2KitStyle=style;
                mesh.material=mesh.material.clone();mesh.material.visible=false;
                mesh.add(detail);kitCounts[style]++;
            }
            // MAP2-05: a spacious entry, then alternating compression/recovery.
            // Gate spacing is deterministic and independent of pilot performance.
            const spacing=[1900,1550,1800,1500,2050,1650,1850,1550];
            let serial=0;
            for(const seg of MAP2_SEGMENTS.filter(s=>s.kind==='TECH')){
                let local=0;
                for(let d=seg.from*MAP2_DISTANCE+1050;d<seg.to*MAP2_DISTANCE-900;){
                    const i=serial++,stage=local++;
                    // Actual physical obstacles occupy three fifths of the 720-wide route.
                    const style=i%4,kind=gateKinds[style];
                    const center=[0,-42,0,42][style],left=center-216,right=center+216,low=-218,high=216;
                    const depth=[210,180,255,310][style];
                    const openings=style===2?
                        [{x:-105,y:-38,hx:76,hy:85},{x:105,y:-38,hx:76,hy:85}]:
                        [{x:center+[0,-18,0,12][style],y:[-40,-90,0,-15][style],hx:[94,100,0,72][style],hy:[83,110,0,64][style]}];
                    // First three structures after each fast stretch are more forgiving.
                    if(stage<3){for(const gap of openings){gap.hx+=style===2?5:12;gap.hy+=8;}}
                    const primary=openings[style===2&&Math.floor(i/4)%2?1:0];
                    const opening=primary.x,oy=primary.y,hx=primary.hx,hy=primary.hy;
                    // Disjoint solid columns and lintels, with actual empty openings.
                    // Gantry omits the bottom sill: a genuine open underpass.
                    const panels=[];
                    let cursor=left;
                    for(const gap of openings){
                        const a=gap.x-gap.hx,b=gap.x+gap.hx;
                        if(a>cursor)panels.push([cursor,a,low,high,'PIER']);
                        if(gap.y+gap.hy<high)panels.push([a,b,gap.y+gap.hy,high,'BEAM']);
                        if(style!==1&&gap.y-gap.hy>low)panels.push([a,b,low,gap.y-gap.hy,'SILL']);
                        cursor=b;
                    }
                    if(cursor<right)panels.push([cursor,right,low,high,'PIER']);
                    for(let j=0;j<panels.length;j++){
                        const [a,b,c,e,role]=panels[j];
                        const mesh=addSolid(d,(a+b)/2,(c+e)/2,b-a,e-c,depth,
                            role==='BEAM'?H4_MATERIALS.steel:deckMat,kind+'_'+i+'_'+role+'_'+j);
                        if(role==='PIER')mountKit(mesh,style);
                        else h4ArchitecturalDetail(mesh,'building');
                    }
                    // MAP2-08: long factory envelope is visual-only. The short physical
                    // gate stays conservative so curved routes between gates remain valid.
                    const visualTunnelDepth=[680,540,760,620][style];
                    addVisualBlock(d,-318,8,150,480,visualTunnelDepth,map2VisualMats.dark,
                        'MAP2_GATE_SHELL_L_'+i);
                    addVisualBlock(d,318,8,150,480,visualTunnelDepth,map2VisualMats.dark,
                        'MAP2_GATE_SHELL_R_'+i);
                    addVisualBlock(d,0,292,790,104,visualTunnelDepth,map2VisualMats.shell,
                        'MAP2_GATE_SHELL_TOP_'+i);
                    map2VisualStageStats.sideBlocks+=2;map2VisualStageStats.trusses++;
                    if(style===0){
                        for(const z of [-220,220]){
                            addVisualBlock(d+z,-350,35,34,430,42,map2VisualMats.steel,'MAP2_HANGAR_RIB_L_'+i+'_'+z);
                            addVisualBlock(d+z,350,35,34,430,42,map2VisualMats.steel,'MAP2_HANGAR_RIB_R_'+i+'_'+z);
                            map2VisualStageStats.gateDetails+=2;
                        }
                        addVisualBlock(d-70,-510,55,190,540,360,map2VisualMats.shell,'MAP2_HANGAR_TOWER_L_'+i);
                        addVisualBlock(d+70,510,55,190,540,360,map2VisualMats.shell,'MAP2_HANGAR_TOWER_R_'+i);
                        map2VisualStageStats.silhouetteTowers+=2;
                    }else if(style===1){
                        addVisualPipe(d,0,350,16,690,map2VisualMats.pipe,'MAP2_GANTRY_PIPE_A_'+i,'side');
                        addVisualPipe(d,0,382,11,690,map2VisualMats.pipe,'MAP2_GANTRY_PIPE_B_'+i,'side');
                        addVisualBlock(d-35,-500,95,120,650,250,map2VisualMats.steel,'MAP2_GANTRY_PYLON_L_'+i);
                        addVisualBlock(d+35,500,95,120,650,250,map2VisualMats.steel,'MAP2_GANTRY_PYLON_R_'+i);
                        map2VisualStageStats.gateDetails+=2;map2VisualStageStats.silhouetteTowers+=2;
                    }else if(style===2){
                        addVisualTank(d-180,-455,-70,64,250,map2VisualMats.tank,'MAP2_DUAL_TANK_L_'+i);
                        addVisualTank(d+180,455,-70,64,250,map2VisualMats.tank,'MAP2_DUAL_TANK_R_'+i);
                        addVisualPipe(d,-455,90,12,420,map2VisualMats.pipe,'MAP2_DUAL_PIPE_L_'+i);
                        addVisualPipe(d,455,90,12,420,map2VisualMats.pipe,'MAP2_DUAL_PIPE_R_'+i);
                        addVisualBlock(d-150,-585,20,210,480,420,map2VisualMats.warm,'MAP2_DUAL_FACTORY_MASS_L_'+i);
                        addVisualBlock(d+150,585,20,210,480,420,map2VisualMats.shell,'MAP2_DUAL_FACTORY_MASS_R_'+i);
                        map2VisualStageStats.gateDetails+=4;map2VisualStageStats.silhouetteTowers+=2;
                    }else{
                        for(const side of [-1,1])for(const y of [150,205,260]){
                            addVisualBlock(d+side*105,side*292,y,82,16,54,map2VisualMats.dark,
                                'MAP2_SLOT_FIN_'+i+'_'+side+'_'+y);
                            map2VisualStageStats.gateDetails++;
                        }
                        addVisualBlock(d-110,-455,70,135,600,330,map2VisualMats.dark,'MAP2_SLOT_MACHINE_L_'+i);
                        addVisualBlock(d+110,455,70,135,600,330,map2VisualMats.dark,'MAP2_SLOT_MACHINE_R_'+i);
                        addVisualBlock(d,0,420,760,34,210,map2VisualMats.steel,'MAP2_SLOT_CROWN_'+i);
                        map2VisualStageStats.silhouetteTowers+=2;map2VisualStageStats.gateDetails++;
                    }
                    map2Gates.push({distance:d,mode:'CENTER_ONLY',laneX:opening,laneY:oy,clearX:hx,clearY:hy,
                        kind,depth,openings,flowStage:stage<3?'ENTRY':'TECH'});
                    openings.forEach((gap,n)=>addApertureCue(d,depth,gap,n));
                    // Actual route curvature determines paired city walls.
                    const frameBefore=getRaceFrameAtDistance(d-650),frameAfter=getRaceFrameAtDistance(d+650);
                    const turnAngle=frameBefore.tangent.angleTo(frameAfter.tangent);
                    const turnCross=frameBefore.tangent.x*frameAfter.tangent.z-frameBefore.tangent.z*frameAfter.tangent.x;
                    const turnSign=Math.sign(turnCross)||1;
                    if(turnAngle>.095||i%7===1){
                        for(const side of [-1,1]){
                            const m=addSolid(d-430,side*306,-18,82,400,180,detailMat,'CITY_TURN_'+i);
                            h4ArchitecturalDetail(m,'tower');
                        }
                    }
                    // MAP2-10: visual composition around sharp turns. Physical CITY_TURN
                    // walls remain the only collider change from earlier milestones.
                    if(turnAngle>.095){
                        for(const offset of [-690,-430,-170]){
                            for(const side of [-1,1]){
                                const outer=side===turnSign;
                                const x=side*(505+(outer?70:0));
                                const h=(outer?620:470)+((i+offset)%3)*35;
                                addVisualBlock(d+offset,x,30,outer?190:155,h,260,
                                    outer?map2VisualMats.shell:map2VisualMats.dark,
                                    'MAP2_CHOKE_WALL_'+i+'_'+offset+'_'+side);
                                map2VisualStageStats.chokeWalls++;
                            }
                        }
                        const towerSide=turnSign;
                        addVisualStack(d-540,towerSide*720,40,58,660,map2VisualMats.steel,'MAP2_TURN_TOWER_'+i);
                        addVisualBlock(d-510,towerSide*610,315,250,26,330,map2VisualMats.steel,'MAP2_TURN_FRAME_'+i);
                        addVisualLamp(d-500,towerSide*470,280,12,map2VisualMats.signalWarm,'MAP2_TURN_BEACON_A_'+i);
                        addVisualLamp(d-500,towerSide*750,280,12,map2VisualMats.signalWarm,'MAP2_TURN_BEACON_B_'+i);
                        map2VisualStageStats.silhouetteTowers++;map2VisualStageStats.turnFrames++;
                    }
                    // Reuse the original purple reward mesh and its independent collection record.
                    if(i%3===0&&itemBoxes.length){
                        const source=itemBoxes[0],g=source.mesh.clone(true);
                        const at=d+depth/2+105;
                        const frame=makeCourseLocalGroup(at,opening,oy);
                        g.position.copy(frame.position);g.quaternion.copy(frame.quaternion);
                        sectionAt(at).add(g);
                        const spin=g.children[0],core=spin.children[0];
                        map2Items.push({id:'MAP2-ITEM-'+i,routeProgress:at,laneX:opening,laneY:oy,
                            radius:source.radius,mesh:g,claimed:new Set(),spin,edge:g.children[1],core});
                    }
                    d+=stage<3?[2100,1950,1850][stage]:spacing[(stage-3)%spacing.length];
                }
            }
            // MAP2-20: close the multi-kilometre gaps first. Existing Map4
            // complexes are re-spaced into two continuous TECH building chains.
            map2CompactBuildingRoadChains();

            // MAP2-21: replace the uniform repeated rhythm with authored sequences
            // built only from the existing real Map4 groups.
            map2ArrangeAuthoredBuildingSequences();

            // MAP2-22: insert genuine Map4 stations between adjacent authored
            // building beats so the visible road hands off building-to-building.
            map2AddTransitionBuildingHandoffs();

            // MAP2-24: pull each real W05 handoff shell onto the midpoint corridor
            // between its two neighbouring core complexes. Core buildings stay put,
            // so authored macro turns survive while micro-gaps become one canyon.
            map2LinkTransitionCanyons();

            // MAP2-23: rotate complete real building shells toward the next opening.
            // This removes the parallel/roadside-building read and creates connected
            // architectural canyons without altering source geometry or materials.
            map2AlignArchitecturalHandoffs();

            // MAP2-19: after canyon linking + architectural orientation, re-scan each
            // real shell and place the route through its actual surviving opening.
            map2OrganizeBuildingsAsRoad();

            // MAP2-25: expand each suitable real complex from a single centre
            // aperture into entrance/interior/exit route anchors before physics is
            // derived, so collision preservation follows the real through-building tube.
            map2BuildThroughBuildingRouteModules();

            // MAP2-26: fill the remaining long/violent EXIT->ENTRY handoffs with
            // exact Map4 W05 buildings, then turn those buildings into real
            // entrance/interior/exit modules as well.
            map2AddLongIndustrialBuildingBridges();

            // MAP2-25: remove obsolete generic road obstacles that conflict with
            // the now-denser real building route before deriving Map4 collision.
            map2RetireLegacyObstaclesOnBuildingRoute();

            // MAP2-27: retire obsolete decorative road architecture. Only roots
            // explicitly authored by the old Map2 visual helpers are eligible.
            // Do not touch exact Map4 clones, hard safety gates, items or patrol cues.
            const map2RetireLegacyRoadVisuals=()=>{
                const modules=window.starbladeMap2ThroughRoute.modules;
                const chains=window.starbladeMap2LongBuildingChains.chains||[];
                const covered=d=>modules.some(m=>d>=m.entrance.distance-240&&d<=m.exit.distance+240)||
                    chains.some(c=>c.span>=10000&&d>=c.from&&d<=c.to);
                const counts={deck:0,tunnel:0,secondary:0,total:0,retainedOpenDeck:0};
                const retired=[];
                const tunnel=/^MAP2_(?:GATE_SHELL_|HANGAR_RIB_|HANGAR_TOWER_|GANTRY_PIPE_|GANTRY_PYLON_|DUAL_FACTORY_MASS_|DUAL_TANK_|DUAL_PIPE_|SLOT_FIN_|SLOT_MACHINE_|SLOT_CROWN_|VISUAL_TRUSS_|CHOKE_WALL_|TURN_FRAME_|TURN_TOWER_)/;
                const secondary=/^MAP2_(?:VISUAL_STACK_|PIPE_|TANK_|ROOF_UNIT_|ROOF_VENT_|CATWALK_|CATWALK_SUPPORT_)/;
                for(const section of map2Sections){
                    for(const root of section.children.slice()){
                        if(!root.userData?.map2VisualOnly)continue;
                        const d=root.userData.map2Distance;
                        if(!Number.isFinite(d))continue;
                        const deck=root.name.startsWith('MAP2_VISUAL_DECK_');
                        if(map2Segment(d).kind!=='TECH'){
                            if(deck)counts.retainedOpenDeck++;
                            continue;
                        }
                        let kind=null;
                        if(deck)kind='deck';
                        else if(covered(d)&&tunnel.test(root.name))kind='tunnel';
                        else if(covered(d)&&secondary.test(root.name))kind='secondary';
                        if(!kind)continue;
                        // These are non-colliding helper groups; detach the complete
                        // group, not individual meshes, so no ghost visual remains.
                        retired.push({name:root.name,d,kind});
                        section.remove(root);
                        counts[kind]++;counts.total++;
                    }
                }
                window.starbladeMap2LegacyRoadCleanup={...counts,retired};
                Object.assign(map2VisualStageStats,{
                    retiredRoadDecks:counts.deck,retiredFakeTunnels:counts.tunnel,
                    retiredSecondaryRoadVisuals:counts.secondary,
                    retiredLegacyRoadVisuals:counts.total,retainedOpenRoadDecks:counts.retainedOpenDeck
                });
            };
            map2RetireLegacyRoadVisuals();


            // MAP2-28: turn the longest real Map4 building chains into authored
            // architectural chicanes. The established MAP2-19 building-road groups
            // remain the authoritative backbone; we relocate whole real complexes,
            // then propagate the same smooth displacement into every through-building
            // and bridge module between them. No placeholder road/building is created.
            const map2AuthorArchitecturalChicaneChains=()=>{
                const route=window.starbladeMap2ThroughRoute;
                const chains=window.starbladeMap2LongBuildingChains;
                const road=window.starbladeMap2BuildingRoad;
                if(!route?.modules?.length||!chains?.chains?.length||!road?.groups?.length||!road?.knots?.length)return null;

                const roots=map2ExactBuildingRoots();
                const rootByName=new Map(roots.map(r=>[r.name,r]));
                const selectedChains=chains.chains
                    .filter(c=>c.span>=10000)
                    .slice(0,6);
                const movedRootNames=new Set();
                const movedModuleIds=new Set();
                const groupShiftByRoot=new Map();
                const chainShiftRows=[];
                const moved=[];
                const chainRows=[];
                let maxLateralShift=0,maxVerticalShift=0;

                const gateClearance=d=>map2Gates.length
                    ?Math.min(...map2Gates.map(g=>Math.abs(g.distance-d)))
                    :99999;
                const techEdgeClearance=d=>{
                    const seg=MAP2_SEGMENTS.find(s=>
                        s.kind==='TECH'&&d>=s.from*MAP2_DISTANCE&&d<=s.to*MAP2_DISTANCE
                    );
                    if(!seg)return 0;
                    return Math.min(d-seg.from*MAP2_DISTANCE,seg.to*MAP2_DISTANCE-d);
                };
                const shiftPoint=(p,dx,dy)=>{
                    if(!p)return;
                    p.x+=dx;p.y+=dy;
                };
                const clampTarget=(desired,base,prev,continuity,maxMove,lo,hi)=>{
                    let min=Math.max(lo,base-maxMove);
                    let max=Math.min(hi,base+maxMove);
                    if(Number.isFinite(prev)){
                        min=Math.max(min,prev-continuity);
                        max=Math.min(max,prev+continuity);
                    }
                    if(min>max){
                        const fallback=Number.isFinite(prev)
                            ?THREE.MathUtils.clamp(base,prev-continuity,prev+continuity)
                            :base;
                        return THREE.MathUtils.clamp(fallback,lo,hi);
                    }
                    return THREE.MathUtils.clamp(desired,min,max);
                };

                // 1) Author a continuous macro path on the existing real building
                // groups. Adjacent groups inside 2.5 km are explicitly constrained to
                // <=66 lateral / <=51 vertical separation, preserving MAP2-25 handoffs.
                selectedChains.forEach((chain,chainIndex)=>{
                    const groups=(road.groups||[])
                        .filter(g=>g.open&&g.d>=chain.from&&g.d<=chain.to&&map2Segment(g.d).kind==='TECH')
                        .sort((a,b)=>a.d-b.d);
                    if(groups.length<2)return;

                    let prev=null;
                    const shifts=[];
                    for(let i=0;i<groups.length;i++){
                        const g=groups[i];
                        const t=groups.length<=1?.5:i/(groups.length-1);
                        const edgeEnvelope=Math.pow(Math.max(0,Math.sin(Math.PI*t)),.78);
                        const gateBlend=THREE.MathUtils.clamp((gateClearance(g.d)-180)/520,0,1);
                        const techBlend=THREE.MathUtils.clamp((techEdgeClearance(g.d)-120)/620,0,1);
                        const envelope=(i===0||i===groups.length-1)?0:edgeEnvelope*gateBlend*techBlend;

                        const phase=chainIndex*.173;
                        const desiredX=THREE.MathUtils.lerp(
                            g.x,
                            178*Math.sin((t*2.25+phase)*Math.PI*2),
                            envelope*.86
                        );
                        const desiredY=THREE.MathUtils.lerp(
                            g.y,
                            -68+72*Math.sin((t*2.70+phase*.73)*Math.PI*2),
                            envelope*.76
                        );
                        const linked=prev&&g.d-prev.d<=2500;
                        const targetX=clampTarget(
                            desiredX,g.x,linked?prev.x:NaN,66,145,-220,220
                        );
                        const targetY=clampTarget(
                            desiredY,g.y,linked?prev.y:NaN,51,64,-170,85
                        );
                        const dx=targetX-g.x,dy=targetY-g.y;

                        const groupRoots=(g.rootNames||[]).map(n=>rootByName.get(n)).filter(Boolean);
                        if(groupRoots.length&&(Math.abs(dx)>1||Math.abs(dy)>1)){
                            map2MoveRouteBuildingGroup(groupRoots,g.d,dx,dy);
                            for(const r of groupRoots){
                                movedRootNames.add(r.name);
                                groupShiftByRoot.set(r.name,{dx,dy,d:g.d,chainIndex});
                                r.userData.map2ArchitecturalChicane=true;
                                r.userData.map2ArchitecturalChicaneChain=chainIndex;
                                r.userData.map2ArchitecturalChicaneShiftX=dx;
                                r.userData.map2ArchitecturalChicaneShiftY=dy;
                                if(Number.isFinite(r.userData.map2SequenceLaneX))r.userData.map2SequenceLaneX+=dx;
                                if(Number.isFinite(r.userData.map2SequenceLaneY))r.userData.map2SequenceLaneY+=dy;
                            }
                        }else{
                            for(const r of groupRoots)groupShiftByRoot.set(r.name,{dx,dy,d:g.d,chainIndex});
                        }

                        g.x=targetX;g.y=targetY;
                        g.map2ArchitecturalChicane=true;
                        g.chicaneChain=chainIndex;

                        // The centre building knot is the MAP2-19 authoritative
                        // passage and must move exactly with the real complex.
                        for(const k of road.knots){
                            if(k.source==='THROUGH_BUILDING')continue;
                            if(Math.abs(k.distance-g.d)>1)continue;
                            k.x=targetX;k.y=targetY;
                            k.map2ArchitecturalChicane=true;
                            k.chicaneChain=chainIndex;
                        }

                        shifts.push({d:g.d,dx,dy,x:targetX,y:targetY});
                        prev={d:g.d,x:targetX,y:targetY};
                        maxLateralShift=Math.max(maxLateralShift,Math.abs(dx));
                        maxVerticalShift=Math.max(maxVerticalShift,Math.abs(dy));
                    }
                    chainShiftRows.push({chainIndex,from:chain.from,to:chain.to,span:chain.span,shifts});
                });

                const interpolatedShiftAt=(d,chainRow)=>{
                    const s=chainRow?.shifts||[];
                    if(!s.length)return {dx:0,dy:0};
                    if(d<=s[0].d)return {dx:s[0].dx,dy:s[0].dy};
                    if(d>=s[s.length-1].d)return {dx:s[s.length-1].dx,dy:s[s.length-1].dy};
                    let lo=0,hi=s.length-1;
                    while(lo+1<hi){
                        const mid=(lo+hi)>>1;
                        if(s[mid].d<=d)lo=mid;else hi=mid;
                    }
                    const a=s[lo],b=s[hi];
                    const t=THREE.MathUtils.clamp((d-a.d)/Math.max(1,b.d-a.d),0,1);
                    return {
                        dx:THREE.MathUtils.lerp(a.dx,b.dx,t),
                        dy:THREE.MathUtils.lerp(a.dy,b.dy,t)
                    };
                };

                // 2) Propagate the macro displacement into every through-building
                // module. Base modules inherit their own complex shift; inserted exact
                // bridge modules interpolate between neighbouring real complexes.
                const modules=route.modules.slice().sort((a,b)=>a.centerDistance-b.centerDistance);
                for(const module of modules){
                    const chainRow=chainShiftRows.find(c=>module.centerDistance>=c.from&&module.centerDistance<=c.to);
                    if(!chainRow)continue;

                    const direct=(module.rootNames||[])
                        .map(n=>groupShiftByRoot.get(n))
                        .filter(Boolean);
                    let dx,dy;
                    if(direct.length){
                        dx=direct.reduce((n,q)=>n+q.dx,0)/direct.length;
                        dy=direct.reduce((n,q)=>n+q.dy,0)/direct.length;
                    }else{
                        ({dx,dy}=interpolatedShiftAt(module.centerDistance,chainRow));
                    }
                    if(Math.abs(dx)<1&&Math.abs(dy)<1)continue;

                    const moduleRoots=(module.rootNames||[]).map(n=>rootByName.get(n)).filter(Boolean);
                    const rootsToMove=moduleRoots.filter(r=>!movedRootNames.has(r.name));
                    if(rootsToMove.length){
                        map2MoveRouteBuildingGroup(rootsToMove,module.centerDistance,dx,dy);
                        for(const r of rootsToMove){
                            movedRootNames.add(r.name);
                            r.userData.map2ArchitecturalChicane=true;
                            r.userData.map2ArchitecturalChicaneChain=chainRow.chainIndex;
                            r.userData.map2ArchitecturalChicaneShiftX=dx;
                            r.userData.map2ArchitecturalChicaneShiftY=dy;
                            if(Number.isFinite(r.userData.map2SequenceLaneX))r.userData.map2SequenceLaneX+=dx;
                            if(Number.isFinite(r.userData.map2SequenceLaneY))r.userData.map2SequenceLaneY+=dy;
                        }
                    }

                    shiftPoint(module.entrance,dx,dy);
                    shiftPoint(module.core,dx,dy);
                    shiftPoint(module.exit,dx,dy);
                    module.points.forEach(p=>shiftPoint(p,dx,dy));
                    module.chicane=true;
                    module.chicaneChain=chainRow.chainIndex;
                    module.chicaneShiftX=dx;
                    module.chicaneShiftY=dy;
                    movedModuleIds.add(module.id);

                    for(const k of road.knots){
                        if(k.moduleId!==module.id)continue;
                        k.x+=dx;k.y+=dy;
                        k.map2ArchitecturalChicane=true;
                        k.chicaneChain=chainRow.chainIndex;
                    }
                    for(const k of route.moduleAnchors){
                        if(k.moduleId!==module.id)continue;
                        k.x+=dx;k.y+=dy;
                        k.map2ArchitecturalChicane=true;
                        k.chicaneChain=chainRow.chainIndex;
                    }

                    maxLateralShift=Math.max(maxLateralShift,Math.abs(dx));
                    maxVerticalShift=Math.max(maxVerticalShift,Math.abs(dy));
                    moved.push({
                        id:module.id,chainIndex:chainRow.chainIndex,d:module.centerDistance,
                        dx,dy,x:module.core.x,y:module.core.y,
                        roots:moduleRoots.map(r=>r.name)
                    });
                }

                // 3) Summarize the actual flown module path after all moves.
                for(const chainRow of chainShiftRows){
                    const mm=moved.filter(m=>m.chainIndex===chainRow.chainIndex).sort((a,b)=>a.d-b.d);
                    if(!mm.length)continue;
                    let priorSign=0,directionChanges=0,left=0,right=0;
                    for(const m of mm){
                        const sign=m.x<-55?-1:m.x>55?1:0;
                        if(sign<0)left++;
                        if(sign>0)right++;
                        if(sign&&priorSign&&sign!==priorSign)directionChanges++;
                        if(sign)priorSign=sign;
                    }
                    chainRows.push({
                        chainIndex:chainRow.chainIndex,from:chainRow.from,to:chainRow.to,span:chainRow.span,
                        candidates:mm.length,moved:mm.length,left,right,directionChanges,
                        firstMoved:mm[0].d,lastMoved:mm[mm.length-1].d
                    });
                }

                road.knots.sort((a,b)=>a.distance-b.distance);
                route.routeAnchors=road.knots;
                road.map2ArchitecturalChicaneFlow=true;
                route.map2ArchitecturalChicaneFlow=true;

                const summary={
                    philosophy:'REAL_MAP4_BUILDINGS_FORM_LONG_CHICANES',
                    selectedChains:selectedChains.length,
                    activeChains:chainRows.length,
                    movedModules:movedModuleIds.size,
                    movedRoots:movedRootNames.size,
                    maxLateralShift,maxVerticalShift,
                    leftModules:moved.filter(m=>m.x<-55).length,
                    rightModules:moved.filter(m=>m.x>55).length,
                    directionChanges:chainRows.reduce((n,r)=>n+r.directionChanges,0),
                    longestMovedSpan:chainRows.reduce((mx,r)=>
                        Math.max(mx,(r.lastMoved??r.from)-(r.firstMoved??r.from)),0),
                    chains:chainRows,
                    moved
                };
                window.starbladeMap2ArchitecturalChicanes=summary;
                Object.assign(map2VisualStageStats,{
                    architecturalChicaneChains:summary.activeChains,
                    architecturalChicaneModules:summary.movedModules,
                    architecturalChicaneRoots:summary.movedRoots,
                    architecturalChicaneMaxLateralShift:summary.maxLateralShift,
                    architecturalChicaneMaxVerticalShift:summary.maxVerticalShift,
                    architecturalChicaneDirectionChanges:summary.directionChanges,
                    architecturalChicaneLongestSpan:summary.longestMovedSpan
                });
                return summary;
            };
            map2AuthorArchitecturalChicaneChains();

            // MAP2-29B: modular structural ground
            // MAP2-29: grounded architectural route.
            // The copied Map4 buildings are no longer allowed to hover around a
            // straight visual road. Their own local structural bases define a
            // smoothed ground profile; small vertical corrections seat each complex
            // onto that profile, while short industrial foundation/connector slabs
            // fill only the architecture-to-architecture handoffs. This is NOT a
            // replacement asphalt ribbon: the buildings remain the route.
            const map2GroundArchitecturalRoute=()=>{
                const road=window.starbladeMap2BuildingRoad;
                const route=window.starbladeMap2ThroughRoute;
                if(!road?.groups?.length||!road?.knots?.length||!route?.modules?.length)return null;

                const roots=map2ExactBuildingRoots();
                const rootByName=new Map(roots.map(r=>[r.name,r]));
                const rows=[];
                const median=arr=>{
                    if(!arr.length)return NaN;
                    const a=arr.slice().sort((x,y)=>x-y);
                    const m=(a.length-1)/2,lo=Math.floor(m),hi=Math.ceil(m);
                    return (a[lo]+a[hi])*.5;
                };
                const percentile=(arr,p)=>{
                    if(!arr.length)return NaN;
                    const a=arr.slice().sort((x,y)=>x-y);
                    return a[Math.min(a.length-1,Math.max(0,Math.round((a.length-1)*p)))];
                };

                // 1) Measure the REAL copied building mass instead of trusting the
                // clone origin. A low percentile ignores one-off hanging pipes,
                // antennae and deep decorative fragments.
                for(const g of road.groups.slice().sort((a,b)=>a.d-b.d)){
                    if(!g.open||map2Segment(g.d).kind!=='TECH')continue;
                    const groupRoots=(g.rootNames||[]).map(n=>rootByName.get(n)).filter(Boolean);
                    if(!groupRoots.length)continue;
                    const solids=map2CollectRouteSolids(groupRoots,g.d);
                    if(!solids.length)continue;
                    const lows=solids.map(q=>q.minY).filter(Number.isFinite);
                    const minXs=solids.map(q=>q.minX).filter(Number.isFinite);
                    const maxXs=solids.map(q=>q.maxX).filter(Number.isFinite);
                    const minZs=solids.map(q=>q.minZ).filter(Number.isFinite);
                    const maxZs=solids.map(q=>q.maxZ).filter(Number.isFinite);
                    const baseBefore=percentile(lows,.18);
                    if(!Number.isFinite(baseBefore))continue;
                    rows.push({
                        g,roots:groupRoots,d:g.d,x:g.x,y:g.y,baseBefore,
                        minX:Math.min(...minXs),maxX:Math.max(...maxXs),
                        minZ:Math.min(...minZs),maxZ:Math.max(...maxZs)
                    });
                }
                if(rows.length<2)return null;

                // 2) Derive a local SUPPORT datum from neighbouring real building
                // bases, but DO NOT move the copied building shell or the flight tube.
                // MAP2-25/28 already authored a flyable entrance/interior/exit path.
                // Grounding is visual/structural: foundations rise to the existing
                // architecture instead of dragging architecture up/down to a road.
                let grounded=0,movedGroups=0,maxVerticalCorrection=0,maxRawFloatGap=0,maxResidualSupport=0;
                for(const row of rows){
                    const neighbours=rows.filter(q=>
                        map2Segment(q.d).kind==='TECH'&&Math.abs(q.d-row.d)<=2600
                    );
                    const localMedian=median(neighbours.map(q=>q.baseBefore));
                    const neighbourFloor=Number.isFinite(localMedian)?localMedian:row.baseBefore;

                    // Always keep support below the building. Limit its depth so an
                    // isolated source fragment never creates a kilometre-high plinth.
                    let target=Math.min(
                        row.baseBefore-24,
                        neighbourFloor-12,
                        row.y-96
                    );
                    target=Math.max(target,row.baseBefore-170);

                    row.rawGround=target;
                    row.targetGround=target;
                    row.dy=0;
                    row.baseAfter=row.baseBefore;
                    row.supportGap=Math.max(24,row.baseAfter-row.targetGround);
                    grounded++;
                    maxRawFloatGap=Math.max(maxRawFloatGap,row.supportGap);

                    for(const root of row.roots){
                        root.userData.map2GroundedArchitecture=true;
                        root.userData.map2GroundShiftY=0;
                        root.userData.map2GroundBaseY=row.baseAfter;
                        root.userData.map2GroundTargetY=row.targetGround;
                    }
                }

                // Deliberately no route/root Y mutation here. This keeps the exact
                // MAP2-25 building handoffs, MAP2-28 chicane tube and AI navigation
                // unchanged while the new structural bases remove the floating look.

                // 3) Kill any remaining straight TECH road surface helper. MAP2-27
                // already removed the known deck class; this catches older aliases.
                const legacySurface=/(?:VISUAL_DECK|ROAD_SURFACE|ASPHALT|PAVEMENT|TRACK_SURFACE|LANE_STRIP|CENTER_STRIP)/i;
                let extraStraightSurfacesRemoved=0;
                for(const section of map2Sections){
                    for(const root of section.children.slice()){
                        if(!root.userData?.map2VisualOnly)continue;
                        if(root.name?.startsWith('MAP2_ARCH_'))continue;
                        const d=Number(root.userData?.map2Distance??root.userData?.map2TargetDistance??root.userData?.routeProgress);
                        if(!Number.isFinite(d)||map2Segment(d).kind!=='TECH')continue;
                        if(!legacySurface.test(root.name||''))continue;
                        section.remove(root);
                        extraStraightSurfacesRemoved++;
                    }
                }

                // 4) Structural ground comes from the architecture footprint, not
                // from a road ribbon. Each complex gets a local foundation touching
                // its measured base. Short staggered plates bridge only nearby
                // building handoffs and follow the actual chicane x/y.
                // MAP2-29B: modular structural ground.
                // A single giant slab under every complex read like a replacement road.
                // Split the support into compact pads positioned under the measured
                // architectural footprint, and keep inter-building links narrow.
                let foundations=0,foundationPads=0,connectors=0;
                const foundationRows=[];
                rows.forEach((row,i)=>{
                    const rawW=THREE.MathUtils.clamp(row.maxX-row.minX,220,900);
                    const rawD=THREE.MathUtils.clamp(row.maxZ-row.minZ,260,900);
                    const cols=THREE.MathUtils.clamp(Math.ceil(rawW/520),1,2);
                    const depthRows=THREE.MathUtils.clamp(Math.ceil(rawD/650),1,2);
                    const padW=THREE.MathUtils.clamp((rawW/cols)*.64,180,330);
                    const padD=THREE.MathUtils.clamp((rawD/depthRows)*.64,220,360);
                    const minX=THREE.MathUtils.clamp(row.minX,-620,620);
                    const maxX=THREE.MathUtils.clamp(row.maxX,-620,620);
                    const minZ=THREE.MathUtils.clamp(row.minZ,-360,360);
                    const maxZ=THREE.MathUtils.clamp(row.maxZ,-360,360);
                    const supportH=THREE.MathUtils.clamp(Math.max(28,row.supportGap+24),28,190);
                    const supportY=row.baseAfter-supportH*.50;
                    let pads=0;

                    for(let rz=0;rz<depthRows;rz++){
                        const localZ=depthRows===1?(minZ+maxZ)*.5:
                            THREE.MathUtils.lerp(minZ+padD*.42,maxZ-padD*.42,rz);
                        let d=row.d+localZ;
                        if(d<0||d>MAP2_DISTANCE||map2Segment(d).kind!=='TECH')d=row.d;

                        for(let cx=0;cx<cols;cx++){
                            const x=cols===1?(minX+maxX)*.5:
                                THREE.MathUtils.lerp(minX+padW*.42,maxX-padW*.42,cx);
                            const g=addVisualBlock(
                                d,x,supportY,
                                padW,supportH,padD,
                                ((i+cx+rz)%4===0)?map2VisualMats.shell:map2VisualMats.dark,
                                'MAP2_ARCH_FOUNDATION_'+i+'_'+rz+'_'+cx
                            );
                            g.userData.map2ArchitecturalGround=true;
                            g.userData.map2GroundPad=true;
                            g.userData.map2GroundGroup=i;
                            g.userData.map2GroundTop=row.baseAfter;
                            g.userData.map2GroundTarget=row.targetGround;
                            g.userData.map2Distance=d;
                            foundationPads++;pads++;
                        }
                    }

                    foundationRows.push({
                        d:row.d,x:row.x,base:row.baseAfter,target:row.targetGround,
                        width:rawW,depth:rawD,height:supportH,pads
                    });
                    foundations++;
                });

                for(let i=0;i<rows.length-1;i++){
                    const a=rows[i],b=rows[i+1];
                    const gap=b.d-a.d;
                    if(gap<520||gap>1750)continue;
                    if(map2Segment((a.d+b.d)*.5).kind!=='TECH')continue;

                    // One or two short service bridges, never a continuous road strip.
                    const count=1;
                    for(let j=1;j<=count;j++){
                        const t=j/(count+1);
                        const d=THREE.MathUtils.lerp(a.d,b.d,t);
                        if(map2Segment(d).kind!=='TECH')continue;
                        const q=map2BuildingPassageAt(d);
                        const ground=THREE.MathUtils.lerp(a.baseAfter,b.baseAfter,t);
                        const w=THREE.MathUtils.clamp(170+Math.abs(b.x-a.x)*.20,170,250);
                        const depth=THREE.MathUtils.clamp(gap/(count+1)*.34,170,300);
                        const g=addVisualBlock(
                            d,q.x,ground-14,
                            w,20,depth,
                            ((i+j)%3===0)?map2VisualMats.shell:map2VisualMats.dark,
                            'MAP2_ARCH_CONNECTOR_'+i+'_'+j
                        );
                        g.userData.map2ArchitecturalGround=true;
                        g.userData.map2BuildingConnector=true;
                        g.userData.map2Distance=d;
                        connectors++;
                    }
                }

                // Re-scan after additions: no legacy straight TECH road surface may
                // survive. Foundations/connectors are intentionally excluded.
                const remainingStraight=[];
                for(const section of map2Sections){
                    for(const root of section.children){
                        if(root.name?.startsWith('MAP2_ARCH_'))continue;
                        const d=Number(root.userData?.map2Distance??root.userData?.map2TargetDistance??root.userData?.routeProgress);
                        if(!Number.isFinite(d)||map2Segment(d).kind!=='TECH')continue;
                        if(root.userData?.map2VisualOnly&&legacySurface.test(root.name||''))
                            remainingStraight.push({name:root.name,d});
                    }
                }

                // Connection quality is measured on the actual building route knots,
                // after grounding, not on the old centre spline.
                const techKnots=road.knots.filter(k=>map2Segment(k.distance).kind==='TECH')
                    .slice().sort((a,b)=>a.distance-b.distance);
                let maxVerticalHandoff=0,badVerticalHandoffs=0;
                for(let i=1;i<techKnots.length;i++){
                    const a=techKnots[i-1],b=techKnots[i];
                    if(b.distance-a.distance>2500)continue;
                    const dy=Math.abs(b.y-a.y);
                    maxVerticalHandoff=Math.max(maxVerticalHandoff,dy);
                    if(dy>92)badVerticalHandoffs++;
                }

                const summary={
                    philosophy:'BUILDING_BASES_DEFINE_GROUND_NO_ASPHALT_RIBBON',
                    measuredGroups:rows.length,groundedGroups:grounded,movedGroups,
                    foundations,foundationPads,connectors,
                    maxVerticalCorrection,maxRawFloatGap,maxResidualSupport,
                    extraStraightSurfacesRemoved,
                    remainingStraightSurfaces:remainingStraight.length,
                    remainingStraight,
                    maxVerticalHandoff,badVerticalHandoffs,
                    foundationsData:foundationRows,
                    groups:rows.map(r=>({
                        d:r.d,x:r.x,y:r.y,baseBefore:r.baseBefore,baseAfter:r.baseAfter,
                        targetGround:r.targetGround,dy:r.dy,supportGap:r.supportGap,
                        roots:r.roots.map(x=>x.name)
                    }))
                };
                window.starbladeMap2GroundedArchitecture=summary;
                Object.assign(map2VisualStageStats,{
                    groundedArchitectureGroups:grounded,
                    architectureMovedGroups:movedGroups,
                    architectureFoundations:foundations,
                    architectureFoundationPads:foundationPads,
                    architectureConnectors:connectors,
                    architectureMaxVerticalCorrection:maxVerticalCorrection,
                    architectureMaxRawFloatGap:maxRawFloatGap,
                    architectureMaxResidualSupport:maxResidualSupport,
                    architectureStraightSurfacesRemoved:extraStraightSurfacesRemoved,
                    architectureStraightSurfacesRemaining:remainingStraight.length,
                    architectureMaxVerticalHandoff:maxVerticalHandoff,
                    architectureBadVerticalHandoffs:badVerticalHandoffs
                });
                return summary;
            };
            map2GroundArchitecturalRoute();


            // MAP2-35: architectural decision sightlines.
            // Multi-route choices must read from the architecture itself, not from
            // floating arrows or a painted road. After the full course exists, toe
            // the real Map4 shells framing SPLIT_GATE / MULTI_HUB complexes slightly
            // outward. Every accepted change must preserve ALL validated branches.
            const map2ShapeDecisionSightlines=()=>{
                const play=window.starbladeMap2PlayablePassages;
                const physical=window.starbladeMap2BuildingColliders||[];
                const gap=window.starbladeMap2GapBlockSystem;
                if(!play?.complexes?.length||!gap?.blocks?.length||!physical.length)return null;

                const roots=map2ExactBuildingRoots();
                const rootByName=new Map(roots.map(r=>[r.name,r]));
                let shapedRoots=0,rejectedRoots=0,maxYaw=0;
                const rows=[];

                const refreshCollider=o=>{
                    const root=rootByName.get(o.sourceRoot);
                    if(!root||!o.mesh)return;
                    root.updateMatrixWorld(true);
                    const box=new THREE.Box3().setFromObject(o.mesh);
                    if(box.isEmpty())return;
                    const d=Number(o.routeProgress);
                    if(!Number.isFinite(d))return;
                    const q=map2ProjectedBoxAt(box,d);
                    o.laneX=(q.minX+q.maxX)*.5;
                    o.laneY=(q.minY+q.maxY)*.5;
                    o.halfX=Math.min(215,Math.max(22,(q.maxX-q.minX)*.5*.78));
                    o.halfY=Math.min(205,Math.max(22,(q.maxY-q.minY)*.5*.78));
                    o.halfDepth=Math.min(230,Math.max(10,(q.maxZ-q.minZ)*.5*.72));
                    o.radius=Math.hypot(o.halfX,o.halfY,o.halfDepth);
                };
                const refreshRoot=name=>{
                    physical.filter(o=>o.sourceRoot===name).forEach(refreshCollider);
                };
                const routeBlocked=complex=>{
                    for(const passage of complex.passages){
                        const nodes=passage.nodes;
                        for(let i=1;i<nodes.length;i++){
                            if(physical.some(o=>o.active!==false&&
                                courseSegmentTouch(o,nodes[i-1],nodes[i],10.5)))
                                return true;
                        }
                    }
                    return false;
                };

                // MAP2-38: guard the primary through-building route as well as
                // alternate branches. Match the independent MAP2-28 audit,
                // including all colliders (not just those tagged active).
                const primarySegments=[];
                for(const m of (window.starbladeMap2ThroughRoute?.modules||[]).filter(m=>m.chicane)){
                    let prev=null;
                    for(let d=m.entrance.distance;d<=m.exit.distance+1;d+=70){
                        const dd=Math.min(d,m.exit.distance);
                        const q=map2BuildingPassageAt(dd);
                        const node={routeProgress:dd,laneX:q.x,laneY:q.y};
                        if(prev)primarySegments.push({id:m.id,a:prev,b:node});
                        prev=node;
                    }
                }
                const primaryBlocked=()=>new Set(primarySegments.filter(v=>
                    physical.some(o=>courseSegmentTouch(o,v.a,v.b,12.5))).map(v=>v.id));
                const preexistingPrimary=primaryBlocked();
                let primaryRejected=0;
                const primaryRejections=[];
                for(const complex of play.complexes){
                    const block=gap.blocks.find(b=>b.id===complex.id);
                    if(!block)continue;
                    const blockRoots=block.rootNames.map(n=>rootByName.get(n)).filter(Boolean);
                    const accepted=[];
                    blockRoots.forEach((root,ri)=>{
                        // MULTI_HUB gets a little more visual fan than SPLIT_GATE.
                        const base=complex.passages.length>=3?5.2:3.8;
                        const laneHint=Number(root.userData?.map2SequenceLaneX ??
                                              root.userData?.map2RoadApertureX ?? 0);
                        // If both roots share a near-zero hint, alternate signs.
                        const sign=Math.abs(laneHint)>22?Math.sign(laneHint):(ri%2?1:-1);
                        // Outward toe: left mass opens left, right mass opens right.
                        const old=root.quaternion.clone();
                        const colliderState=physical.filter(o=>o.sourceRoot===root.name).map(o=>({
                            o,fields:Object.fromEntries(['laneX','laneY','halfX','halfY','halfDepth','radius'].map(k=>[k,o[k]]))
                        }));
                        const restore=()=>{
                            root.quaternion.copy(old);
                            root.updateMatrix();root.updateMatrixWorld(true);
                            colliderState.forEach(({o,fields})=>Object.assign(o,fields));
                        };
                        let deg=0;
                        for(const factor of [1,.5,.25]){
                            restore();
                            const candidate=sign*base*factor;
                            root.rotateY(THREE.MathUtils.degToRad(candidate));
                            root.updateMatrix();root.updateMatrixWorld(true);
                            refreshRoot(root.name);
                            const mainHits=[...primaryBlocked()].filter(id=>!preexistingPrimary.has(id));
                            if(mainHits.length){
                                primaryRejected++;
                                primaryRejections.push({root:root.name,yaw:candidate,modules:mainHits});
                                continue;
                            }
                            if(play.complexes.some(routeBlocked))continue;
                            deg=candidate;
                            break;
                        }
                        if(!deg){
                            restore();
                            rejectedRoots++;
                            return;
                        }
                        root.userData.map2DecisionSightline=true;
                        root.userData.map2DecisionSightlineYawDeg=deg;
                        root.userData.map2DecisionComplex=complex.id;
                        accepted.push({name:root.name,yawDeg:deg});
                        shapedRoots++;
                        maxYaw=Math.max(maxYaw,Math.abs(deg));
                    });

                    const focus=complex.focusDistance;
                    const branchCenters=complex.passages.map(p=>p.nodes[
                        Math.floor(p.nodes.length/2)
                    ]);
                    let minSeparation=Infinity;
                    for(let i=0;i<branchCenters.length;i++)
                        for(let j=i+1;j<branchCenters.length;j++)
                            minSeparation=Math.min(minSeparation,Math.hypot(
                                branchCenters[i].laneX-branchCenters[j].laneX,
                                branchCenters[i].laneY-branchCenters[j].laneY
                            ));
                    if(!Number.isFinite(minSeparation))minSeparation=0;
                    // Decision lead is deliberately not identical everywhere.
                    const lead=complex.passages.length>=3?
                        THREE.MathUtils.clamp(block.span*.31,240,520):
                        THREE.MathUtils.clamp(block.span*.26,190,430);
                    complex.decisionLeadDistance=Math.max(block.from,focus-lead);
                    complex.minBranchSeparation=minSeparation;
                    const revealDistance=focus-complex.decisionLeadDistance;
                    complex.sightlineClass=
                        revealDistance>=340?'WIDE_READ':
                        revealDistance>=220?'CLEAR_SPLIT':'LATE_REVEAL';
                    complex.revealDistance=revealDistance;
                    complex.sightlineRoots=accepted;
                    rows.push({
                        id:complex.id,passages:complex.passages.length,
                        roots:blockRoots.length,accepted:accepted.length,
                        minBranchSeparation:minSeparation,sightlineClass:complex.sightlineClass,
                        decisionLeadDistance:complex.decisionLeadDistance,revealDistance:complex.revealDistance,
                        yaws:accepted.map(x=>x.yawDeg)
                    });
                }

                // Measure actual architectural visibility independently from authored
                // lead distances. This runs once at course construction, not per frame.
                // World-space rays are tested against the original Map4 shell meshes.
                const rootBounds=roots.map(root=>{
                    root.updateMatrixWorld(true);
                    return {root,box:new THREE.Box3().setFromObject(root)};
                }).filter(x=>!x.box.isEmpty());
                const raycaster=new THREE.Raycaster();
                const worldAt=(d,x,y)=>{
                    const f=getRaceFrameAtDistance(d);
                    return f.center.clone().addScaledVector(f.right,x).addScaledVector(f.up,y);
                };
                const visible=(origin,target)=>{
                    const direction=target.clone().sub(origin);
                    const length=direction.length();
                    if(length<1)return true;
                    raycaster.set(origin,direction.multiplyScalar(1/length));
                    raycaster.near=0.5;
                    raycaster.far=Math.max(.5,length-6);
                    for(const entry of rootBounds){
                        if(!raycaster.ray.intersectsBox(entry.box))continue;
                        const hits=raycaster.intersectObject(entry.root,true);
                        if(hits.some(h=>h.distance<raycaster.far))return false;
                    }
                    return true;
                };
                for(const complex of play.complexes){
                    const row=rows.find(r=>r.id===complex.id);
                    if(!row)continue;
                    const focus=complex.focusDistance;
                    const available=Math.min(720,Math.max(0,focus-complex.from));
                    const distances=Array.from(new Set([40,80,120,160,220,280,340,430,520,620,720,available]
                        .filter(d=>d>0&&d<=available))).sort((a,b)=>a-b);
                    const probes=distances.map(distance=>{
                        const d=focus-distance;
                        const q=map2BuildingPassageAt(d);
                        const f=getRaceFrameAtDistance(d);
                        const origin=worldAt(d,q.x,q.y+5.1).addScaledVector(f.tangent,-18.2);
                        const visibleIds=[];
                        for(const passage of complex.passages){
                            const center=passage.nodes.reduce((a,b)=>
                                Math.abs(b.routeProgress-focus)<Math.abs(a.routeProgress-focus)?b:a);
                            // Center plus two lateral samples: a tiny slit alone is
                            // not enough to count the opening as visually readable.
                            const offset=Math.min(36,Math.max(8,Number(passage.width||0)*.15));
                            const targets=[-offset,0,offset].map(dx=>
                                worldAt(center.routeProgress,center.laneX+dx,center.laneY));
                            const inView=targets.map(target=>{
                                const v=target.clone().sub(origin);
                                const forward=v.dot(f.tangent);
                                return forward>0&&Math.abs(v.dot(f.right))<=forward*1.2&&
                                    Math.abs(v.dot(f.up))<=forward*.67&&visible(origin,target);
                            });
                            if(inView[1]&&(inView[0]||inView[2]))visibleIds.push(passage.id);
                        }
                        return {distance,visibleIds,allVisible:visibleIds.length===complex.passages.length};
                    });
                    const branches=complex.passages.map(p=>{
                        const seen=probes.filter(q=>q.visibleIds.includes(p.id));
                        return {id:p.id,maxVisibleDistance:Math.max(0,...seen.map(q=>q.distance))};
                    });
                    const all=probes.filter(q=>q.allVisible);
                    const measuredAllVisibleDistance=Math.max(0,...all.map(q=>q.distance));
                    const observedClass=measuredAllVisibleDistance>=340?'WIDE_READ':
                        measuredAllVisibleDistance>=220?'CLEAR_SPLIT':
                        measuredAllVisibleDistance>0?'LATE_REVEAL':'OCCLUDED';
                    // Distinguish visibility of the deep opening from visibility
                    // of an already-separated branch approach. A bend can hide
                    // the deep aperture even when a pilot sees where to turn.
                    const at=(p,d)=>{
                        const n=p.nodes;
                        if(d<n[0].routeProgress||d>n[n.length-1].routeProgress)return null;
                        let i=1;
                        while(i<n.length-1&&n[i].routeProgress<d)i++;
                        const a=n[i-1],b=n[i];
                        const t=THREE.MathUtils.clamp((d-a.routeProgress)/Math.max(1,b.routeProgress-a.routeProgress),0,1);
                        return {x:THREE.MathUtils.lerp(a.laneX,b.laneX,t),y:THREE.MathUtils.lerp(a.laneY,b.laneY,t)};
                    };
                    const commonStart=Math.max(...complex.passages.map(p=>p.start));
                    const splitSamples=[];
                    for(let d=commonStart;d<focus;d+=25){
                        const points=complex.passages.map(p=>at(p,d));
                        if(points.some(p=>!p))continue;
                        let sep=Infinity;
                        for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)
                            sep=Math.min(sep,Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y));
                        if(sep>=75)splitSamples.push({d,points,sep});
                    }
                    const split=splitSamples[0]||null;
                    const approachProbes=[];
                    if(split){
                        // Sample before the first visible spatial separation, not
                        // after the pilot is already committed to an opening.
                        for(const lead of [60,120,220,340,480]){
                            const d=split.d-lead;
                            if(d<0||map2Segment(d).kind!=='TECH')continue;
                            const q=map2BuildingPassageAt(d),f=getRaceFrameAtDistance(d);
                            const origin=worldAt(d,q.x-1.45,q.y+5.1).addScaledVector(f.tangent,-18.2);
                            const ids=[];
                            split.points.forEach((p,i)=>{
                                const target=worldAt(split.d,p.x,p.y),v=target.clone().sub(origin);
                                const z=v.dot(f.tangent);
                                if(z>0&&Math.abs(v.dot(f.right))<=z*1.2&&Math.abs(v.dot(f.up))<=z*.67&&visible(origin,target))
                                    ids.push(complex.passages[i].id);
                            });
                            approachProbes.push({lead,visibleIds:ids,allVisible:ids.length===complex.passages.length});
                        }
                    }
                    const evidence={method:'WORLD_SPACE_MAP4_MESH_RAYS',probes,branches,
                        measuredAllVisibleDistance,observedClass,
                        approach:{splitDistance:split?.d??null,minSeparation:split?.sep??null,
                            probes:approachProbes,allVisibleLead:Math.max(0,...approachProbes.filter(p=>p.allVisible).map(p=>p.lead))}};
                    complex.visibilityEvidence=evidence;
                    row.visibilityEvidence=evidence;
                }
                const classCounts={};
                rows.forEach(r=>classCounts[r.sightlineClass]=(classCounts[r.sightlineClass]||0)+1);
                const observedClassCounts={};
                rows.forEach(r=>{
                    const cls=r.visibilityEvidence?.observedClass||'UNMEASURED';
                    observedClassCounts[cls]=(observedClassCounts[cls]||0)+1;
                });
                const summary={
                    observedClassCounts,
                    primarySafety:{checkedSegments:primarySegments.length,
                        blockedBefore:[...preexistingPrimary],blockedAfter:[...primaryBlocked()],
                        rejectedAttempts:primaryRejected,rejections:primaryRejections},
                    philosophy:'REAL_BUILDINGS_FRAME_ROUTE_CHOICES_NO_FLOATING_ARROWS',
                    complexes:rows,
                    complexCount:rows.length,
                    shapedRoots,rejectedRoots,maxYaw,classCounts
                };
                window.starbladeMap2DecisionSightlines=summary;
                const sightStats={
                    decisionSightlineComplexes:rows.length,
                    decisionSightlineRoots:shapedRoots,
                    decisionSightlineRejected:rejectedRoots,
                    decisionSightlineMaxYawDeg:maxYaw
                };
                Object.assign(map2VisualStageStats,sightStats);
                if(window.starbladeMap2Layout?.visualStage)
                    Object.assign(window.starbladeMap2Layout.visualStage,sightStats);
                return summary;
            };

            // MAP2-34: controlled architectural chaos
            // MAP2-32/33: building roles and playable multi-passage complexes
            // MAP2-30/31: systematic building blocks and real gap classification.
            // The first long TECH chain is the golden sector. We segment its REAL Map4
            // architecture into irregular 600–1600-ish metre design blocks, then scan
            // the actual copied geometry for distinct pilot-sized openings. Systematic
            // structure protects playability; authored CHAOS blocks deliberately break
            // cadence/symmetry so the industrial city never becomes a sterile pattern.
            const map2BuildBuildingGapBlockSystem=(override=null)=>{
                const road=window.starbladeMap2BuildingRoad;
                const chains=window.starbladeMap2LongBuildingChains;
                if(!road?.groups?.length||!chains?.chains?.length)return null;

                const chain=override?.chain || (chains.chains
                    .filter(c=>c.span>=30000&&c.span<=45000)
                    .slice()
                    .sort((a,b)=>a.from-b.from)[0]
                    || chains.chains.slice().sort((a,b)=>b.span-a.span)[0]);
                if(!chain)return null;

                const groups=override?.groups || road.groups
                    .filter(g=>g.open&&g.d>=chain.from&&g.d<=chain.to&&map2Segment(g.d).kind==='TECH')
                    .slice().sort((a,b)=>a.d-b.d);
                if(groups.length<(override?1:12))return null;

                const roots=map2ExactBuildingRoots();
                const rootByName=new Map(roots.map(r=>[r.name,r]));

                const scanOpenings=g=>{
                    const groupRoots=(g.rootNames||[]).map(n=>rootByName.get(n)).filter(Boolean);
                    if(!groupRoots.length)return {distance:g.d,openings:[],solids:0};
                    const solids=map2CollectRouteSolids(groupRoots,g.d);
                    const xs=map2BuildingRoadSampleXs;
                    const ys=map2BuildingRoadSampleYs;
                    const valid=new Map();

                    for(let ix=0;ix<xs.length;ix++){
                        const x=xs[ix];
                        for(let iy=0;iy<ys.length;iy++){
                            const y=ys[iy];
                            let blocked=false;
                            for(const q of solids){
                                const zOverlap=q.maxZ>=-255&&q.minZ<=255;
                                const xyOverlap=
                                    x+42>=q.minX&&x-42<=q.maxX&&
                                    y+36>=q.minY&&y-36<=q.maxY;
                                if(zOverlap&&xyOverlap){blocked=true;break;}
                            }
                            if(blocked)continue;

                            const zSolids=solids.filter(q=>q.maxZ>=-320&&q.minZ<=320);
                            const left=zSolids.some(q=>
                                q.maxX<=x-42&&x-q.maxX<360&&
                                q.maxY>=y-170&&q.minY<=y+170);
                            const right=zSolids.some(q=>
                                q.minX>=x+42&&q.minX-x<360&&
                                q.maxY>=y-170&&q.minY<=y+170);
                            const above=zSolids.some(q=>
                                q.minY>=y+36&&q.minY-y<300&&
                                q.maxX>=x-240&&q.minX<=x+240);
                            const below=zSolids.some(q=>
                                q.maxY<=y-36&&y-q.maxY<300&&
                                q.maxX>=x-240&&q.minX<=x+240);
                            const directional=(left?1:0)+(right?1:0)+(above?1:0)+(below?1:0);
                            if(directional<2)continue;
                            const framed=(left&&right)||(above&&below)||((left||right)&&(above||below));
                            valid.set(ix+':'+iy,{ix,iy,x,y,left,right,above,below,framed,directional});
                        }
                    }

                    const components=[];
                    const seen=new Set();
                    for(const [key,start] of valid){
                        if(seen.has(key))continue;
                        const queue=[start],cells=[];
                        seen.add(key);
                        while(queue.length){
                            const cur=queue.pop();cells.push(cur);
                            for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
                                const nk=(cur.ix+dx)+':'+(cur.iy+dy);
                                if(seen.has(nk)||!valid.has(nk))continue;
                                seen.add(nk);queue.push(valid.get(nk));
                            }
                        }
                        if(cells.length<2)continue;
                        const framedCount=cells.filter(c=>c.framed).length;
                        if(!framedCount&&cells.length<4)continue;
                        const cx=cells.reduce((n,c)=>n+c.x,0)/cells.length;
                        const cy=cells.reduce((n,c)=>n+c.y,0)/cells.length;
                        const minX=Math.min(...cells.map(c=>c.x)),maxX=Math.max(...cells.map(c=>c.x));
                        const minY=Math.min(...cells.map(c=>c.y)),maxY=Math.max(...cells.map(c=>c.y));
                        components.push({
                            x:cx,y:cy,
                            width:(maxX-minX)+84,
                            height:(maxY-minY)+72,
                            cells:cells.length,
                            framedRatio:framedCount/cells.length,
                            score:cells.length*18+framedCount*34-Math.hypot(cx-g.x,(cy-g.y)*.72)*.10
                        });
                    }
                    components.sort((a,b)=>b.score-a.score);

                    const merged=[];
                    for(const c of components){
                        const near=merged.find(m=>Math.hypot(m.x-c.x,m.y-c.y)<155);
                        if(!near)merged.push(c);
                        else if(c.score>near.score)Object.assign(near,c);
                    }
                    return {distance:g.d,openings:merged.slice(0,4),solids:solids.length};
                };

                // Deliberately irregular counts: systematized blocks without metronomic repetition.
                const countPattern=[2,2,1,3,2,1,2,3,1,2,2,3,1,2,1,3,2,2,1,3,2,1,2,2,3,1,2,3];
                const rawBlocks=[];
                let gi=0,bi=0;
                while(gi<groups.length){
                    let take=countPattern[(bi+(override?.phase||0))%countPattern.length];
                    let end=Math.min(groups.length,gi+take);
                    while(end>gi+1&&groups[end-1].d-groups[gi].d>2200)end--;
                    if(end<=gi)end=gi+1;
                    const members=groups.slice(gi,end);
                    const scans=members.map(scanOpenings);
                    scans.sort((a,b)=>
                        b.openings.length-a.openings.length||
                        (b.openings[0]?.score||0)-(a.openings[0]?.score||0)
                    );
                    const focus=scans[0];
                    const prevD=rawBlocks.length?rawBlocks[rawBlocks.length-1].to:chain.from;
                    const from=Math.max(chain.from,groups[gi].d-Math.min(320,(groups[gi].d-prevD)*.25));
                    const nextD=end<groups.length?groups[end].d:chain.to;
                    const to=Math.min(chain.to,groups[end-1].d+Math.min(360,(nextD-groups[end-1].d)*.25));
                    rawBlocks.push({
                        id:(override?'MAP2_GAP_'+override.id+'_BLOCK_':'MAP2_GAP_BLOCK_')+rawBlocks.length,
                        index:rawBlocks.length,
                        from,to,span:to-from,
                        groupCount:members.length,
                        groupDistances:members.map(g=>g.d),
                        rootNames:[...new Set(members.flatMap(g=>g.rootNames||[]))],
                        focusDistance:focus.distance,
                        passageCapacity:Math.min(3,focus.openings.length),
                        candidateOpenings:focus.openings
                    });
                    gi=end;bi++;
                }

                // Multi-passage designation is capacity-driven: we never label a fake
                // second/third route where real copied geometry does not expose one.
                const byCapacity=rawBlocks.slice().sort((a,b)=>
                    b.passageCapacity-a.passageCapacity||
                    b.candidateOpenings.reduce((n,q)=>n+q.score,0)-a.candidateOpenings.reduce((n,q)=>n+q.score,0)
                );
                const tripleSet=new Set(byCapacity.filter(b=>b.passageCapacity>=3).slice(0,override?Math.max(0,Math.round(rawBlocks.length*.12)):3).map(b=>b.id));
                const dualSet=new Set(byCapacity.filter(b=>b.passageCapacity>=2&&!tripleSet.has(b.id)).slice(0,override?Math.max(1,Math.round(rawBlocks.length*.24)):6).map(b=>b.id));

                // Non-multi styles intentionally include irregular CHAOS and BREATHER
                // nodes. Reserve them AFTER multi-passage capacity is assigned so a
                // valuable 2/3-way junction never silently consumes every breath node.
                const baseStyle=['CORRIDOR','NARROW','CHICANE','CORRIDOR','NARROW','CHICANE','CORRIDOR'];
                const nonMulti=rawBlocks.filter(b=>!tripleSet.has(b.id)&&!dualSet.has(b.id));
                const breatherSet=new Set(nonMulti.slice().sort((a,b)=>
                    b.span-a.span||a.index-b.index
                ).slice(0,override?Math.round(rawBlocks.length*.15):3).map(b=>b.id));
                const chaosSet=new Set(nonMulti.filter(b=>!breatherSet.has(b.id))
                    .slice().sort((a,b)=>
                        ((a.index*17)%29)-((b.index*17)%29)||b.passageCapacity-a.passageCapacity
                    ).slice(0,override?Math.round(rawBlocks.length*.20):4).map(b=>b.id));

                const blocks=rawBlocks.map((b,i)=>{
                    let style=baseStyle[(i*7+i*i+(override?.phase||0))%baseStyle.length];
                    let targetPassages=1;
                    if(tripleSet.has(b.id)){style='TRIPLE';targetPassages=3;}
                    else if(dualSet.has(b.id)){style='DUAL';targetPassages=2;}
                    else if(breatherSet.has(b.id)){style='BREATHER';}
                    else if(chaosSet.has(b.id)){style='CHAOS';}
                    const passages=b.candidateOpenings.slice(0,targetPassages).map((q,pi)=>{
                        const widthClass=q.width<180?'NARROW':q.width>320?'WIDE':'MEDIUM';
                        const altitudeClass=q.y>20?'HIGH':q.y<-95?'LOW':'MID';
                        return {
                            id:b.id+'_PASSAGE_'+pi,
                            x:q.x,y:q.y,width:q.width,height:q.height,
                            widthClass,altitudeClass,
                            framedRatio:q.framedRatio,
                            role:altitudeClass==='HIGH'?'FAST_HIGH_RISK':
                                widthClass==='NARROW'?'SHORT_TECHNICAL':'SAFE_STANDARD'
                        };
                    });
                    const block={...b,style,targetPassages,actualPassages:passages.length,passages,
                        chaos:style==='CHAOS',breather:style==='BREATHER'};
                    delete block.candidateOpenings;

                    for(const name of block.rootNames){
                        const root=rootByName.get(name);
                        if(!root)continue;
                        root.userData.map2GapBlockId=block.id;
                        root.userData.map2GapBlockStyle=style;
                        root.userData.map2GapBlockPassages=block.actualPassages;
                        root.userData.map2GapBlockChaos=block.chaos;
                    }
                    return block;
                });

                const passageCounts={single:0,dual:0,triple:0};
                for(const b of blocks){
                    if(b.actualPassages>=3)passageCounts.triple++;
                    else if(b.actualPassages===2)passageCounts.dual++;
                    else passageCounts.single++;
                }
                const groupCounts=[...new Set(blocks.map(b=>b.groupCount))];
                const spans=blocks.map(b=>b.span);
                const styleCounts={};
                blocks.forEach(b=>styleCounts[b.style]=(styleCounts[b.style]||0)+1);

                const summary={
                    philosophy:'BUILDING_COMPLEX_FIRST_GAPS_SECOND_ROUTE_THIRD',
                    sector:override?.id||'GOLDEN_TECH_01',
                    from:chain.from,to:chain.to,span:chain.span,
                    groups:groups.length,
                    blocks,
                    blockCount:blocks.length,
                    irregularGroupCounts:groupCounts,
                    minBlockSpan:Math.min(...spans),
                    maxBlockSpan:Math.max(...spans),
                    passageCounts,
                    chaosBlocks:blocks.filter(b=>b.chaos).length,
                    breatherBlocks:blocks.filter(b=>b.breather).length,
                    styleCounts
                };
                if(override)return summary;
                window.starbladeMap2FullGapSystem=null;
                window.starbladeMap2GapBlockSystem=summary;
                Object.assign(map2VisualStageStats,{
                    gapSystemBlocks:summary.blockCount,
                    gapSystemDual:passageCounts.dual,
                    gapSystemTriple:passageCounts.triple,
                    gapSystemChaos:summary.chaosBlocks,
                    gapSystemBreathers:summary.breatherBlocks,
                    gapSystemGoldenSpan:summary.span
                });
                return summary;
            };
            map2BuildBuildingGapBlockSystem();

            // MAP2-32/33: building roles and playable multi-passage complexes.
            // MAP2-30 found candidate gaps from real Map4 geometry. This pass turns
            // those candidates into design roles and rejects any alternative whose
            // entry->opening->exit tube is not collision-free in the actual copied
            // architecture. No fake second or third lane is manufactured.
            const map2BuildPlayableGapComplexes=(override=null)=>{
                const sys=override||window.starbladeMap2GapBlockSystem;
                const physical=window.starbladeMap2BuildingColliders||[];
                if(!sys?.blocks?.length)return null;

                const roleForStyle=style=>({
                    TRIPLE:'MULTI_HUB',
                    DUAL:'SPLIT_GATE',
                    CHAOS:'CHAOS_CLUSTER',
                    BREATHER:'OPEN_YARD',
                    CHICANE:'TURN_LOCK',
                    NARROW:'COMPRESSION',
                    CORRIDOR:'CANYON'
                })[style]||'CANYON';

                const roots=map2ExactBuildingRoots();
                const rootByName=new Map(roots.map(r=>[r.name,r]));
                const roleCounts={};
                const complexes=[];
                let playableDual=0,playableTriple=0,rejectedBranches=0,gateConflicts=0;

                const nodeAt=(d,x,y)=>({routeProgress:d,laneX:x,laneY:y});
                const blocked=nodes=>{
                    for(let i=1;i<nodes.length;i++){
                        const a=nodes[i-1],b=nodes[i];
                        if(physical.some(o=>o.active!==false&&courseSegmentTouch(o,a,b,10.5)))
                            return true;
                    }
                    return false;
                };
                const gateConflict=nodes=>{
                    for(const g of map2Gates){
                        if(g.distance<=nodes[0].routeProgress+35||
                           g.distance>=nodes[nodes.length-1].routeProgress-35)continue;
                        let hi=1;
                        while(hi<nodes.length&&nodes[hi].routeProgress<g.distance)hi++;
                        if(hi>=nodes.length)continue;
                        const a=nodes[hi-1],b=nodes[hi];
                        const t=THREE.MathUtils.clamp(
                            (g.distance-a.routeProgress)/
                            Math.max(1,b.routeProgress-a.routeProgress),0,1
                        );
                        const x=THREE.MathUtils.lerp(a.laneX,b.laneX,t);
                        const y=THREE.MathUtils.lerp(a.laneY,b.laneY,t);
                        const ok=g.openings?.some(o=>
                            Math.abs(x-o.x)<=Math.max(22,o.halfWidth-18)&&
                            Math.abs(y-o.y)<=Math.max(18,o.halfHeight-16)
                        );
                        if(!ok)return true;
                    }
                    return false;
                };

                const makeRoute=(block,passage)=>{
                    const focus=block.focusDistance;
                    // Try progressively shorter merges. Complexes near a hard gate
                    // often need a tighter branch, while open yards can fan out early.
                    for(const ratio of [.34,.27,.21,.16]){
                        const half=THREE.MathUtils.clamp(block.span*ratio,135,430);
                        const start=Math.max(block.from+20,focus-half);
                        const end=Math.min(block.to-20,focus+half);
                        if(end-start<210)continue;

                        const entry=map2BuildingPassageAt(start);
                        const exit=map2BuildingPassageAt(end);
                        const aD=THREE.MathUtils.lerp(start,focus,.56);
                        const bD=THREE.MathUtils.lerp(focus,end,.44);
                        const aBase=map2BuildingPassageAt(aD);
                        const bBase=map2BuildingPassageAt(bD);
                        const nodes=[
                            nodeAt(start,entry.x,entry.y),
                            nodeAt(aD,
                                THREE.MathUtils.lerp(aBase.x,passage.x,.68),
                                THREE.MathUtils.lerp(aBase.y,passage.y,.68)),
                            nodeAt(focus,passage.x,passage.y),
                            nodeAt(bD,
                                THREE.MathUtils.lerp(passage.x,bBase.x,.68),
                                THREE.MathUtils.lerp(passage.y,bBase.y,.68)),
                            nodeAt(end,exit.x,exit.y)
                        ];
                        const hasGateConflict=gateConflict(nodes);
                        if(hasGateConflict){gateConflicts++;continue;}
                        if(blocked(nodes))continue;
                        return {
                            id:passage.id,
                            role:passage.role,
                            widthClass:passage.widthClass,
                            altitudeClass:passage.altitudeClass,
                            width:passage.width,height:passage.height,
                            framedRatio:passage.framedRatio,
                            nodes,
                            start,end,focus,
                            collisionFree:true,
                            gateConflict:false
                        };
                    }
                    return null;
                };

                for(const block of sys.blocks){
                    block.buildingRole=roleForStyle(block.style);
                    roleCounts[block.buildingRole]=(roleCounts[block.buildingRole]||0)+1;

                    // Give the complete real Map4 shells an architectural job; for
                    // CHAOS blocks vary subroles to break the sterile wall-wall rhythm.
                    block.rootNames.forEach((name,ri)=>{
                        const root=rootByName.get(name);
                        if(!root)return;
                        let subRole=block.buildingRole;
                        if(block.buildingRole==='CHAOS_CLUSTER'){
                            subRole=['ANCHOR_MASS','OFFSET_WALL','SIGHT_BREAKER'][ri%3];
                        }else if(block.buildingRole==='MULTI_HUB'){
                            subRole=ri%2?'PASSAGE_FRAME':'HUB_MASS';
                        }else if(block.buildingRole==='SPLIT_GATE'){
                            subRole=ri%2?'SPLIT_FRAME':'SPLIT_MASS';
                        }
                        root.userData.map2BuildingRole=block.buildingRole;
                        root.userData.map2BuildingSubRole=subRole;
                    });

                    if(block.actualPassages<2)continue;
                    const routes=[];
                    for(const passage of block.passages){
                        const route=makeRoute(block,passage);
                        if(route)routes.push(route);
                        else rejectedBranches++;
                    }
                    // A DUAL/TRIPLE label only becomes playable when its real geometry
                    // still supports at least two independently validated branches.
                    if(routes.length<2)continue;
                    const playableCount=Math.min(block.targetPassages,routes.length);
                    const kept=routes.slice(0,playableCount);
                    if(playableCount>=3)playableTriple++;
                    else playableDual++;
                    block.playablePassages=kept;
                    block.playablePassageCount=playableCount;
                    block.playable=true;
                    complexes.push({
                        id:block.id,style:block.style,buildingRole:block.buildingRole,
                        from:block.from,to:block.to,focusDistance:block.focusDistance,
                        passages:kept
                    });
                }

                const summary={
                    philosophy:'REAL_MAP4_GAPS_BECOME_BRANCHING_FLIGHT_LINES',
                    complexes,
                    playableComplexes:complexes.length,
                    playableDual,playableTriple,
                    rejectedBranches,gateConflicts,
                    roleCounts,
                    sectorFrom:sys.from,sectorTo:sys.to
                };
                if(override)return summary;
                window.starbladeMap2PlayablePassages=summary;
                Object.assign(map2VisualStageStats,{
                    buildingRoleBlocks:sys.blocks.length,
                    playableGapComplexes:summary.playableComplexes,
                    playableGapDual:playableDual,
                    playableGapTriple:playableTriple,
                    playableGapRejected:rejectedBranches
                });
                return summary;
            };
            map2BuildPlayableGapComplexes();

            // MAP2-34: controlled architectural chaos.
            // Chaos means real Map4 complexes stop sitting at neat parallel angles,
            // NOT that collision/navigation becomes random. We skew complete building
            // shells around their existing grounded footprint, refresh their derived
            // physics, and automatically revert any skew that closes the real route.
            const map2AuthorControlledChaos=()=>{
                const sys=window.starbladeMap2GapBlockSystem;
                const physical=window.starbladeMap2BuildingColliders||[];
                if(!sys?.blocks?.length||!physical.length)return null;

                const roots=map2ExactBuildingRoots();
                const rootByName=new Map(roots.map(r=>[r.name,r]));
                const chaos=sys.blocks.filter(b=>b.buildingRole==='CHAOS_CLUSTER'||b.style==='CHAOS');
                const rows=[];
                let rotatedRoots=0,rejectedRoots=0,maxYaw=0;

                const refreshCollider=o=>{
                    const root=rootByName.get(o.sourceRoot);
                    if(!root||!o.mesh)return;
                    root.updateMatrixWorld(true);
                    const box=new THREE.Box3().setFromObject(o.mesh);
                    if(box.isEmpty())return;
                    // Keep the collider in its authored longitudinal section.
                    // Controlled chaos changes building angle, not course ownership.
                    const d=Number(o.routeProgress);
                    if(!Number.isFinite(d))return;
                    const q=map2ProjectedBoxAt(box,d);
                    o.laneX=(q.minX+q.maxX)*.5;
                    o.laneY=(q.minY+q.maxY)*.5;
                    o.halfX=Math.min(215,Math.max(22,(q.maxX-q.minX)*.5*.78));
                    o.halfY=Math.min(205,Math.max(22,(q.maxY-q.minY)*.5*.78));
                    o.halfDepth=Math.min(230,Math.max(10,(q.maxZ-q.minZ)*.5*.72));
                    o.radius=Math.hypot(o.halfX,o.halfY,o.halfDepth);
                };
                const refreshRootColliders=name=>{
                    physical.filter(o=>o.sourceRoot===name).forEach(refreshCollider);
                };
                const routeBlocked=block=>{
                    let prev=null;
                    const from=Math.max(0,block.from-70),to=Math.min(MAP2_DISTANCE,block.to+70);
                    for(let d=from;d<=to+1;d+=55){
                        const dd=Math.min(d,to);
                        const q=map2BuildingPassageAt(dd);
                        const now={routeProgress:dd,laneX:q.x,laneY:q.y};
                        if(prev&&physical.some(o=>o.active!==false&&courseSegmentTouch(o,prev,now,12.5)))
                            return true;
                        prev=now;
                    }
                    return false;
                };

                chaos.forEach((block,bi)=>{
                    const blockRoots=block.rootNames.map(n=>rootByName.get(n)).filter(Boolean);
                    const accepted=[];
                    blockRoots.forEach((root,ri)=>{
                        // Intentionally non-uniform: adjacent shells toe in/out by
                        // different amounts instead of following a repeating cadence.
                        const deg=[-8.5,5.5,-4.0,9.0,-6.5,3.5][(bi*3+ri)%6];
                        const angle=THREE.MathUtils.degToRad(deg);
                        const oldQuat=root.quaternion.clone();
                        root.rotateY(angle);
                        root.updateMatrix();root.updateMatrixWorld(true);
                        refreshRootColliders(root.name);

                        if(routeBlocked(block)){
                            root.quaternion.copy(oldQuat);
                            root.updateMatrix();root.updateMatrixWorld(true);
                            refreshRootColliders(root.name);
                            rejectedRoots++;
                            return;
                        }
                        root.userData.map2ControlledChaos=true;
                        root.userData.map2ControlledChaosYawDeg=deg;
                        accepted.push({name:root.name,yawDeg:deg});
                        rotatedRoots++;
                        maxYaw=Math.max(maxYaw,Math.abs(deg));
                    });
                    block.controlledChaosRoots=accepted;
                    block.controlledChaos=true;
                    rows.push({
                        id:block.id,from:block.from,to:block.to,
                        roots:blockRoots.length,accepted:accepted.length,
                        yaws:accepted.map(x=>x.yawDeg)
                    });
                });

                const summary={
                    philosophy:'ASYMMETRIC_REAL_BUILDINGS_WITH_ROUTE_SAFETY',
                    blocks:rows,
                    chaosBlocks:chaos.length,
                    rotatedRoots,rejectedRoots,maxYaw
                };
                window.starbladeMap2ControlledChaos=summary;
                const chaosStats={
                    controlledChaosBlocks:chaos.length,
                    controlledChaosRotatedRoots:rotatedRoots,
                    controlledChaosRejectedRoots:rejectedRoots,
                    controlledChaosMaxYawDeg:maxYaw
                };
                Object.assign(map2VisualStageStats,chaosStats);
                // MAP2-34 runs in a microtask after the layout snapshot is published.
                // Mirror the late telemetry into that public snapshot as well.
                if(window.starbladeMap2Layout?.visualStage)
                    Object.assign(window.starbladeMap2Layout.visualStage,chaosStats);
                return summary;
            };
            // Defer until map2BuildCourse finishes so all derived physics, supports
            // and route structures are guaranteed to exist.
            queueMicrotask(()=>map2AuthorControlledChaos());

            // MAP2-36/37: architectural ground rhythm and measured route costs.
            const map2RefineGapGroundAndCosts=()=>{
                const ground=window.starbladeMap2GroundedArchitecture;
                const sys=window.starbladeMap2GapBlockSystem;
                const play=window.starbladeMap2PlayablePassages;
                if(!ground||!sys?.blocks?.length||!play?.complexes?.length)return null;
                const pads=[],links=[];
                map2CourseGroup.updateMatrixWorld(true);
                map2CourseGroup.traverse(o=>{
                    if(o.userData?.map2GroundPad)
                        pads.push({o,d:Number(o.userData.map2Distance),box:new THREE.Box3().setFromObject(o)});
                    if(o.userData?.map2BuildingConnector)
                        links.push({o,d:Number(o.userData.map2Distance),box:new THREE.Box3().setFromObject(o)});
                });
                const blockAt=d=>sys.blocks.find(b=>d>=b.from&&d<=b.to);
                const decisions=[];
                let removed=0;
                const maxRemove=Math.min(10,Math.max(0,links.length-24));
                for(const link of links){
                    if(!Number.isFinite(link.d)||link.d<sys.from||link.d>sys.to)continue;
                    const block=blockAt(link.d);
                    const adjacent=pads.filter(p=>Math.abs(p.d-link.d)<380);
                    const overlaps=adjacent.filter(p=>{
                        const a=p.box,b=link.box;
                        return a.max.x>=b.min.x&&a.min.x<=b.max.x&&
                               a.max.z>=b.min.z&&a.min.z<=b.max.z&&
                               Math.abs(a.max.y-b.max.y)<70;
                    });
                    const mode=block?.buildingRole==='OPEN_YARD'?'OPEN_GAP':
                        overlaps.length>=2?'DIRECT_ARCHITECTURE':'SERVICE_LINK';
                    // A visual-only connector is not a foundation. Never remove
                    // a physical obstacle, a pad or any element outside the pilot sector.
                    const canRemove=mode!=='SERVICE_LINK'&&removed<maxRemove&&
                        link.o.userData.map2VisualOnly===true&&
                        !link.o.userData.map2GroundPad&&link.o.parent&&
                        map2Segment(link.d).kind==='TECH';
                    if(canRemove){
                        link.o.parent.remove(link.o);
                        removed++;
                    }else{
                        link.o.userData.map2GroundConnectionRole=mode==='SERVICE_LINK'?mode:'RETAINED_SUPPORT';
                    }
                    decisions.push({name:link.o.name,d:link.d,block:block?.id||null,
                        mode,removed:!!canRemove,nearbyPads:adjacent.length,overlappingPads:overlaps.length});
                }
                const total=links.length-removed;
                ground.connectors=total;
                const groundStats={architectureConnectors:total,gapGroundRemovedLinks:removed,
                    gapGroundDirect:decisions.filter(x=>x.mode==='DIRECT_ARCHITECTURE').length,
                    gapGroundOpen:decisions.filter(x=>x.mode==='OPEN_GAP').length};
                Object.assign(map2VisualStageStats,groundStats);
                if(window.starbladeMap2Layout?.visualStage)
                    Object.assign(window.starbladeMap2Layout.visualStage,groundStats);
                window.starbladeMap2GapGroundIntegration={
                    sectorFrom:sys.from,sectorTo:sys.to,padsBefore:pads.length,padsAfter:pads.length,
                    linksBefore:links.length,linksAfter:total,removed,decisions
                };

                // Precompute actual geometric branch difficulty once, after the
                // final shell transforms. No expensive route scanning per AI frame.
                const physical=window.starbladeMap2BuildingColliders||[];
                const metrics=[];
                for(const complex of play.complexes){
                    for(const passage of complex.passages){
                        const nodes=passage.nodes;
                        let length=0,turn=0,climb=0,high=0,near=0;
                        let prev=null;
                        for(let i=1;i<nodes.length;i++){
                            const a=nodes[i-1],b=nodes[i];
                            const f=getRaceFrameAtDistance(a.routeProgress);
                            const g=getRaceFrameAtDistance(b.routeProgress);
                            const A=f.center.clone().addScaledVector(f.right,a.laneX).addScaledVector(f.up,a.laneY);
                            const B=g.center.clone().addScaledVector(g.right,b.laneX).addScaledVector(g.up,b.laneY);
                            const v=B.sub(A),dist=v.length();
                            length+=dist;
                            if(dist>0){
                                v.multiplyScalar(1/dist);
                                if(prev)turn+=Math.acos(THREE.MathUtils.clamp(prev.dot(v),-1,1));
                                prev=v;
                            }
                            climb+=Math.max(0,b.laneY-a.laneY);
                            high+=Math.max(0,(a.laneY+b.laneY)*.5)*dist;
                            if(physical.some(o=>o.active!==false&&courseSegmentTouch(o,a,b,28)))near++;
                        }
                        const m={
                            length,turn,climb,highExposure:length?high/length:0,
                            nearSegments:near,
                            opening:Math.min(Number(passage.width)||84,Number(passage.height)||72),
                            visibleLead:complex.visibilityEvidence?.branches?.find(b=>b.id===passage.id)?.maxVisibleDistance??null
                        };
                        passage.routeCostMetrics=m;
                        metrics.push({complex:complex.id,passage:passage.id,...m});
                    }
                }
                window.starbladeMap2RouteCostMetrics={complexes:play.complexes.length,passages:metrics};
                return {ground:window.starbladeMap2GapGroundIntegration,metrics};
            };

            queueMicrotask(()=>map2ShapeDecisionSightlines());

            // MAP2-39: sector-by-sector architectural propagation.
            const map2PropagateArchitecturalSectors=()=>{
                const golden=window.starbladeMap2GapBlockSystem;
                const goldenPlay=window.starbladeMap2PlayablePassages;
                const road=window.starbladeMap2BuildingRoad;
                if(!golden||!goldenPlay||!road?.groups?.length)return null;
                const all=road.groups.filter(g=>g.open&&map2Segment(g.d).kind==='TECH')
                    .slice().sort((a,b)=>a.d-b.d);
                const pending=all.filter(g=>g.d<golden.from||g.d>golden.to);
                const isTechSpan=(a,b)=>{
                    if(a>b)return false;
                    const steps=Math.max(1,Math.ceil((b-a)/100));
                    for(let i=0;i<=steps;i++)
                        if(map2Segment(THREE.MathUtils.lerp(a,b,i/steps)).kind!=='TECH')return false;
                    return true;
                };
                const goldenNames=new Set(golden.blocks.flatMap(b=>b.rootNames));
                const assignedNames=new Set(goldenNames);
                const roots=map2ExactBuildingRoots();
                const rootByName=new Map(roots.map(r=>[r.name,r]));
                const physical=window.starbladeMap2BuildingColliders||[];
                const partitions=[];
                for(const g of pending){
                    const last=partitions[partitions.length-1];
                    const prev=last?.[last.length-1];
                    if(!last||g.d-prev.d>3200||g.d-last[0].d>24000||
                        (prev.d<golden.from&&g.d>golden.to)||!isTechSpan(prev.d,g.d))
                        partitions.push([g]);
                    else last.push(g);
                }
                const sectors=[],extraComplexes=[],extraBlocks=[];
                let droppedComplexes=0;
                for(let i=0;i<partitions.length;i++){
                    const members=partitions[i];
                    const id='TECH_EXT_'+String(i+1).padStart(2,'0');
                    const first=members[0].d,last=members[members.length-1].d;
                    let from=Math.max(0,first-200),to=Math.min(MAP2_DISTANCE,last+200);
                    if(first>golden.to)from=Math.max(from,golden.to+1);
                    if(last<golden.from)to=Math.min(to,golden.from-1);
                    if(i>0)from=Math.max(from,partitions[i-1].slice(-1)[0].d+1);
                    if(i+1<partitions.length)to=Math.min(to,partitions[i+1][0].d-1);
                    if(!isTechSpan(from,first))from=first;
                    if(!isTechSpan(last,to))to=last;
                    const groups=members.map(g=>({...g,rootNames:(g.rootNames||[]).filter(n=>!assignedNames.has(n))}));
                    const sys=map2BuildBuildingGapBlockSystem({id,phase:(i*5+3)%17,
                        chain:{from,to,span:to-from},groups});
                    if(!sys)continue;
                    for(const b of sys.blocks)for(const n of b.rootNames)assignedNames.add(n);
                    const play=map2BuildPlayableGapComplexes(sys);
                    // Publish only genuinely validated choices. A rejected candidate
                    // remains a single-route architectural block, never a fake junction.
                    const playableIds=new Map((play?.complexes||[]).map(c=>[c.id,c]));
                    for(const b of sys.blocks){
                        b.sectorId=id;
                        const c=playableIds.get(b.id);
                        if(b.targetPassages>1&&!c){
                            droppedComplexes++;
                            b.style='CORRIDOR';b.buildingRole='CANYON';
                            b.targetPassages=1;b.actualPassages=Math.min(1,b.passages.length);
                            b.passages=b.passages.slice(0,1);
                        }else if(c&&c.passages.length<b.targetPassages){
                            b.style='DUAL';b.buildingRole='SPLIT_GATE';
                            b.targetPassages=c.passages.length;b.actualPassages=c.passages.length;
                            const ids=new Set(c.passages.map(p=>p.id));
                            b.passages=b.passages.filter(p=>ids.has(p.id));
                            c.style=b.style;c.buildingRole=b.buildingRole;
                        }
                        for(const n of b.rootNames){
                            const root=rootByName.get(n);
                            if(!root)continue;
                            Object.assign(root.userData,{map2GapSector:id,map2GapBlockStyle:b.style,
                                map2GapBlockPassages:b.actualPassages,map2BuildingRole:b.buildingRole});
                        }
                        extraBlocks.push(b);
                    }
                    extraComplexes.push(...(play?.complexes||[]));
                    sectors.push({id,from,to,groups:members.length,groupDistances:members.map(g=>g.d),
                        blocks:sys.blocks.map(b=>b.id),complexes:(play?.complexes||[]).map(c=>c.id)});
                }
                const allComplexes=[...goldenPlay.complexes,...extraComplexes];
                const primary=[];
                for(const m of (window.starbladeMap2ThroughRoute?.modules||[])){
                    let prev=null;
                    for(let d=m.entrance.distance;d<=m.exit.distance+1;d+=70){
                        const dd=Math.min(d,m.exit.distance),q=map2BuildingPassageAt(dd);
                        const now={routeProgress:dd,laneX:q.x,laneY:q.y};
                        if(prev)primary.push([prev,now]);
                        prev=now;
                    }
                }
                // Protect the older MAP2-19 aperture contract too: a straight
                // 300 m pilot tube through every original building group.
                for(const g of all){
                    const a={routeProgress:g.d-150,laneX:g.x,laneY:g.y};
                    primary.push([a,{...a,routeProgress:g.d+150}]);
                }
                const sections=new Set(map2Sections);
                const ownerOf=o=>{while(o&&!sections.has(o))o=o.parent;return o;};
                const owned=o=>{
                    const g=ownerOf(o.mesh);
                    if(!g)return false;
                    const from=g.userData.architectureFrom??g.userData.from;
                    const to=g.userData.architectureTo??g.userData.to;
                    return from<=o.routeProgress-(o.halfDepth||0)&&to>=o.routeProgress+(o.halfDepth||0);
                };
                const safe=changed=>{
                    if(changed.some(o=>!owned(o)))return false;
                    for(const [a,b] of primary)
                        if(changed.some(o=>courseSegmentTouch(o,a,b,12.5)))return false;
                    for(const c of allComplexes)for(const p of c.passages)
                        for(let j=1;j<p.nodes.length;j++)
                            if(changed.some(o=>o.active!==false&&courseSegmentTouch(o,p.nodes[j-1],p.nodes[j],10.5)))return false;
                    return true;
                };
                const adjustments=[];
                const rotated=new Set();
                for(const b of extraBlocks.filter(x=>x.style==='CHAOS'||x.style==='DUAL'||x.style==='TRIPLE')){
                    for(const [i,n] of b.rootNames.entries()){
                        const root=rootByName.get(n);
                        if(!root||goldenNames.has(n)||rotated.has(n))continue;
                        const changed=physical.filter(o=>o.sourceRoot===n);
                        if(!changed.length||!safe(changed))continue;
                        const old=root.quaternion.clone();
                        const saved=changed.map(o=>({o,fields:Object.fromEntries(
                            ['laneX','laneY','halfX','halfY','halfDepth','radius'].map(k=>[k,o[k]]))}));
                        const restore=()=>{root.quaternion.copy(old);root.updateMatrix();root.updateMatrixWorld(true);
                            saved.forEach(({o,fields})=>Object.assign(o,fields));};
                        let accepted=0;
                        const degrees=b.style==='CHAOS'?[6,-4.5,7.5,-5.5][(b.index+i)%4]:
                            (i%2?1:-1)*(b.style==='TRIPLE'?4:3);
                        for(const factor of [1,.5,.25]){
                            restore();
                            root.rotateY(THREE.MathUtils.degToRad(degrees*factor));
                            root.updateMatrix();root.updateMatrixWorld(true);
                            for(const o of changed){
                                if(!o.mesh)continue;
                                const box=new THREE.Box3().setFromObject(o.mesh);
                                if(box.isEmpty()||!Number.isFinite(o.routeProgress))continue;
                                const q=map2ProjectedBoxAt(box,o.routeProgress);
                                o.laneX=(q.minX+q.maxX)*.5;o.laneY=(q.minY+q.maxY)*.5;
                                o.halfX=Math.min(215,Math.max(22,(q.maxX-q.minX)*.5*.78));
                                o.halfY=Math.min(205,Math.max(22,(q.maxY-q.minY)*.5*.78));
                                o.halfDepth=Math.min(230,Math.max(10,(q.maxZ-q.minZ)*.5*.72));
                                o.radius=Math.hypot(o.halfX,o.halfY,o.halfDepth);
                            }
                            if(safe(changed)){accepted=degrees*factor;break;}
                        }
                        if(!accepted){restore();continue;}
                        rotated.add(n);
                        root.userData.map2SectorArchitectureYaw=accepted;
                        adjustments.push({name:n,sector:b.sectorId,block:b.id,yaw:accepted});
                    }
                }
                // Costs are measured after the final safe transforms, once at build time.
                for(const c of extraComplexes)for(const p of c.passages){
                    let length=0,turn=0,climb=0,high=0,near=0,prev=null;
                    for(let i=1;i<p.nodes.length;i++){
                        const a=p.nodes[i-1],b=p.nodes[i],f=getRaceFrameAtDistance(a.routeProgress),
                            g=getRaceFrameAtDistance(b.routeProgress);
                        const A=f.center.clone().addScaledVector(f.right,a.laneX).addScaledVector(f.up,a.laneY);
                        const B=g.center.clone().addScaledVector(g.right,b.laneX).addScaledVector(g.up,b.laneY);
                        const v=B.sub(A),d=v.length();length+=d;
                        if(d>0){v.multiplyScalar(1/d);if(prev)turn+=Math.acos(THREE.MathUtils.clamp(prev.dot(v),-1,1));prev=v;}
                        climb+=Math.max(0,b.laneY-a.laneY);high+=Math.max(0,(a.laneY+b.laneY)*.5)*d;
                        if(physical.some(o=>o.active!==false&&courseSegmentTouch(o,a,b,28)))near++;
                    }
                    p.routeCostMetrics={length,turn,climb,highExposure:length?high/length:0,
                        nearSegments:near,opening:Math.min(p.width||84,p.height||72),visibleLead:null};
                }
                const full={goldenGroups:golden.groups,totalEligibleGroups:all.length,
                    coveredGroups:golden.groups+sectors.reduce((n,x)=>n+x.groups,0),
                    sectors,extraBlocks,extraComplexes,adjustments,droppedComplexes};
                window.starbladeMap2FullGapSystem=full;
                return full;
            };

            queueMicrotask(()=>map2RefineGapGroundAndCosts());

            // MAP2-40: full-course architectural rhythm.
            const map2FinalizeArchitecturalRhythm=()=>{
                const golden=window.starbladeMap2GapBlockSystem;
                const full=window.starbladeMap2FullGapSystem;
                const play=window.starbladeMap2PlayablePassages;
                if(!golden||!full||!play)return null;
                const physical=window.starbladeMap2BuildingColliders||[];
                const roots=map2ExactBuildingRoots();
                const rootByName=new Map(roots.map(r=>[r.name,r]));
                const pilotNames=new Set(golden.blocks.flatMap(b=>b.rootNames));
                const complexes=[...play.complexes,...full.extraComplexes];
                const blocks=[...golden.blocks,...full.extraBlocks].sort((a,b)=>a.from-b.from);
                const techSpan=(a,b)=>{
                    const n=Math.max(1,Math.ceil((b-a)/100));
                    for(let i=0;i<=n;i++)if(map2Segment(a+(b-a)*i/n).kind!=='TECH')return false;
                    return true;
                };
                const safeSegments=[];
                const pushSeg=(id,a,b,r)=>safeSegments.push({id,a,b,r});
                for(const m of (window.starbladeMap2ThroughRoute?.modules||[])){
                    const from=m.entrance.distance,to=m.exit.distance;
                    let prev=null;
                    const sample=[];
                    for(let d=from;d<to;d+=70)sample.push(d);
                    sample.push(to);
                    for(const d of sample){
                        const q=map2BuildingPassageAt(d),now={routeProgress:d,laneX:q.x,laneY:q.y};
                        if(prev)pushSeg(m.id+':'+d,prev,now,12.5);
                        prev=now;
                    }
                }
                for(const c of complexes)for(const p of c.passages)
                    for(let i=1;i<p.nodes.length;i++)pushSeg(p.id+':'+i,p.nodes[i-1],p.nodes[i],10.5);
                for(const g of window.starbladeMap2BuildingRoad.groups.filter(g=>g.open)){
                    const a={routeProgress:g.d-150,laneX:g.x,laneY:g.y};
                    pushSeg('aperture:'+g.d,a,{...a,routeProgress:g.d+150},12.5);
                }
                const sections=new Set(map2Sections);
                const ownerOf=o=>{while(o&&!sections.has(o))o=o.parent;return o;};
                const owned=o=>{
                    const g=ownerOf(o.mesh);if(!g)return false;
                    return (g.userData.architectureFrom??g.userData.from)<=o.routeProgress-(o.halfDepth||0)&&
                        (g.userData.architectureTo??g.userData.to)>=o.routeProgress+(o.halfDepth||0);
                };
                const hits=colliders=>new Set(safeSegments.filter(x=>colliders.some(o=>
                    courseSegmentTouch(o,x.a,x.b,x.r))).map(x=>x.id));
                const rhythm=[],changes=[],used=new Set();
                let prev=null,run=0;
                for(const b of blocks){
                    const continuous=prev&&b.from>=prev.to&&b.from-prev.to<3200&&techSpan(prev.to,b.from);
                    const same=continuous&&prev.style===b.style;
                    run=same?run+1:1;
                    const q0=map2BuildingPassageAt(Math.max(b.from,b.focusDistance-120));
                    const q1=map2BuildingPassageAt(Math.min(b.to,b.focusDistance+120));
                    const lateral=q1.x-q0.x,vertical=q1.y-q0.y;
                    const widths=b.passages.map(p=>Math.min(p.width,p.height)).filter(Number.isFinite);
                    const opening=widths.length?Math.min(...widths):null;
                    const type=b.actualPassages>=2?'MULTI':b.breather||b.style==='BREATHER'?'OPEN_YARD':
                        b.chaos||b.style==='CHAOS'?'IRREGULAR':Math.abs(lateral)>=45?'TURN':
                        opening!==null&&opening<160?'COMPRESSION':'CORRIDOR';
                    const row={id:b.id,sector:b.sectorId||'GOLDEN_TECH_01',from:b.from,to:b.to,
                        style:b.style,type,run,opening,lateral,vertical,
                        gapBefore:continuous?Math.max(0,b.from-prev.to):null};
                    rhythm.push(row);prev=b;
                    // Refine only extended-sector single-route blocks. Preserve the
                    // golden prototype and every existing multi-passage complex.
                    if(!b.sectorId||b.actualPassages>=2||type==='OPEN_YARD'||type==='IRREGULAR')continue;
                    if(!(run>=2||type==='TURN'||b.index%3===1))continue;
                    for(const n of b.rootNames){
                        if(used.has(n)||pilotNames.has(n))continue;
                        const root=rootByName.get(n);
                        if(!root||root.userData.map2SectorArchitectureYaw)continue;
                        const changed=physical.filter(o=>o.sourceRoot===n);
                        if(!changed.length||changed.some(o=>!o.mesh))continue;
                        const before=hits(changed);
                        const old=root.quaternion.clone();
                        const saved=changed.map(o=>({o,fields:Object.fromEntries(
                            ['laneX','laneY','halfX','halfY','halfDepth','radius'].map(k=>[k,o[k]]))}));
                        const restore=()=>{root.quaternion.copy(old);root.updateMatrix();root.updateMatrixWorld(true);
                            saved.forEach(({o,fields})=>Object.assign(o,fields));};
                        const sign=Math.abs(lateral)>12?Math.sign(lateral):(b.index%2?1:-1);
                        const deg=sign*(type==='TURN'?5.0:run>=2?3.5:2.5);
                        let accepted=0;
                        for(const factor of [1,.5,.25]){
                            restore();
                            root.rotateY(THREE.MathUtils.degToRad(deg*factor));
                            root.updateMatrix();root.updateMatrixWorld(true);
                            for(const o of changed){
                                const box=new THREE.Box3().setFromObject(o.mesh);
                                if(box.isEmpty()||!Number.isFinite(o.routeProgress))continue;
                                const q=map2ProjectedBoxAt(box,o.routeProgress);
                                o.laneX=(q.minX+q.maxX)*.5;o.laneY=(q.minY+q.maxY)*.5;
                                o.halfX=Math.min(215,Math.max(22,(q.maxX-q.minX)*.5*.78));
                                o.halfY=Math.min(205,Math.max(22,(q.maxY-q.minY)*.5*.78));
                                o.halfDepth=Math.min(230,Math.max(10,(q.maxZ-q.minZ)*.5*.72));
                                o.radius=Math.hypot(o.halfX,o.halfY,o.halfDepth);
                            }
                            if(changed.every(owned)&&[...hits(changed)].every(id=>before.has(id))){accepted=deg*factor;break;}
                        }
                        if(!accepted){restore();continue;}
                        used.add(n);root.userData.map2FullRhythmYaw=accepted;
                        changes.push({root:n,block:b.id,yaw:accepted,type});
                        break;
                    }
                }
                // Reduce the visual width and length of existing service links
                // near open yards; keep their centres, support pads and draw count.
                const trimmed=[];
                map2CourseGroup.traverse(o=>{
                    if(!o.userData?.map2BuildingConnector||!o.userData.map2VisualOnly)return;
                    const d=Number(o.userData.map2Distance);
                    if(!Number.isFinite(d)||map2Segment(d).kind!=='TECH'||d>=golden.from&&d<=golden.to)return;
                    const b=full.extraBlocks.find(b=>d>=b.from&&d<=b.to);
                    if(!b||!(b.breather||b.style==='BREATHER'||b.style==='CHAOS'))return;
                    const m=o.children?.find(x=>x.isMesh);
                    if(!m)return;
                    const before={w:m.scale.x,d:m.scale.z};
                    const factor=b.style==='CHAOS'?.82:.66;
                    m.scale.x*=factor;m.scale.z*=factor;
                    m.updateMatrix();m.updateMatrixWorld(true);
                    o.userData.map2RhythmShortService=true;
                    trimmed.push({name:o.name,block:b.id,d,before,after:{w:m.scale.x,d:m.scale.z}});
                });
                // Measure actual branch approach visibility in every extension,
                // using the same world-space geometry method as the golden sector.
                const rootBounds=roots.map(root=>{
                    root.updateMatrixWorld(true);
                    return {root,box:new THREE.Box3().setFromObject(root)};
                }).filter(x=>!x.box.isEmpty());
                const ray=new THREE.Raycaster();
                const world=(d,x,y)=>{
                    const f=getRaceFrameAtDistance(d);
                    return f.center.clone().addScaledVector(f.right,x).addScaledVector(f.up,y);
                };
                const visible=(a,b)=>{
                    const v=b.clone().sub(a),len=v.length();
                    if(len<1)return true;
                    ray.set(a,v.multiplyScalar(1/len));ray.near=.5;ray.far=Math.max(.5,len-6);
                    for(const x of rootBounds){
                        if(!ray.ray.intersectsBox(x.box))continue;
                        if(ray.intersectObject(x.root,true).some(h=>h.distance<ray.far))return false;
                    }
                    return true;
                };
                const at=(p,d)=>{
                    const n=p.nodes;if(d<n[0].routeProgress||d>n[n.length-1].routeProgress)return null;
                    let i=1;while(i<n.length-1&&n[i].routeProgress<d)i++;
                    const a=n[i-1],b=n[i],t=THREE.MathUtils.clamp((d-a.routeProgress)/Math.max(1,b.routeProgress-a.routeProgress),0,1);
                    return {x:THREE.MathUtils.lerp(a.laneX,b.laneX,t),y:THREE.MathUtils.lerp(a.laneY,b.laneY,t)};
                };
                const visibility=[];
                for(const c of full.extraComplexes){
                    let split=null;
                    for(let d=Math.max(...c.passages.map(p=>p.start));d<c.focusDistance;d+=25){
                        const points=c.passages.map(p=>at(p,d));if(points.some(p=>!p))continue;
                        let sep=Infinity;
                        for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)
                            sep=Math.min(sep,Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y));
                        if(sep>=75){split={d,points,sep};break;}
                    }
                    const probes=[];
                    if(split)for(const lead of [60,120,220,340,480]){
                        const d=split.d-lead;
                        if(d<0||!techSpan(d,split.d))continue;
                        const q=map2BuildingPassageAt(d),f=getRaceFrameAtDistance(d);
                        const origin=world(d,q.x-1.45,q.y+5.1).addScaledVector(f.tangent,-18.2);
                        const ids=[];
                        split.points.forEach((p,i)=>{
                            const target=world(split.d,p.x,p.y),v=target.clone().sub(origin),z=v.dot(f.tangent);
                            if(z>0&&Math.abs(v.dot(f.right))<=z*1.2&&Math.abs(v.dot(f.up))<=z*.67&&visible(origin,target))
                                ids.push(c.passages[i].id);
                        });
                        probes.push({lead,visibleIds:ids,allVisible:ids.length===c.passages.length});
                    }
                    const branches=c.passages.map(p=>{
                        const maxLead=Math.max(0,...probes.filter(x=>x.visibleIds.includes(p.id)).map(x=>x.lead));
                        if(p.routeCostMetrics)p.routeCostMetrics.visibleLead=probes.length?maxLead:null;
                        return {id:p.id,maxLead};
                    });
                    const report={id:c.id,splitDistance:split?.d??null,minSeparation:split?.sep??null,
                        probes,branches,allVisibleLead:Math.max(0,...probes.filter(p=>p.allVisible).map(p=>p.lead))};
                    c.approachVisibility=report;visibility.push(report);
                }
                const rhythmCounts={};
                for(const r of rhythm)rhythmCounts[r.type]=(rhythmCounts[r.type]||0)+1;
                let fast=0,tech=0,other=0;
                for(let d=0;d<MAP2_DISTANCE;d+=100){
                    const len=Math.min(100,MAP2_DISTANCE-d),kind=map2Segment(d+len*.5).kind;
                    if(kind==='FAST')fast+=len;else if(kind==='TECH')tech+=len;else other+=len;
                }
                const result={distance:MAP2_DISTANCE,fast,tech,other,blocks:rhythm,counts:rhythmCounts,
                    changes,trimmed,visibility,coveredGroups:full.coveredGroups,
                    eligibleGroups:full.totalEligibleGroups,safetySegments:safeSegments.length};
                window.starbladeMap2FullRhythm=result;
                return result;
            };

            queueMicrotask(()=>map2PropagateArchitecturalSectors());
            queueMicrotask(()=>map2FinalizeArchitecturalRhythm());




            // MAP2-18: only after all authored gates and original physical solids
            // exist, derive collision directly from the visible Map4 building meshes.
            // This ordering lets the real buildings act as obstacles without
            // accidentally sealing the intended gate apertures.
            map2BuildPhysicalMap4BuildingObstacles();

            // MAP2-27: now that replacement Map4 collision exists, remove the old
            // CITY_TURN central-road scaffolding and artificial corner guides only
            // where long real-building chains have physically taken over.
            map2RetireLegacyCentralRoadScaffolding();

            // MAP2-27: the render sector is now the union of the original
            // chunk and the real building module/collider spans it contains.
            // A long building must not vanish while a pilot is still inside.
            const sectionSet=new Set(map2Sections);
            const extend=(obj,from,to)=>{
                let owner=obj;
                while(owner&&!sectionSet.has(owner))owner=owner.parent;
                if(!owner||!Number.isFinite(from)||!Number.isFinite(to))return;
                owner.userData.architectureFrom=Math.min(owner.userData.architectureFrom??owner.userData.from,from);
                owner.userData.architectureTo=Math.max(owner.userData.architectureTo??owner.userData.to,to);
            };
            const roots=map2ExactBuildingRoots();
            for(const root of roots){
                const d=root.userData.map2TargetDistance;
                if(!Number.isFinite(d))continue;
                extend(root,root.userData.map2ThroughEntrance??d,root.userData.map2ThroughExit??d);
            }
            for(const obstacle of map2Obstacles){
                if(!obstacle.map2BuildingDerived)continue;
                const d=obstacle.routeProgress,half=obstacle.halfDepth||0;
                extend(obstacle.mesh,d-half,d+half);
            }
            map2VisualStageStats.architectureExtendedSections=map2Sections.filter(g=>
                (g.userData.architectureFrom??g.userData.from)<g.userData.from||
                (g.userData.architectureTo??g.userData.to)>g.userData.to).length;

            // Three r128 tests the geometry's bounds against the camera.
            // Give each static batch its own bounds while sharing its vertex buffers.
            function map2StaticBatchGeometry(source,matrices){
                if(!source.boundingBox)source.computeBoundingBox();
                const geometry=new THREE.BufferGeometry();
                geometry.setIndex(source.index);
                for(const [name,attribute] of Object.entries(source.attributes))
                    geometry.setAttribute(name,attribute);
                geometry.groups=source.groups;
                geometry.drawRange=source.drawRange;
                const bounds=new THREE.Box3(), transformed=new THREE.Box3();
                for(const matrix of matrices)
                    bounds.union(transformed.copy(source.boundingBox).applyMatrix4(matrix));
                geometry.boundingBox=bounds;
                geometry.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
                return geometry;
            }

            // MAP2-41: continuous world terrain and real Map4 city frontage.
            // World surface is not a race road. All architecture remains above it.
            const map2BuildWorldCity=()=>{
                const padMeshes=[];
                map2CourseGroup.updateMatrixWorld(true);
                map2CourseGroup.traverse(o=>{
                    if(o.userData?.map2GroundPad){
                        const m=o.children.find(c=>c.isMesh);
                        if(m)padMeshes.push({m,box:new THREE.Box3().setFromObject(m)});
                    }
                });
                const floorY=Math.min(-470,...padMeshes.map(p=>p.box.min.y-12));
                const bounds=new THREE.Box3().setFromPoints(map2RouteCurve.getPoints(320));
                const margin=11000;
                const width=bounds.max.x-bounds.min.x+2*margin;
                const depth=bounds.max.z-bounds.min.z+2*margin;
                const geo=new THREE.PlaneGeometry(width,depth,96,96);
                geo.rotateX(-Math.PI/2);
                const colors=[],positions=geo.attributes.position;
                const c=new THREE.Color();
                for(let i=0;i<positions.count;i++){
                    const x=positions.getX(i),z=positions.getZ(i);
                    const t=.5+.22*Math.sin(x*.0008+z*.00035)+.18*Math.sin(z*.0011-x*.0005);
                    c.setRGB(.135+t*.035,.158+t*.036,.165+t*.034);
                    colors.push(c.r,c.g,c.b);
                }
                geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
                const ground=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
                    vertexColors:true,roughness:1,metalness:0
                }));
                ground.name='MAP2_CONTINUOUS_WORLD_TERRAIN';
                ground.position.set((bounds.min.x+bounds.max.x)/2,floorY,(bounds.min.z+bounds.max.z)/2);
                ground.userData.map2WorldTerrain=true;
                map2CourseGroup.add(ground);
                // Extend existing measured foundations down to the shared world datum.
                // Preserve their upper faces and every authored flyable aperture.
                for(const {m,box} of padMeshes){
                    const top=box.max.y,oldH=box.max.y-box.min.y;
                    if(oldH<=0||top<=floorY)continue;
                    const newH=top-floorY;
                    m.scale.y*=newH/oldH;
                    m.position.y-=(newH-oldH)*.5;
                    m.updateMatrix();m.updateMatrixWorld(true);
                }
                // Keep the approved frontage footprints and use them to scale the two
                // new visual building families. The dimensions also drive turn clearance.
                const footprints=(map2IndependentLibrary.city).children
                    .filter(m=>m.isMesh&&/^H4_CITY02_PHYSICAL_BUILDING_/.test(m.name))
                    .map(m=>m.scale);
                if(!footprints.length)throw new Error('Map2 city frontage requires building footprints');
                const spacing=420,frontage=[],dummy=new THREE.Object3D();
                const batches=new Map();
                const enqueue=(section,part,position,rotation,scale,tint)=>{
                    const key=section.uuid+':'+part.geometry.uuid+':'+part.material.uuid;
                    let batch=batches.get(key);
                    if(!batch){batch={section,part,entries:[]};batches.set(key,batch);}
                    dummy.position.copy(position);dummy.quaternion.copy(rotation);dummy.scale.copy(scale);
                    dummy.updateMatrix();
                    batch.entries.push({matrix:dummy.matrix.clone(),tint});
                };
                // MAP2-43: a continuous street silhouette, following the actual
                // offset street chord rather than independent track-normal towers.
                // Keep the open-sector architectural wings beyond the hard flight
                // envelope; no new invisible barriers or FAST obstacles.
                const wrapD=d=>((d%MAP2_DISTANCE)+MAP2_DISTANCE)%MAP2_DISTANCE;
                const offsetAt=(d,x)=>{
                    const f=getRaceFrameAtDistance(wrapD(d));
                    return f.center.clone().addScaledVector(f.right,x);
                };
                const naturalRead=[];
                const flightEnvelope=2*285*COURSE_WIDTH_SCALE+30;
                const architecture=map2MetropolisFrontage(architectureSurfaces,facilities);
                const mirrored=part=>({...part,geometry:part.geometry.clone().rotateY(Math.PI)});
                const civicAndWorks={...architecture.civic,...architecture.works};
                const civicAndWorksOpposite=Object.fromEntries(Object.entries(civicAndWorks).map(([kind,part])=>[
                    kind,mirrored(part)
                ]));
                const stadium=architecture.finale.stadium;
                const stadiumOpposite=mirrored(stadium);
                const districtTints=Object.fromEntries(Object.entries({
                    arrival:0xfff7ef,quarry:0xfff3e7,cargo:0xf3f7ff,cooling:0xe9fffa,
                    forge:0xffeee4,locks:0xeef7ff,power:0xf0edff,speedway:0xeef8ff,
                    viaduct:0xf0fbff,archive:0xeff2ff,terrace:0xeffff2,
                    observatory:0xeef0ff,stadium:0xfff7ee
                }).map(([kind,color])=>[kind,new THREE.Color(color)]));
                const sideRows=[{side:-1,row:0},{side:1,row:0},{side:-1,row:1},{side:1,row:1}];
                for(const {side,row} of sideRows){
                    for(let i=0;i<Math.ceil(MAP2_DISTANCE/spacing);i++){
                        const offset=row?spacing*.5:0;
                        const d=(i*spacing+offset)%MAP2_DISTANCE;
                        const footprint=footprints[(i*7+row*13+(side>0?19:0))%footprints.length];
                        const f=getRaceFrameAtDistance(d);
                        const sx=footprint.x*(row?3.8:2.55);
                        let sz=Math.max(spacing*.86,footprint.z*(row?4.0:3.35));
                        let sy=Math.max(row?850:640,footprint.y*(row?1.8:1.35));
                        const open=map2SpeedwayWidth(d);
                        const speedway=d>=MAP2_SPEEDWAY.from&&d<MAP2_SPEEDWAY.to;
                        const tower=row===1&&i%4===1;
                        const setback=open*(row?840:760);
                        if(row){
                            sy*=speedway?(tower?(side<0?1.72:1.23):.91):
                                side<0?(i%4===1?1.94:1.18):.79;
                            sy*=1-.17*open;
                        }
                        let inner=(row?1450:830)+(i%5)*17+setback;
                        let x=side*(inner+sx*.5);
                        let pos=f.center.clone().addScaledVector(f.right,x);
                        let rotation=new THREE.Quaternion().setFromRotationMatrix(
                            new THREE.Matrix4().makeBasis(f.right,f.up,f.tangent.clone().negate()));
                        if(!row){
                            const seg=map2Segment(d);
                            const before=getRaceFrameAtDistance(wrapD(d-650));
                            const after=getRaceFrameAtDistance(wrapD(d+650));
                            const turn=Math.atan2(after.tangent.dot(before.right),
                                after.tangent.dot(before.tangent));
                            const bend=Math.min(1,Math.abs(turn)/.24);
                            const innerTurn=side*turn>0;
                            const edgeDistance=Math.min(d-seg.from*MAP2_DISTANCE,
                                seg.to*MAP2_DISTANCE-d);
                            const approach=1-THREE.MathUtils.smoothstep(edgeDistance,0,2100);
                            // A lower inside silhouette exposes the next street; the
                            // outside corner stays tall enough to read as a turn.
                            sy=Math.round(THREE.MathUtils.clamp(sy*(1+(innerTurn?-.27:.32)*bend)
                                +approach*(seg.kind==='TECH'?140:90),580,1510));
                            sy*=1-(speedway?.57:.53)*open;
                            inner=Math.max(830,flightEnvelope+16)+setback+(i%5)*9
                                +(innerTurn?Math.round(60*bend):0);
                            const baseDepth=sz;
                            let clearance=0,attempts=0;
                            for(;attempts<12;attempts++){
                                x=side*(inner+sx*.5);
                                const a=offsetAt(d-spacing*.5,x),b=offsetAt(d+spacing*.5,x);
                                const forward=b.clone().sub(a).normalize();
                                const right=new THREE.Vector3().crossVectors(forward,WORLD_UP_VECTOR).normalize();
                                pos=offsetAt(d,x);
                                rotation.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
                                    right,WORLD_UP_VECTOR,forward.clone().negate()));
                                // Overlap adjacent offset-street chords so the
                                // outer side of a corner does not open into sky.
                                sz=Math.max(baseDepth,a.distanceTo(b)*1.12,spacing*1.08);
                                clearance=Infinity;
                                for(let dd=-650;dd<=650;dd+=130){
                                    const q=getRaceFrameAtDistance(wrapD(d+dd));
                                    for(const wx of [-1,1])for(const wz of [-1,1]){
                                        const corner=pos.clone().addScaledVector(right,wx*sx*.5)
                                            .addScaledVector(forward,wz*sz*.5);
                                        const delta=corner.sub(q.center);
                                        if(Math.abs(delta.dot(q.tangent))>sz+400)continue;
                                        clearance=Math.min(clearance,side*delta.dot(q.right));
                                    }
                                }
                                const required=flightEnvelope+open*BOUNDARY_RULES.maxRadius;
                                if(clearance>=required)break;
                                inner+=Math.max(25,required-clearance+10);
                            }
                            naturalRead.push({d,side,kind:seg.kind,turn,bend,innerTurn,approach,
                                clearance,inner,width:sx,depth:sz,height:sy,
                                yaw:2*Math.acos(Math.min(1,Math.abs(rotation.dot(
                                    new THREE.Quaternion().setFromRotationMatrix(
                                        new THREE.Matrix4().makeBasis(f.right,f.up,f.tangent.clone().negate()))))))});
                        }
                        pos.y=floorY+sy*.5;
                        const section=sectionAt(d);
                        const district=Math.floor(section.userData.from/2500);
                        const bank=side<0?'left':'right';
                        // Stagger district handoffs across both banks and depths, while
                        // keeping every footprint at its original clearance sample.
                        const handoffOffset=(row?270:-140)+side*145+(i%2?210:-210);
                        const kind=map2FrontageDistrictAt(d,handoffOffset);
                        const approach=map2FrontageDistrictAt(d,-730);
                        const departure=map2FrontageDistrictAt(d,730);
                        const boundary=MAP2_FRONTAGE_DISTRICTS.find(([end,name])=>name===approach)[0];
                        const wrappedD=boundary===MAP2_DISTANCE&&d<730?d+MAP2_DISTANCE:d;
                        const blend=THREE.MathUtils.smoothstep(wrappedD,boundary-730,boundary+730);
                        const tint=districtTints[approach].clone().lerp(districtTints[departure],blend);
                        if(MAP2_VISUAL_POLISH){
                            // A/B-compatible deterministic block variation; same geometry,
                            // same material, same instance count and same collision data.
                            const step=(i*13+row*5+(side>0?3:0))%7;
                            tint.multiplyScalar(1+(step-3)*.013);
                        }
                        let facade;
                        if(kind==='arrival'){
                            const variation=i%7===0?2:Number(i%4===1);
                            const index=(district*7+(district>>>2)+(row?2+i%2:variation))%2;
                            facade=architecture.arrival[bank][index];
                        }else if(kind==='speedway'){
                            facade=architecture.speedway[bank][Number(tower)];
                        }else if(kind==='observatory'){
                            facade=architecture.finale.observatory[Number(side>0)];
                        }else if(kind==='stadium'){
                            facade=side<0?stadiumOpposite:stadium;
                        }else{
                            facade=(side<0?civicAndWorks:civicAndWorksOpposite)[kind];
                        }
                        enqueue(section,facade,pos,rotation,new THREE.Vector3(sx,sy,sz),tint);
                        frontage.push({d,side,row,inner,width:sx,depth:sz,height:sy,source:facade.name});
                    }
                }
                for(const {section,part,entries} of batches.values()){
                    const geometry=map2StaticBatchGeometry(part.geometry,entries.map(entry=>entry.matrix));
                    const mesh=new THREE.InstancedMesh(geometry,part.material,entries.length);
                    entries.forEach(({matrix,tint},i)=>{
                        mesh.setMatrixAt(i,matrix);
                        mesh.setColorAt(i,tint);
                    });
                    mesh.instanceMatrix.needsUpdate=true;
                    mesh.instanceColor.needsUpdate=true;
                    mesh.frustumCulled=true;
                    mesh.name='MAP2_WORLD_CITY_'+part.name;
                    mesh.userData.map2WorldCity=true;
                    mesh.userData.map2VisualOnly=true;
                    section.add(mesh);
                }
                let retiredGuides=0;
                for(const section of map2Sections)for(const o of section.children.slice()){
                    if(o.userData?.map2OpenSectorGuide){section.remove(o);retiredGuides++;}
                }
                window.starbladeMap2WorldCity={floorY,width,depth,foundations:padMeshes.length,
                    spacing,frontage,batches:batches.size,retiredGuides,lateralScale:2,
                    naturalRead:{records:naturalRead,flightEnvelope,
                        minClearance:Math.min(...naturalRead.map(r=>r.clearance)),
                        openSectorRecords:naturalRead.filter(r=>r.kind!=='TECH').length,
                        bendRecords:naturalRead.filter(r=>r.bend>.15).length}};
            };
            map2BuildWorldCity();

            // MAP2-42: rebuild the widened TECH course as a real urban canyon.
            // MAP2-41 doubled lateral freedom, so the old centre architecture could
            // be bypassed through empty side space. Reuse ORIGINAL Map4 city meshes
            // as a near frontage inside the new width; collision is an aggregate of
            // those continuously overlapping buildings, never an invisible guide line.
            const map2BuildWideUrbanCourse=()=>{
                const world=window.starbladeMap2WorldCity;
                if(!world)throw new Error('MAP2-42 requires MAP2-41 world city');
                const source=map2IndependentLibrary.city;
                const prototypes=source.children
                    .filter(m=>m.isMesh&&/^H4_CITY02_PHYSICAL_BUILDING_/.test(m.name))
                    .map(m=>({body:m,crown:source.getObjectByName(
                        m.name.replace('PHYSICAL_BUILDING','TOWER_CROWN'))}));
                if(!prototypes.length)throw new Error('MAP2-42 requires original Map4 building meshes');

                const floorY=world.floorY;
                const dummy=new THREE.Object3D(),batches=new Map();
                const geometrySize=(g)=>{
                    if(!g.boundingBox)g.computeBoundingBox();
                    return g.boundingBox.getSize(new THREE.Vector3());
                };
                const fittedScale=(part,w,h,d)=>{
                    const z=geometrySize(part.geometry);
                    return new THREE.Vector3(
                        w/Math.max(.001,z.x),h/Math.max(.001,z.y),d/Math.max(.001,z.z));
                };
                const enqueue=(section,part,pos,rotation,scale)=>{
                    const mk=Array.isArray(part.material)
                        ?part.material.map(m=>m.uuid).join(':'):part.material.uuid;
                    const key=section.uuid+':'+part.geometry.uuid+':'+mk;
                    let batch=batches.get(key);
                    if(!batch){batch={section,part,matrices:[]};batches.set(key,batch);}
                    dummy.position.copy(pos);dummy.quaternion.copy(rotation);dummy.scale.copy(scale);
                    dummy.updateMatrix();batch.matrices.push(dummy.matrix.clone());
                };

                // Preserve every already validated primary and alternate passage.
                // A new frontage collider is moved outward or omitted if it touches
                // any authored route segment.
                const allComplexes=[
                    ...(window.starbladeMap2PlayablePassages?.complexes||[]),
                    ...(window.starbladeMap2FullGapSystem?.extraComplexes||[])
                ];
                const obstacleHitsAuthoredRoute=(o)=>{
                    const from=Math.max(0,o.routeProgress-o.halfDepth-90);
                    const to=Math.min(MAP2_DISTANCE,o.routeProgress+o.halfDepth+90);
                    let prev=null;
                    for(let d=from;d<=to+1;d+=85){
                        const dd=Math.min(d,to);
                        if(map2Segment(dd).kind!=='TECH'){prev=null;continue;}
                        const q=map2BuildingPassageAt(dd);
                        const node={routeProgress:dd,laneX:q.x,laneY:q.y};
                        if(prev&&courseSegmentTouch(o,prev,node,14))return true;
                        prev=node;
                    }
                    for(const complex of allComplexes){
                        if(complex.to<from||complex.from>to)continue;
                        for(const passage of complex.passages||[]){
                            const nodes=passage.nodes||[];
                            for(let i=1;i<nodes.length;i++){
                                const a=nodes[i-1],b=nodes[i];
                                if(Math.max(a.routeProgress,b.routeProgress)<from||
                                   Math.min(a.routeProgress,b.routeProgress)>to)continue;
                                if(courseSegmentTouch(o,a,b,14))return true;
                            }
                        }
                    }
                    return false;
                };

                // The continuous canyon frontage picks up the architecture on each side
                // of the playable gate. Its old core and collision aggregate stay aligned.
                const armorPlate=map2ArmorPlate();
                const districtFrontages=new Map();
                const tiltAxis=new THREE.Vector3(0,0,1);
                const tilt=new THREE.Quaternion(),orientation=new THREE.Quaternion();
                const origin=new THREE.Vector3();
                function cladTower(d,side,x,laneY,width,height,depth,rotation) {
                    const sample=map2FrontageDistrictAt(d,side*165+((Math.floor(d/430)%3)-1)*135);
                    const district=sample==='speedway'?map2FrontageDistrictAt(d):sample;
                    const kind=district==='arrival'?'transfer':district;
                    const facility=facilities[kind];
                    if(!districtFrontages.has(kind)){
                        const finish=new THREE.MeshStandardMaterial({
                            color:facility.armor,map:architectureSurfaces.metal,roughness:.72,metalness:.22
                        });
                        const coreMaterial=new THREE.MeshStandardMaterial({
                            color:new THREE.Color(facility.steel).lerp(new THREE.Color(facility.core),.22),
                            map:architectureSurfaces.systems,roughness:.56,metalness:.21,
                            emissive:facility.accent,emissiveMap:architectureSurfaces.systems,emissiveIntensity:.22
                        });
                        const body=map2HullGeometry(facility.profile.map(([alt,shift,w,z,len])=>[
                            alt-.5,(shift-.5)*.48,z*.35,w,len*.36+.62
                        ]));
                        const cap=map2HullGeometry(facility.profile.map(([alt,shift,w,z,len])=>[
                            alt-.5,0,z,w,len
                        ]));
                        districtFrontages.set(kind,{
                            shell:{name:kind+'_STRUCTURAL_ARMOR',geometry:body,material:finish},
                            cap:{name:kind+'_ROOF_VOLUME',geometry:cap,material:finish},
                            service:{name:kind+'_SERVICE_BAY',geometry:armorPlate,material:coreMaterial}
                        });
                    }
                    const {shell,cap,service}=districtFrontages.get(kind);
                    const frame=getRaceFrameAtDistance(d);
                    const at=frame.center.clone().addScaledVector(frame.right,x).addScaledVector(frame.up,laneY);
                    const street=rotation.clone().multiply(new THREE.Quaternion()
                        .setFromAxisAngle(WORLD_UP_VECTOR,-side*Math.PI/2));
                    const owner=sectionAt(d);
                    function mount(part,q,dx,dy,dz,w,h,l,angle=0) {
                        tilt.setFromAxisAngle(tiltAxis,angle);
                        orientation.copy(q).multiply(tilt);
                        origin.set(dx,dy,dz).applyQuaternion(rotation).add(at);
                        enqueue(owner,part,origin,orientation,new THREE.Vector3(w,h,l));
                    }
                    const inner=-side*(width*.5+3);
                    const front=depth*.5+3;
                    const raked=kind==='viaduct'||kind==='quarry'||kind==='locks'||kind==='stadium';
                    const lean=raked?side*.079:0;
                    mount(shell,street,inner,0,0,depth*.91,height*.92,42,lean);
                    mount(shell,rotation,0,0,front,width*.91,height*.92,40,-lean);
                    if(facility.face==='tracks'||facility.face==='transfer'||kind==='cargo'||kind==='archive'){
                        for(const deck of [-.20,.12]){
                            mount(service,street,inner-side*20,deck*height,0,depth*.68,height*.17,16);
                            mount(service,rotation,0,deck*height,front+19,width*.71,height*.17,16);
                        }
                    }else{
                        const ratio=kind==='power'?.72:facility.face==='optics'?.32:.48;
                        mount(service,street,inner-side*20,height*.025,0,depth*.62,height*ratio,16);
                        mount(service,rotation,0,height*.025,front+19,width*.60,height*ratio,16);
                    }
                    const roof=laneY+height*.5,innerEdge=Math.abs(x)-width*.47-12;
                    if(roof>250&&Math.hypot(innerEdge/2.08,roof-24)>=BOUNDARY_RULES.maxRadius+25){
                        const rise=facility.rise*(.53+(Math.floor(d/430)%3)*.13);
                        mount(cap,rotation,side*width*.065,height*.5+rise*.5-9,0,width*.83,rise,depth*.89);
                        return true;
                    }
                    return false;
                }

                const techSegments=MAP2_SEGMENTS.filter(s=>s.kind==='TECH');
                const visualRecords=[],physicalRecords=[];
                let visualInstances=0,skippedForRoute=0,movedOutward=0;

                // Dense near frontage: enough overlap that the pilot never reads the
                // widened road as a floating strip. Slight asymmetric setbacks avoid
                // a sterile, perfectly repeated wall.
                for(const seg of techSegments){
                    const from=seg.from*MAP2_DISTANCE,to=seg.to*MAP2_DISTANCE;
                    let row=0;
                    for(let d=from+180;d<to-180;d+=430,row++){
                        const f=getRaceFrameAtDistance(d);
                        const rotation=new THREE.Quaternion().setFromRotationMatrix(
                            new THREE.Matrix4().makeBasis(f.right,f.up,f.tangent.clone().negate()));
                        for(const side of [-1,1]){
                            const p=prototypes[(row*11+(side>0?7:0)+Math.floor(d/2500))%prototypes.length];
                            const width=245+((row+(side>0?2:0))%4)*15;
                            const height=780+((row*3+(side>0?1:0))%5)*55;
                            const depth=470+((row+(side>0?3:0))%3)*35;
                            const setback=585+((row*17+(side>0?29:0))%68);
                            const x=side*setback;
                            const laneY=floorY+height*.5;
                            const pos=f.center.clone().addScaledVector(f.right,x).addScaledVector(f.up,laneY);
                            enqueue(sectionAt(d),p.body,pos,rotation,fittedScale(p.body,width,height,depth));
                            const facilityRoof=cladTower(d,side,x,laneY,width,height,depth,rotation);
                            if(p.crown&&!facilityRoof){
                                const crownH=72+((row+(side>0?1:0))%3)*18;
                                const cp=pos.clone().addScaledVector(f.up,height*.5+crownH*.5);
                                enqueue(sectionAt(d),p.crown,cp,rotation,
                                    fittedScale(p.crown,width*.78,crownH,depth*.72));
                            }
                            visualInstances++;
                            visualRecords.push({d,side,x,width,height,depth,source:p.body.name});
                        }
                    }
                }

                // Physics is coarser than the visual instancing for FPS. Each long box
                // corresponds to several overlapping real Map4 towers, producing a
                // continuous physical frontage while keeping collision checks bounded.
                const physical=window.starbladeMap2BuildingColliders||[];
                for(const seg of techSegments){
                    const from=seg.from*MAP2_DISTANCE,to=seg.to*MAP2_DISTANCE;
                    let block=0;
                    for(let d=from+560;d<to-560;d+=1290,block++){
                        for(const side of [-1,1]){
                            const halfX=145,halfDepth=690,height=920;
                            let accepted=null;
                            const base=side*(610+((block*23+(side>0?13:0))%42));
                            for(const push of [0,55,105]){
                                const x=base+side*push;
                                const o={
                                    routeProgress:d,laneX:x,laneY:floorY+height*.5,
                                    halfX,halfY:height*.5,halfDepth,
                                    radius:Math.hypot(halfX,height*.5,halfDepth),
                                    type:'WRECK_BOX',moveType:'STATIC',active:true,
                                    touchingShips:new Set(),hitTimes:Object.create(null),
                                    map2BuildingDerived:true,map2WideUrbanFrontage:true,
                                    sourceRoot:'MAP4_CITY02_FRONTAGE_AGGREGATE'
                                };
                                if(!obstacleHitsAuthoredRoute(o)){accepted=o;if(push)movedOutward++;break;}
                            }
                            if(!accepted){skippedForRoute++;continue;}
                            const f=getRaceFrameAtDistance(d);
                            const wp=f.center.clone().addScaledVector(f.right,accepted.laneX)
                                .addScaledVector(f.up,accepted.laneY);
                            accepted.mesh={position:wp};
                            map2Obstacles.push(accepted);
                            physical.push(accepted);
                            physicalRecords.push({
                                d,side,x:accepted.laneX,halfX:accepted.halfX,
                                halfDepth:accepted.halfDepth,height
                            });
                        }
                    }
                }
                window.starbladeMap2BuildingColliders=physical;

                for(const {section,part,matrices} of batches.values()){
                    const geometry=map2StaticBatchGeometry(part.geometry,matrices);
                    const mesh=new THREE.InstancedMesh(geometry,part.material,matrices.length);
                    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
                    mesh.instanceMatrix.needsUpdate=true;
                    mesh.frustumCulled=true;
                    const original=part.userData?.h4CityPhysical||part.userData?.visualOnly;
                    mesh.name=(original?'MAP2_WIDE_URBAN_FRONTAGE_':'MAP2_WORLD_CITY_')+part.name;
                    if(original){
                        mesh.userData.map2WideUrbanFrontage=true;
                        mesh.userData.map2UsesOriginalMap4Geometry=true;
                    }else mesh.userData.map2WorldCity=true;
                    section.add(mesh);
                }

                const summary={
                    philosophy:'WIDE_ROAD_IS_DEFINED_BY_BUILDINGS_NOT_LINES',
                    techOnly:true,visualSpacing:430,physicalSpacing:1290,
                    visualInstances,physicalColliders:physicalRecords.length,
                    skippedForRoute,movedOutward,batches:batches.size,
                    visualRecords,physicalRecords,
                    originalMap4Source:true,fastPhysical:0
                };
                window.starbladeMap2WideUrbanCourse=summary;
                Object.assign(map2VisualStageStats,{
                    wideUrbanVisualInstances:visualInstances,
                    wideUrbanPhysicalColliders:physicalRecords.length,
                    wideUrbanSkippedForRoute:skippedForRoute,
                    wideUrbanMovedOutward:movedOutward,
                    wideUrbanBatches:batches.size
                });
                return summary;
            };
            map2BuildWideUrbanCourse();

            // MAP2-42 final reconciliation. Some alternate passages are authored by
            // deferred architectural passes after the initial frontage placement.
            // Recheck against the FINAL branch graph, push a conflicting aggregate
            // collider outward when possible, otherwise remove only that collider.
            // Visual Map4 frontage remains continuous either way.
            const map2ReconcileWideUrbanPassages=()=>{
                const sys=window.starbladeMap2WideUrbanCourse;
                const physical=window.starbladeMap2BuildingColliders||[];
                if(!sys||!physical.length)return null;
                const complexes=[
                    ...(window.starbladeMap2PlayablePassages?.complexes||[]),
                    ...(window.starbladeMap2FullGapSystem?.extraComplexes||[])
                ];
                const touchesFinalRoute=(o)=>{
                    const from=Math.max(0,o.routeProgress-o.halfDepth-90);
                    const to=Math.min(MAP2_DISTANCE,o.routeProgress+o.halfDepth+90);
                    let prev=null;
                    for(let d=from;d<=to+1;d+=85){
                        const dd=Math.min(d,to);
                        if(map2Segment(dd).kind!=='TECH'){prev=null;continue;}
                        const q=map2BuildingPassageAt(dd);
                        const node={routeProgress:dd,laneX:q.x,laneY:q.y};
                        if(prev&&courseSegmentTouch(o,prev,node,14))return true;
                        prev=node;
                    }
                    for(const complex of complexes){
                        if(complex.to<from||complex.from>to)continue;
                        for(const passage of complex.passages||[]){
                            const nodes=passage.nodes||[];
                            for(let i=1;i<nodes.length;i++){
                                const a=nodes[i-1],b=nodes[i];
                                if(Math.max(a.routeProgress,b.routeProgress)<from||
                                   Math.min(a.routeProgress,b.routeProgress)>to)continue;
                                if(courseSegmentTouch(o,a,b,14))return true;
                            }
                        }
                    }
                    return false;
                };

                let moved=0,removed=0;
                const candidates=physical.filter(o=>o.map2WideUrbanFrontage).slice();
                for(const o of candidates){
                    if(!touchesFinalRoute(o))continue;
                    const side=Math.sign(o.laneX)||1,base=o.laneX;
                    let resolved=false;
                    for(const push of [45,90,135]){
                        o.laneX=base+side*push;
                        const f=getRaceFrameAtDistance(o.routeProgress);
                        o.mesh.position.copy(f.center)
                            .addScaledVector(f.right,o.laneX)
                            .addScaledVector(f.up,o.laneY);
                        if(!touchesFinalRoute(o)){
                            const rec=sys.physicalRecords.find(r=>
                                Math.abs(r.d-o.routeProgress)<1&&r.side===side&&Math.abs(r.x-base)<2);
                            if(rec){rec.x=o.laneX;rec.reconciled=true;}
                            moved++;resolved=true;break;
                        }
                    }
                    if(resolved)continue;
                    o.laneX=base;
                    const pi=physical.indexOf(o);if(pi>=0)physical.splice(pi,1);
                    const oi=map2Obstacles.indexOf(o);if(oi>=0)map2Obstacles.splice(oi,1);
                    const ri=sys.physicalRecords.findIndex(r=>
                        Math.abs(r.d-o.routeProgress)<1&&r.side===side&&Math.abs(r.x-base)<2);
                    if(ri>=0)sys.physicalRecords.splice(ri,1);
                    removed++;
                }
                sys.physicalColliders=sys.physicalRecords.length;
                sys.reconciledMoved=moved;
                sys.reconciledRemoved=removed;
                map2VisualStageStats.wideUrbanPhysicalColliders=sys.physicalColliders;
                map2VisualStageStats.wideUrbanReconciledMoved=moved;
                map2VisualStageStats.wideUrbanReconciledRemoved=removed;
                return {moved,removed,remaining:sys.physicalColliders};
            };
            queueMicrotask(()=>queueMicrotask(()=>map2ReconcileWideUrbanPassages()));

            // MAP2-44: keep the doubled-width course genuinely architectural.
            // The near Map4 frontage already defines the usable TECH corridor, but
            // its aggregate collision boxes used to stop just short of the doubled
            // soft boundary. A pilot could therefore slip around the OUTSIDE of a
            // visible building row. Preserve every inner face (so the road never
            // becomes narrow again) and extend only the outer face beyond the
            // reachable envelope. Final primary/alternate routes are checked with a
            // conservative player-sized radius before the shell is sealed.
            const map2SealWideUrbanEscapePaths=()=>{
                const sys=window.starbladeMap2WideUrbanCourse;
                const world=window.starbladeMap2WorldCity;
                const physical=window.starbladeMap2BuildingColliders||[];
                if(!sys||!world)return null;

                const shipRadius=BOUNDARY_RULES.playerWingHalfSpan+6;
                const complexes=[
                    ...(window.starbladeMap2PlayablePassages?.complexes||[]),
                    ...(window.starbladeMap2FullGapSystem?.extraComplexes||[])
                ];
                const touchesFinalRoute=(o,radius=shipRadius)=>{
                    const from=Math.max(0,o.routeProgress-o.halfDepth-110);
                    const to=Math.min(MAP2_DISTANCE,o.routeProgress+o.halfDepth+110);
                    let prev=null;
                    for(let d=from;d<=to+1;d+=72){
                        const dd=Math.min(d,to);
                        if(map2Segment(dd).kind!=='TECH'){prev=null;continue;}
                        const q=map2BuildingPassageAt(dd);
                        const node={routeProgress:dd,laneX:q.x,laneY:q.y};
                        if(prev&&courseSegmentTouch(o,prev,node,radius))return true;
                        prev=node;
                    }
                    for(const complex of complexes){
                        if(complex.to<from||complex.from>to)continue;
                        for(const passage of complex.passages||[]){
                            const nodes=passage.nodes||[];
                            for(let i=1;i<nodes.length;i++){
                                const a=nodes[i-1],b=nodes[i];
                                if(Math.max(a.routeProgress,b.routeProgress)<from||
                                   Math.min(a.routeProgress,b.routeProgress)>to)continue;
                                if(courseSegmentTouch(o,a,b,radius))return true;
                            }
                        }
                    }
                    return false;
                };
                const boundaryOuterAt=d=>2*BOUNDARY_RULES.maxRadius*
                    getCorridorRadiusAt(d)/state.tubeRadius;
                const worldEnvelope=world.naturalRead?.flightEnvelope||
                    (2*BOUNDARY_RULES.maxRadius+30);
                const updateWorldPosition=o=>{
                    const f=getRaceFrameAtDistance(o.routeProgress);
                    o.mesh.position.copy(f.center)
                        .addScaledVector(f.right,o.laneX)
                        .addScaledVector(f.up,o.laneY);
                    o.radius=Math.hypot(o.halfX,o.halfY,o.halfDepth);
                };

                let clearancePushed=0,clearanceRemoved=0,expanded=0;
                let maxSealInnerDrift=0,minOuterCoverageMargin=Infinity;
                const wide=physical.filter(o=>o.map2WideUrbanFrontage).slice();
                for(const o of wide){
                    const side=Math.sign(o.laneX)||1;
                    const rec=sys.physicalRecords.find(r=>
                        Math.abs(r.d-o.routeProgress)<1&&r.side===side&&!r.escapeShell);
                    // Player-sized route clearance: widen the route only when the
                    // old 14-unit QA radius was too optimistic for the real craft.
                    if(touchesFinalRoute(o,shipRadius)){
                        const base=o.laneX;
                        let solved=false;
                        for(const push of [14,28,44,64,86]){
                            o.laneX=base+side*push;
                            updateWorldPosition(o);
                            if(!touchesFinalRoute(o,shipRadius)){
                                clearancePushed++;
                                solved=true;
                                break;
                            }
                        }
                        if(!solved){
                            o.laneX=base;
                            const pi=physical.indexOf(o);if(pi>=0)physical.splice(pi,1);
                            const oi=map2Obstacles.indexOf(o);if(oi>=0)map2Obstacles.splice(oi,1);
                            const ri=sys.physicalRecords.indexOf(rec);if(ri>=0)sys.physicalRecords.splice(ri,1);
                            clearanceRemoved++;
                            continue;
                        }
                    }

                    const beforeInner=Math.abs(o.laneX)-o.halfX;
                    const beforeOuter=Math.abs(o.laneX)+o.halfX;
                    const targetOuter=Math.max(
                        beforeOuter,
                        boundaryOuterAt(o.routeProgress)+BOUNDARY_RULES.playerWingHalfSpan+24,
                        worldEnvelope+18
                    );
                    const extra=Math.max(0,targetOuter-beforeOuter);
                    if(extra>0){
                        o.halfX+=extra*.5;
                        o.laneX+=side*extra*.5;
                        updateWorldPosition(o);
                        expanded++;
                    }
                    const afterInner=Math.abs(o.laneX)-o.halfX;
                    const afterOuter=Math.abs(o.laneX)+o.halfX;
                    maxSealInnerDrift=Math.max(maxSealInnerDrift,Math.abs(afterInner-beforeInner));
                    minOuterCoverageMargin=Math.min(minOuterCoverageMargin,
                        afterOuter-boundaryOuterAt(o.routeProgress)-BOUNDARY_RULES.playerWingHalfSpan);
                    if(rec){
                        rec.x=o.laneX;rec.halfX=o.halfX;
                        rec.map244OuterSealed=true;
                    }
                    o.map2WideUrbanOuterSealed=true;
                }

                // If passage reconciliation removed a coarse block, keep only the
                // far OUTER escape band continuous across that longitudinal gap.
                // This never reaches the authored passage lanes.
                let stitches=0;
                const techSegments=MAP2_SEGMENTS.filter(s=>s.kind==='TECH');
                const makeStitch=(side,from,to)=>{
                    const center=(from+to)*.5;
                    const boundary=boundaryOuterAt(center);
                    const inner=Math.max(720,boundary-38);
                    const halfX=78;
                    const height=920;
                    const o={
                        routeProgress:center,
                        laneX:side*(inner+halfX),
                        laneY:world.floorY+height*.5,
                        halfX,halfY:height*.5,
                        halfDepth:(to-from)*.5+82,
                        radius:0,
                        type:'WRECK_BOX',moveType:'STATIC',active:true,
                        touchingShips:new Set(),hitTimes:Object.create(null),
                        map2BuildingDerived:true,map2WideUrbanEscapeShell:true,
                        sourceRoot:'MAP4_CITY02_OUTER_ESCAPE_SHELL'
                    };
                    const f=getRaceFrameAtDistance(center);
                    const wp=f.center.clone().addScaledVector(f.right,o.laneX)
                        .addScaledVector(f.up,o.laneY);
                    o.mesh={position:wp};
                    o.radius=Math.hypot(o.halfX,o.halfY,o.halfDepth);
                    if(touchesFinalRoute(o,shipRadius))return false;
                    map2Obstacles.push(o);physical.push(o);
                    sys.physicalRecords.push({
                        d:center,side,x:o.laneX,halfX:o.halfX,
                        halfDepth:o.halfDepth,height,escapeShell:true
                    });
                    stitches++;
                    return true;
                };

                let largestRawGap=0;
                for(const seg of techSegments){
                    const a=seg.from*MAP2_DISTANCE,b=seg.to*MAP2_DISTANCE;
                    for(const side of [-1,1]){
                        const arr=physical.filter(o=>
                            (o.map2WideUrbanFrontage||o.map2WideUrbanEscapeShell)&&
                            Math.sign(o.laneX)===side&&
                            o.routeProgress>=a&&o.routeProgress<=b
                        ).sort((x,y)=>x.routeProgress-y.routeProgress);
                        for(let i=1;i<arr.length;i++){
                            const from=arr[i-1].routeProgress+arr[i-1].halfDepth;
                            const to=arr[i].routeProgress-arr[i].halfDepth;
                            const gap=to-from;
                            largestRawGap=Math.max(largestRawGap,gap);
                            if(gap>12)makeStitch(side,from,to);
                        }
                    }
                }

                const brakeReaction=.26;
                const settleTime=Math.log(
                    (RACE_SPEEDS.BOOST-RACE_SPEEDS.BRAKE)/
                    (RACE_SPEEDS.NORMAL-RACE_SPEEDS.BRAKE)
                )/5;
                const settleDistance=RACE_SPEEDS.BRAKE*settleTime+
                    (RACE_SPEEDS.BOOST-RACE_SPEEDS.BRAKE)*
                    (1-Math.exp(-5*settleTime))/5;
                const brakingDistance=RACE_SPEEDS.BOOST*brakeReaction+settleDistance;
                const decisionBlocks=physical.filter(o=>o.map2WideUrbanFrontage);
                const minBrakeDepthMargin=Math.min(...decisionBlocks.map(o=>
                    2*o.halfDepth-2*brakingDistance
                ));

                let playerRadiusPrimaryHits=0,playerRadiusBranchHits=0,fastPhysical=0;
                for(const o of physical.filter(o=>
                    o.map2WideUrbanFrontage||o.map2WideUrbanEscapeShell)){
                    if(map2Segment(o.routeProgress).kind==='FAST')fastPhysical++;
                    const from=Math.max(0,o.routeProgress-o.halfDepth-90);
                    const to=Math.min(MAP2_DISTANCE,o.routeProgress+o.halfDepth+90);
                    let prev=null;
                    for(let d=from;d<=to+1;d+=72){
                        const dd=Math.min(d,to);
                        if(map2Segment(dd).kind!=='TECH'){prev=null;continue;}
                        const q=map2BuildingPassageAt(dd);
                        const node={routeProgress:dd,laneX:q.x,laneY:q.y};
                        if(prev&&courseSegmentTouch(o,prev,node,shipRadius))playerRadiusPrimaryHits++;
                        prev=node;
                    }
                    for(const complex of complexes){
                        if(complex.to<from||complex.from>to)continue;
                        for(const passage of complex.passages||[]){
                            const nodes=passage.nodes||[];
                            for(let i=1;i<nodes.length;i++){
                                const p=nodes[i-1],q=nodes[i];
                                if(Math.max(p.routeProgress,q.routeProgress)<from||
                                   Math.min(p.routeProgress,q.routeProgress)>to)continue;
                                if(courseSegmentTouch(o,p,q,shipRadius))playerRadiusBranchHits++;
                            }
                        }
                    }
                }

                // Final longitudinal coverage after optional outer-only stitches.
                let maxLongitudinalGap=0;
                for(const seg of techSegments){
                    const a=seg.from*MAP2_DISTANCE,b=seg.to*MAP2_DISTANCE;
                    for(const side of [-1,1]){
                        const arr=physical.filter(o=>
                            (o.map2WideUrbanFrontage||o.map2WideUrbanEscapeShell)&&
                            Math.sign(o.laneX)===side&&
                            o.routeProgress>=a&&o.routeProgress<=b
                        ).sort((x,y)=>x.routeProgress-y.routeProgress);
                        for(let i=1;i<arr.length;i++){
                            const gap=arr[i].routeProgress-arr[i].halfDepth-
                                (arr[i-1].routeProgress+arr[i-1].halfDepth);
                            maxLongitudinalGap=Math.max(maxLongitudinalGap,gap);
                        }
                    }
                }

                sys.physicalColliders=sys.physicalRecords.length;
                const result={
                    philosophy:'PRESERVE_INNER_ROAD_SEAL_ONLY_THE_OUTER_ESCAPE',
                    shipRadius,expanded,clearancePushed,clearanceRemoved,stitches,
                    largestRawGap,maxLongitudinalGap,maxSealInnerDrift,
                    minOuterCoverageMargin,brakingDistance,minBrakeDepthMargin,
                    playerRadiusPrimaryHits,playerRadiusBranchHits,fastPhysical,
                    physicalColliders:sys.physicalColliders
                };
                sys.escapeSeal=result;
                window.starbladeMap2PhysicalConsistency=result;
                Object.assign(map2VisualStageStats,{
                    wideUrbanOuterSealed:expanded,
                    wideUrbanPlayerClearancePushes:clearancePushed,
                    wideUrbanEscapeShells:stitches,
                    wideUrbanPhysicalColliders:sys.physicalColliders
                });
                return result;
            };
            // MAP2-42's final branch reconciliation is already two microtasks deep.
            // Run MAP2-44 one step later so it audits the finished passage graph.
            function clearDistrict(from,to){
                const pickups=new Set(map2Items.map(item=>item.mesh));
                for(const section of map2Sections){
                    const overlaps=section.userData.to>from&&section.userData.from<to;
                    for(const child of section.children.slice()){
                        // The last 2.5 km render chunk also owns the start of FAST.
                        const d=child.userData.map2Distance??child.userData.from??child.userData.map2TargetDistance;
                        if(child.userData.map2OpenSectorGuide)continue;
                        if(Number.isFinite(d)?d<from||d>=to:!overlaps||section.userData.from<from)continue;
                        if(!pickups.has(child)&&!child.name.startsWith('MAP2_WORLD_CITY_')&&
                           !child.userData.map2WideUrbanFrontage)
                            section.remove(child);
                    }
                }
                for(let i=map2Obstacles.length-1;i>=0;i--){
                    const obstacle=map2Obstacles[i];
                    if(obstacle.routeProgress>=from&&obstacle.routeProgress<to&&
                       !obstacle.map2WideUrbanFrontage&&!obstacle.map2WideUrbanEscapeShell){
                        obstacle.mesh.parent?.remove(obstacle.mesh);
                        map2Obstacles.splice(i,1);
                    }
                }

                const live=new Set(map2Obstacles);
                const buildings=window.starbladeMap2BuildingColliders;
                for(let i=buildings.length-1;i>=0;i--)
                    if(!live.has(buildings[i]))buildings.splice(i,1);

            }
            const districtCladding=new Map();
            const claddingFaces=/^(?:TRANSFER_HALL|TRANSFER_WING|SERVICE_GALLERY|YARD_FLANK|CITY_CORNER_WING|FREIGHT_STACK|COOLING_BASIN|PRESS_ABUTMENT|LOCK_CHAMBER|SWITCH_HOUSE|ARCHIVE_READING_ROOM|SKYBRIDGE|GARDEN_WALK|TRANSFER_MEZZANINE|[a-z]+_(?:FACADE|FOUNDATION))$/;
            function districtSolid(at,left,right,bottom,top,depth,material,label){
                if(claddingFaces.test(label)){
                    if(!districtCladding.has(material)){
                        const color=material.color.clone().lerp(new THREE.Color(0x53556d),.45);
                        districtCladding.set(material,new THREE.MeshStandardMaterial({
                            color,map:architectureSurfaces.metal,roughness:.71,metalness:.19
                        }));
                    }
                    material=districtCladding.get(material);
                }
                const mesh=addSolid(at,(left+right)/2,(bottom+top)/2,right-left,top-bottom,
                    depth*map2RouteCurve.getLength()/MAP2_DISTANCE,material,label);
                const obstacle=map2Obstacles[map2Obstacles.length-1];
                obstacle.halfDepth=depth/2;
                obstacle.map2BuildingDerived=true;
                window.starbladeMap2BuildingColliders.push(obstacle);
                return mesh;
            }
            function replaceDistrictAnchors(from,to,anchors){
                for(const points of new Set([window.starbladeMap2ThroughRoute.routeAnchors,
                                             window.starbladeMap2BuildingRoad.knots])){
                    const first=points.findIndex(p=>p.distance>=from);
                    const after=points.findIndex(p=>p.distance>to);
                    const start=first<0?points.length:first;
                    points.splice(start,(after<0?points.length:after)-start,...anchors);
                }
            }
            function buildTransferDistrict(){
                const from=35000,to=MAP2_ARRIVAL_END;
                const floor=window.starbladeMap2WorldCity.floorY;
                const mats=H4_GFX06A_MAT;
                const pressureCell=map2HullGeometry([
                    [-.50,0,0,.65,.61],[-.31,0,0,.96,.87],[.15,.085,0,.84,.87],
                    [.38,.136,-.04,.68,.70],[.50,.18,-.08,.42,.51]
                ]);
                const opening=(x,y,hx,hy)=>({x,y,hx,hy});
                const stations=[
                    {at:36050,depth:570,roof:240,gaps:[opening(112,-20,145,115)]},
                    {at:38150,depth:380,roof:305,gaps:[opening(-68,-48,160,115)]},
                    {at:40100,depth:690,roof:190,gaps:[opening(-88,-83,88,74),opening(274,-6,133,118)]},
                    {at:41950,depth:280,roof:440,gaps:[opening(158,-35,142,245)]},
                    {at:43850,depth:340,roof:525,gaps:[opening(-128,-45,145,245)]}
                ];
                const anchors=[{distance:from,x:0,y:0}];
                for(const [index,s] of stations.entries()){
                    const gate=map2Gates.find(g=>g.distance===s.at);
                    Object.assign(gate,{transferHall:true,depth:s.depth,openings:s.gaps,laneX:s.gaps[0].x,laneY:s.gaps[0].y,
                        clearX:s.gaps[0].hx,clearY:s.gaps[0].hy});
                    const material=index===2?mats.paint:map2VisualMats.shell;
                    let left=-850;
                    for(const [branch,gap] of s.gaps.entries()){
                        const signal=branch===0?mats.hazard:map2VisualMats.signal;
                        const edge=gap.x-gap.hx,far=gap.x+gap.hx;
                        districtSolid(s.at,left,edge,floor,s.roof,s.depth,material,'TRANSFER_HALL');
                        districtSolid(s.at,edge,far,floor,gap.y-gap.hy,s.depth,mats.dark,'LOADING_PLINTH');
                        if(index<3){
                            districtSolid(s.at,edge,far,gap.y+gap.hy,s.roof,s.depth,mats.dark,'TRANSFER_MEZZANINE');
                            addVisualPipe(s.at-s.depth/2+20,gap.x,s.roof+19,17,gap.hx*2+64,
                                equipmentShell,'TRANSFER_SUPPLY','side');
                            // Recessed service lights give the interior depth as the pilot crosses it.
                            for(const offset of [-.33,0,.33]){
                                addVisualBlock(s.at+s.depth*offset,gap.x,gap.y+gap.hy-1,
                                    gap.hx*.6,2,7,signal,'CEILING_SERVICE_LIGHT');
                            }
                            for(const side of [-1,1]){
                                addVisualBlock(s.at-s.depth/2-4,gap.x+side*(gap.hx+12),gap.y,
                                    12,gap.hy*1.72,10,signal,'DOCK_JAMB');
                            }
                        }
                        left=far;
                    }
                    districtSolid(s.at,left,850,floor,s.roof+76,s.depth,material,'TRANSFER_WING');
                    for(const side of [-1,1]){
                        const x=side*(545+index%2*100),height=215+index*23;
                        const cell=makeCourseLocalGroup(s.at,x,s.roof+height/2);
                        cell.name='MAP2_ARRIVAL_PRESSURE_CELL';
                        const vessel=new THREE.Mesh(pressureCell,equipmentShell);
                        vessel.scale.set(128,height,149);
                        vessel.rotation.y=side<0?Math.PI:0;
                        cell.add(vessel);
                        sectionAt(s.at).add(cell);
                        addVisualPipe(s.at,x+side*20,s.roof+height*.89,12,s.depth*.61,mats.coolant,'FEED_LINE');
                    }
                    for(const distance of [s.at-s.depth/2-80,s.at+s.depth/2+80])
                        anchors.push({distance,x:s.gaps[0].x,y:s.gaps[0].y});
                }

                // Landside galleries and service piers connect the halls while leaving the yard open.
                for(const [at,side,depth,top] of [[35480,-1,480,160],[36980,1,1000,135],
                    [37440,-1,640,230],[39100,-1,900,265],[40960,1,670,175],
                    [42800,-1,740,210],[44520,1,460,120]]){
                    const x=side*614;
                    districtSolid(at,x-145,x+145,floor,top,depth,map2VisualMats.warm,'SERVICE_GALLERY');
                    addVisualPipe(at,x,top+24,19,depth*.93,mats.copper,'SERVICE_HEADER');
                }
                const exit=map2ThroughRouteTargetAt(to);
                anchors.push({distance:to,x:exit.x,y:exit.y});
                replaceDistrictAnchors(from,to,anchors);
                const fork=stations[2],start=38600,end=41350;
                // The low inlet runs under the pressure main. Keep the hardware
                // on the solid lintel, with the same clear height as the flyable mouth.
                const inlet=fork.gaps[0],face=fork.at-fork.depth/2;
                const mainHeight=inlet.y+inlet.hy+24;
                addVisualPipe(face-12,inlet.x,mainHeight,22,2*inlet.hx+80,
                    mats.copper,'INLET_PRESSURE_MAIN','side');
                const valveMount=makeCourseLocalGroup(face-35,inlet.x+inlet.hx+45,mainHeight);
                const valve=new THREE.Mesh(H4_GFX06A_GEO.valve,mats.hazard);
                valve.scale.setScalar(55);
                valveMount.add(valve);
                sectionAt(face).add(valveMount);
                const before=map2ThroughRouteTargetAt(start),after=map2ThroughRouteTargetAt(end);
                map2TransferFork={id:'PRESSURE_TRANSFER',gate:map2Gates.find(g=>g.distance===fork.at),from:start,to:end,passages:fork.gaps.map((gap,i)=>({
                    id:i?'OUTER_SERVICE':'LOW_PIPE',role:i?'SAFE_STANDARD':'SHORT_TECHNICAL',start,end,
                    nodes:[[start,before.x,before.y],[39400,gap.x,gap.y],
                           [fork.at,gap.x,gap.y],[40600,gap.x,gap.y],[end,after.x,after.y]]
                        .map(([routeProgress,laneX,laneY])=>({routeProgress,laneX,laneY}))
                }))};
            }
            // Authored distances are nominal track metres. The same mouths drive meshes,
            // swept contacts, the racing line and per-pilot passage reservations.
            function buildIndustrialWorks(){
                const from=MAP2_ARRIVAL_END,to=MAP2_SPEEDWAY.from,entry=map2ThroughRouteTargetAt(from);
                const floor=window.starbladeMap2WorldCity.floorY;
                const scale=map2RouteCurve.getLength()/MAP2_DISTANCE;
                const steel=H4_GFX06B_MAT,port=H4_GFX06C_MAT,plant=H4_GFX06A_MAT;
                const kinds=['quarry','cargo','cooling','forge','locks','power'];
                const shopMetal=Object.fromEntries(kinds.map(kind=>{
                    const material=equipmentShell.clone();
                    const {armor,steel}=facilities[kind];
                    material.color.setHex(armor).lerp(new THREE.Color(steel),.38);
                    return [kind,material];
                }));
                const yardRoof=Object.fromEntries(kinds.map(kind=>[
                    kind,map2HullGeometry(facilities[kind].profile.map(([y,x,w,z,d])=>[y-.5,(x-.5)*.3,z*.3,w,d]))
                ]));
                const oreScreen=map2HullGeometry([
                    [-.50,-.03,0,.91,.92],[-.22,.04,.03,.83,.86],[.22,.12,-.04,.55,.70],[.50,.22,-.13,.23,.43]
                ]);
                const heatExchanger=map2HullGeometry([
                    [-.5,0,0,.96,.95],[-.37,0,0,.91,.91],[-.19,0,0,.64,.65],
                    [.14,0,0,.61,.59],[.34,.05,0,.86,.85],[.5,.06,0,.81,.80]
                ]);
                const generatorMast=map2HullGeometry([
                    [-.5,0,0,.94,.94],[-.31,0,0,.92,.92],[.01,.07,0,.62,.65],
                    [.28,.11,-.015,.50,.49],[.5,.17,-.056,.29,.28]
                ]);
                const coil=new THREE.TorusGeometry(.50,.061,6,20).rotateX(Math.PI/2);
                const coilMetal=new THREE.MeshStandardMaterial({
                    color:0x737da6,metalness:.43,roughness:.46,emissive:0x444e85,emissiveIntensity:.48
                });
                const anchors=[{distance:from,x:entry.x,y:entry.y}];
                const gates=[];
                function part(at,x,y,geometry,material,width,height,depth){
                    const group=makeCourseLocalGroup(at,x,y);
                    const mesh=new THREE.Mesh(geometry,material);
                    mesh.scale.set(width,height,depth);
                    group.add(mesh);sectionAt(at).add(group);
                    return mesh;
                }
                // Each layout has its own cross-section and equipment silhouette.
                function cut(at,depth,gaps,roof,material,name){
                    let left=-850;
                    for(const gap of gaps){
                        districtSolid(at,left,gap.x-gap.hx,floor,roof,depth,material,name);
                        left=gap.x+gap.hx;
                    }
                    districtSolid(at,left,850,floor,roof+52,depth,material,name);
                }
                const layouts={
                    quarry(at,d,gaps){
                        cut(at,d,gaps,248,H4_MATERIALS.rock,'QUARRY_CUT');
                        for(const side of [-1,1]){
                            const x=side*610;
                            districtSolid(at+side*80,x-160,x+160,248,360,d*.72,shopMetal.quarry,'QUARRY_BENCH');
                            part(at+side*80,x,423,oreScreen,shopMetal.quarry,262,142,d*scale*.61)
                                .rotation.y=side<0?Math.PI:0;
                        }
                    },
                    cargo(at,d,gaps){
                        // At the freight interchange, both lanes share the same bay.
                        // An intermediate loading deck separates their actual flight volumes.
                        const stacked=gaps.length===2;
                        const low=gaps[0],high=gaps[1];
                        cut(at,d,stacked?[low]:gaps,260,port.cargo,'FREIGHT_STACK');
                        if(stacked){
                            const deck=low.y+low.hy;
                            districtSolid(at,low.x-low.hx,low.x+low.hx,deck,high.y-high.hy,
                                d,shopMetal.cargo,'ELEVATED_LOADING_DECK');
                            addVisualBlock(at-d*.5-3,low.x,deck+12,low.hx*1.85,8,6,
                                port.warning,'DECK_FASCIA');
                        }
                        for(const [i,side] of [-1,1].entries()){
                            const x=side*520;
                            for(let tier=0;tier<=i+1;tier++)
                                districtSolid(at+20*tier,x-120,x+130,260+tier*68,325+tier*68,
                                    d*.75,tier%2?port.frame:shopMetal.cargo,'CONTAINER_TIER');
                            part(at,x,530,H4_GFX06C_GEO.cargoCrane,shopMetal.cargo,330,340,160);
                        }
                        for(const g of stacked?[high]:gaps){
                            const ceiling=g.y+g.hy;
                            districtSolid(at,g.x-g.hx,g.x+g.hx,ceiling,ceiling+54,d*.42,port.frame,'CRANE_BRIDGE');
                            addVisualBlock(at-d*.21-2,g.x,ceiling+19,2*g.hx,9,5,port.warning,'CRANE_EDGE');
                        }
                    },
                    cooling(at,d,gaps){
                        cut(at,d,gaps,235,steel.armored,'COOLING_BASIN');
                        for(const side of [-1,1]){
                            const x=side*(side<0?550:610);
                            part(at,x,520,heatExchanger,shopMetal.cooling,320,570,320)
                                .rotation.y=side<0?Math.PI:0;
                            addVisualPipe(at+60,x,258,18,d*.85,plant.coolant,'RETURN_DUCT');
                        }
                        for(const g of gaps){
                            const bed=g.y-g.hy;
                            districtSolid(at,g.x-g.hx,g.x+g.hx,floor,bed,d,plant.dark,'INTAKE_BED');
                        }
                    },
                    forge(at,d,gaps){
                        cut(at,d,gaps,375,steel.heatSteel,'PRESS_ABUTMENT');
                        for(const g of gaps){
                            const z=g.y+g.hy;
                            districtSolid(at,g.x-g.hx,g.x+g.hx,z,z+105,d*.78,shopMetal.forge,'PRESS_HEAD');
                            districtSolid(at,g.x-g.hx,g.x+g.hx,floor,g.y-g.hy,d,steel.dark,'ANVIL');
                            part(at,g.x,z+185,H4_GFX06B_GEO.piston,shopMetal.forge,170,180,170);
                            addVisualBlock(at-d*.39-2,g.x,z+16,1.7*g.hx,7,7,plant.hazard,'HOT_SEAM');
                        }
                    },
                    locks(at,d,gaps){
                        cut(at,d,gaps,234,plant.paint,'LOCK_CHAMBER');
                        for(const g of gaps){
                            districtSolid(at,g.x-g.hx,g.x+g.hx,floor,g.y-g.hy,d,plant.dark,'LOCK_SILL');
                            for(const side of [-1,1])
                                addVisualBlock(at-d*.5-2,g.x+side*(g.hx+13),32,11,148,6,
                                    map2VisualMats.signal,'WATER_GAUGE');
                        }
                        for(const side of [-1,1]){
                            const x=side*565;
                            part(at,x,316,H4_GFX06C_GEO.drum,shopMetal.locks,190,165,190);
                            addVisualPipe(at,x,394,12,d*.73,shopMetal.locks,'WINCH_DRIVE');
                        }
                    },
                    power(at,d,gaps){
                        cut(at,d,gaps,235,port.frame,'SWITCH_HOUSE');
                        for(const side of [-1,1]){
                            const x=side*530;
                            part(at,x,438,generatorMast,shopMetal.power,175,410,175)
                                .rotation.y=side<0?Math.PI:0;
                            for(const [y,diameter] of [[377,204],[466,174],[548,147]])
                                part(at,x+side*(y-350)*.105,y,coil,coilMetal,diameter,104,diameter);
                        }
                    }
                };
                const gap=(x,y,hx,hy)=>({x,y,hx,hy});
                // Sparse yards alternate with tightly spaced, opposing building noses.
                // Ordered mouths describe distinct real channels across a complex.
                const districts=[
                    ['quarry',[
                        [46100,400,gap(-145,-65,178,160)],[48900,260,gap(212,-48,140,165)],
                        [50100,210,gap(-195,-75,142,155)],[52550,450,gap(-170,-106,115,128),gap(205,20,145,155)]]],
                    ['cargo',[
                        [55800,370,gap(168,-65,155,105)],[57500,280,gap(-158,-98,142,95)],
                        [60300,520,gap(-28,-98,156,70),gap(-28,105,156,73)],
                        [62550,325,gap(215,22,153,118)],[63920,290,gap(-192,-35,146,116)]]],
                    ['cooling',[
                        [66500,530,gap(-108,36,180,98)],[68650,240,gap(216,64,141,98)],
                        [70000,230,gap(-221,-38,150,104)],[72300,420,gap(124,-82,160,116)]]],
                    ['forge',[
                        [74900,380,gap(110,-103,145,92)],[77200,430,gap(-208,-92,118,95),gap(146,48,142,105)],
                        [79700,260,gap(-215,-65,143,100)],[81050,205,gap(195,-18,147,108)]]],
                    ['locks',[
                        [83350,480,gap(86,-85,177,122)],[85450,330,gap(-210,42,135,100)],
                        [87050,225,gap(195,-71,149,108)],[89100,540,gap(-188,-104,115,98),gap(173,35,132,108)]]],
                    ['power',[
                        [91500,335,gap(-206,29,156,160)],[92820,230,gap(191,-36,140,155)],
                        [94500,260,gap(-124,-52,175,168)],[95550,190,gap(0,-18,260,180)]]]
                ];
                const forks=[];
                for(const [kind,stations] of districts){
                    for(const [at,depth,...openings] of stations){
                        layouts[kind](at,depth,openings);
                        const main=openings[0];
                        const gate={distance:at,depth,kind,mode:'CENTER_ONLY',flowStage:'TECH',transferHall:true,
                            laneX:main.x,laneY:main.y,clearX:main.hx,clearY:main.hy,openings};
                        gates.push(gate);
                        for(const distance of [at-depth/2-65,at+depth/2+65])
                            anchors.push({distance,x:main.x,y:main.y});
                        if(openings.length>1)forks.push(gate);
                    }
                }
                // Service buildings on the outer side of each approach establish the
                // bend in the preceding yard without closing sightlines across the fork.
                for(let i=1;i<gates.length;i++){
                    const next=gates[i],previous=gates[i-1];
                    const at=(next.distance+previous.distance)/2;
                    const side=next.laneX>=previous.laneX?-1:1;
                    const x=side*610,depth=Math.min(820,(next.distance-previous.distance)*.42);
                    const top=next.kind==='locks'?62:next.kind==='quarry'?185:125;
                    const yard=districtSolid(at,x-140,x+140,floor,top,depth,shopMetal[next.kind],'YARD_FLANK');
                    yard.parent.userData.map2FacilityKind=next.kind;
                    part(at,x,top+15,yardRoof[next.kind],shopMetal[next.kind],175,30,depth*scale*.82);
                }
                anchors.push({distance:to,x:0,y:0});
                replaceDistrictAnchors(from,to,anchors);
                const first=map2Gates.findIndex(g=>g.distance>=from);
                const after=map2Gates.findIndex(g=>g.distance>=to);
                map2Gates.splice(first,after-first,...gates);
                for(const gate of forks)registerDistrictFork(gate,'WORKS');
            }

            function registerDistrictFork(gate,prefix){
                const at=gate.distance,start=at-960,end=at+960;
                const entry=map2ThroughRouteTargetAt(start),exit=map2ThroughRouteTargetAt(end);
                const complex={id:prefix+'_'+at,from:start,to:end,gate,passages:[]};
                for(const [i,g] of gate.openings.entries()){
                    const nodes=[[start,entry.x,entry.y],[at-gate.depth/2-130,g.x,g.y],
                        [at,g.x,g.y],[at+gate.depth/2+130,g.x,g.y],[end,exit.x,exit.y]];
                    complex.passages.push({id:complex.id+'_'+i,role:i?'SAFE_STANDARD':'SHORT_TECHNICAL',
                        start,end,nodes:nodes.map(([routeProgress,laneX,laneY])=>({routeProgress,laneX,laneY}))});
                }
                map2WorksForks.set(gate,complex);
            }


            function buildFinishPortal(floor){
                const at=makeCourseLocalGroup(MAP2_DISTANCE,0,0);
                map2FinishPortal.position.copy(at.position);
                map2FinishPortal.quaternion.copy(at.quaternion);
                const hull=map2HullGeometry([
                    [-.5,0,0,.91,.9],[-.27,0,0,.96,.93],[.18,.04,-.025,.69,.81],
                    [.36,.10,-.019,.61,.70],[.5,.12,.03,.45,.57]
                ]);
                const frame=new THREE.InstancedMesh(hull,equipmentShell,2);
                const design=[
                    {x:-962,y:(floor+594)*.5,z:0,w:196,h:594-floor,d:252,color:0x78888d,turn:Math.PI},
                    {x:962,y:(floor+594)*.5,z:0,w:196,h:594-floor,d:252,color:0x78888d,turn:0}
                ];
                const dummy=new THREE.Object3D(),tint=new THREE.Color();
                for(const [i,{x,y,z,w,h,d,color,turn}] of design.entries()){
                    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,turn,0);
                    dummy.updateMatrix();
                    frame.setMatrixAt(i,dummy.matrix);
                    frame.setColorAt(i,tint.setHex(color));
                }
                frame.instanceMatrix.needsUpdate=true;frame.instanceColor.needsUpdate=true;
                frame.frustumCulled=false;
                const beam=new THREE.Mesh(map2HullGeometry([
                    [-.5,0,0,.91,.87],[-.29,0,0,.98,.95],[.22,0,.008,.98,.96],[.5,0,.018,.79,.82]
                ]),equipmentShell);
                beam.position.set(0,538,7);
                beam.scale.set(2140,146,234);
                map2FinishPortal.add(frame,beam);

                // Bezel strokes sit flush against the inner structural faces. The
                // open center stays clear at every reachable flight altitude.
                const trim=new THREE.InstancedMesh(H4_MESHES.structure,new THREE.MeshBasicMaterial(),17);
                const bars=[
                    [-937,40,95,13,688,11,0xe6b775],
                    [937,40,95,13,688,11,0xa4d7de],
                    [0,522,125,785,8,12,0xe8c38b]
                ];
                for(let i=0;i<14;i++){
                    const row=Math.floor(i/7),col=i%7;
                    bars.push([(col-3)*46,552+row*22,127,42,18,8,
                        (row+col)%2===0?0xe4e7e0:0x2e4659]);
                }
                for(const [i,[x,y,z,w,h,d,color]] of bars.entries()){
                    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();
                    trim.setMatrixAt(i,dummy.matrix);
                    trim.setColorAt(i,tint.setHex(color));
                }
                trim.instanceMatrix.needsUpdate=true;trim.instanceColor.needsUpdate=true;
                trim.frustumCulled=false;
                map2FinishPortal.add(trim);

                // Four illuminated ribbons make the center of the finish readable
                // from the race camera without adding a closed solid to the opening.
                const positions=[],indices=[],steps=12;
                for(let quarter=0;quarter<4;quarter++){
                    for(let step=0;step<=steps;step++){
                        const a=quarter*Math.PI/2+.18+step/steps*(Math.PI/2-.36);
                        for(const edge of [-3.5,3.5])
                            positions.push((445+edge)*Math.cos(a),(286+edge)*Math.sin(a),7);
                        if(step){
                            const i=(quarter*(steps+1)+step)*2;
                            indices.push(i-2,i-1,i,i,i-1,i+1);
                        }
                    }
                }
                const markers=new THREE.BufferGeometry();
                markers.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
                markers.setIndex(indices);
                const guide=new THREE.Mesh(markers,new THREE.MeshBasicMaterial({
                    color:0xa9dadf,side:THREE.DoubleSide
                }));
                map2FinishPortal.add(guide);
            }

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
                replaceDistrictAnchors(from,to,anchors);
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
                for(const g of gates)if(g.openings.length>1)registerDistrictFork(g,'FINAL');
                buildFinishPortal(floor);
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

        // MAP2-25: shared real-building navigation query.
        // The hidden spline still supplies longitudinal progress only; lateral and
        // vertical targets come from the enriched real-building aperture anchors.
        function map2ThroughRouteTargetAt(progress,lookAhead=0){
            const route=window.starbladeMap2ThroughRoute;
            const anchors=route?.routeAnchors||window.starbladeMap2BuildingRoad?.knots;
            if(!anchors?.length)return null;
            const d=THREE.MathUtils.clamp(progress+lookAhead,0,MAP2_DISTANCE);
            if(map2Segment(d).kind!=='TECH')return null;
            if(d<=anchors[0].distance){
                const a=anchors[0];
                return {distance:d,x:a.x,y:a.y,moduleId:a.moduleId||null,role:a.role||null};
            }
            if(d>=anchors[anchors.length-1].distance){
                const a=anchors[anchors.length-1];
                return {distance:d,x:a.x,y:a.y,moduleId:a.moduleId||null,role:a.role||null};
            }
            // MAP2-45: logarithmic lookup in the ordered, validated route anchors.
            let lo=1,hi=anchors.length-1;
            while(lo<hi){const mid=(lo+hi)>>>1;if(anchors[mid].distance<d)lo=mid+1;else hi=mid;}
            const a=anchors[hi-1],b=anchors[hi];
            const t=THREE.MathUtils.clamp((d-a.distance)/Math.max(1,b.distance-a.distance),0,1);
            const smooth=t*t*(3-2*t);
            const finalCity=d>=MAP2_SPEEDWAY.to&&(a.kind||b.kind);
            const module=finalCity
                ? (a.moduleId&&a.moduleId===b.moduleId?{id:a.moduleId,kind:a.kind}:null)
                : route?.modules?.find(m=>d>=m.entrance.distance&&d<=m.exit.distance)||null;
            return {
                distance:d,
                x:THREE.MathUtils.lerp(a.x,b.x,smooth),
                y:THREE.MathUtils.lerp(a.y,b.y,smooth),
                moduleId:module?.id||a.moduleId||b.moduleId||null,
                role:module?'THROUGH':(a.role||b.role||null),
                inModule:!!module,
                kind:module?.kind||null
            };
        }


        // MAP2-33: choose and interpolate a validated real-building branch for rivals.
        // Choice persists per complex so a pilot never changes its mind halfway through.
        function map2GapRacerProfile(r){
            const raw=[
                r?.pilotProfile?.id,r?.pilotProfile?.name,
                r?.profile?.id,r?.profile?.name,
                r?.aiProfile?.id,r?.aiProfile?.name,
                r?.aiStyle,r?.personality,r?.name
            ].filter(Boolean).join(' ').toUpperCase();
            if(raw.includes('CAUTIOUS')||raw.includes('CYBER'))return 'CAUTIOUS';
            if(raw.includes('AGGRESSIVE')||raw.includes('BLAZE'))return 'AGGRESSIVE';
            if(raw.includes('SPEED')||raw.includes('VIPER'))return 'SPEED';
            return 'BALANCED';
        }

        let map2TransferFork=null;
        const map2WorksForks=new Map();
        function map2GapComplexAt(distance){
            if(map2WorksForks.size&&((distance>=45000&&distance<96250)||distance>=MAP2_SPEEDWAY.to)){
                for(const fork of map2WorksForks.values())
                    if(distance>=fork.from&&distance<=fork.to)return fork;
                return null;
            }
            if(map2TransferFork&&distance>=35000&&distance<45000)
                return distance>=map2TransferFork.from&&distance<=map2TransferFork.to?map2TransferFork:null;
            const sys=window.starbladeMap2PlayablePassages;
            return sys?.complexes?.find(c=>distance>=c.from&&distance<=c.to)||
                window.starbladeMap2FullGapSystem?.extraComplexes?.find(c=>distance>=c.from&&distance<=c.to)||null;
        }


        // MAP2-37: measured cost is a bounded modifier, not a replacement for
        // established pilot personality, approach alignment or traffic reservations.
        function map2GapMeasuredCost(p,complex,profile){
            const m=p?.routeCostMetrics;
            if(!m)return 0;
            const all=complex.passages.map(x=>x.routeCostMetrics).filter(Boolean);
            const shortest=Math.min(m.length,...all.map(x=>x.length));
            const extra=Math.max(0,m.length-shortest);
            const w=({
                SPEED:[.10,13,.025,.07,8,10],
                CAUTIOUS:[.025,28,.06,.30,24,32],
                AGGRESSIVE:[.06,11,.02,.10,8,9],
                BALANCED:[.055,20,.04,.18,15,19]
            })[profile]||[.055,20,.04,.18,15,19];
            const narrow=Math.max(0,180-m.opening)/180;
            const late=m.visibleLead===null?0:1-Math.min(1,m.visibleLead/340);
            return Math.min(100,extra*w[0]+m.turn*w[1]+m.climb*w[2]+
                m.highExposure*w[3]+m.nearSegments*w[4]+(narrow+late*.35)*w[5]);
        }

        function map2GapChoosePassage(r,complex){
            if(!r||!complex?.passages?.length)return null;
            r.map2GapChoices=r.map2GapChoices||{};
            const existing=r.map2GapChoices[complex.id];
            const valid=complex.passages.find(p=>p.id===existing);
            if(valid)return valid;

            const profile=map2GapRacerProfile(r);
            const occupied=new Map();
            if(typeof racers!=='undefined'&&Array.isArray(racers)){
                for(const other of racers){
                    if(other===r)continue;
                    const id=other.map2GapChoices?.[complex.id];
                    if(id)occupied.set(id,(occupied.get(id)||0)+1);
                }
            }
            const seed=String(r.name||'R').split('').reduce((n,ch)=>n+ch.charCodeAt(0),0);
            const scored=complex.passages.map((p,i)=>{
                let cost=Math.hypot((p.nodes[2].laneX-(r.laneX||0)),
                                    (p.nodes[2].laneY-(r.laneY||0))*.78)*.18;
                cost+=(occupied.get(p.id)||0)*92;
                cost+=map2GapMeasuredCost(p,complex,profile);
                if(profile==='SPEED'){
                    if(p.role==='FAST_HIGH_RISK')cost-=82;
                    if(p.role==='SHORT_TECHNICAL')cost-=24;
                    if(p.role==='SAFE_STANDARD')cost+=12;
                }else if(profile==='CAUTIOUS'){
                    if(p.role==='SAFE_STANDARD')cost-=68;
                    if(p.role==='FAST_HIGH_RISK')cost+=128;
                    if(p.role==='SHORT_TECHNICAL')cost+=46;
                }else if(profile==='AGGRESSIVE'){
                    if(p.role==='SHORT_TECHNICAL')cost-=78;
                    if(p.role==='FAST_HIGH_RISK')cost-=30;
                }else{
                    if(p.role==='SAFE_STANDARD')cost-=34;
                    if(p.role==='FAST_HIGH_RISK')cost+=18;
                }
                cost+=((seed+i*37)%23)*1.7;
                return {p,cost};
            }).sort((a,b)=>a.cost-b.cost);
            const chosen=scored[0]?.p||complex.passages[0];
            r.map2GapChoices[complex.id]=chosen.id;
            r.aiStats=r.aiStats||{};
            r.aiStats.map2GapChoicesMade=(r.aiStats.map2GapChoicesMade||0)+1;
            return chosen;
        }

        function map2GapRouteTargetAt(r,basePlan){
            if(!basePlan)return null;
            const complex=map2GapComplexAt(basePlan.distance);
            if(!complex)return basePlan;
            const passage=map2GapChoosePassage(r,complex);
            if(!passage?.nodes?.length)return basePlan;
            const d=basePlan.distance;
            if(d<passage.start||d>passage.end)return basePlan;
            const nodes=passage.nodes;
            let hi=1;
            while(hi<nodes.length&&nodes[hi].routeProgress<d)hi++;
            if(hi>=nodes.length)hi=nodes.length-1;
            const a=nodes[Math.max(0,hi-1)],b=nodes[hi];
            const t=THREE.MathUtils.clamp(
                (d-a.routeProgress)/Math.max(1,b.routeProgress-a.routeProgress),0,1
            );
            const smooth=t; // stay inside the physically validated segment
            return {
                ...basePlan,
                x:THREE.MathUtils.lerp(a.laneX,b.laneX,smooth),
                y:THREE.MathUtils.lerp(a.laneY,b.laneY,smooth),
                multiPassage:true,
                complexId:complex.id,
                passageId:passage.id,
                passageRole:passage.role
            };
        }

        // MAP2: overhead patrol and altitude-fire rule retired for the current race design.
        // A lightweight reset retains compatibility with map transitions and restarts.
        function map2PatrolReset(){
            state.map2Patrol=null;
            window.starbladeMap2Patrol=null;
        }

        // MAP2-45: progress-indexed static collision broadphase. The swept
        // narrowphase, damage and original obstacle order remain unchanged.
        const MAP2_CONTACT_BIN=1000;
        let map2ContactIndex=null;
        const map2ContactPrevious=new Map();
        const map2ContactStats={queries:0,fullScanCandidates:0,indexCandidates:0,maxCandidates:0};
        function map2BuildContactIndex(){
            const bins=new Map(),order=new Map(),dynamic=[];
            map2Obstacles.forEach((o,i)=>{
                order.set(o,i);
                if(o.moveType!=='STATIC'||!Number.isFinite(o.routeProgress)){
                    dynamic.push(o);return;
                }
                const half=o.type==='WRECK_BOX'?o.halfDepth:o.radius;
                if(!Number.isFinite(half)){dynamic.push(o);return;}
                const first=Math.floor((o.routeProgress-half)/MAP2_CONTACT_BIN);
                const last=Math.floor((o.routeProgress+half)/MAP2_CONTACT_BIN);
                for(let bin=first;bin<=last;bin++){
                    if(!bins.has(bin))bins.set(bin,[]);
                    bins.get(bin).push(o);
                }
            });
            map2ContactIndex={bins,order,dynamic,length:map2Obstacles.length};
            return map2ContactIndex;
        }
        function map2ContactCandidates(previous,current,radius,shipId=null){
            if(!map2ContactIndex||map2ContactIndex.length!==map2Obstacles.length)
                map2BuildContactIndex();
            const index=map2ContactIndex;
            const low=Math.min(previous.routeProgress,current.routeProgress)-radius-8;
            const high=Math.max(previous.routeProgress,current.routeProgress)+radius+8;
            if(!Number.isFinite(low)||!Number.isFinite(high))return map2Obstacles;
            const result=new Set(index.dynamic);
            for(let i=Math.floor(low/MAP2_CONTACT_BIN);i<=Math.floor(high/MAP2_CONTACT_BIN);i++)
                for(const o of index.bins.get(i)||[])result.add(o);
            // Keep last-frame contacts so the existing leave-contact semantics
            // work even when the ship moves into a completely different bin.
            if(shipId!==null)for(const o of map2ContactPrevious.get(shipId)||[])
                if(index.order.has(o))result.add(o);
            const list=Array.from(result).sort((a,b)=>index.order.get(a)-index.order.get(b));
            map2ContactStats.queries++;
            map2ContactStats.fullScanCandidates+=map2Obstacles.length;
            map2ContactStats.indexCandidates+=list.length;
            map2ContactStats.maxCandidates=Math.max(map2ContactStats.maxCandidates,list.length);
            return list;
        }
        function activeCourseObstacles(){return map2Active()?map2Obstacles:staticObstacles;}
        function activeCourseItems(){return map2Active()?map2Items:itemBoxes;}
        function map2UpdateVisibility(progress){
            map2CourseGroup.visible=map2Active();
            if(!map2Active())return;
            const windowStart=progress-2400,windowEnd=progress+9000;
            for(const g of map2Sections){
                const from=g.userData.architectureFrom??g.userData.from;
                const to=g.userData.architectureTo??g.userData.to;
                g.visible=(to>=windowStart&&from<=windowEnd)||
                    (to>=windowStart-MAP2_DISTANCE&&from<=windowEnd-MAP2_DISTANCE)||
                    (to>=windowStart+MAP2_DISTANCE&&from<=windowEnd+MAP2_DISTANCE);
            }
            finishGateGroup.visible=false;
            map2FinishPortal.visible=progress>=MAP2_DISTANCE-4000;
        }

        function map2WarmCourseGpu(){
            // Use the race's own meshes, lighting and output encoding so the first
            // view of a district can reuse the same GPU buffers and shader programs.
            const target=new THREE.WebGLRenderTarget(1,1);
            target.texture.encoding=renderer.outputEncoding;
            const previousTarget=renderer.getRenderTarget();
            const show=[...map2Sections,map2FinishPortal].filter(object=>!object.visible);
            const uncull=[];
            try{
                for(const object of show)object.visible=true;
                scene.traverseVisible(object=>{
                    if((object.isMesh||object.isLine||object.isPoints||object.isSprite)&&object.frustumCulled){
                        object.frustumCulled=false;
                        uncull.push(object);
                    }
                });
                renderer.setRenderTarget(target);
                // Warm the course geometry and materials only; no patrol shader or light.
                renderRaceFrame();
                renderer.readRenderTargetPixels(target,0,0,1,1,new Uint8Array(4));
            }finally{
                renderer.setRenderTarget(previousTarget);
                for(const object of uncull)object.frustumCulled=true;
                for(const object of show)object.visible=false;
                target.dispose();
            }
        }

