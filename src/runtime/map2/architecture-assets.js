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

