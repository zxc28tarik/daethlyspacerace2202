        function h4Gfx06eOpenArch(){
            const shell=new THREE.Shape();
            shell.moveTo(-.59,-.5);shell.lineTo(-.59,.19);
            shell.lineTo(-.45,.39);shell.lineTo(-.24,.50);
            shell.lineTo(.23,.50);shell.lineTo(.46,.38);
            shell.lineTo(.59,.17);shell.lineTo(.59,-.5);
            shell.closePath();
            const opening=new THREE.Path();
            opening.moveTo(-.40,-.5);opening.lineTo(-.40,.10);
            opening.lineTo(-.28,.27);opening.lineTo(-.12,.32);
            opening.lineTo(.14,.32);opening.lineTo(.31,.23);
            opening.lineTo(.40,.07);opening.lineTo(.40,-.5);
            opening.closePath();
            shell.holes.push(opening);
            const g=new THREE.ExtrudeGeometry(shell,{
                depth:.24,steps:1,curveSegments:3,bevelEnabled:true,
                bevelSize:.016,bevelThickness:.024,bevelSegments:2
            });
            g.translate(0,0,-.12);g.computeVertexNormals();
            return g;
        }
        const H4_GFX06E_GEO=Object.freeze({
            block:new THREE.BoxGeometry(1,1,1),
            round:new THREE.CylinderGeometry(.5,.5,1,16,1),
            taper:new THREE.CylinderGeometry(.32,.48,1,16,1),
            spine:new THREE.CylinderGeometry(.14,.18,1,10),
            ring:new THREE.TorusGeometry(.50,.055,10,36),
            orbitalRing:new THREE.TorusGeometry(.50,.035,10,56),
            pad:new THREE.CylinderGeometry(.5,.5,.08,32,1),
            nose:new THREE.ConeGeometry(.5,1,16),
            dome:new THREE.SphereGeometry(.5,16,10),
            prow:new THREE.OctahedronGeometry(.5,1),
            frame:h4Gfx06eOpenArch()
        });
                // Keep final-sector PBR materials on atlas objects initialized before
        // this kit. GFX06M/D texture declarations occur later in this file.
        const H4_GFX06E_MAT=Object.freeze({
            fortress:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.steel,normalMap:h4MicroMaps.metal.normal,
                roughnessMap:h4MicroMaps.metal.roughness,
                normalScale:new THREE.Vector2(.08,.08),
                color:0x6b7d86,metalness:.55,roughness:.72,
                side:THREE.DoubleSide
            }),
            armor:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.steel,normalMap:h4MicroMaps.metal.normal,
                roughnessMap:h4MicroMaps.metal.roughness,
                normalScale:new THREE.Vector2(.10,.10),
                color:0x9cabb4,metalness:.64,roughness:.56,
                side:THREE.DoubleSide
            }),
            graphite:new THREE.MeshStandardMaterial({
                color:0x283946,metalness:.62,roughness:.64,
                side:THREE.DoubleSide
            }),
            weathered:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.steel,normalMap:h4MicroMaps.metal.normal,
                color:0x8d806f,metalness:.44,roughness:.77,
                side:THREE.DoubleSide
            }),
            brass:new THREE.MeshStandardMaterial({
                color:0xb08c67,metalness:.70,roughness:.48
            }),
            glass:new THREE.MeshStandardMaterial({
                color:0x476e82,metalness:.52,roughness:.27,
                emissive:0x102b40,emissiveIntensity:.18,
                side:THREE.DoubleSide
            }),
            launch:new THREE.MeshStandardMaterial({
                color:0xc4cbd0,metalness:.52,roughness:.45,
                side:THREE.DoubleSide
            }),
            cyan:new THREE.MeshBasicMaterial({color:0x79cddb}),
            amber:new THREE.MeshBasicMaterial({color:0xf5b877}),
            red:new THREE.MeshBasicMaterial({color:0xec786d})
        });
        function h4BuildGfx06eFinalHero(group,plan){
            if(!['outpost','spaceport','launch'].includes(plan.kind))return;
            const art=new THREE.Group(),kind=plan.kind;
            art.name='MAP4_GFX06E_'+kind.toUpperCase()+'_HERO';
            art.userData.visualOnly=true;
            art.userData.h4Gfx06e=true;
            art.userData.kind=kind;
            const g=H4_GFX06E_GEO,m=H4_GFX06E_MAT;
            const flank=kind==='spaceport'?940:-1120;
            const at=plan.at,originSide=plan.side+flank;
            let localParts=0,localFine=0;
            const add=(name,dp,x,height,geo,mat,w,h,d,
                rotationX=0,rotationZ=0,fine=false)=>{
                const progress=at+dp,mesh=new THREE.Mesh(geo,mat);
                mesh.name=name;
                mesh.userData.visualOnly=true;
                mesh.userData.h4Gfx06e=true;
                mesh.userData.h4Gfx06eKind=kind;
                mesh.position.copy(h4WorldPosition(progress,originSide+x,
                    -440+height));
                mesh.quaternion.setFromUnitVectors(H4_UP,
                    getRaceFrameAtDistance(progress).up);
                if(rotationX)mesh.rotateX(rotationX);
                if(rotationZ)mesh.rotateZ(rotationZ);
                mesh.scale.set(w,h,d);
                art.add(mesh);localParts++;h4Gfx06eStats.parts++;
                if(fine){
                    mesh.userData.h4Gfx06eFine=true;
                    h4Gfx06eFineArt.push(mesh);localFine++;
                }
                return mesh;
            };
            if(kind==='outpost'){
                // A layered defense bastion with a recognizable low bunker,
                // staggered perimeter, elevated watch turrets and open gate.
                add('LM10_COMMAND_CITADEL',80,0,230,g.taper,m.fortress,
                    1120,900,820);
                add('LM10_ARMORED_COMMAND_ROOF',80,0,720,g.block,m.graphite,
                    1230,110,940);
                add('LM10_SLOPED_BUNKER_FACE',-150,-60,35,
                    g.block,m.armor,1280,155,890);
                for(const side of [-1,1]){
                    const x=side*750;
                    add('LM10_BASTION_GUARD_TOWER_'+side,-290,x,440,
                        g.taper,m.armor,280,1280,280);
                    add('LM10_WATCH_CAP_'+side,-290,x,1110,
                        g.block,m.graphite,350,130,360);
                    add('LM10_BASTION_BEACON_'+side,-290,x,1210,
                        g.dome,m.red,88,85,88,0,0,true);
                    add('LM10_RAMPART_'+side,-80,side*610,100,
                        g.block,m.fortress,340,280,760);
                    add('LM10_LONG_RANGE_DEFENSE_'+side,460,side*690,240,
                        g.round,m.graphite,185,560,185);
                    add('LM10_TURRET_COWL_'+side,460,side*690,558,
                        g.dome,m.weathered,370,160,340);
                    add('LM10_TURRET_BORE_'+side,330,side*690,560,
                        g.spine,m.graphite,65,510,65,Math.PI/2);
                    add('LM10_GUARD_LIGHT_'+side,-580,x,180,
                        g.dome,m.amber,68,68,68,0,0,true);
                }
                add('LM10_OPEN_SECURITY_GATE',-600,0,260,
                    g.frame,m.armor,750,660,210);
                add('LM10_GATE_SCAN_BAR',-615,0,580,
                    g.block,m.cyan,620,24,95,0,0,true);
                add('LM10_COMMAND_RADAR_MAST',370,0,1110,
                    g.spine,m.brass,80,1050,80);
                add('LM10_COMMAND_RADAR_ARRAY',370,0,1670,
                    g.dome,m.glass,430,150,390,.19);
                add('LM10_RADAR_AXIS',370,0,1510,
                    g.round,m.graphite,130,240,130);
                for(const dp of [-520,280,790]){
                    add('LM10_CROSS_RAMPART_'+dp,dp,0,60,
                        g.block,m.weathered,1610,120,105);
                }
            } else if(kind==='spaceport'){
                // Three broad landing pads, two hollow hangars, elevated
                // terminal and command needle. Real imported GLB patrol
                // fighter remains mounted by GFX01 after this function.
                add('LM11_FLIGHT_DECK_SPINE',60,0,40,
                    g.block,m.graphite,2040,145,1550);
                for(const [i,x] of [-720,0,720].entries()){
                    add('LM11_LANDING_PAD_'+i,(i-1)*440,x,80,
                        g.pad,m.fortress,1020,190,1020);
                    add('LM11_LANDING_PERIMETER_'+i,(i-1)*440,x,148,
                        g.ring,m.cyan,850,850,850,Math.PI/2,0,true);
                    add('LM11_PAD_CENTRE_'+i,(i-1)*440,x,150,
                        g.round,m.weathered,250,30,250);
                }
                for(const [i,x] of [-900,900].entries()){
                    add('LM11_OPEN_HANGAR_ARCH_'+i,570,x,490,
                        g.frame,m.armor,1200,1050,660);
                    add('LM11_HANGAR_ROOF_RIDGE_'+i,570,x,1030,
                        g.block,m.graphite,1400,120,720);
                    add('LM11_HANGAR_SERVICE_SLAB_'+i,570,x,68,
                        g.block,m.fortress,1200,135,760);
                    add('LM11_HANGAR_CRANE_SPAN_'+i,600,x,750,
                        g.block,m.brass,1180,90,190);
                    add('LM11_HANGAR_SCAN_LIGHT_'+i,495,x,850,
                        g.dome,m.amber,86,65,86,0,0,true);
                }
                add('LM11_AIR_TRAFFIC_CONTROL_TOWER',1300,1100,850,
                    g.taper,m.fortress,300,1580,320);
                add('LM11_TRAFFIC_GLASS_CROWN',1300,1100,1670,
                    g.round,m.glass,480,160,500);
                add('LM11_CONTROL_RADAR',1300,1100,1790,
                    g.dome,m.armor,320,80,340,.20);
                add('LM11_TAXIWAY_TO_HANGAR',330,0,50,
                    g.block,m.weathered,1750,40,470);
                for(let i=0;i<8;i++){
                    const x=(i%2?1:-1)*1060,dp=-740+Math.floor(i/2)*420;
                    add('LM11_APPROACH_LIGHT_'+i,dp,x,165,
                        g.dome,m.cyan,50,45,50,0,0,true);
                }
                // Parked angular scout sculpture; loaded GLB fighter nearby
                // remains intact as a separate GFX01 asset, not overwritten.
                add('LM11_PARKED_SCOUT_HULL',-290,420,280,
                    g.prow,m.launch,410,150,760,0,-.10);
                for(const x of [240,600]){
                    add('LM11_SCOUT_WING_'+x,-290,x,280,
                        g.block,m.armor,330,35,260,0,x===240?.17:-.17);
                }
            } else {
                // A gigantic structural elevator/rocket gantry on the west
                // flank, leaving the central y>=850 ascent passage open.
                add('LM12_LAUNCH_FOUNDATION',0,0,34,
                    g.block,m.graphite,1820,170,1350);
                add('LM12_ROCKET_MAIN_STAGE',70,0,1290,
                    g.round,m.launch,280,2450,280);
                add('LM12_LAUNCH_NOSE',70,0,2720,
                    g.nose,m.armor,290,520,290);
                add('LM12_PROPULSION_COLLAR',70,0,102,
                    g.round,m.brass,350,190,350);
                for(const x of [-480,480]){
                    add('LM12_ASSIST_BOOSTER_'+x,80,x,790,
                        g.round,m.weathered,170,1420,170);
                    add('LM12_BOOSTER_NOSE_'+x,80,x,1540,
                        g.nose,m.launch,170,330,170);
                }
                for(const [i,x] of [-950,950].entries()){
                    add('LM12_OPEN_SERVICE_GANTRY_'+i,0,x,1440,
                        g.frame,m.fortress,700,2830,530);
                    add('LM12_GANTRY_TIP_'+i,0,x,2900,
                        g.block,m.brass,700,120,680);
                    add('LM12_BEACON_'+i,0,x,3020,
                        g.dome,m.red,105,100,105,0,0,true);
                }
                for(let i=0;i<5;i++){
                    const y=350+i*460;
                    add('LM12_TRANSFER_DECK_'+i,0,0,y,
                        g.block,i%2?m.graphite:m.fortress,
                        1980,80,400);
                    add('LM12_ORBITAL_SERVICE_RING_'+i,40,0,y+100,
                        g.orbitalRing,i===4?m.cyan:m.brass,
                        660-i*45,660-i*45,660-i*45,
                        Math.PI/2,0,i!==4);
                }
                for(const sign of [-1,1]){
                    add('LM12_AERIAL_SUPPORT_'+sign,640,sign*700,1170,
                        g.spine,m.armor,145,2420,145);
                    add('LM12_AERIAL_ANCHOR_'+sign,640,sign*700,2450,
                        g.taper,m.graphite,280,350,280);
                    add('LM12_STABILIZER_BAR_'+sign,0,sign*570,1910,
                        g.block,m.weathered,730,80,260);
                }
                add('LM12_UPLINK_MAST',-330,-50,2900,
                    g.spine,m.armor,68,900,68);
                add('LM12_UPLINK_ARRAY',-330,-50,3390,
                    g.dome,m.glass,310,120,300);
                add('LM12_LAUNCH_RESTRICTED_LIGHT',-600,0,250,
                    g.ring,m.amber,520,520,520,Math.PI/2,0,true);
            }
            // Legacy visual collections are kept in the scene for rollback,
            // but no duplicated boxes may obscure the new authentic hero.
            const legacy=group.children.find(c=>
                c.name==='MAP4_LEGACY_W01_'+kind.toUpperCase());
            const sig=group.children.find(c=>
                c.userData.signature===kind);
            if(legacy){
                legacy.visible=false;h4Gfx06eStats.legacyHidden++;
            }
            if(sig){
                sig.visible=false;h4Gfx06eStats.signatureHidden++;
            }
            art.userData.partCount=localParts;
            art.userData.fineCount=localFine;
            art.userData.anchorProgress=plan.at;
            art.userData.anchorSide=originSide;
            group.add(art);
            h4Gfx06eStats.sites++;
            h4Gfx06eStats.drawGroups++;
            h4Gfx06eStats.byKind[kind]=localParts;
        }
        function h4Gfx06eUpdateFineDetail(){
            if(state.activeMap!==MAP_MODES.MAP4)return;
            const range=h4Gfx10CurrentProfile().detailRange;
            for(const mesh of h4Gfx06eFineArt){
                const dist2=camera.position.distanceToSquared(mesh.position);
                if(mesh.visible&&dist2>(7800*range)**2)mesh.visible=false;
                else if(!mesh.visible&&dist2<(6950*range)**2)mesh.visible=true;
            }
        }
