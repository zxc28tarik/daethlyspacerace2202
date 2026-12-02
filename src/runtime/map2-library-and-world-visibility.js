        // MAP2-48: the final Map2 model sources are now embedded in this
        // self-contained HTML. All placement/physics rules stay in Map2.
        let map2IndependentLibrary=null;
        let map2IndependentLoadPromise=null;
        async function map2LoadIndependentLibrary(){
            if(map2IndependentLibrary)return map2IndependentLibrary;
            if(map2IndependentLoadPromise)return map2IndependentLoadPromise;
            map2IndependentLoadPromise=(async()=>{
                const content=document.getElementById('map2-48-gzip-archive')?.content?.textContent?.trim();
                const manifestContent=document.getElementById('map2-48-source-manifest')?.content?.textContent;
                if(!content||!manifestContent)
                    throw new Error('MAP2-48 embedded asset snapshot missing');
                if(typeof DecompressionStream!=='function')
                    throw new Error('MAP2-48 gzip decoding unavailable in this browser');
                const bytes=Uint8Array.from(atob(content),c=>c.charCodeAt(0));
                const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
                const json=await new Response(stream).text();
                const model=new THREE.ObjectLoader().parse(JSON.parse(json));
                const manifest=JSON.parse(manifestContent);
                const sources=new Map(model.children.map(obj=>[obj.userData.map2LibraryId,obj]));
                const get=id=>{
                    const result=sources.get(id);
                    if(!result)throw new Error('MAP2-48 missing archived source: '+id);
                    return result;
                };
                const stations=Array.from({length:6},(_,i)=>get('station-'+i));
                const city=get('urban-district');
                const landmarks=manifest.sourceManifest
                    .filter(m=>m.id.startsWith('landmark-'))
                    .map(m=>({at:m.progress,group:get(m.id)}));
                const finalCorridors=manifest.sourceManifest
                    .filter(m=>m.id.startsWith('final-corridor-'))
                    .map(m=>get(m.id));
                const industrialVisuals=get('industrial-visuals');
                if(stations.length!==6||landmarks.length!==8||finalCorridors.length<20)
                    throw new Error('MAP2-48 source family incomplete');
                map2IndependentLibrary={stations,city,landmarks,finalCorridors,industrialVisuals,
                    manifest,model};
                window.starbladeMap2IndependentAssets={
                    mode:'ARCHIVED_MAP2_SOURCES',roots:manifest.libraryRootCount,
                    meshes:manifest.originalMeshCount,compressedBytes:bytes.byteLength,
                    map4WorldConstructed:false
                };
                return map2IndependentLibrary;
            })().catch(error=>{
                // MAP2-50: reject missing independent sources; never construct Map4.
                console.error('MAP2 independent asset load failed:',error);
                window.starbladeMap2IndependentAssets={mode:'MAP2_ASSET_LOAD_FAILED',error:String(error)};
                map2IndependentLoadPromise=null;
                return null;
            });
            return map2IndependentLoadPromise;
        }

        function applyPlanetaryEnvironment() {
            const active=state.activeMap===MAP_MODES.MAP4;
            if(map2Active()){
                if(!map2IndependentLibrary)throw new Error('Map2 independent assets not loaded');
                map2BuildCourse();
            }
            if(active)buildPlanetaryWorld();
            planetaryWorldGroup.visible=active;
            document.body.classList.toggle('map4-composition',active);
            h4Gfx10SetProfile(h4Gfx10ProfileName);
            if(!active){
                document.body.classList.remove('gfx09-photo-mode');
                h4Gfx09CameraInfo.photoMode=false;
            }
            h4GeoSwordArt.visible=active;
            geoSwordMesh.children.forEach(child=>{
                if(child!==h4GeoSwordArt)child.visible=!active;
            });
            h4Ship19Select();
            h4SkyDome.visible=active;
            h4SunHalo.visible=active;
            renderer.toneMapping=active?THREE.ACESFilmicToneMapping:THREE.NoToneMapping;
            renderer.toneMappingExposure=active?1.27:1.0;
            renderer.outputEncoding=active?THREE.sRGBEncoding:THREE.LinearEncoding;
            corridorGuideGroup.visible=!active;
            raceRoadGroup.visible=!active;
            stationGroup.visible=!active;
            starField.visible=!active;
            nebulaGroup.visible=!active;
            scene.background.setHex(active?0x997664:0x040310);
            scene.fog.color.setHex(active?0xb18b76:
                MAP1_C21K_DISTANCE_GRADE.fogColor);
            scene.fog.density=active?0.00015:
                MAP1_C21K_DISTANCE_GRADE.density;
            // Restore the exact neon lighting if the player returns to Map1.
            ambientLight.color.setHex(active?0xa8a4a1:0x443366);
            ambientLight.intensity=active?1.25:1.6;
            nebulaLight1.color.setHex(active?0xffdbb0:0xff55aa);
            nebulaLight1.intensity=active?1.7:1.8;
            nebulaLight2.color.setHex(active?0x749cbd:0x00e5ff);
            nebulaLight2.intensity=active?0.8:1.6;
            camera.far=active?11500:4500;
            camera.updateProjectionMatrix();
            if(!active) {
                updateCourseVisibility(state.routeProgress);
            }
            document.getElementById('planetary-zone-hud').classList.toggle('hidden',!active);
            const indicator=document.getElementById('planetary-airspace-status');
            if(indicator)indicator.textContent='GENİŞ UÇUŞ SAHASI · SINIR UZAK';
            if(active){
                finishGateGroup.visible=true;
                finishGateGroup.position.copy(h4WorldPosition(RACE_ROUTE_NOMINAL_DISTANCE,0,MAP4_PHASES.orbitAltitude));
            }else if(map2Active()){
                corridorGuideGroup.visible=raceRoadGroup.visible=stationGroup.visible=false;
                starField.visible=nebulaGroup.visible=false;
                scene.background.setHex(0x302437);scene.fog.color.setHex(0x513d50);scene.fog.density=.00017;
                renderer.toneMapping=THREE.ACESFilmicToneMapping;
                renderer.toneMappingExposure=.88;
                ambientLight.color.setHex(0xb6afbf);ambientLight.intensity=1.42;
                nebulaLight1.color.setHex(0xe2b092);nebulaLight1.intensity=1.18;
                nebulaLight2.color.setHex(0x9c91b2);nebulaLight2.intensity=1.07;
                camera.far=8000;camera.updateProjectionMatrix();
                map2UpdateVisibility(state.routeProgress);
            }else {finishGateGroup.visible=true;finishGateGroup.position.set(0,0,state.finishZ);finishGateGroup.rotation.set(0,0,0);}
        }
        function updatePlanetaryWorld() {
            if(state.activeMap!==MAP_MODES.MAP4)return;
            // Only render the active area and neighboring visible chunks.
            const first=PLANETARY_REGIONS.findIndex(z=>state.routeProgress < z.to);
            const idx=first>=0?first:PLANETARY_REGIONS.length-1;
            const sector=state.map4Phase===2?PLANETARY_REGIONS[1]:PLANETARY_REGIONS[idx];
            const distanceRemaining=Math.max(0,
                RACE_ROUTE_NOMINAL_DISTANCE-state.routeProgress);
            for(let i=0;i<planetaryWorldRegions.length;i++){
                const def=PLANETARY_REGIONS[i];
                planetaryWorldRegions[i].visible=def.to>state.routeProgress-4900
                    && def.from<state.routeProgress+9900;
                // Preserve visible continuous ground through stage 2; only
                // next-phase refinery architecture waits for stage 3.
                if(i===2 && planetaryWorldRegions[i].userData.gfx04IndustrialVisuals)
                    planetaryWorldRegions[i].userData.gfx04IndustrialVisuals.visible=
                        state.map4Phase!==2;
            }
            // NEXT22K: BOTH independently mounted arena art groups must obey
            // the same phase envelope. Previously the 112-piece wreck group
            // was not linked and leaked into visible neighboring industry.
            // This changes render visibility only, not colliders or gameplay.
            // CITY02: the huge crashed-carrier/warfront scenery from the old
            // static arena was directly in front of the camera like a wall.
            // Replace it VISUALLY with actual city streets, not its collision
            // or telemetry objects. Never make a giant invisible wall.
            const arenaVisualActive=false;
            for(const oldFront of h4ArenaWarfrontGroups)
                oldFront.visible=false;
            if(h4Gfx11bArenaSkylineGroup)
                h4Gfx11bArenaSkylineGroup.visible=false;
            if(h4Next22kArenaWreckGroup){
                h4Next22kArenaWreckGroup.visible=false;
                h4Next22kPhaseVisibility.culledOutsideArena++;
            }
            h4Next22kPhaseVisibility.lastVisible=false;
            if(h4City02DistrictGroup)h4City02DistrictGroup.visible=true;
            h4Next22kPhaseVisibility.updates++;
            // Cull distant compositions inside active regions to limit draw calls.
            h4Gfx06eUpdateFineDetail();
            if(h4Gfx04DState.smoke)h4Gfx04DState.smoke.visible=
                state.map4Phase!==2 && state.map4Phase!==1;
            h4Gfx07UpdateLighting();
            let nextLandmark=null;
            for(const point of h4WorldLandmarks) {
                point.group.visible=point.zone!==1 &&
                    point.at>=state.routeProgress-3200 &&
                    point.at<=state.routeProgress+7200;
                if(point.at>=state.routeProgress-400 && point.at<=state.routeProgress+3100 &&
                    (!nextLandmark || point.at<nextLandmark.at)) nextLandmark=point;
            }
            for(const scenery of h4SceneryGroups){
                // Parent region culling already handles the long-distance budget.
                // Keep far skyline visible, but hide near clutter if region is distant.
                const region=PLANETARY_REGIONS[scenery.regionIndex];
                scenery.near.visible=scenery.regionIndex!==1 &&
                    region.to>state.routeProgress-2300 &&
                    region.from<state.routeProgress+5200;
                scenery.far.visible=scenery.regionIndex!==1;
            }
            h4Gfx06dUpdateLod();
            h4Gfx11cUpdateIndustryDetail();
            h4Gfx11c4UpdateQuality();
            h4Gfx11c5UpdateQuality();
            h4Gfx11c6UpdateQuality();
            h4Gfx11c7UpdateQuality();
            h4Gfx11c8UpdateQuality();
            h4Gfx11c9UpdateQuality();
            h4Gfx11c10UpdateQuality();
            h4Gfx11c11UpdateQuality();
            h4Gfx11c12UpdateQuality();
            h4Gfx11c17UpdateQuality();
            h4Gfx11bUpdateCameraMask();
            const routeName=document.getElementById('planetary-route-name');
            if(routeName){
                const route=h4CanyonRoute(state.routeProgress,state.laneX);
                routeName.textContent=state.map4Phase===3?
                    'SANAYİ: '+(
                        h4IndustrialRoute(state.routeProgress,state.laneX,state.laneY)==='FAST_LOW'?
                            'ALT BORU GEÇİDİ · +%12 HIZ':
                        h4IndustrialRoute(state.routeProgress,state.laneX,state.laneY)==='HUNTER_FLANK'?
                            'DOĞU · AVCI TESİSLERİ':
                        h4IndustrialRoute(state.routeProgress,state.laneX,state.laneY)==='SAFE_UPPER'?
                            'ÜST UÇUŞ HATTI · GÜVENLİ':
                            'MERKEZ TESİS KORİDORU'):
                    state.map4Phase===2?
                    'SAVAŞ CEPHESİ: '+h4ArenaPocketForLane(state.laneX).name+
                        ' · İMHA M'+state.hunterPocketKills.CENTER+
                        ' / E'+state.hunterPocketKills.WRECK+
                        ' / S'+state.hunterPocketKills.DEFENSE:
                    route==='FAST'?'BATI · HIZLI DAR GEÇİT (+18% İLERLEME)':
                    route==='HUNT'?'DOĞU · AVCI CEPHESİ (EK HEDEFLER)':
                    route==='MAIN'?'ORTA · GÜVENLİ ANA HAT':'SERBEST UÇUŞ';
            }
            const landmarkLine=document.getElementById('planetary-landmark-name');
            if(landmarkLine)landmarkLine.textContent=
                state.routeProgress>=MAP4_PHASES.introEnd &&
                    state.routeProgress<MAP4_PHASES.arenaEnd?
                    'ŞEHİR: ANA CADDE / YAN SOKAKLAR · SERBEST UÇ':
                    nextLandmark?'YAKIN NOKTA: '+nextLandmark.name:
                    'BÖLGE TARAMASI · HEDEFE İLERLE';
            const profile=map4BoundaryProfile(state.routeProgress);
            const cityActive=map4CityArenaActive();
            const radial=cityActive?map4CityArenaDistance(state):
                Math.hypot(state.laneX,state.laneY);
            const safeRadius=cityActive?
                MAP4_CITY_ARENA.radius-MAP4_CITY_ARENA.craftMargin:profile.safeRadius;
            const phaseWidth=Math.round(cityActive?
                MAP4_CITY_ARENA.radius*2:profile.maxRadius*2);
            const airStatus=document.getElementById('planetary-airspace-status');
            if(airStatus){
                const cityWarn=cityActive&&radial>safeRadius*MAP4_CITY_ARENA.warningFraction;
                const status=cityActive?
                    (cityWarn?'ŞEHİR KÜRESİ SINIRI · YÖN DEĞİŞTİR':'ŞEHİRDE SERBEST UÇUŞ'):
                    state.boundaryLevel===0?'SERBEST UÇUŞ':
                    state.boundaryLevel===1?'GÖREV SAHASI UYARISI':
                    state.boundaryLevel===2?'DIŞ KUŞAK · HAFİF HIZ BASKISI':
                    state.boundaryLevel===3?'GÖREV SINIRINA YAKIN':'GERİ DÖN · SINIR';
                airStatus.textContent=status+' · SAHA ÇAPI '+(phaseWidth/1000).toFixed(1)+
                    ' km · KALAN '+Math.round(Math.max(0,safeRadius-radial))+' m';
                airStatus.className='text-[10px] mt-1 '+
                    (state.boundaryLevel>=3?'text-rose-300':
                     state.boundaryLevel>=1?'text-amber-200':'text-emerald-200');
            }
            document.getElementById('planetary-zone-name').textContent=sector.name;
            const phase=state.map4Phase;
            const stageLabels=['','1/4 · VADİDEN GEÇİŞ','2/4 · ŞEHİR KÜRESİNDE SERBEST SAVAŞ',
                '3/4 · ENDÜSTRİ ENGELLERİ','4/4 · UZAYA YÜKSELİŞ'];
            document.getElementById('planetary-destination').textContent=
                phase===2 ? stageLabels[2]+' · KALAN '+
                    formatRaceTime(MAP4_PHASES.arenaSeconds-state.map4ArenaElapsed)+
                    ' · MERKEZ 3 / ENKAZ 3 / ELİT 2' :
                phase===4 ? stageLabels[4]+' · YÜKSEKLİK '+
                    Math.round(state.laneY)+' / '+MAP4_PHASES.orbitAltitude+
                    ' · ↑ İLE YÜKSEL' :
                    stageLabels[phase]+' · HEDEF '+Math.round(distanceRemaining/1000)+' km';
            if(phase===4){
                const altitudeRatio=THREE.MathUtils.clamp((state.laneY+180)/1200,0,1);
                scene.background.setHex(altitudeRatio>0.85?0x090e32:
                    altitudeRatio>0.5?0x2e3d66:sector.sky);
                scene.fog.color.setHex(altitudeRatio>0.75?0x192249:0x735b72);
            }
            // Respect upper-atmosphere/space visuals: never overwrite phase-4
            // altitude palette with the ground sector's constant sky color.
            if(phase!==4)scene.background.setHex(
                phase===2?0x596875:sector.sky);
        }
