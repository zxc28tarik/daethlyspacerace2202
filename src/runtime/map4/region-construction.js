        function h4CreateLandmark(zone, regionIndex, plan) {
            const group=new THREE.Group();
            group.name='MAP4_'+plan.kind.toUpperCase()+'_'+Math.round(plan.at);
            group.userData.landmark=true;
            zone.add(group);
            h4AddContactShadow(group,plan);
            const legacyDecor=new THREE.Group();
            legacyDecor.name='MAP4_LEGACY_W01_'+plan.kind.toUpperCase();
            group.add(legacyDecor);
            const add=(delta,shift,height,geo,mat,sx,sy,sz)=>{
                const obj=h4PlaceStructure(legacyDecor,plan.at+delta,plan.side+shift,
                    -440+height,geo,mat,[sx,sy,sz]);
                h4WorldContentStats.decorMeshes++;
                return obj;
            };
            const dark=H4_DETAIL_MAT.cliffShadow;
            const gold=H4_DETAIL_MAT.warning;
            const metal=H4_DETAIL_MAT.oxidized;
            const armor=H4_DETAIL_MAT.armor;
            switch(plan.kind){
                case 'stonegate':
                    for(const side of [-1,1]) {
                        add(side*115,side*185,260,H4_MESHES.rock,H4_DETAIL_MAT.sandstone,145,540,150);
                        add(0,side*160,95,H4_DETAIL_GEO.wedge,dark,105,170,100);
                    }
                    add(0,0,495,H4_MESHES.structure,H4_DETAIL_MAT.sandstone,360,70,110);
                    add(-85,0,570,H4_DETAIL_GEO.hull,gold,22,28,22);
                    break;
                case 'mesa':
                    for(let i=0;i<7;i++) {
                        const h=170+((i*67)%360);
                        add(i*68-210,(i%2?1:-1)*(140+i*28),h*0.5,H4_MESHES.rock,
                            i%3?H4_DETAIL_MAT.sandstone:dark,130+(i%3)*30,h,135);
                    }
                    break;
                case 'observation':
                    add(0,0,130,H4_MESHES.structure,metal,190,260,220);
                    add(0,0,282,H4_DETAIL_GEO.plate,dark,230,80,230);
                    for(const side of [-1,1]) {
                        add(40,side*112,360,H4_DETAIL_GEO.mast,metal,20,180,20);
                        add(40,side*112,454,H4_DETAIL_GEO.hull,gold,23,23,23);
                    }
                    break;
                case 'crash':
                    add(0,0,90,H4_MESHES.structure,armor,350,135,95);
                    add(-110,0,128,H4_DETAIL_GEO.wedge,H4_DETAIL_MAT.hazard,145,90,145);
                    for(let i=0;i<6;i++){
                        add((i-2)*60,(i%2?1:-1)*(160+i*11),42,
                            H4_DETAIL_GEO.wedge,metal,30+i*9,60+i*7,35+i*6);
                    }
                    break;
                case 'defense':
                    for(const side of [-1,1]){
                        add(0,side*185,70,H4_MESHES.structure,armor,200,140,110);
                        add(0,side*185,153,H4_MESHES.tower,metal,55,90,55);
                        add(-35,side*185,215,H4_DETAIL_GEO.hull,H4_DETAIL_MAT.hazard,23,25,23);
                    }
                    add(100,0,11,H4_DETAIL_GEO.plate,metal,250,6,210);
                    break;
                case 'wreck':
                    add(0,0,55,H4_MESHES.structure,armor,240,100,230);
                    for(let i=0;i<7;i++){
                        add((i-3)*55,(i%2?1:-1)*(75+i*26),36,
                            H4_DETAIL_GEO.wedge,i%2?dark:metal,25+i*10,45+i*8,40+i*7);
                    }
                    add(70,-120,158,H4_DETAIL_GEO.ring,gold,58,58,58);
                    break;
                case 'refinery':
                    add(0,0,85,H4_MESHES.structure,armor,340,170,255);
                    for(const side of [-1,1]){
                        add(-70,side*175,210,H4_MESHES.tower,metal,62,420,62);
                        add(-70,side*175,435,H4_DETAIL_GEO.ring,H4_DETAIL_MAT.hazard,49,49,49);
                        add(110,side*140,115,H4_MESHES.structure,metal,110,230,110);
                    }
                    add(30,0,330,H4_MESHES.structure,H4_DETAIL_MAT.cyan,70,18,60);
                    break;
                case 'factory':
                    for(let i=0;i<3;i++){
                        const pos=(i-1)*200;
                        add(i*60,pos,185,H4_MESHES.structure,armor,180,370,190);
                        add(i*60,pos,397,H4_DETAIL_GEO.plate,metal,210,35,215);
                        add(i*60,pos,485,H4_DETAIL_GEO.mast,H4_DETAIL_MAT.warning,22,195,22);
                    }
                    break;
                case 'power':
                    add(0,0,65,H4_MESHES.structure,armor,300,130,230);
                    for(const side of [-1,1]){
                        add(0,side*190,300,H4_MESHES.tower,metal,65,600,65);
                        add(0,side*190,612,H4_DETAIL_GEO.sphere,H4_DETAIL_MAT.cyan,42,42,42);
                        add(0,side*190,515,H4_DETAIL_GEO.ring,H4_DETAIL_MAT.purple,90,90,90);
                    }
                    break;
                case 'outpost':
                    for(const side of [-1,1]){
                        add(0,side*210,160,H4_MESHES.structure,H4_MATERIALS.wall,135,320,140);
                        add(0,side*210,335,H4_DETAIL_GEO.hull,H4_DETAIL_MAT.hazard,45,45,45);
                    }
                    add(-110,0,55,H4_MESHES.structure,armor,270,110,145);
                    break;
                case 'spaceport':
                    add(0,0,18,H4_DETAIL_GEO.plate,armor,370,22,370);
                    add(0,0,29,H4_DETAIL_GEO.ring,H4_DETAIL_MAT.cyan,260,260,260);
                    for(const side of [-1,1]){
                        add(-55,side*280,170,H4_MESHES.structure,H4_MATERIALS.wall,140,340,150);
                        add(50,side*210,75,H4_DETAIL_GEO.hull,H4_DETAIL_MAT.energy,65,30,100);
                    }
                    break;
                case 'launch':
                    add(0,0,36,H4_DETAIL_GEO.plate,armor,430,30,400);
                    add(0,0,520,H4_MESHES.tower,metal,82,1000,82);
                    add(0,0,1030,H4_DETAIL_GEO.ring,H4_DETAIL_MAT.purple,165,165,165);
                    for(const side of [-1,1]){
                        add(90,side*245,320,H4_MESHES.structure,H4_MATERIALS.wall,90,640,130);
                        add(90,side*245,654,H4_DETAIL_GEO.hull,gold,50,50,50);
                    }
                    break;
            }
            h4AddSignatureArchitecture(group,regionIndex,plan);
            if(regionIndex===3)h4BuildGfx06eFinalHero(group,plan);
            // The VQ02/W01 silhouettes are retained as hidden fallbacks for
            // only these three canyon sites. Their duplicate shapes no longer
            // cover the GFX03 rock/observatory assets in active gameplay.
            if(regionIndex===0){
                h4BuildCanyonHeroArt(group,plan);
                legacyDecor.visible=false;
                h4Gfx03bCompositionStats.hiddenLegacy++;
                const oldSignature=group.children.find(c=>c.userData.signature===plan.kind);
                if(oldSignature){
                    oldSignature.visible=false;
                    h4Gfx03bCompositionStats.hiddenSignatures++;
                }
            }
            h4MountGfx01Model(group,plan);
            h4WorldLandmarks.push({
                zone:regionIndex,
                at:plan.at,
                name:plan.name,
                group,
                kind:plan.kind
            });
            h4WorldContentStats.landmarks++;
            h4WorldContentStats.byRegion[regionIndex]++;
        }
        function h4PopulateRegion(zone,regionIndex) {
            const plans=H4_LANDMARK_PLANS[regionIndex];
            for(const plan of plans) h4CreateLandmark(zone,regionIndex,plan);
        }

        // W05 Industrial gauntlet: three meaningful altitude/lane options.
        // Physics volumes are generated ONLY for visible collidable structures.
        const H4_INDUSTRY=Object.freeze({
            from:MAP4_PHASES.arenaEnd,to:MAP4_PHASES.industryEnd,
            fastCenter:-800,huntCenter:900,fastBonus:1.12,
            upperY:760,lowY:-100
        });
        const h4IndustrialGroups=[];
        const h4IndustrialColliders=[];
        const h4IndustrialStats={stations:0,meshes:0,physical:0};
