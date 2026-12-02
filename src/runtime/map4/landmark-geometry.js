        // VQ02: bespoke, recognizable silhouettes for all 12 authored hero sites.
        // Unlike generic repeated boxes these are constructed out of original
        // compound forms, each with its own visual hierarchy and art purpose.
        const h4SignatureStats={sites:0,byRegion:[0,0,0,0],parts:0,types:[]};
        function h4MakeWedgeHull(){
            const outline=new THREE.Shape();
            outline.moveTo(-.52,-.34);
            outline.lineTo(-.36,.23);
            outline.lineTo(-.12,.43);
            outline.lineTo(.16,.40);
            outline.lineTo(.46,-.06);
            outline.lineTo(.53,-.34);
            outline.lineTo(.0,-.18);
            outline.closePath();
            const geometry=new THREE.ExtrudeGeometry(outline,{
                steps:1,depth:.25,bevelEnabled:true,
                bevelSegments:2,bevelThickness:.045,bevelSize:.038,curveSegments:1
            });
            geometry.translate(0,0,-.125);
            geometry.computeVertexNormals();
            return geometry;
        }
        const H4_HERO_GEOMETRY=Object.freeze({
            carvedHull:h4MakeWedgeHull(),
            mesaShelf:new THREE.CylinderGeometry(.54,.40,1,11,2),
            column:new THREE.CylinderGeometry(.19,.32,1,10,2),
            dish:new THREE.SphereGeometry(.5,16,8,0,Math.PI*2,0,Math.PI*.47),
            truss:new THREE.CylinderGeometry(.045,.045,1,6),
            turbine:new THREE.TorusGeometry(.5,.075,8,20),
            dome:new THREE.SphereGeometry(.5,14,8),
            taperedBlock:new THREE.CylinderGeometry(.33,.49,1,6,2)
        });
        const H4_HERO_MATERIAL=Object.freeze({
            weatheredRock:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.sandstone,color:0xc29b76,roughness:.98,flatShading:true}),
            deepRock:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.rock,color:0x916c64,roughness:.99,flatShading:true}),
            paintedSteel:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.steel,color:0xaec7d1,metalness:.66,roughness:.43}),
            shadowSteel:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.darkSteel,color:0x677482,metalness:.58,roughness:.59}),
            copper:new THREE.MeshStandardMaterial({
                color:0xbe9873,metalness:.72,roughness:.40}),
            atmosphereGlass:new THREE.MeshStandardMaterial({
                color:0x2c637f,metalness:.72,roughness:.18,transparent:true,opacity:.83,
                emissive:0x14547b,emissiveIntensity:.25}),
            cyanLight:new THREE.MeshBasicMaterial({color:0x75e6fc}),
            amberLight:new THREE.MeshBasicMaterial({color:0xffb871}),
            emergencyLight:new THREE.MeshBasicMaterial({color:0xff6262})
        });
        for(const k of ['weatheredRock','deepRock'])h4PbrDetails(H4_HERO_MATERIAL[k],'rock');
        for(const k of ['paintedSteel','shadowSteel'])h4PbrDetails(H4_HERO_MATERIAL[k],'metal');
        const h4TerrainPBR={
            rockNormal:h4MicroMaps.rock.normal,
            rockRoughness:h4MicroMaps.rock.roughness
        };

        // GFX-03 canyon-only landmark art kit. Purposeful forms replace a
        // uniform box/cylinder aesthetic without introducing phantom colliders.
        // Shared meshes and materials are created once, never during restart.
        const h4CanyonHeroStats={
            sites:0,parts:0,byKind:{stonegate:0,mesa:0,observation:0},
            archGeometry:0,rockInstances:0,physicalCollidersAdded:0
        };
        function h4CarvedPortalGeometry(){
            const shape=new THREE.Shape();
            shape.moveTo(-.57,-.50);
            shape.lineTo(-.60,-.12);
            shape.lineTo(-.54,.23);
            shape.lineTo(-.37,.47);
            shape.lineTo(-.07,.55);
            shape.lineTo(.29,.48);
            shape.lineTo(.54,.28);
            shape.lineTo(.60,-.21);
            shape.lineTo(.51,-.52);
            shape.lineTo(.31,-.50);
            shape.lineTo(.29,-.38);
            shape.lineTo(-.34,-.38);
            shape.lineTo(-.36,-.50);
            shape.closePath();
            // One real opening in the polygon, not a painted black window.
            const hole=new THREE.Path();
            hole.moveTo(-.26,-.38);
            hole.lineTo(.24,-.38);
            hole.lineTo(.25,-.05);
            hole.lineTo(.19,.16);
            hole.lineTo(.05,.27);
            hole.lineTo(-.09,.25);
            hole.lineTo(-.22,.12);
            hole.closePath();
            shape.holes.push(hole);
            const geo=new THREE.ExtrudeGeometry(shape,{
                depth:.32,steps:1,curveSegments:1,
                bevelEnabled:true,bevelThickness:.022,bevelSize:.026,bevelSegments:2
            });
            geo.translate(0,0,-.16);
            geo.computeVertexNormals();
            return geo;
        }
        const H4_GFX03_GEO=Object.freeze({
            naturalPortal:h4CarvedPortalGeometry(),
            erodedRib:new THREE.CylinderGeometry(.56,.72,1,9,3),
            deepSlab:new THREE.BoxGeometry(1,1,1,1,1,1),
            latticeBeam:new THREE.CylinderGeometry(.055,.065,1,6),
            dishRim:new THREE.TorusGeometry(.5,.042,8,42),
            radarDish:new THREE.SphereGeometry(.5,20,12,0,Math.PI*2,0,Math.PI*.41),
            lens:new THREE.SphereGeometry(.5,16,12)
        });
        const H4_GFX03_MAT=Object.freeze({
            cliff:new THREE.MeshStandardMaterial({
                map:h4NaturalRockMap,normalMap:h4MicroMaps.rock.normal,
                roughnessMap:h4MicroMaps.rock.roughness,
                color:0xc9a68b,roughness:.99,normalScale:new THREE.Vector2(.21,.21),
                flatShading:true
            }),
            shale:new THREE.MeshStandardMaterial({
                map:h4NaturalRockMap,normalMap:h4MicroMaps.rock.normal,
                roughnessMap:h4MicroMaps.rock.roughness,
                color:0x84665f,roughness:.98,flatShading:true
            }),
            strata:new THREE.MeshStandardMaterial({
                map:h4NaturalRockMap,color:0xa99383,
                roughness:.99,flatShading:true
            }),
            rockVertex:new THREE.MeshStandardMaterial({
                map:h4NaturalRockMap,normalMap:h4MicroMaps.rock.normal,
                roughnessMap:h4MicroMaps.rock.roughness,
                color:0xcbb5a0,vertexColors:true,roughness:.98,
                flatShading:true
            }),
            observatorySteel:new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.darkSteel,normalMap:h4MicroMaps.metal.normal,
                color:0x8fa5ad,metalness:.62,roughness:.46
            }),
            brass:new THREE.MeshStandardMaterial({
                color:0xe1b487,metalness:.72,roughness:.32
            }),
            glass:new THREE.MeshStandardMaterial({
                color:0x21617d,metalness:.61,roughness:.20,
                emissive:0x124362,emissiveIntensity:.36
            }),
            signal:new THREE.MeshBasicMaterial({color:0x99e7e6})
        });
        function h4BuildCanyonHeroArt(group,plan){
            if(!['stonegate','mesa','observation'].includes(plan.kind))return;
            const art=new THREE.Group();
            art.name='MAP4_GFX03_'+plan.kind.toUpperCase()+'_SCULPT';
            art.userData.h4Gfx03Hero=true;
            art.userData.visualOnly=true;
            group.add(art);
            const g=H4_GFX03_GEO,m=H4_GFX03_MAT;
            const add=(dp,dx,height,geo,mat,scale,twist=0)=>{
                const obj=h4PlaceStructure(art,plan.at+dp,plan.side+dx,
                    -440+height,geo,mat,scale);
                if(twist)obj.rotateZ(twist);
                obj.userData.visualOnly=true;
                obj.userData.h4Gfx03Part=plan.kind;
                h4CanyonHeroStats.parts++;
                return obj;
            };
            const rock=(dp,dx,height,index,scale,twist=0)=>{
                h4CanyonHeroStats.rockInstances++;
                return add(dp,dx,height,h4Gfx02RockVariants[index%8],
                    m.rockVertex,scale,twist);
            };
            if(plan.kind==='stonegate'){
                // Landmark is readable at distance; new stone legs stay beyond
                // fast-lane flight and the portal remains a true geometric hole.
                const arch=add(-115,-1320,375,g.naturalPortal,m.cliff,
                    [900,740,370],-.035);
                arch.name='MAP4_GFX03_CARVED_PORTAL_OPENING';
                h4CanyonHeroStats.archGeometry++;
                for(let side of [-1,1]){
                    rock(-230,-1320+side*430,190,side+5,[260,440,300],side*.045);
                    rock(55,-1320+side*470,156,side+7,[225,350,245],side*-.06);
                    add(-150,-1320+side*290,575,g.erodedRib,m.shale,
                        [100,115,180],side*.18);
                }
                for(let j=0;j<4;j++){
                    const x=-1320+(j-1.5)*200;
                    add(-135,x,610+Math.sin(j*1.83)*45,g.deepSlab,m.strata,
                        [155,18,215],.03*j);
                }
                rock(-410,-1940,275,3,[330,650,355],-.1);
                rock(95,-590,150,5,[185,360,190],.1);
            }else if(plan.kind==='mesa'){
                // Distinct stepped plateau profile; overlapping high-detail
                // sediment strata create a broken, non-repeated silhouette.
                const baseSide=1450;
                rock(-150,baseSide,300,0,[770,720,590],-.045);
                rock(150,baseSide+520,255,1,[550,590,480],.055);
                rock(-315,baseSide-510,190,5,[450,460,430],-.07);
                for(let i=0;i<5;i++){
                    const y=260+i*103,x=baseSide+Math.sin(i*2.23)*55;
                    const w=740-i*75,depth=580-i*47;
                    add(-145+i*14,x,y,g.erodedRib,
                        i%2?m.shale:m.strata,[w,18,depth],i*.04);
                }
                for(let i=0;i<3;i++){
                    rock(-375+i*260,baseSide-770+i*420,100+i*42,
                        2+i,[240+i*30,265+i*40,215+i*18],.07*i);
                }
                add(180,baseSide+190,690,g.deepSlab,m.strata,
                    [405,27,395],-.07);
            }else{
                // Believable anchored observatory with a structural taper,
                // radar head, bracing, buried service deck and navigation lens.
                const baseSide=-1500;
                rock(-40,baseSide,200,4,[520,480,470],.03);
                add(0,baseSide,405,g.erodedRib,m.observatorySteel,
                    [210,635,205],-.035);
                add(0,baseSide,725,g.deepSlab,m.observatorySteel,
                    [310,43,310],.055);
                const dish=add(15,baseSide,830,g.radarDish,m.brass,
                    [400,155,325]);
                dish.rotation.x=-.48;
                dish.userData.h4Gfx01Replaced='observation';
                const rim=add(15,baseSide,878,g.dishRim,m.observatorySteel,
                    [415,415,400]);
                rim.rotation.x=.54;
                rim.userData.h4Gfx01Replaced='observation';
                const lens=add(17,baseSide,855,g.lens,m.glass,[118,96,125]);
                lens.userData.h4Gfx01Replaced='observation';
                for(let side of [-1,1]){
                    const x=baseSide+side*290;
                    add(-70,x,440,g.latticeBeam,m.observatorySteel,
                        [36,530,36],side*.11);
                    add(105,x,465,g.latticeBeam,m.observatorySteel,
                        [28,440,28],side*-.2);
                    rock(-85,x,125,side+6,[175,270,200]);
                    add(100,x,600,g.lens,m.signal,[30,30,30]);
                }
                add(-160,baseSide,138,g.deepSlab,m.observatorySteel,
                    [650,55,400]);
                for(let i=0;i<3;i++){
                    add(125,baseSide-210+i*210,260,g.deepSlab,
                        i%2?m.observatorySteel:m.brass,[75,285,65],.025*i);
                }
            }
            h4CanyonHeroStats.sites++;
            h4CanyonHeroStats.byKind[plan.kind]++;
        }

