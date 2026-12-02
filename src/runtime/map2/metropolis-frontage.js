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



