        // H4-P01: One continuous planetary theatre in four connected regions.
        // Geometry is native Three.js, with bounded static allocations (no frame-by-frame creation).
        const PLANETARY_REGIONS = Object.freeze([
            {from:0,to:12500,name:'KAYALIK VADİLER',type:'canyon',ground:0x886044,sky:0xa6725c},
            {from:12500,to:14000,name:'SAVAŞ ŞEHRİ',type:'battlefield',ground:0x725648,sky:0x96736a},
            {from:14000,to:34000,name:'ENDÜSTRİ BÖLGESİ',type:'industrial',ground:0x494c51,sky:0x647484},
            {from:34000,to:50001,name:'ASKERÎ ÜS VE YÖRÜNGE ÇIKIŞI',type:'fortress',ground:0x57434c,sky:0x735b72}
        ]);
        const PLANETARY_FLIGHT_RADIUS = 1340; // Legacy baseline, kept for comparison.
        // W02: each phase has a genuinely different wide airspace envelope.
        // These are local 3D radial flight-space units, not screen pixels.
        const MAP4_AIRSPACE = Object.freeze({
            opening:3700, arena:4100, industry:3350, ascent:3550,
            safeFraction:0.82, warningFraction:0.91,
            cautionFraction:1.00, pressureFraction:1.08, maxFraction:1.18,
            transition:1300
        });
        function map4AirspaceRadius(progress) {
            const smooth=(t)=>{const n=THREE.MathUtils.clamp(t,0,1);return n*n*(3-2*n);};
            const edge=MAP4_PHASES.introEnd;
            const industry=MAP4_PHASES.arenaEnd;
            const ascent=MAP4_PHASES.industryEnd;
            const openingToArena=smooth((progress-edge+MAP4_AIRSPACE.transition)/
                (MAP4_AIRSPACE.transition*2));
            const arenaToIndustry=smooth((progress-industry)/
                (MAP4_AIRSPACE.transition*2));
            const industryToAscent=smooth((progress-ascent)/
                (MAP4_AIRSPACE.transition*2));
            const first=THREE.MathUtils.lerp(MAP4_AIRSPACE.opening,MAP4_AIRSPACE.arena,openingToArena);
            const second=THREE.MathUtils.lerp(first,MAP4_AIRSPACE.industry,arenaToIndustry);
            return THREE.MathUtils.lerp(second,MAP4_AIRSPACE.ascent,industryToAscent);
        }
        function map4BoundaryProfile(progress) {
            const radius=map4AirspaceRadius(progress);
            return {
                safeRadius:radius*MAP4_AIRSPACE.safeFraction,
                softRadius:radius*MAP4_AIRSPACE.warningFraction,
                scrapeRadius:radius*MAP4_AIRSPACE.cautionFraction,
                outsideRadius:radius*MAP4_AIRSPACE.pressureFraction,
                maxRadius:radius*MAP4_AIRSPACE.maxFraction
            };
        }
        function evaluatePlanetaryBoundary(laneX,laneY,wingHalfSpan,roll,progress) {
            const wingCos=Math.cos(roll)*wingHalfSpan,wingSin=Math.sin(roll)*wingHalfSpan;
            const left=Math.hypot(laneX-wingCos,laneY-wingSin);
            const right=Math.hypot(laneX+wingCos,laneY+wingSin);
            const radial=Math.hypot(laneX,laneY);
            const contactRadius=Math.max(left,right,radial);
            const edge=map4BoundaryProfile(progress);
            const lerp=(a,b,start,end)=>{
                const t=THREE.MathUtils.clamp((contactRadius-start)/(end-start),0,1);
                return THREE.MathUtils.lerp(a,b,t);
            };
            let level=0,factor=1,damagePerSecond=0;
            if(contactRadius>edge.outsideRadius){
                level=4;
                factor=lerp(0.64,0.36,edge.outsideRadius,edge.maxRadius);
                damagePerSecond=lerp(1.5,3.5,edge.outsideRadius,edge.maxRadius);
            }else if(contactRadius>edge.scrapeRadius){
                level=3;
                factor=lerp(0.86,0.64,edge.scrapeRadius,edge.outsideRadius);
                damagePerSecond=lerp(0,1.5,edge.scrapeRadius,edge.outsideRadius);
            }else if(contactRadius>edge.softRadius){
                level=2;
                factor=lerp(1,0.86,edge.softRadius,edge.scrapeRadius);
            }else if(contactRadius>edge.safeRadius){
                level=1; // Radar advisory only: no friction and no damage.
            }
            const leftHit=left>edge.safeRadius,rightHit=right>edge.safeRadius;
            const side=leftHit&&rightHit?'BOTH':leftHit?'LEFT':rightHit?'RIGHT':'NONE';
            return {level,factor,damagePerSecond,side,contactRadius,radial};
        }
        // A four-stage mission; intro and travel lengths are tuned for a 4–5 minute
        // normal run. Boost or combat choices can make the actual duration differ.
        const MAP4_PHASES = Object.freeze({
            introEnd:12500, arenaEnd:14000, industryEnd:34000,
            arenaSeconds:60, orbitAltitude:850,
            introSpeed:0.36, industrialSpeed:0.29, ascentSpeed:0.19
        });
        // H4-CITY01: a genuinely navigable three-dimensional city volume.
        // The centre follows the route frame; the boundary is invisible in the world.
        const MAP4_CITY_ARENA=Object.freeze({
            centerProgress:(MAP4_PHASES.introEnd+MAP4_PHASES.arenaEnd)/2,
            centerY:150,radius:1850,craftMargin:55,minAltitude:-315,
            // Arena speed is separate from the high-speed canyon race.
            // Keep fighters controllable while aiming between city buildings.
            warningFraction:.84,forwardCruise:.14,forwardThrottle:.32,
            reverseThrottle:-.26,rivalPatrol:.21
        });
        function map4CityArenaActive(){
            return state.activeMap===MAP_MODES.MAP4 && state.map4ArenaStarted &&
                state.map4ArenaElapsed<MAP4_PHASES.arenaSeconds;
        }
        function map4CityArenaDistance(ship,progress=ship.routeProgress){
            return Math.hypot(progress-MAP4_CITY_ARENA.centerProgress,
                ship.laneX,ship.laneY-MAP4_CITY_ARENA.centerY);
        }
        function map4ConstrainCityArena(ship,nextProgress){
            if(!ship)return nextProgress;
            const a=MAP4_CITY_ARENA;
            // Flying under the city ground is not a legitimate escape route.
            // Terrain is at roughly -440: preserve clearance above its surface.
            ship.laneY=Math.max(a.minAltitude,ship.laneY);
            const limit=a.radius-a.craftMargin-(ship===state?0:Math.max(0,(ship.radius||12)-12));
            const dz=nextProgress-a.centerProgress,dx=ship.laneX,dy=ship.laneY-a.centerY;
            const distance=Math.hypot(dz,dx,dy);
            ship.cityBoundaryFraction=Math.min(1,distance/limit);
            if(distance<=limit)return nextProgress;
            const ratio=limit/Math.max(.0001,distance);
            ship.laneX=dx*ratio;
            ship.laneY=a.centerY+dy*ratio;
            if(ship!==state)ship.arenaDirection=-(ship.arenaDirection||1);
            else {
                // City02: repeated .86 multipliers used to drag speed to zero
                // and leave the player hovering motionless at the unseen wall.
                // Reverse passive patrol INWARD; preserve throttle response.
                ship.arenaAutoDirection=dz>=0?-1:1;
            }
            ship.cityBoundaryFraction=1;
            return a.centerProgress+dz*ratio;
        }
        function map4PhaseFromProgress(progress){
            if(progress<MAP4_PHASES.introEnd)return 1;
            if(state.map4ArenaElapsed<MAP4_PHASES.arenaSeconds)return 2;
            if(progress<MAP4_PHASES.industryEnd)return 3;
            return 4;
        }

        // W03: Three optional paths in the first valley. No mandatory tunnel.
        // The west gorge gives a tangible speed advantage, the east flank gives
        // extra hunter opportunities, and the center remains wide and safe.
        const H4_CANYON = Object.freeze({
            start:550,end:11950,fastCenter:-1150,huntCenter:1250,
            laneTolerance:360,fastMultiplier:1.18
        });
        const h4CanyonColliders=[];
        const h4CanyonVisualGroups=[];
        function h4CanyonRoute(progress,laneX){
            if(state.activeMap!==MAP_MODES.MAP4 || progress<H4_CANYON.start ||
                progress>H4_CANYON.end)return 'NONE';
            if(Math.abs(laneX-H4_CANYON.fastCenter)<H4_CANYON.laneTolerance)
                return 'FAST';
            if(Math.abs(laneX-H4_CANYON.huntCenter)<H4_CANYON.laneTolerance+160)
                return 'HUNT';
            return 'MAIN';
        }
        function h4CanyonSpeedMultiplier(progress,laneX){
            return h4CanyonRoute(progress,laneX)==='FAST'?
                H4_CANYON.fastMultiplier:1;
        }
        function h4SegmentBoxHit(previous,current,volume,padding=14){
            // Swept AABB in route/right/up coordinates prevents high-speed tunneling.
            if(!previous || !current)return false;
            const axes=[
                ['routeProgress',volume.progress,volume.halfDepth+padding],
                ['laneX',volume.side,volume.halfSide+padding],
                ['laneY',volume.altitude,volume.halfUp+padding]
            ];
            let enter=0,exit=1;
            for(const [axis,center,half] of axes){
                const a=previous[axis]-center,b=current[axis]-center;
                const velocity=b-a;
                if(Math.abs(velocity)<1e-9){
                    if(Math.abs(a)>half)return false;
                    continue;
                }
                const t1=(-half-a)/velocity,t2=(half-a)/velocity;
                enter=Math.max(enter,Math.min(t1,t2));
                exit=Math.min(exit,Math.max(t1,t2));
                if(enter>exit)return false;
            }
            return exit>=0&&enter<=1;
        }
        function h4UpdateCanyonContacts(previousPlayer,previousRivals){
            if(state.activeMap!==MAP_MODES.MAP4||state.map4Phase!==1)return;
            const test=(ship,previous,isPlayer)=>{
                if(!previous||ship.finished||ship.dnf||
                    (isPlayer&&state.playerDNF)||state.raceTime<(ship.h4CanyonCooldown||0))return;
                const now={routeProgress:ship.routeProgress,laneX:ship.laneX,laneY:ship.laneY};
                for(const rock of h4CanyonColliders){
                    if(!h4SegmentBoxHit(previous,now,rock,isPlayer?12:(ship.radius||13)))continue;
                    ship.h4CanyonCooldown=state.raceTime+0.75;
                    if(isPlayer){
                        applyPlayerDamage(11);
                        ship.currentSpeed*=0.71;
                        state.shake=Math.max(state.shake,0.12);
                        spawnFloatingText(state.pos,'KAYA ÇARPIŞMASI · -11 KALKAN','#ffb079');
                    }else{
                        ship.shield=Math.max(0,ship.shield-11);
                        ship.currentSpeed*=0.71;
                        if(ship.shield<=0){ship.dnf=true;ship.currentSpeed=0;}
                    }
                    break;
                }
            };
            if(!state.finished&&!state.playerDNF)test(state,previousPlayer,true);
            racers.forEach((r,i)=>test(r,previousRivals[i],false));
        }
        function h4PopulateCanyonRoutes(zone){
            if(h4CanyonVisualGroups.length)return;
            const root=new THREE.Group();
            root.name='CANYON_W03_THREE_FLIGHT_PATHS';
            const defs=[
                {at:3150,name:'KIZIL GECIT'},
                {at:6150,name:'MESA YARIGI'},
                {at:9150,name:'KAYA TUNELI'}
            ];
            for(const def of defs){
                const group=new THREE.Group();
                group.name='GAP_'+def.name;
                // WEST: two *visible* massive rock pillars make an actual gap.
                // Collision volumes are authored together with the exact mesh.
                for(const dir of [-1,1]){
                    const side=H4_CANYON.fastCenter+dir*335;
                    const h=790+((def.at/100+dir*17)%110);
                    const boulder=h4PlaceStructure(group,def.at,side,-440+h*0.5,
                        H4_MESHES.rock,H4_DETAIL_MAT.sandstone,[210,h,245]);
                    const collider={
                        progress:def.at,side,altitude:-440+h*0.5,
                        halfSide:105,halfUp:h*0.5,halfDepth:123,
                        kind:'CANYON_ROCK',mesh:boulder
                    };
                    boulder.userData.h4CanyonCollider=collider;
                    h4CanyonColliders.push(collider);
                    // Adjacent shoulders make a recognisable ravine, not invisible walls.
                    h4PlaceStructure(group,def.at-110,side+dir*320,-190,
                        H4_MESHES.rock,H4_DETAIL_MAT.cliffShadow,[250,520,260]);
                }
                // Physical pillar pair leaves an 880-wide central opening, with
                // a bright marker for sight-reading while moving at full speed.
                const fastBeacon=h4PlaceStructure(group,def.at-260,
                    H4_CANYON.fastCenter,85,H4_DETAIL_GEO.ring,H4_DETAIL_MAT.cyan,[96,96,96]);
                fastBeacon.rotateX(Math.PI/2);
                // East airspace stays open for fighting; amber navigation lights
                // signal the hunter detour without inventing solid obstacles.
                for(const side of [-1,1]){
                    const marker=h4PlaceStructure(group,def.at-260,
                        H4_CANYON.huntCenter+side*390,70,
                        H4_DETAIL_GEO.mast,H4_DETAIL_MAT.warning,[18,145,18]);
                    marker.userData.h4VisualOnly=true;
                }
                root.add(group);
            }
            // Flight choice beacons before the first split.
            for(const [x,material] of [
                [H4_CANYON.fastCenter,H4_DETAIL_MAT.cyan],
                [0,H4_DETAIL_MAT.energy],
                [H4_CANYON.huntCenter,H4_DETAIL_MAT.warning]
            ]){
                const m=h4PlaceStructure(root,850,x,50,H4_DETAIL_GEO.ring,material,[74,74,74]);
                m.rotateX(Math.PI/2);
            }
            zone.add(root);
            h4CanyonVisualGroups.push(root);
        }
        function map4SpeedFactor(progress) {
            if(state.activeMap!==MAP_MODES.MAP4)return 1;
            // The old 60-second position freeze made the arena look like hovering.
            if(map4CityArenaActive())return .6;
            if(progress<MAP4_PHASES.introEnd)return MAP4_PHASES.introSpeed;
            if(progress<MAP4_PHASES.industryEnd)return MAP4_PHASES.industrialSpeed;
            return MAP4_PHASES.ascentSpeed;
        }
        function map4Advance(progress,speed,dt,ship=null) {
            if(state.activeMap!==MAP_MODES.MAP4)return progress+speed*dt*raceFlightScale();
            if(map4CityArenaActive()){
                const rate=ship===state ?
                    keys['KeyS']?MAP4_CITY_ARENA.reverseThrottle:
                    keys['KeyW']?MAP4_CITY_ARENA.forwardThrottle:
                        (ship.arenaAutoDirection||1)*MAP4_CITY_ARENA.forwardCruise:
                    (ship&&ship.arenaDirection||1)*MAP4_CITY_ARENA.rivalPatrol;
                return map4ConstrainCityArena(ship,progress+speed*rate*dt);
            }
            if(state.map4ArenaElapsed<MAP4_PHASES.arenaSeconds){
                // The valley still hands off at the original arena entrance.
                const routeBonus=ship?h4CanyonSpeedMultiplier(progress,ship.laneX):1;
                return Math.min(MAP4_PHASES.introEnd,
                    progress+speed*MAP4_PHASES.introSpeed*routeBonus*dt);
            }
            const factor=map4SpeedFactor(progress);
            const industrialBonus=h4IndustrialAdvanceMultiplier(progress,ship);
            let next=progress+speed*factor*industrialBonus*dt;
            // Keep accurate speed after crossing an actual sector transition.
            const boundary=MAP4_PHASES.industryEnd;
            if(progress<boundary && next>boundary){
                const spent=(boundary-progress)/(Math.max(0.0001,speed*factor*industrialBonus));
                next=boundary+speed*MAP4_PHASES.ascentSpeed*Math.max(0,dt-spent);
            }
            return next;
        }
        function map4EnterArena() {
            if(state.activeMap!==MAP_MODES.MAP4||state.map4ArenaStarted)return;
            state.map4ArenaStarted=true;
            state.map4ArenaElapsed=0;
            state.map4Phase=2;
            state.routeProgress=MAP4_PHASES.introEnd;
            state.arenaAutoDirection=1;
            for(const pilot of racers){
                if(pilot.dnf || pilot.finished)continue;
                pilot.routeProgress=MAP4_PHASES.introEnd;
                pilot.currentSpeed=RACE_SPEEDS.NORMAL;
                pilot.mesh.position.copy(h4WorldPosition(pilot.routeProgress,pilot.laneX,pilot.laneY));
            }
            h4RefreshArenaHunters();
            state.lastHunterHudTick=-1; // Show arena scoring immediately.
            showCenterAnnouncement('ŞEHİR İÇİ HAVA SAVAŞI',
                '60 SN · W/S İLERİ GERİ · A/D YAN · ↑/↓ YÜKSEKLİK');
        }
        function map4UpdatePhase(dt) {
            if(state.activeMap!==MAP_MODES.MAP4||!state.running)return;
            if(!state.map4ArenaStarted && state.routeProgress>=MAP4_PHASES.introEnd-0.001){
                map4EnterArena();
            }
            if(state.map4ArenaStarted && state.map4ArenaElapsed<MAP4_PHASES.arenaSeconds){
                state.map4ArenaElapsed=Math.min(MAP4_PHASES.arenaSeconds,
                    state.map4ArenaElapsed+dt);
                if(state.map4ArenaElapsed>=MAP4_PHASES.arenaSeconds){
                    state.map4Phase=3;
                    showCenterAnnouncement('ŞEHİR ÇIKIŞI AÇILDI','SANAYİ BÖLGESİNE DOĞRU İLERLE');
                }
                return;
            }
            state.map4Phase=state.routeProgress>=MAP4_PHASES.industryEnd?4:
                state.map4ArenaStarted?3:1;
        }

        const planetaryWorldGroup = new THREE.Group();
        const planetaryWorldRegions = [];
        const planetaryBuildingColliders = [];
        scene.add(planetaryWorldGroup);
        planetaryWorldGroup.visible = false;

        // VQ01: self-contained authored surface textures. Canvas is drawn once:
        // no external images, network downloads, per-frame texture allocations.
        const h4VisualQuality={textures:0,enhancedAircraft:0,atmosphere:true};
        function h4SurfaceTexture(baseHex,seed,kind){
            const canvas=document.createElement('canvas');
            canvas.width=canvas.height=256;
            const ctx=canvas.getContext('2d');
            const base=new THREE.Color(baseHex);
            const data=ctx.createImageData(256,256);
            let rng=seed>>>0;
            const rand=()=>{
                rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;
                return ((rng>>>0)%1000000)/1000000;
            };
            const rgb=[base.r*255,base.g*255,base.b*255];
            for(let y=0;y<256;y++)for(let x=0;x<256;x++){
                const idx=(y*256+x)*4;
                const large=Math.sin(x*.037+seed)*Math.cos(y*.054-seed)*.17;
                const layers=kind==='rock'?
                    (.075*Math.sin(y*.135+x*.031+Math.sin(x*.019)*1.5)+
                    .045*Math.sin(y*.047-x*.082)+
                    .022*Math.cos(x*.21+y*.11)): 
                    kind==='metal'?
                        (.045*Math.sin(x*.087+y*.014+seed*.21)+
                        .024*Math.sin(x*.31-y*.036)) :0;
                const grain=(rand()-.5)*(kind==='rock'?.15:.10);
                const amount=Math.max(.4,Math.min(1.28,.90+large+layers+grain));
                for(let c=0;c<3;c++)data.data[idx+c]=Math.min(255,rgb[c]*amount);
                data.data[idx+3]=255;
            }
            ctx.putImageData(data,0,0);
            for(let i=0;i<(kind==='rock'?115:70);i++){
                const x=rand()*256,y=rand()*256;
                ctx.strokeStyle=kind==='rock'?'rgba(41,29,24,.11)':'rgba(155,205,216,.13)';
                ctx.lineWidth=kind==='rock'?1.5:.85;
                ctx.beginPath();ctx.moveTo(x,y);
                ctx.lineTo(x+(rand()-.5)*(kind==='rock'?85:40),
                    y+(rand()-.5)*(kind==='rock'?21:4));
                ctx.stroke();
            }
            if(kind==='metal'){
                // Fine directional brushing replaces the old hard 58x66 grid.
                // Original atlas size, mapping, material count and geometry remain intact.
                for(let y=14;y<256;y+=19){
                    const shift=3*Math.sin(y*.17+seed);
                    ctx.strokeStyle='rgba(180,216,225,.075)';
                    ctx.lineWidth=.6;
                    ctx.beginPath();ctx.moveTo(0,y+shift);
                    ctx.lineTo(256,y+shift+1.2);ctx.stroke();
                }
                ctx.strokeStyle='rgba(16,30,39,.16)';
                ctx.lineWidth=.8;
                for(let y=63;y<256;y+=128){
                    ctx.beginPath();ctx.moveTo(0,y);
                    ctx.lineTo(256,y+1);ctx.stroke();
                }
            }
            const texture=new THREE.CanvasTexture(canvas);
            texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
            texture.repeat.set(kind==='rock'?3:2,kind==='rock'?5:3);
            texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
            texture.encoding=THREE.sRGBEncoding;
            h4VisualQuality.textures++;
            return texture;
        }

        // VQ03: authored procedural microstructure; normal + roughness vary
        // per tile without remote textures, generated ONCE, GPU reused forever.
        const h4MaterialMicroStats={textures:0,meanRoughness:{},surfaceKinds:[]};
        function h4MicroSurface(kind,seed){
            const size=256,heights=new Float32Array(size*size);
            let rng=seed>>>0;
            const random=()=>{
                rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;
                return (rng>>>0)/4294967295;
            };
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                const u=x/size,v=y/size;
                const low=Math.sin(u*35+seed*.13)*Math.sin(v*23-seed*.04)*.26;
                const broad=Math.sin(u*9+v*5)*.16;
                const strata=kind==='rock'?Math.sin(v*75+Math.sin(u*9)*4)*.19:
                    Math.cos(u*39)*Math.cos(v*39)*.055;
                const plate=kind==='metal'?
                    ((x%64<2||y%64<2)?-.19:0):0;
                heights[y*size+x]=low+broad+strata+plate+(random()-.5)*.11;
            }
            const normalCanvas=document.createElement('canvas');
            const roughCanvas=document.createElement('canvas');
            normalCanvas.width=normalCanvas.height=roughCanvas.width=roughCanvas.height=size;
            const nctx=normalCanvas.getContext('2d'),rctx=roughCanvas.getContext('2d');
            const normal=nctx.createImageData(size,size),rough=rctx.createImageData(size,size);
            let sum=0;
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                const at=(yy,xx)=>heights[((yy+size)%size)*size+((xx+size)%size)];
                const gx=(at(y,x+1)-at(y,x-1))*(kind==='rock'?1.7:.85);
                const gy=(at(y+1,x)-at(y-1,x))*(kind==='rock'?1.7:.85);
                const len=Math.hypot(gx,gy,1);
                const idx=(y*size+x)*4;
                normal.data[idx]=Math.round(128+(gx/len)*127);
                normal.data[idx+1]=Math.round(128+(gy/len)*127);
                normal.data[idx+2]=Math.round(128+(1/len)*127);
                normal.data[idx+3]=255;
                const surfaceRough=THREE.MathUtils.clamp(
                    (kind==='rock'?.85:.62)+heights[y*size+x]*.16,.25,.99);
                const q=Math.round(surfaceRough*255);
                rough.data[idx]=rough.data[idx+1]=rough.data[idx+2]=q;
                rough.data[idx+3]=255;
                sum+=surfaceRough;
            }
            nctx.putImageData(normal,0,0);rctx.putImageData(rough,0,0);
            const texture=(canvas)=>{
                const t=new THREE.CanvasTexture(canvas);
                t.wrapS=t.wrapT=THREE.RepeatWrapping;
                t.repeat.set(kind==='rock'?3:2,kind==='rock'?5:3);
                t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
                t.encoding=THREE.LinearEncoding;
                return t;
            };
            h4MaterialMicroStats.textures+=2;
            h4MaterialMicroStats.meanRoughness[kind]=sum/(size*size);
            h4MaterialMicroStats.surfaceKinds.push(kind);
            return {normal:texture(normalCanvas),roughness:texture(roughCanvas)};
        }
        const h4MicroMaps=Object.freeze({
            rock:h4MicroSurface('rock',14572),
            metal:h4MicroSurface('metal',79364)
        });
        function h4PbrDetails(material,kind){
            const micro=h4MicroMaps[kind];
            material.normalMap=micro.normal;
            material.roughnessMap=micro.roughness;
            material.normalScale=new THREE.Vector2(kind==='rock'?.42:.19,kind==='rock'?.42:.19);
            material.needsUpdate=true;
            return material;
        }
        function h4RuggedRockGeometry(){
            // A rugged 9-sided rock tower, tapered in tiers; same unit AABB as
            // legacy rock, so physics authored using mesh scales still line up.
            const g=new THREE.CylinderGeometry(.26,.47,1,9,6,false);
            const pos=g.attributes.position;
            for(let i=0;i<pos.count;i++){
                const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
                const n=1+.13*Math.sin(i*5.73)+.07*Math.cos(i*2.47);
                const shift=.035*Math.sin(y*17+i*.31);
                pos.setXYZ(i,x*n+shift,y,z*n-shift*.6);
            }
            pos.needsUpdate=true;
            g.computeVertexNormals();
            return g;
        }
        const h4SurfaceMaps={
            rock:h4SurfaceTexture(0xb28d73,118,'rock'),
            sandstone:h4SurfaceTexture(0xc9a178,93,'rock'),
            soil:h4SurfaceTexture(0x9b7659,49,'rock'),
            steel:h4SurfaceTexture(0x7e96a1,719,'metal'),
            darkSteel:h4SurfaceTexture(0x596776,772,'metal'),
            armor:h4SurfaceTexture(0x576274,913,'metal'),
            ground:h4SurfaceTexture(0xcfc5b6,131,'rock')
        };
        const h4AtmosphereUniforms={
            zenith:{value:new THREE.Color(0x263954)},
            horizon:{value:new THREE.Color(0xd9ac80)},
            lower:{value:new THREE.Color(0x8c6474)},
            sunTint:{value:new THREE.Color(0xffe7b6)},
            sunDirection:{value:new THREE.Vector3(.55,.36,-.77).normalize()},
            haze:{value:1},
            // VQ04: cinematic scattering, high-orbit reveal and cirrus modulation.
            orbitFade:{value:0},
            cloudiness:{value:0.6},
            horizonDust:{value:0.7},
            atmosTime:{value:0}
        };
        const h4SkyMaterial=new THREE.ShaderMaterial({
            uniforms:h4AtmosphereUniforms,
            side:THREE.BackSide,depthWrite:false,depthTest:false,
            vertexShader:`
                varying vec3 vSkyDirection;
                void main(){
                    vSkyDirection=normalize(position);
                    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
                }`,
            fragmentShader:`
                varying vec3 vSkyDirection;
                uniform vec3 zenith;
                uniform vec3 horizon;
                uniform vec3 lower;
                uniform vec3 sunTint;
                uniform vec3 sunDirection;
                uniform float haze;
                uniform float orbitFade;
                uniform float cloudiness;
                uniform float horizonDust;
                uniform float atmosTime;
                float h4Hash(vec3 p){
                    return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);
                }
                void main(){
                    vec3 ray=normalize(vSkyDirection);
                    float h=ray.y;
                    float up=smoothstep(-.26,.78,h);
                    vec3 sky=mix(horizon,zenith,up);
                    sky=mix(lower,sky,smoothstep(-.54,-.035,h));
                    // Broad atmospheric depth, strongest close to the horizon.
                    float farHaze=exp(-pow(abs(h)*6.8,1.35))*haze;
                    sky=mix(sky,horizon,farHaze*.17);
                    float upperAir=smoothstep(.14,.91,h);
                    sky*=1.-upperAir*.085*(1.-orbitFade);
                    float sun=max(0.,dot(ray,normalize(sunDirection)));
                    float broadCorona=pow(sun,9.)*.19*haze;
                    float midCorona=pow(sun,38.)*.17*haze;
                    float sharpCorona=pow(sun,150.)*.64*haze;
                    float solarDisk=smoothstep(.99950,.99990,sun)*.67*haze;
                    float atmosphericBand=exp(-abs(h)*9.5)*horizonDust;
                    sky+=sunTint*(broadCorona+midCorona+sharpCorona+solarDisk);
                    sky+=sunTint*atmosphericBand*.115;
                    // Two frequency-distinct, softly separated cirrus bands.
                    float w1=sin(ray.x*29.+ray.z*13.+sin(ray.z*19.)*1.7+atmosTime*.006);
                    float w2=sin(ray.z*43.-ray.x*22.+sin(ray.x*17.)*.8-atmosTime*.004);
                    float wisps=sin(ray.x*61.-ray.z*27.+sin(ray.z*11.)*2.1);
                    float cirrus=smoothstep(.43,.79,(w1+w2)*.28+wisps*.09+.47);
                    cirrus*=smoothstep(-.05,.18,h)*(1.-smoothstep(.60,.90,h))*cloudiness;
                    sky=mix(sky,sky+sunTint*.16,cirrus*.48);
                    // Space reveals discrete, stable stars as atmospheric haze thins.
                    vec3 cell=floor(ray*260.);
                    float star=step(.9977,h4Hash(cell));
                    star*=.70+.30*h4Hash(cell+17.);
                    star*=smoothstep(-.12,.26,h)*orbitFade;
                    sky+=vec3(.69,.80,1.)*star*.74;
                    gl_FragColor=vec4(max(sky,vec3(0.)),1.);
                }`
        });
        const h4SkyDome=new THREE.Mesh(new THREE.SphereGeometry(7800,40,24),
            h4SkyMaterial);
        h4SkyDome.name='MAP4_ATMOSPHERE_GRADIENT';
        h4SkyDome.renderOrder=-1000;
        h4SkyDome.visible=false;
        scene.add(h4SkyDome);
        function h4SunSprite(){
            const canvas=document.createElement('canvas');
            canvas.width=canvas.height=128;
            const c=canvas.getContext('2d');
            const glow=c.createRadialGradient(64,64,0,64,64,64);
            glow.addColorStop(0,'rgba(255,255,240,.98)');
            glow.addColorStop(.12,'rgba(255,226,165,.90)');
            glow.addColorStop(.30,'rgba(255,163,97,.43)');
            glow.addColorStop(.68,'rgba(255,135,82,.12)');
            glow.addColorStop(1,'rgba(255,135,82,0)');
            c.fillStyle=glow;c.fillRect(0,0,128,128);
            const texture=new THREE.CanvasTexture(canvas);
            const sprite=new THREE.Sprite(new THREE.SpriteMaterial({
                map:texture,transparent:true,depthWrite:false,depthTest:false,
                blending:THREE.AdditiveBlending,fog:false
            }));
            sprite.name='MAP4_SUN_HALO';
            sprite.scale.set(1700,1700,1);
            sprite.visible=false;
            scene.add(sprite);
            return sprite;
        }
        const h4SunHalo=h4SunSprite();
        function h4UpdateSkyVisuals(){
            if(state.activeMap!==MAP_MODES.MAP4)return;
            h4SkyDome.position.copy(camera.position);
            h4SunHalo.position.copy(camera.position)
                .addScaledVector(h4AtmosphereUniforms.sunDirection.value,5700);
            const phase=state.map4Phase||1;
            const altitude=THREE.MathUtils.clamp((state.laneY-80)/1400,0,1);
            const upperOrbit=phase===4?altitude:0;
            const hue=phase===1?0x283f59:phase===2?0x455b72:
                phase===3?0x394555:0x1e3559;
            const horizon=phase===1?0xd4a078:phase===2?0xcf9076:
                phase===3?0xac8d79:0x887f95;
            h4AtmosphereUniforms.zenith.value.setHex(hue)
                .lerp(new THREE.Color(0x020b26),upperOrbit);
            h4AtmosphereUniforms.horizon.value.setHex(horizon)
                .lerp(new THREE.Color(0x26335a),upperOrbit);
            h4AtmosphereUniforms.lower.value.setHex(
                phase===1?0x89636b:phase===2?0x70545e:0x46505f);
            h4AtmosphereUniforms.haze.value=1-upperOrbit*.8;
            h4SunHalo.material.opacity=1-upperOrbit*.80;
            for(const cloudGroup of h4CloudGroups)
                cloudGroup.visible=phase<4||upperOrbit<.52;
        }

        // VQ04 cinematic atmosphere: smoothly interpolate the entire planet's
        // light rig, fog and sky. Reuses colors/uniforms, allocates nothing per frame.
        const H4_VQ04_PALETTES=[
            {zenith:0x28445f,horizon:0xcda084,lower:0x82645f,
                sun:0xffd1a0,fog:0xb68d75,ambient:0xb9afa0,
                key:0xffd8b8,rim:0x86a9bf,density:.000160,cloud:.48,dust:.92},
            {zenith:0x38485e,horizon:0xb98976,lower:0x68565d,
                sun:0xffb88a,fog:0x94746b,ambient:0xb9a49c,
                key:0xffc4a4,rim:0x93a2ac,density:.000122,cloud:.62,dust:.72},
            {zenith:0x30475e,horizon:0x9e918c,lower:0x455566,
                sun:0xffd2aa,fog:0x79848b,ambient:0xa8b2ba,
                key:0xffd2b5,rim:0x81b4c8,density:.000116,cloud:.68,dust:.50},
            {zenith:0x112946,horizon:0x8c7487,lower:0x424b67,
                sun:0xffbba6,fog:0x66708d,ambient:0x9daac5,
                key:0xffd0ae,rim:0x7f9fd2,density:.000088,cloud:.40,dust:.27}
        ].map(p=>({
            zenith:new THREE.Color(p.zenith),horizon:new THREE.Color(p.horizon),
            lower:new THREE.Color(p.lower),sun:new THREE.Color(p.sun),
            fog:new THREE.Color(p.fog),ambient:new THREE.Color(p.ambient),
            key:new THREE.Color(p.key),rim:new THREE.Color(p.rim),
            density:p.density,cloud:p.cloud,dust:p.dust
        }));
        const h4VQ04Stats={atmosphereUpdates:0,lastOrbitFade:0,lastFogDensity:0,
            particleFields:0,particleCount:0,contactShadows:0};
        const h4VQ04ScratchColor=new THREE.Color();
        // NEXT-22G — controlled arena-only tonal composition.
        // The scene keeps its existing renderer/light rig and shadow physics.
        const h4Next22gLook={
            enabled:true,updates:0,lastWeight:0,
            fog:new THREE.Color(0x746b70),
            key:new THREE.Color(0xf5b59c),
            rim:new THREE.Color(0x8aaec2),
            ambient:new THREE.Color(0x9da4ac)
        };

        function h4UpdateCinematicAtmosphere(time){
            if(state.activeMap!==MAP_MODES.MAP4)return;
            const smooth=(a,b)=>THREE.MathUtils.smoothstep(state.routeProgress,a,b);
            const w1=smooth(11900,13000),w2=smooth(13800,15400),w3=smooth(33200,35600);
            const p=H4_VQ04_PALETTES;
            const color=(out,key)=>out.copy(p[0][key]).lerp(p[1][key],w1)
                .lerp(p[2][key],w2).lerp(p[3][key],w3);
            const lerpNumber=(key)=>THREE.MathUtils.lerp(
                THREE.MathUtils.lerp(
                    THREE.MathUtils.lerp(p[0][key],p[1][key],w1),
                    p[2][key],w2),p[3][key],w3);
            const orbit=THREE.MathUtils.smoothstep(state.laneY,380,1460)*w3;
            color(h4AtmosphereUniforms.zenith.value,'zenith')
                .lerp(h4VQ04ScratchColor.setHex(0x030c24),orbit);
            color(h4AtmosphereUniforms.horizon.value,'horizon')
                .lerp(h4VQ04ScratchColor.setHex(0x2b3e67),orbit*.92);
            color(h4AtmosphereUniforms.lower.value,'lower')
                .lerp(h4VQ04ScratchColor.setHex(0x0c1532),orbit);
            color(h4AtmosphereUniforms.sunTint.value,'sun');
            h4AtmosphereUniforms.haze.value=1-orbit*.85;
            h4AtmosphereUniforms.orbitFade.value=orbit;
            // VIS-01: repeated vertical cirrus bands dominated the industrial
            // skyline in real Chromium images. Fade only in sector 3,
            // keeping canyon, arena, and orbital sky visual identity.
            const industrialSkyWeight=w2*(1-w3);
            h4AtmosphereUniforms.cloudiness.value=lerpNumber('cloud')*
                (1-orbit*.86)*(1-.76*industrialSkyWeight)*
                (1-.58*THREE.MathUtils.smoothstep(
                    state.routeProgress,34200,38800));
            h4AtmosphereUniforms.horizonDust.value=lerpNumber('dust')*(1-orbit*.96);
            h4AtmosphereUniforms.atmosTime.value=time;
            color(scene.fog.color,'fog').lerp(h4VQ04ScratchColor.setHex(0x091329),orbit);
            scene.fog.density=lerpNumber('density')*(1-orbit*.88);
            color(ambientLight.color,'ambient');
            ambientLight.intensity=1.18-orbit*.35;
            color(nebulaLight1.color,'key');
            nebulaLight1.intensity=1.72-orbit*.35;
            color(nebulaLight2.color,'rim');
            nebulaLight2.intensity=.83+orbit*.22;
            // Final-sector-only color separation + high-altitude clarity.
            // Earlier phase lights, fog and Map1 stay unchanged.
            const finalBlend=THREE.MathUtils.smoothstep(
                state.routeProgress,34000,38200);
            scene.fog.density*=1-.19*finalBlend*(1-orbit*.5);
            ambientLight.intensity*=1-.16*finalBlend;
            nebulaLight1.intensity*=1+.05*finalBlend;
            nebulaLight2.intensity*=1+.12*finalBlend;
            h4Gfx07Stats.finalAtmosphereWeight=finalBlend;
            color(h4SunHalo.material.color,'sun');
            h4SunHalo.material.opacity=(1-orbit*.87)*(1-w2*.11);
            h4SunHalo.scale.setScalar(1750+180*w1);
            renderer.toneMappingExposure=1.23-orbit*.14;
            // NEXT11C3: restore industrial depth and readable values, but
            // only in stage 3. Do not retune canyon, 60s arena or orbit.
            if(state.map4Phase===3 && h4Gfx11c3Stats.enabled){
                const industrialGrade=industrialSkyWeight;
                scene.fog.color.lerp(h4Gfx11c3FogTone,.17*industrialGrade);
                ambientLight.intensity*=1-.06*industrialGrade;
                nebulaLight1.intensity*=1-.10*industrialGrade;
                h4SunHalo.material.opacity*=1-.12*industrialGrade;
                renderer.toneMappingExposure*=1-.055*industrialGrade;
            }
            // NEXT11C5: retain the same sun and route geometry, but favor
            // material relief and depth over a washed-out white skyline.
            // Phase3 only; active flag allows true same-camera A/B QA.
            if(state.map4Phase===3 && h4Gfx11c5Stats.lookEnabled){
                const grade=industrialSkyWeight;
                scene.fog.color.lerp(H4_GFX11C5_FOG,.20*grade);
                scene.fog.density*=1-.045*grade;
                ambientLight.intensity*=1-.12*grade;
                nebulaLight1.intensity*=1+.06*grade;
                nebulaLight2.intensity*=1-.03*grade;
                h4SunHalo.material.opacity*=1-.32*grade;
                h4SunHalo.scale.multiplyScalar(1-.17*grade);
                renderer.toneMappingExposure*=1-.072*grade;
            }
            // NEXT11C7: phase-3-only sky polish, no navigation or new light.
            if(state.map4Phase===3 && h4Gfx11c7Stats.lookEnabled &&
                h4Gfx10ProfileName!=='LOW'){
                const grade=industrialSkyWeight;
                scene.fog.color.lerp(H4_GFX11C7_FOG,.07*grade);
                scene.fog.density*=1-.07*grade;
                h4SunHalo.material.opacity*=1-.21*grade;
                h4SunHalo.scale.multiplyScalar(1-.11*grade);
                renderer.toneMappingExposure*=1-.018*grade;
            }
            // NEXT-22G: readable mid-distance wreck metal and blue/orange
            // separation in the arena only. Blend away at both phase edges.
            // No new lights, meshes, fog instances, or per-frame allocations.
            const arenaEntry=THREE.MathUtils.smoothstep(
                state.routeProgress,MAP4_PHASES.introEnd-300,
                MAP4_PHASES.introEnd+270);
            const arenaExit=1-THREE.MathUtils.smoothstep(
                state.routeProgress,MAP4_PHASES.arenaEnd-350,
                MAP4_PHASES.arenaEnd+250);
            const arenaGrade=state.map4Phase===2 && h4Next22gLook.enabled?
                arenaEntry*arenaExit:0;
            if(arenaGrade>0){
                scene.fog.color.lerp(h4Next22gLook.fog,.20*arenaGrade);
                scene.fog.density*=1-.095*arenaGrade;
                ambientLight.color.lerp(h4Next22gLook.ambient,.20*arenaGrade);
                ambientLight.intensity*=1-.045*arenaGrade;
                nebulaLight1.color.lerp(h4Next22gLook.key,.28*arenaGrade);
                nebulaLight1.intensity*=1+.065*arenaGrade;
                nebulaLight2.color.lerp(h4Next22gLook.rim,.33*arenaGrade);
                nebulaLight2.intensity*=1+.14*arenaGrade;
                h4SunHalo.material.opacity*=1-.20*arenaGrade;
                renderer.toneMappingExposure*=1-.04*arenaGrade;
                h4AtmosphereUniforms.horizon.value.lerp(
                    h4Next22gLook.fog,.12*arenaGrade);
            }
            h4Next22gLook.lastWeight=arenaGrade;
            h4Next22gLook.updates++;
            // Orbit clouds fade, rather than popping at an altitude threshold.
            for(let i=0;i<h4CloudGroups.length;i++){
                h4CloudGroups[i].visible=i!==3 || orbit<.92;
                if(i===3)for(const cloud of h4CloudGroups[i].children)
                    cloud.material=h4CloudMaterials[2];
            }
            h4VQ04Stats.atmosphereUpdates++;
            h4VQ04Stats.lastOrbitFade=orbit;
            h4VQ04Stats.lastFogDensity=scene.fog.density;
        }

        const H4_MESHES = Object.freeze({
            rock: h4RuggedRockGeometry(),
            tower: new THREE.CylinderGeometry(1,1,1,7),
            structure: new THREE.BoxGeometry(1,1,1),
            dome: new THREE.SphereGeometry(1,10,6),
            beacon: new THREE.TorusGeometry(1,0.045,5,28)
        });
        const H4_MATERIALS = Object.freeze({
            rock:new THREE.MeshStandardMaterial({map:h4SurfaceMaps.rock,color:0xbca694,roughness:.98,flatShading:true}),
            sand:new THREE.MeshStandardMaterial({map:h4SurfaceMaps.soil,color:0x8d7269,roughness:.95,flatShading:true}),
            wreck:new THREE.MeshStandardMaterial({map:h4SurfaceMaps.darkSteel,color:0x929ca8,roughness:.78,metalness:.34,flatShading:true}),
            steel:new THREE.MeshStandardMaterial({map:h4SurfaceMaps.steel,color:0xa1bac7,roughness:.56,metalness:.52,flatShading:true}),
            wall:new THREE.MeshStandardMaterial({map:h4SurfaceMaps.armor,color:0xa5a1a9,roughness:.72,metalness:.28,flatShading:true}),
            core:new THREE.MeshBasicMaterial({color:0xf75c7c}),
            marker:new THREE.MeshBasicMaterial({color:0xffdd91,transparent:true,opacity:0.5})
        });
        for(const k of ['rock','sand'])h4PbrDetails(H4_MATERIALS[k],'rock');
        for(const k of ['wreck','steel','wall'])h4PbrDetails(H4_MATERIALS[k],'metal');
        const H4_UP=new THREE.Vector3(0,1,0);
        function h4WorldPosition(progress,side=0,altitude=0) {
            const frame=getRaceFrameAtDistance(progress);
            return frame.center.clone().addScaledVector(frame.right,side)
                .addScaledVector(frame.up,altitude);
        }

        // GFX04 battlefield albedo: low-frequency, tileable war-dust colour
        // variation replaces harsh striped/checker ground that hid model forms.
        // One 256px atlas; no streaming, no random allocation per frame.
        const h4Gfx04BattleGroundAtlas=(()=>{
            const n=256,canvas=document.createElement('canvas');
            canvas.width=canvas.height=n;
            const ctx=canvas.getContext('2d');
            const data=ctx.createImageData(n,n);
            const twoPi=Math.PI*2;
            let rng=0x452ab851;
            const rand=()=>{
                rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;
                return (rng>>>0)/4294967295;
            };
            for(let y=0;y<n;y++)for(let x=0;x<n;x++){
                const a=twoPi*x/n,b=twoPi*y/n;
                const broad=Math.sin(a*2.0+Math.cos(b*2.0)*.5)*
                    Math.cos(b*3.0-a)*.080;
                const low=Math.sin(a*5.0+b*4.0)*Math.sin(b*4.0-a*3.0)*.038;
                const fine=Math.sin(a*13.0-b*7.0)*.010+(rand()-.5)*.026;
                const tone=.90+broad*.82+low*.82+fine;
                const offset=(y*n+x)*4;
                data.data[offset]=Math.round(194*tone);
                data.data[offset+1]=Math.round(182*tone);
                data.data[offset+2]=Math.round(173*tone);
                data.data[offset+3]=255;
            }
            ctx.putImageData(data,0,0);
            const texture=new THREE.CanvasTexture(canvas);
            texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
            texture.repeat.set(1,1);
            texture.encoding=THREE.sRGBEncoding;
            texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
            texture.name='MAP4_GFX04_BATTLEFIELD_DUST_ALBEDO';
            return texture;
        })();
        function h4GroundStrip(def) {
            // W02 layered terrain: broad, shared-color low-poly topography.
            // Core route remains visibly open; hills rise only toward the sides.
            // This is scenery, not a collision promise (W03/W05 own terrain hits).
            const verts=[],colors=[],uvs=[],steps=def.type==='canyon'?160:80,
                across=def.type==='canyon'?40:16,halfWidth=5850;
            const baseColor=new THREE.Color(
                def.type==='fortress'?0x56616a:def.ground);
            const pos=(progress,side)=>{
                const normalized=Math.abs(side)/halfWidth;
                const ridge=Math.max(0,(normalized-0.18)/0.82);
                const noise=Math.sin(progress*0.0016+side*0.0021)*
                    Math.cos(progress*0.00095-side*0.0014);
                const terrace=Math.sin(progress*0.00042+side*0.0013);
                const type=def.type;
                const rise=type==='canyon'?300:
                    type==='battlefield'?115:type==='industrial'?70:160;
                let elevation=ridge*ridge*rise+
                    Math.max(0,noise)*ridge*(type==='canyon'?135:65)+
                    Math.max(0,terrace)*ridge*45;
                if(type==='canyon'){
                    const outside=THREE.MathUtils.clamp((Math.abs(side)-1550)/4300,0,1);
                    const crest=THREE.MathUtils.clamp((Math.abs(side)-3650)/2200,0,1);
                    const weather=Math.sin(progress*.0026-side*.0019)+
                        .38*Math.sin(progress*.0067+side*.0032);
                    const fine=Math.sin(progress*.0157+side*.0184)*.45+
                        Math.cos(progress*.0228-side*.0127)*.25;
                    const shelves=Math.sin(progress*.00078+side*.00033);
                    elevation=outside*outside*235+
                        Math.pow(crest,2.4)*525+
                        outside*(shelves*90+weather*65+fine*22)+
                        (1-outside)*Math.max(0,noise)*17;
                }
                return h4WorldPosition(progress,side,-440+elevation);
            };
            const face=(points,shade,coords)=>{
                for(let k=0;k<points.length;k++){
                    const v=points[k];
                    verts.push(v.x,v.y,v.z);
                    const color=baseColor.clone().multiplyScalar(shade);
                    colors.push(color.r,color.g,color.b);
                    uvs.push(coords[k][0],coords[k][1]);
                }
            };
            for(let i=0;i<steps;i++){
                const a=def.from+(def.to-def.from)*i/steps;
                const b=def.from+(def.to-def.from)*(i+1)/steps;
                for(let x=0;x<across;x++){
                    const left=-halfWidth+2*halfWidth*x/across;
                    const right=-halfWidth+2*halfWidth*(x+1)/across;
                    const p1=pos(a,left),p2=pos(a,right),p3=pos(b,left),p4=pos(b,right);
                    const band=(x%4)*(def.type==='industrial'?.004:
                        def.type==='fortress'?.002:def.type==='canyon'?.023:.035);
                    const contour=(def.type==='industrial'?.96:
                        def.type==='fortress'?.98:.93)+
                        (def.type==='industrial'?.014:
                         def.type==='fortress'?.018:.048)*
                        Math.sin(i*0.53+x*1.6)+
                        (def.type==='canyon'?Math.sin(a*.005+x*.73)*.055:0);
                    const u1=left/560,u2=right/560,v1=a/670,v2=b/670;
                    face([p1,p2,p4],contour-band,[[u1,v1],[u2,v1],[u2,v2]]);
                    face([p1,p4,p3],contour-band+0.024,[[u1,v1],[u2,v2],[u1,v2]]);
                }
            }
            const geo=new THREE.BufferGeometry();
            geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
            geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
            geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
            geo.computeVertexNormals();
            const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
                map:def.type==='battlefield'?h4Gfx04BattleGroundAtlas:
                    def.type==='fortress'?h4Gfx07GroundMap:h4SurfaceMaps.ground,
                color:def.type==='fortress'?0x757d87:0xffffff,
                normalMap:def.type==='fortress'?null:h4MicroMaps.rock.normal,
                roughnessMap:def.type==='fortress'?null:h4MicroMaps.rock.roughness,
                normalScale:new THREE.Vector2(
                    def.type==='canyon'?.40:def.type==='battlefield'?.11:
                    def.type==='fortress'?.085:.30,
                    def.type==='canyon'?.40:def.type==='battlefield'?.11:
                    def.type==='fortress'?.085:.30),vertexColors:true,roughness:.99,
                side:THREE.DoubleSide,flatShading:true
            }));
            mesh.userData.h4TerrainSceneryOnly=true;
            if(def.type==='fortress')
                mesh.name='MAP4_GFX07_FINAL_SECTOR_MATTE_GROUND';
            if(def.type==='canyon'){
                mesh.name='MAP4_GFX02_SCULPTED_CANYON_GROUND';
                h4TerrainArtStats.canyonVertices=geo.attributes.position.count;
            }
            return mesh;
        }


        // GFX-02, wave 1: new long-range canyon geology, positioned beyond
        // gameplay side routes. These never register gameplay hitboxes.
        const h4TerrainArtStats={canyonVertices:0,cliffs:0,variants:8};
        function h4ErodedButteGeometry(seed){
            const sections=13,levels=11,xyz=[],uv=[],rgb=[];
            const heights=[-.5,-.43,-.36,-.29,-.18,-.06,.08,.21,.34,.43,.5];
            const radius=[1,.95,.78,.88,.82,.74,.69,.59,.66,.53,.51];
            const base=new THREE.Color(0xb89d81),color=new THREE.Color();
            const rings=[];
            for(let k=0;k<levels;k++){
                const ring=[];
                for(let j=0;j<sections;j++){
                    const angle=Math.PI*2*j/sections;
                    const weather=1+.15*Math.sin(j*2.39+seed*1.71)+
                        .08*Math.sin(j*4.13-seed*.83)+
                        .035*Math.cos(k*.86+j*1.11+seed);
                    const r=radius[k]*weather*(1+.045*Math.sin(k*1.37+j*.73+seed));
                    ring.push([r*Math.cos(angle)+Math.sin(k*.71+seed)*.035,
                        heights[k],r*.86*Math.sin(angle)+Math.cos(k*.63+seed)*.035]);
                }
                rings.push(ring);
            }
            const push=(p,k,j)=>{
                xyz.push(p[0],p[1],p[2]);uv.push(j/sections*3,k/levels*4);
                const tone=.88+k*.011+Math.sin(k*2.21+seed)*.062+
                    Math.sin(j*.83+seed)*.075+
                    .032*Math.cos(k*.73+j*1.4);
                color.copy(base).multiplyScalar(tone);
                rgb.push(color.r,color.g,color.b);
            };
            for(let k=0;k<levels-1;k++)for(let j=0;j<sections;j++){
                const next=(j+1)%sections;
                push(rings[k][j],k,j);push(rings[k][next],k,next);
                push(rings[k+1][next],k+1,next);
                push(rings[k][j],k,j);push(rings[k+1][next],k+1,next);
                push(rings[k+1][j],k+1,j);
            }
            for(let j=0;j<sections;j++){
                push([0,.505,0],levels,j);
                push(rings[levels-1][j],levels-1,j);
                push(rings[levels-1][(j+1)%sections],levels-1,j+1);
            }
            const geo=new THREE.BufferGeometry();
            geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
            geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
            geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
            geo.computeVertexNormals();
            return geo;
        }
        const h4Gfx02RockVariants=Array.from({length:8},
            (_,i)=>h4ErodedButteGeometry(i+3));

        // GFX-03: tileable multifrequency sediment atlas. The previous global
        // sinusoidal sandstone texture formed obvious repeating zebra stripes.
        // This canyon-only texture uses periodic value-noise, subtle bedding,
        // and a low-contrast albedo; no external asset download is required.
        function h4NaturalRockAtlas(){
            const size=256,canvas=document.createElement('canvas');
            canvas.width=canvas.height=size;
            const ctx=canvas.getContext('2d');
            const pixels=ctx.createImageData(size,size);
            let seed=0x7ab4d2f1;
            const rand=()=>{
                seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
                return (seed>>>0)/4294967295;
            };
            const scales=[3,6,12,24,48];
            const grids=scales.map(n=>{
                const values=new Float32Array(n*n);
                for(let i=0;i<values.length;i++)values[i]=rand();
                return values;
            });
            const periodic=(u,v,l)=>{
                const n=scales[l],grid=grids[l],fx=u*n,fy=v*n;
                const xi=Math.floor(fx)%n,yi=Math.floor(fy)%n;
                const xx=(xi+1)%n,yy=(yi+1)%n;
                const tx=fx-Math.floor(fx),ty=fy-Math.floor(fy);
                const sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty);
                const row0=grid[yi*n+xi]*(1-sx)+grid[yi*n+xx]*sx;
                const row1=grid[yy*n+xi]*(1-sx)+grid[yy*n+xx]*sx;
                return row0*(1-sy)+row1*sy;
            };
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                const u=x/size,v=y/size;
                const n=.38*periodic(u,v,0)+.25*periodic(u,v,1)+
                    .19*periodic(u,v,2)+.11*periodic(u,v,3)+
                    .07*periodic(u,v,4);
                const wavy=v*13+Math.sin(u*Math.PI*6)*.12+
                    .35*periodic(u,v,1);
                const bed=Math.sin(wavy*Math.PI*2)*.022;
                const light=.91+(n-.5)*.32+bed+(rand()-.5)*.025;
                const i=(y*size+x)*4;
                pixels.data[i]=Math.round(THREE.MathUtils.clamp(216*light,0,255));
                pixels.data[i+1]=Math.round(THREE.MathUtils.clamp(198*light,0,255));
                pixels.data[i+2]=Math.round(THREE.MathUtils.clamp(179*light,0,255));
                pixels.data[i+3]=255;
            }
            ctx.putImageData(pixels,0,0);
            const tex=new THREE.CanvasTexture(canvas);
            tex.name='MAP4_GFX03_NATURAL_SEDIMENT_ALBEDO';
            tex.encoding=THREE.sRGBEncoding;
            tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
            tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
            return tex;
        }
        const h4NaturalRockMap=h4NaturalRockAtlas();
        const h4CanyonSurfaceStats={atlasCount:1,replacedSilhouettes:0};
        const h4Gfx02RockMaterial=new THREE.MeshStandardMaterial({
            map:h4NaturalRockMap,normalMap:h4MicroMaps.rock.normal,
            roughnessMap:h4MicroMaps.rock.roughness,
            normalScale:new THREE.Vector2(.17,.17),vertexColors:true,
            roughness:.98,flatShading:true
        });
        function h4AddCanyonEscarpments(zone,def){
            const cliffs=new THREE.Group();
            cliffs.name='MAP4_GFX02_LONG_RANGE_ERODED_CLIFFS';
            for(let i=0;i<28;i++){
                const sign=i%2?1:-1,index=Math.floor(i/2);
                const progress=def.from+390+
                    index*(def.to-def.from-820)/13+Math.sin(index*2.71+i*.23)*115;
                const center=sign*(5500+(index%4)*80);
                const height=820+(index*169)%1080;
                const width=290+(index*47)%190;
                const depth=510+(index*67)%250;
                const mesh=new THREE.Mesh(h4Gfx02RockVariants[(i*3+index)%8],
                    h4Gfx02RockMaterial);
                mesh.name='MAP4_GFX02_CLIFF_'+i;
                mesh.position.copy(h4WorldPosition(progress,center,-440+height*.51));
                mesh.quaternion.setFromUnitVectors(H4_UP,
                    getRaceFrameAtDistance(progress).up);
                mesh.scale.set(width,height,depth);
                mesh.userData.visualOnly=true;
                mesh.userData.h4CliffProgress=progress;
                mesh.userData.h4CliffSide=center;
                cliffs.add(mesh);
                h4TerrainArtStats.cliffs++;
            }
            zone.add(cliffs);
        }

        // VQ01: fast, reusable architectural trims. Children inherit the same
        // building transforms, so all parent collision volumes remain unchanged.
        const h4FacadeGeometry=new THREE.BoxGeometry(1,1,1);
        const h4FacadeGlass=new THREE.MeshStandardMaterial({
            color:0x253c54,metalness:.72,roughness:.18,emissive:0x18466a,
            emissiveIntensity:.45
        });
        const h4FacadeMetal=new THREE.MeshStandardMaterial({
            color:0x9eacb4,metalness:.8,roughness:.34
        });
        const h4FacadeEmission=new THREE.MeshBasicMaterial({color:0x5adce8});
        function h4ArchitecturalDetail(mesh,kind){
            if(mesh.userData.h4Detailed)return;
            mesh.userData.h4Detailed=true;
            const detail=(x,y,z,sx,sy,sz,material)=>{
                const panel=new THREE.Mesh(h4FacadeGeometry,material);
                panel.position.set(x,y,z);panel.scale.set(sx,sy,sz);
                mesh.add(panel);return panel;
            };
            // Two vertical ribs and narrow reflective windows break big flat faces.
            for(const x of [-.37,.37]){
                detail(x,0,.516,.045,.80,.023,h4FacadeMetal);
                detail(x*.62,.05,.521,.10,.32,.025,h4FacadeGlass);
            }
            for(const y of [-.26,.02,.30]){
                detail(0,y,.532,.69,.028,.025,h4FacadeMetal);
            }
            detail(0,.42,.531,.48,.029,.030,h4FacadeEmission);
            if(kind==='hangar'||kind==='tower'){
                detail(0,.535,0,.71,.08,.76,h4FacadeMetal);
            }
        }
        const h4CloudGroups=[];
        const h4Clouds=[];
        const h4CloudGeometry=new THREE.SphereGeometry(1,12,8);
        const h4CloudMaterials=[
            new THREE.MeshBasicMaterial({color:0xf1cbb0,transparent:true,opacity:.13,depthWrite:false}),
            new THREE.MeshBasicMaterial({color:0xb8b1b1,transparent:true,opacity:.095,depthWrite:false}),
            new THREE.MeshBasicMaterial({color:0xdfc4ac,transparent:true,opacity:.075,depthWrite:false})
        ];
        function h4AddCloudLayer(zone,regionIndex,def){
            if(h4CloudGroups.length>regionIndex)return;
            const clouds=new THREE.Group();
            clouds.name='MAP4_VOLUMETRIC_CLOUD_SILHOUETTES_'+regionIndex;
            for(let i=0;i<9;i++){
                const progress=def.from+(def.to-def.from)*(i+.4)/9;
                const side=(i%2?1:-1)*(1100+(i*337)%1720);
                const altitude=1180+(i*157+regionIndex*83)%780;
                const m=new THREE.Mesh(h4CloudGeometry,
                    h4CloudMaterials[(i+regionIndex)%3]);
                m.position.copy(h4WorldPosition(progress,side,altitude));
                // More varied cloud banks: broad, thin, staggered silhouettes.
                m.scale.set(670+(i%4)*265,48+(i%3)*27,390+(i%5)*95);
                m.rotation.y=i*.31+regionIndex*.12;
                m.rotation.z=Math.sin(i*1.7+regionIndex)*.045;
                m.userData.visualOnly=true;
                clouds.add(m);
                h4Clouds.push(m);
            }
            zone.add(clouds);
            h4CloudGroups.push(clouds);
        }

        // VQ04: four independent deterministic dust/embers/industrial haze/ice
        // fields. One draw call per sector, no invisible collision geometry.
        const h4AtmosphericFields=[];
        const h4DustCanvas=document.createElement('canvas');
        h4DustCanvas.width=h4DustCanvas.height=64;
        const h4DustCtx=h4DustCanvas.getContext('2d');
        const h4DustGradient=h4DustCtx.createRadialGradient(32,32,0,32,32,32);
        h4DustGradient.addColorStop(0,'rgba(255,255,255,.85)');
        h4DustGradient.addColorStop(.27,'rgba(255,255,255,.33)');
        h4DustGradient.addColorStop(1,'rgba(255,255,255,0)');
        h4DustCtx.fillStyle=h4DustGradient;
        h4DustCtx.fillRect(0,0,64,64);
        const h4DustTex=new THREE.CanvasTexture(h4DustCanvas);
        const H4_AIR_COLORS=[0xd8ab80,0xc1a49c,0xb5bec8,0xa2c6eb];
        function h4AddAtmosphericField(zone,index,def){
            if(h4AtmosphericFields[index])return;
            let seed=(0x71f3c1a5+index*0x9e3779b9)>>>0;
            const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
                return (seed>>>0)/4294967295;};
            const count=[460,360,430,290][index];
            const positions=new Float32Array(count*3);
            for(let i=0;i<count;i++){
                const progress=def.from+100+rnd()*Math.max(10,def.to-def.from-200);
                const side=(rnd()-.5)*(index===1?5200:6500);
                const altitude=index===3?180+rnd()*1620:
                    index===2?-320+rnd()*850:-300+rnd()*740;
                const point=h4WorldPosition(progress,side,altitude);
                positions[i*3]=point.x;positions[i*3+1]=point.y;
                positions[i*3+2]=point.z;
            }
            const geometry=new THREE.BufferGeometry();
            geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
            geometry.computeBoundingSphere();
            const material=new THREE.PointsMaterial({
                map:h4DustTex,color:H4_AIR_COLORS[index],
                size:[40,29,34,19][index],opacity:[.32,.24,.19,.27][index],
                transparent:true,depthWrite:false,sizeAttenuation:true,
                alphaTest:.012,fog:true
            });
            const field=new THREE.Points(geometry,material);
            field.name='MAP4_VQ04_ATMOSPHERIC_FIELD_'+index;
            field.userData.visualOnly=true;
            zone.add(field);
            h4AtmosphericFields[index]=field;
            h4VQ04Stats.particleFields++;
            h4VQ04Stats.particleCount+=count;
        }
        // Ground contact on authored landmarks: cheap baked radial decals,
        // not high-cost dynamic shadow maps or fake hitboxes.
        const h4ShadowCanvas=document.createElement('canvas');
        h4ShadowCanvas.width=h4ShadowCanvas.height=128;
        const h4ShadowCtx=h4ShadowCanvas.getContext('2d');
        const h4Radial=h4ShadowCtx.createRadialGradient(64,64,6,64,64,63);
        h4Radial.addColorStop(0,'rgba(15,16,22,.67)');
        h4Radial.addColorStop(.48,'rgba(15,16,22,.38)');
        h4Radial.addColorStop(1,'rgba(15,16,22,0)');
        h4ShadowCtx.fillStyle=h4Radial;
        h4ShadowCtx.fillRect(0,0,128,128);
        const h4ShadowAtlas=new THREE.CanvasTexture(h4ShadowCanvas);
        const h4ShadowPlane=new THREE.PlaneGeometry(1,1);
        const h4ShadowMat=new THREE.MeshBasicMaterial({map:h4ShadowAtlas,
            transparent:true,opacity:.52,depthWrite:false,side:THREE.DoubleSide,
            polygonOffset:true,polygonOffsetFactor:-1});
        const H4_DECAL_UP=new THREE.Vector3(0,0,1);
        function h4AddContactShadow(group,plan){
            const shadow=new THREE.Mesh(h4ShadowPlane,h4ShadowMat);
            shadow.name='MAP4_VQ04_CONTACT_SHADOW';
            const compositionSide=plan.kind==='stonegate'?-1320:
                plan.kind==='mesa'?1450:plan.kind==='observation'?-1500:0;
            shadow.position.copy(h4WorldPosition(plan.at,plan.side+compositionSide,-434));
            shadow.quaternion.setFromUnitVectors(H4_DECAL_UP,
                getRaceFrameAtDistance(plan.at).up);
            shadow.scale.set(930,620,1);
            shadow.userData.visualOnly=true;
            group.add(shadow);
            h4VQ04Stats.contactShadows++;
        }

        function h4PlaceStructure(group,progress,side,altitude,geometry,material,scale) {
            const mesh=new THREE.Mesh(geometry,material);
            mesh.position.copy(h4WorldPosition(progress,side,altitude));
            mesh.quaternion.setFromUnitVectors(H4_UP,getRaceFrameAtDistance(progress).up);
            mesh.scale.set(scale[0],scale[1],scale[2]);
            group.add(mesh);
            if(geometry===H4_MESHES.structure&&scale[1]>=180&&scale[0]>=75)
                h4ArchitecturalDetail(mesh,scale[1]>430?'tower':'building');
            if((progress>=MAP4_PHASES.arenaEnd &&
                progress<MAP4_PHASES.industryEnd) &&
                geometry!==H4_MESHES.beacon && geometry!==H4_MESHES.dome){
                const collider={
                    progress,side,altitude,
                    halfSide:Math.max(25,scale[0]*0.5),
                    halfUp:Math.max(20,scale[1]*0.5),
                    halfDepth:Math.max(35,scale[2]*0.5)
                };
                mesh.userData.h4Collider=collider;
                planetaryBuildingColliders.push(collider);
            }
            return mesh;
        }

        // W01 World content: deterministic, reusable low-poly landmark clusters.
        // Content is generated once at world initialization, never each race.
        const h4WorldLandmarks = [];
        const h4WorldContentStats = {landmarks:0,decorMeshes:0,byRegion:[0,0,0,0]};
        const H4_DETAIL_GEO = Object.freeze({
            plate:new THREE.CylinderGeometry(1,1,0.13,12),
            mast:new THREE.CylinderGeometry(0.19,0.30,1,7),
            wedge:new THREE.TetrahedronGeometry(1,0),
            ring:new THREE.TorusGeometry(1,0.1,6,24),
            hull:new THREE.OctahedronGeometry(1,0),
            sphere:new THREE.SphereGeometry(1,9,6)
        });
        const H4_DETAIL_MAT = Object.freeze({
            sandstone:new THREE.MeshStandardMaterial({map:h4SurfaceMaps.sandstone,color:0xd0b095,roughness:.97,flatShading:true}),
            cliffShadow:new THREE.MeshStandardMaterial({map:h4SurfaceMaps.rock,color:0x78615c,roughness:1,flatShading:true}),
            oxidized:new THREE.MeshStandardMaterial({map:h4SurfaceMaps.steel,color:0x8fa7aa,roughness:.65,metalness:.38,flatShading:true}),
            armor:new THREE.MeshStandardMaterial({map:h4SurfaceMaps.armor,color:0x818d99,roughness:.62,metalness:.49,flatShading:true}),
            warning:new THREE.MeshBasicMaterial({color:0xffb25a}),
            hazard:new THREE.MeshBasicMaterial({color:0xff5b61}),
            cyan:new THREE.MeshBasicMaterial({color:0x64d9ed}),
            energy:new THREE.MeshBasicMaterial({color:0x77cce3}),
            purple:new THREE.MeshBasicMaterial({color:0x9d91ff})
        });
        for(const k of ['sandstone','cliffShadow'])h4PbrDetails(H4_DETAIL_MAT[k],'rock');
        for(const k of ['oxidized','armor'])h4PbrDetails(H4_DETAIL_MAT[k],'metal');
        const H4_LANDMARK_PLANS = Object.freeze([
            [
                {at:1950,side:-760,name:'KIZIL KAYA KAPISI',kind:'stonegate'},
                {at:6100,side:850,name:'KIRIK MESA SIRTI',kind:'mesa'},
                {at:10100,side:-760,name:'KANYON GOZLEME',kind:'observation'}
            ],
            [
                {at:12640,side:-570,name:'DUSMUS KRUVAZOR',kind:'crash'},
                {at:13220,side:650,name:'HAVA SAVUNMA HATTI',kind:'defense'},
                {at:13770,side:-540,name:'SAVAS ALANI YIKINTISI',kind:'wreck'}
            ],
            [
                {at:17200,side:690,name:'TASFIYE RAFINERISI',kind:'refinery'},
                {at:23800,side:-770,name:'MAKINE KULELERI',kind:'factory'},
                {at:31600,side:580,name:'ENERJI AKTARIM ISTASYONU',kind:'power'}
            ],
            [
                {at:36200,side:-790,name:'HUDUT KARAKOLU',kind:'outpost'},
                {at:42600,side:820,name:'ASKERI UZAY LIMANI',kind:'spaceport'},
                {at:48300,side:-600,name:'YORUNGE FIRLATMA KOMPLEKSI',kind:'launch'}
            ]
        ]);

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

        function h4AddSignatureArchitecture(group,regionIndex,plan){
            const content=new THREE.Group();
            content.name='VQ02_SIGNATURE_'+plan.kind.toUpperCase();
            content.userData.signature=plan.kind;
            group.add(content);
            const g=H4_HERO_GEOMETRY,m=H4_HERO_MATERIAL;
            const add=(d,x,height,geo,mat,w,h,l,rotate=0)=>{
                const child=h4PlaceStructure(content,plan.at+d,plan.side+x,
                    -440+height,geo,mat,[w,h,l]);
                if(rotate)child.rotateZ(rotate);
                child.userData.vq02SceneryOnly=true;
                h4SignatureStats.parts++;
                return child;
            };
            const ring=(d,x,y,radius,color)=>{
                const child=add(d,x,y,g.turbine,color,radius,radius,radius);
                child.rotateX(Math.PI/2);
            };
            switch(plan.kind){
                case 'stonegate':{
                    // Staggered eroded arch and layered cliff, not a box bridge.
                    for(let i=0;i<7;i++){
                        const a=Math.PI*(i/6);
                        const x=Math.cos(a)*210;
                        const y=215+Math.sin(a)*205;
                        add(-130,x,y,g.mesaShelf,
                            i%2?m.deepRock:m.weatheredRock,125,90,155,.12*Math.cos(a));
                    }
                    add(-260,-370,220,g.taperedBlock,m.deepRock,180,430,180,-.17);
                    add(-260,370,300,g.taperedBlock,m.weatheredRock,220,600,170,.13);
                    break;
                }
                case 'mesa':
                    for(let i=0;i<5;i++){
                        const h=130+i*76;
                        add((i-2)*48,0,h,g.mesaShelf,
                            i%2?m.weatheredRock:m.deepRock,
                            540-i*67,42,420-i*49,.06*i);
                    }
                    add(0,0,465,g.taperedBlock,m.deepRock,155,150,138);
                    break;
                case 'observation':
                    add(40,0,545,g.column,m.shadowSteel,64,425,64);
                    add(40,0,765,g.dish,m.paintedSteel,240,65,220,.25);
                    add(40,0,798,g.dome,m.atmosphereGlass,88,64,95);
                    for(const x of [-150,150]){
                        add(85,x,400,g.truss,m.paintedSteel,22,350,22);
                        ring(85,x,600,100,m.cyanLight);
                    }
                    break;
                case 'crash':
                    // Visible triangular carrier prow, fractured lateral wings,
                    // exhaust rings and exposed bright plasma core.
                    add(0,0,260,g.carvedHull,m.shadowSteel,850,420,360,-.28);
                    for(const sign of [-1,1]){
                        add(-145,sign*490,165,g.carvedHull,m.paintedSteel,
                            440,210,215,sign*.18);
                        ring(250,sign*185,230,130,m.amberLight);
                    }
                    add(300,0,185,g.dome,m.atmosphereGlass,195,90,180);
                    break;
                case 'defense':
                    for(const sign of [-1,1]){
                        add(0,sign*250,400,g.column,m.shadowSteel,165,720,165);
                        add(0,sign*250,775,g.dish,m.paintedSteel,195,64,205,sign*.23);
                        ring(0,sign*250,810,92,m.emergencyLight);
                    }
                    add(220,0,180,g.carvedHull,m.shadowSteel,550,210,235);
                    break;
                case 'wreck':
                    for(let i=0;i<6;i++){
                        add((i-2)*120,(i%2?1:-1)*(75+i*48),115+i*28,
                            g.carvedHull,i%2?m.shadowSteel:m.paintedSteel,
                            230+i*34,120+i*11,170+i*15,(i%2?-.34:.25));
                    }
                    ring(-250,0,290,125,m.amberLight);
                    break;
                case 'refinery':
                    for(const sign of [-1,1]){
                        add(40,sign*280,300,g.column,m.shadowSteel,200,680,200);
                        for(let i=0;i<3;i++)
                            ring(40,sign*280,180+i*190,190,m.copper);
                    }
                    add(-240,0,275,g.mesaShelf,m.paintedSteel,420,90,280);
                    ring(-240,0,420,240,m.cyanLight);
                    break;
                case 'factory':
                    for(let i=0;i<3;i++){
                        const x=(i-1)*270;
                        add(0,x,335,g.taperedBlock,m.shadowSteel,225,630,195);
                        add(0,x,672,g.mesaShelf,m.copper,255,45,230);
                        ring(0,x,730,135,i===1?m.cyanLight:m.amberLight);
                    }
                    break;
                case 'power':
                    for(const sign of [-1,1]){
                        add(0,sign*350,375,g.column,m.paintedSteel,100,760,105);
                        ring(0,sign*350,735,240,m.cyanLight);
                    }
                    add(0,0,400,g.dome,m.atmosphereGlass,400,470,300);
                    ring(0,0,680,380,m.cyanLight);
                    break;
                case 'outpost':
                    for(const sign of [-1,1]){
                        add(-110,sign*265,315,g.taperedBlock,m.shadowSteel,230,580,230);
                        ring(-110,sign*265,640,155,m.emergencyLight);
                    }
                    add(120,0,220,g.carvedHull,m.paintedSteel,520,210,360);
                    break;
                case 'spaceport':
                    for(let i=0;i<3;i++){
                        const x=(i-1)*310;
                        add(0,x,74,g.mesaShelf,m.shadowSteel,260,32,260);
                        ring(0,x,130,230,i===1?m.cyanLight:m.amberLight);
                    }
                    add(-190,0,445,g.carvedHull,m.paintedSteel,700,430,300);
                    break;
                case 'launch':
                    add(0,0,920,g.taperedBlock,m.shadowSteel,175,1830,175);
                    for(let i=0;i<4;i++){
                        const h=230+i*440;
                        add(0,0,h,g.mesaShelf,m.paintedSteel,440-i*36,44,440-i*36);
                        ring(0,0,h+75,420-i*38,i===3?m.cyanLight:m.amberLight);
                    }
                    for(const sign of [-1,1]){
                        add(0,sign*380,600,g.column,m.paintedSteel,75,1190,75);
                        add(0,sign*380,1150,g.dish,m.atmosphereGlass,160,82,160);
                    }
                    break;
            }
            h4SignatureStats.sites++;
            h4SignatureStats.byRegion[regionIndex]++;
            h4SignatureStats.types.push(plan.kind);
        }

        // GFX-01: art asset loading is optional in the source index.html and
        // enabled in the self-contained release by Map4ArtAssets. The old
        // procedural geometry remains a deterministic, visible error fallback.
        const h4Gfx01Stats={scheduled:0,mounted:0,failed:0,fallback:0,
            mountedKinds:[],requestsBySite:{},lodGroups:0,lodSwitches:0,
            activeLevels:{},lodUpdates:0};
        const h4Gfx01LODGroups=[];
        const H4_GFX01_MOUNTS=Object.freeze({
            stonegate:{id:'canyon_arch',dp:-115,side:-1320,height:375,
                scale:[900,740,370]},
            observation:{id:'observatory_module',dp:15,side:-1500,height:830,
                scale:[400,260,360]},
            spaceport:{id:'patrol_fighter',dp:120,side:0,height:130,
                scale:[275,205,450]}
        });
        function h4MountGfx01Model(group,plan){
            const spec=H4_GFX01_MOUNTS[plan.kind];
            if(!spec)return;
            if(group.userData.h4Gfx01Requested)return;
            group.userData.h4Gfx01Requested=true;
            h4Gfx01Stats.scheduled++;
            h4Gfx01Stats.requestsBySite[plan.kind]=spec.id;
            const provider=window.Map4ArtAssets;
            const ids=[spec.id,spec.id+'_lod1',spec.id+'_lod2'];
            if(!provider || ids.some(id=>!provider.has(id))){
                h4Gfx01Stats.fallback++;
                return;
            }
            Promise.all(ids.map(id=>provider.load(id))).then(roots=>{
                if(roots.some(root=>!root||!root.children.length))
                    throw new Error('Empty imported LOD scene: '+spec.id);
                const holder=new THREE.Group();
                holder.name='MAP4_GFX01_IMPORTED_'+spec.id.toUpperCase();
                holder.position.copy(h4WorldPosition(
                    plan.at+spec.dp,plan.side+spec.side,-440+spec.height));
                holder.quaternion.setFromUnitVectors(H4_UP,
                    getRaceFrameAtDistance(plan.at+spec.dp).up);
                holder.scale.set(spec.scale[0],spec.scale[1],spec.scale[2]);
                roots.forEach((root,lod)=>{
                    root.name='MAP4_GFX01_LOD'+lod;
                    root.visible=lod===0;
                    root.traverse(obj=>{
                        obj.userData.h4Gfx01VisualOnly=true;
                        obj.userData.visualOnly=true;
                    });
                    holder.add(root);
                });
                holder.userData.h4Gfx01Model=spec.id;
                holder.userData.h4Gfx01LOD=0;
                holder.userData.visualOnly=true;
                group.add(holder);
                h4Gfx01LODGroups.push(holder);
                h4Gfx01Stats.lodGroups++;
                h4Gfx01Stats.activeLevels[spec.id]=0;
                if(plan.kind==='stonegate'){
                    group.traverse(obj=>{
                        if(obj.name==='MAP4_GFX03_CARVED_PORTAL_OPENING')
                            obj.visible=false;
                    });
                }else if(plan.kind==='observation'){
                    group.traverse(obj=>{
                        if(obj.userData.h4Gfx01Replaced==='observation'){
                            obj.visible=false;
                            h4Gfx03bCompositionStats.radarReplacements++;
                        }
                    });
                }
                h4Gfx01Stats.mounted++;
                h4Gfx01Stats.mountedKinds.push(spec.id);
            }).catch(err=>{
                h4Gfx01Stats.failed++;
                h4Gfx01Stats.fallback++;
                console.warn('GFX01 original procedural fallback:',spec.id,err);
            });
        }
        // LOD selection runs on existing scene objects. Screenspace distance
        // thresholds include a hysteresis band so fast movement cannot thrash
        // the GPU between two levels every frame. No glTF is decoded per frame.
        function h4UpdateGfx01LOD(){
            if(state.activeMap!==MAP_MODES.MAP4 || !h4Gfx01LODGroups.length)return;
            for(const holder of h4Gfx01LODGroups){
                const distance=holder.position.distanceTo(camera.position);
                const previous=holder.userData.h4Gfx01LOD;
                // GFX10B: stable scalar hysteresis, no per-frame arrays/callbacks.
                const near=previous===0?2000:1450;
                const far=previous===2?3200:3750;
                const level=distance<near?0:distance<far?1:2;
                if(level!==previous){
                    for(let i=0;i<holder.children.length;i++)
                        holder.children[i].visible=i===level;
                    holder.userData.h4Gfx01LOD=level;
                    h4Gfx01Stats.activeLevels[holder.userData.h4Gfx01Model]=level;
                    h4Gfx01Stats.lodSwitches++;
                }
            }
            h4Gfx01Stats.lodUpdates++;
        }

        const h4Gfx03bCompositionStats={
            hiddenLegacy:0,hiddenSignatures:0,
            sightlineProps:0,radarReplacements:0,
            shadowOffsets:{stonegate:-1320,mesa:1450,observation:-1500}
        };

        // NEXT-06 / LM-10..12: a bespoke final-sector silhouette language.
        // Each hero stays OUTSIDE the central ascent corridor and is visual
        // only. The 12 landmark positions, map rules and all physics stay.
        const h4Gfx06eStats={sites:0,byKind:{},parts:0,legacyHidden:0,
            signatureHidden:0,physicsAdded:0,drawGroups:0};
        const h4Gfx06eFineArt=[];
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
        function h4IndustrialRoute(progress,x,y){
            if(state.activeMap!==MAP_MODES.MAP4||
                progress<H4_INDUSTRY.from||progress>=H4_INDUSTRY.to)return 'NONE';
            if(x<0 && Math.abs(x-H4_INDUSTRY.fastCenter)<310 && y<140)return 'FAST_LOW';
            if(x>420 && Math.abs(x-H4_INDUSTRY.huntCenter)<480)return 'HUNTER_FLANK';
            if(y>=470)return 'SAFE_UPPER';
            return 'CENTRAL';
        }
        function h4IndustrialAdvanceMultiplier(progress,ship){
            return ship && h4IndustrialRoute(progress,ship.laneX,ship.laneY)==='FAST_LOW'?
                H4_INDUSTRY.fastBonus:1;
        }
        function h4IndustrialPreferredRoute(style){
            if(style==='SPRINTER')return {x:H4_INDUSTRY.fastCenter,y:H4_INDUSTRY.lowY};
            if(style==='HUNTER'||style==='ELITE')
                return {x:H4_INDUSTRY.huntCenter,y:310};
            if(style==='CAUTIOUS')return {x:0,y:970};
            return {x:0,y:H4_INDUSTRY.upperY};
        }
        function h4IndustrialAvoidance(r,targetX,targetY){
            if(state.activeMap!==MAP_MODES.MAP4||
                r.routeProgress<H4_INDUSTRY.from || r.routeProgress>=H4_INDUSTRY.to)
                return {x:targetX,y:targetY,avoiding:false};
            // Look ahead to a visible structure spanning our intended lane.
            // Pick a real open side, never an imaginary passage through a pipe.
            const threat=h4IndustrialColliders.find(c=>
                c.progress>=r.routeProgress+65 && c.progress<=r.routeProgress+850 &&
                Math.abs(targetX-c.side)<c.halfSide+85 &&
                Math.abs(targetY-c.altitude)<c.halfUp+75);
            if(!threat)return {x:targetX,y:targetY,avoiding:false};
            const upper=threat.altitude+threat.halfUp+165;
            const lower=threat.altitude-threat.halfUp-155;
            if(upper<=map4BoundaryProfile(r.routeProgress).safeRadius*0.65 &&
                Math.abs(upper-targetY)<Math.abs(lower-targetY))
                return {x:targetX,y:upper,avoiding:true};
            if(lower>=-320)return {x:targetX,y:lower,avoiding:true};
            const left=threat.side-threat.halfSide-190;
            const right=threat.side+threat.halfSide+190;
            return {x:Math.abs(left-targetX)<Math.abs(right-targetX)?left:right,
                y:targetY,avoiding:true};
        }

