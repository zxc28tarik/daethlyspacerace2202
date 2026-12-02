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
