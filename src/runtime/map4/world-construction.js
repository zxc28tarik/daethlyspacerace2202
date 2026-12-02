        function buildPlanetaryWorld() {
            if(planetaryWorldRegions.length) return;
            for(let zoneIndex=0;zoneIndex<PLANETARY_REGIONS.length;zoneIndex++){
                const def=PLANETARY_REGIONS[zoneIndex], zone=new THREE.Group();
                zone.userData.from=def.from;
                zone.userData.to=def.to;
                zone.userData.name=def.name;
                zone.add(h4GroundStrip(def));
                if(def.type==='canyon')h4AddCanyonEscarpments(zone,def);
                // Distinct skyline silhouettes, off the main flight axis.
                const count=def.type==='industrial'?34:28;
                for(let n=0;n<count;n++){
                    const d=def.from+300+(n+0.5)*(def.to-def.from-600)/count;
                    const sideSign=n%2?1:-1;
                    const spread=def.type==='battlefield'?770:650;
                    const side=sideSign*(spread+(n*103)%560);
                    if(def.type==='canyon'){
                        const height=230+(n*73)%510;
                        h4PlaceStructure(zone,d,side,-440+height*0.5,
                            h4Gfx02RockVariants[(n*3)%8],
                            h4Gfx02RockMaterial,
                            [135+(n%4)*26,height,125+(n%3)*32]);
                        h4CanyonSurfaceStats.replacedSilhouettes++;
                    }else if(def.type==='battlefield'){
                        // GFX04: replace the old corridor of 28 uniform
                        // rectangular towers with sparse, low wreck contours.
                        // The three distinct hero pockets now define the stage.
                        if(n%3===0){
                            const h=35+(n*23)%100;
                            const wreck=h4PlaceStructure(zone,d,side,-438+h*.45,
                                n%2?H4_GFX04_GEO.brokenPlate:H4_GFX04_GEO.fracturedCarrier,
                                n%2?H4_GFX04_MAT.soot:H4_GFX04_MAT.armor,
                                [190+(n%4)*48,h,215+(n%3)*46]);
                            wreck.userData.w04VisualOnly=true;
                            wreck.name='MAP4_GFX04_MIDFIELD_RUIN';
                        }
                    }else if(def.type==='industrial'){
                        const height=370+(n*53)%690;
                        h4PlaceStructure(zone,d,side,-440+height/2,
                            n%3===0?H4_MESHES.tower:H4_MESHES.structure,
                            H4_MATERIALS.steel,[85+(n%5)*15,height,90+(n%4)*20]);
                        if(n%5===0)h4PlaceStructure(zone,d,side+sideSign*170,-55,
                            H4_MESHES.structure,H4_MATERIALS.core,[28,18,30]);
                    }else{
                        const height=210+(n*39)%350;
                        h4PlaceStructure(zone,d,side,-440+height/2,H4_MESHES.structure,
                            H4_MATERIALS.wall,[135,height,170]);
                        if(n%5===0)h4PlaceStructure(zone,d,side+sideSign*155,-260,
                            H4_MESHES.tower,H4_MATERIALS.core,[30,160,30]);
                    }
                }
                // Large navigational altitude beacons, not collision hoops.
                for(let k=1;k<=3;k++){
                    if(zoneIndex===1&&k!==2)continue; // center navigation only
                    const d=def.from+(def.to-def.from)*k/4;
                    const beacon=h4PlaceStructure(zone,d,(k%2?1:-1)*315,90,
                        H4_MESHES.beacon,H4_MATERIALS.marker,[70,70,70]);
                    beacon.rotateX(Math.PI*0.5);
                }
                h4PopulateRegion(zone,zoneIndex);
                h4PopulateWideScenery(zone,zoneIndex,def);
                if(zoneIndex===3)h4Gfx07DressFinalSector(zone);
                h4AddCloudLayer(zone,zoneIndex,def);
                h4AddAtmosphericField(zone,zoneIndex,def);
                if(zoneIndex===0)h4PopulateCanyonRoutes(zone);
                if(zoneIndex===1){
                    h4BuildArenaCity(zone);
                    h4BuildArenaWarfront(zone);
                    h4BuildGfx04DAtmosphere(zone);
                    // Old W01 and VQ02 crash/defense/wreck silhouettes overlap
                    // new GFX04 set pieces. Keep the HUD landmark identities.
                    for(const lm of h4WorldLandmarks.filter(l=>l.zone===1)){
                        for(const child of lm.group.children){
                            if(child.userData.landmark || child.name==='MAP4_VQ04_CONTACT_SHADOW')continue;
                            if(child.name.startsWith('MAP4_LEGACY_W01_') ||
                                child.userData.signature){
                                child.visible=false;
                                h4Gfx04Stats.hiddenOldLandmarks++;
                            }
                        }
                    }
                }
                if(zoneIndex===2){
                    h4BuildIndustrialGauntlet(zone);
                    h4Gfx06mApplyIndustrialMaterials(zone);
                    h4Vis02DressIndustry(zone);
                    h4Gfx11bFinalizeCameraMask();
                    h4Gfx06dInitializeLod(zone);
                    h4Gfx06dcAddStationDecals();
                    h4Gfx11cBuildIndustryIdentities(zone);
                    h4Gfx11c2CurateIndustry();
                    h4Gfx11c3BuildComposition(zone);
                    h4Gfx11c4BuildHeroArchitecture(zone);
                    h4Gfx11c5BuildLook(zone);
                    h4Gfx11c6BuildSkyline(zone);
                    h4Gfx11c7BuildCuration(zone);
                    h4Gfx11c8BuildFacades(zone);
                    h4Gfx11c9BuildFunctionalIndustry(zone);
                    h4Gfx11c10BuildDistricts(zone);
                    h4Gfx11c11BuildRelief(zone);
                    h4Gfx11c12BuildDepth(zone);
                    h4Gfx11c17BuildDensity(zone);
                    // GFX04: visually gate next-stage factories, not the
                    // continuous terrain. Otherwise the arena revealed a
                    // literal hole in the planet behind the three warfronts.
                    const models=new THREE.Group();
                    models.name='MAP4_GFX04_INDUSTRIAL_STRUCTURE_VISUALS';
                    const factoryChildren=zone.children.slice(1);
                    for(const child of factoryChildren)models.add(child);
                    zone.add(models);
                    zone.userData.gfx04IndustrialVisuals=models;
                }
                planetaryWorldGroup.add(zone);
                planetaryWorldRegions.push(zone);
            }
        }

