        // NEXT11C13: read-only provenance & moving-view audit.
        // NEVER auto-hide a torus. An identical silhouette may be a route
        // beacon, a machine component, or a composite hero asset.
        const h4Gfx11c13AuditStats={
            auditCalls:0,protectedMarkersExpected:24,
            visualEdits:0,newColliders:0,newLights:0,newTextures:0,
            movingPilotAcceptance:false,artAcceptance:false
        };
        function h4Gfx11c13RingProvenance(){
            if(!planetaryWorldRegions.length)return null;
            const region=planetaryWorldRegions[2];
            const markerObjects=h4IndustrialGroups.flatMap(g=>
                g.children.filter(m=>m.userData.w05Kind==='BEACON'||
                    m.userData.w05Kind==='HIGH_MARKER'));
            const results=[],position=new THREE.Vector3();
            const look=new THREE.Vector3();
            const isVisible=(obj)=>{
                for(let node=obj;node;node=node.parent)
                    if(!node.visible)return false;
                return true;
            };
            const sourceFor=obj=>{
                if(markerObjects.includes(obj))
                    return 'W05_PROTECTED_NAVIGATION';
                for(const marker of markerObjects){
                    if(marker===obj||marker.getObjectById(obj.id))
                        return 'W05_PROTECTED_NAVIGATION';
                }
                for(const site of h4WorldLandmarks)
                    if(site.zone===2 &&
                        (site.group===obj||site.group.getObjectById(obj.id)))
                        return 'W01_INDUSTRIAL_LANDMARK';
                if(h4Gfx11c4HeroRoot&&
                    (obj===h4Gfx11c4HeroRoot||
                    h4Gfx11c4HeroRoot.getObjectById(obj.id)))
                    return 'GFX11C4_BAKED_ARCHITECTURAL_HERO';
                for(const station of h4IndustrialGroups)
                    if(station===obj||station.getObjectById(obj.id))
                        return 'W05_OR_GFX06_STATION_ART';
                return 'UNCLASSIFIED_DO_NOT_EDIT';
            };
            const originAndScreen=mesh=>{
                mesh.getWorldPosition(position);
                look.copy(position).project(camera);
                return {
                    world:[position.x,position.y,position.z].map(v=>
                        Math.round(v*10)/10),
                    ndc:[look.x,look.y,look.z].map(v=>
                        Math.round(v*10000)/10000),
                    inScreen:look.z>=-1&&look.z<=1&&
                        Math.abs(look.x)<=1&&Math.abs(look.y)<=1,
                    visible:isVisible(mesh)
                };
            };
            region.updateWorldMatrix(true,true);
            camera.updateWorldMatrix(true,false);
            region.traverse(mesh=>{
                if(!mesh.isMesh)return;
                const geometry=mesh.geometry;
                const torus=geometry?.type==='TorusGeometry';
                const designated=mesh.userData.w05Kind==='BEACON'||
                    mesh.userData.w05Kind==='HIGH_MARKER';
                const ringName=/ring|portal|toroid|energy/i.test(mesh.name);
                if(!torus&&!designated&&!ringName)return;
                // A buffer geometry with baked toroids is classified by
                // architecture source, not as a safe editable loose ring.
                const source=sourceFor(mesh);
                const display=originAndScreen(mesh);
                results.push({
                    id:mesh.id,name:mesh.name||'(unnamed)',
                    kind:mesh.userData.w05Kind||null,
                    source,geometryType:geometry?.type||null,
                    geometryName:geometry?.name||null,
                    torus,instanced:!!mesh.isInstancedMesh,
                    instanceCount:mesh.isInstancedMesh?mesh.count:1,
                    collider:!!mesh.userData.h4Collider,
                    safeToAutoHide:false,
                    ...display
                });
            });
            const sourceCounts={};
            for(const item of results)
                sourceCounts[item.source]=(sourceCounts[item.source]||0)+1;
            h4Gfx11c13AuditStats.auditCalls++;
            return {
                counts:{
                    total:results.length,
                    torus:results.filter(x=>x.torus).length,
                    visible:results.filter(x=>x.visible).length,
                    onScreen:results.filter(x=>x.visible&&x.inScreen).length,
                    protectedNav:results.filter(x=>
                        x.source==='W05_PROTECTED_NAVIGATION').length,
                    actualW05:markerObjects.length,
                    bySource:sourceCounts
                },
                phase:state.map4Phase,
                progress:state.routeProgress,
                laneX:state.laneX,laneY:state.laneY,
                visualEdits:h4Gfx11c13AuditStats.visualEdits,
                items:results
            };
        }


        // NEXT11C14: definitive, READ-ONLY collision corridor survey.
        // Uses h4SegmentBoxHit + the SAME active collider arrays and
        // coarse lookahead as the real player impact code above. This is
        // diagnostic only: no relocation, invisible collision, lane rules,
        // route markers, or AI avoidance changes without user approval.
        const h4Gfx11c14Stats={
            surveys:0,realCollisionChecks:0,modifiedPhysics:0,
            modifiedRoutes:0,modifiedModels:0,approvalRequired:true
        };
        const H4_GFX11C14_TRACKS=Object.freeze([
            Object.freeze({id:'FAST_LOW',x:-800,y:-100}),
            Object.freeze({id:'CENTRAL',x:0,y:350}),
            Object.freeze({id:'HUNTER_FLANK',x:900,y:310}),
            Object.freeze({id:'SAFE_UPPER',x:0,y:760})
        ]);
        function h4Gfx11c14ScanCorridors(options={}){
            const from=Math.max(H4_INDUSTRY.from+5,
                Math.min(H4_INDUSTRY.to-500,
                Number.isFinite(options.from)?options.from:14080));
            const to=Math.max(from+100,Math.min(H4_INDUSTRY.to-5,
                Number.isFinite(options.to)?options.to:33940));
            const step=Math.max(20,Math.min(220,
                Number.isFinite(options.step)?options.step:60));
            const padding=12; // player impact padding, not AI/pilot approximation
            const sampleCount=Math.ceil((to-from)/step);
            if(sampleCount>1100)throw new Error('C14 bounded collision audit');
            const colliders=planetaryBuildingColliders.concat(h4IndustrialColliders);
            const owner=new Map();
            const region=planetaryWorldRegions[2];
            // A few real W01 volumes cross the arena/industry border:
            // buildingPhysics includes them despite their owners living in
            // region1. Scan the entire Map4 scene hierarchy, not just
            // the region2 industrial group, before claiming missing owners.
            planetaryWorldGroup.traverse(mesh=>{
                if(mesh.isMesh&&mesh.userData.h4Collider)
                    owner.set(mesh.userData.h4Collider,mesh);
            });
            const markerCount=h4IndustrialGroups.flatMap(g=>
                g.children.filter(mesh=>
                    mesh.userData.w05Kind==='BEACON'||
                    mesh.userData.w05Kind==='HIGH_MARKER')).length;
            if(markerCount!==24||h4IndustrialColliders.length!==36||
                planetaryBuildingColliders.length!==200)
                throw new Error('C14 requires original protected physics');
            const identify=(volume,index)=>{
                const mesh=owner.get(volume);
                const names=[];let p=mesh;
                let visiblyRendered=!!mesh;
                let hiddenBy=null;
                while(p){
                    if(!p.visible || (p.isMesh && p.material &&
                        !Array.isArray(p.material)&&!p.material.visible)){
                        visiblyRendered=false;
                        if(!hiddenBy)hiddenBy=p.name||p.type;
                    }
                    if(names.length<4)names.push(p.name||p.type);
                    p=p.parent;
                }
                return {
                    index,id:mesh?mesh.id:null,
                    geometry:mesh?.geometry?.name||mesh?.geometry?.type||null,
                    label:mesh?.name||volume.kind||'UNNAMED_COLLIDER',
                    parentPath:names.join(' <- '),
                    visiblyRendered,hiddenBy,
                    source:index<planetaryBuildingColliders.length?
                        'W01_BUILDING_COLLIDER':'W05_INDUSTRIAL_COLLIDER',
                    progress:volume.progress,side:volume.side,
                    altitude:volume.altitude,
                    halfDepth:volume.halfDepth,
                    halfSide:volume.halfSide,halfUp:volume.halfUp
                };
            };
            const entries=colliders.map(identify);
            const sample=(current,previous)=>{
                const lower=Math.min(previous.routeProgress,
                    current.routeProgress)-25;
                const upper=Math.max(previous.routeProgress,
                    current.routeProgress)+25;
                const collisions=[];
                for(let index=0;index<colliders.length;index++){
                    const c=colliders[index];
                    if(c.progress+c.halfDepth<lower||
                        c.progress-c.halfDepth>upper)continue;
                    h4Gfx11c14Stats.realCollisionChecks++;
                    if(h4SegmentBoxHit(previous,current,c,padding))
                        collisions.push(index);
                }
                return collisions;
            };
            const profiles=[];
            for(const track of H4_GFX11C14_TRACKS){
                const intervals=[],obstacleTally=new Map();
                let open=null,hitSegments=0;
                for(let i=0;i<sampleCount;i++){
                    const a=from+i*(to-from)/sampleCount;
                    const b=from+(i+1)*(to-from)/sampleCount;
                    const previous={routeProgress:a,
                        laneX:track.x,laneY:track.y};
                    const current={routeProgress:b,
                        laneX:track.x,laneY:track.y};
                    const hits=sample(current,previous);
                    if(hits.length){
                        hitSegments++;
                        for(const id of hits)
                            obstacleTally.set(id,(obstacleTally.get(id)||0)+1);
                        if(!open)open={from:a,to:b,hits:new Set(hits)};
                        else{open.to=b;for(const id of hits)open.hits.add(id);}
                    }else if(open){
                        intervals.push(open);open=null;
                    }
                }
                if(open)intervals.push(open);
                const riskSpans=intervals.map(v=>({
                    from:Math.round(v.from*10)/10,
                    to:Math.round(v.to*10)/10,
                    length:Math.round((v.to-v.from)*10)/10,
                    colliderIds:[...v.hits],
                    colliderNames:[...v.hits].map(id=>entries[id].label)
                }));
                const ranked=[...obstacleTally].sort((a,b)=>b[1]-a[1]);
                profiles.push({
                    ...track,
                    actualRoute:h4IndustrialRoute(
                        (from+to)/2,track.x,track.y),
                    sampledSegments:sampleCount,
                    collidingSegments:hitSegments,
                    blockedFraction:hitSegments/sampleCount,
                    riskSpans,
                    primaryObstacles:ranked.slice(0,20).map(([id,count])=>
                        ({...entries[id],collidingSegments:count}))
                });
            }
            const pointHits=(progress,track)=>{
                const point={routeProgress:progress,
                    laneX:track.x,laneY:track.y};
                return sample(point,point).map(id=>entries[id]);
            };
            h4Gfx11c14Stats.surveys++;
            return {
                // Visibility is camera/fade/LOD dependent: NEVER call an
                // offscreen region's hidden mesh a phantom collision. The
                // following evidence is valid only at this exact camera pose.
                visibilityProbe:{
                    routeProgress:state.routeProgress,
                    laneX:state.laneX,laneY:state.laneY,
                    phase:state.map4Phase,
                    activeRegionVisible:!!region?.visible
                },
                hiddenAtCurrentCamera:entries.filter(e=>
                    e.id!==null&&!e.visiblyRendered).map(e=>({
                    index:e.index,label:e.label,
                    parentPath:e.parentPath,hiddenBy:e.hiddenBy
                })),
                // A collider with no matching mesh REF is NOT proof that
                // an existing wall is hidden. Treat broken/legacy owner
                // references as their own traceability issue.
                unresolvedOwnerColliders:entries.filter(e=>
                    e.id===null).map(e=>({
                    index:e.index,label:e.label,source:e.source,
                    progress:e.progress,side:e.side,altitude:e.altitude
                })),
                constraints:{from,to,step,segments:sampleCount,
                    padding,markerCount,
                    physics:[h4CanyonColliders.length,
                        h4IndustrialColliders.length,
                        planetaryBuildingColliders.length],
                    collisionMethod:'h4SegmentBoxHit swept route AABB',
                    readOnly:true,approvalRequired:true},
                tracks:profiles,
                factory08:H4_GFX11C14_TRACKS.map(track=>({
                    track:track.id,
                    progress:23800,
                    obstacles:pointHits(23800,track)
                })),
                stats:{...h4Gfx11c14Stats}
            };
        }

        function updatePlanetaryBuildingContacts(previousPlayer,previousRivals) {
            if(state.activeMap!==MAP_MODES.MAP4 || (state.map4Phase!==2 && state.map4Phase!==3))return;
            const check=(ship,previous,isPlayer)=>{
                if(!previous || ship.finished || ship.dnf ||
                    (isPlayer && state.playerDNF))return;
                if((ship.map4ImpactCooldown||0)>state.raceTime)return;
                const current={routeProgress:ship.routeProgress,laneX:ship.laneX,laneY:ship.laneY};
                const lower=Math.min(previous.routeProgress,ship.routeProgress)-25;
                const upper=Math.max(previous.routeProgress,ship.routeProgress)+25;
                const activeColliders=state.map4Phase===2 ?
                    h4CityArenaColliders : planetaryBuildingColliders.concat(h4IndustrialColliders);
                for(const c of activeColliders){
                    if(c.progress+c.halfDepth<lower || c.progress-c.halfDepth>upper)continue;
                    if(!h4SegmentBoxHit(previous,current,c,isPlayer?12:(ship.radius||13)))continue;
                    ship.map4ImpactCooldown=state.raceTime+0.9;
                    if(isPlayer) {
                        applyPlayerDamage(12);
                        if(!state.playerDNF){
                            ship.currentSpeed*=0.68;
                            spawnFloatingText(state.pos,'YAPI ÇARPIŞMASI -12 KALKAN','#ffae80');
                        }
                    }else{
                        ship.shield=Math.max(0,ship.shield-12);
                        ship.currentSpeed*=0.68;
                        if(ship.shield<=0){ship.dnf=true;ship.currentSpeed=0;}
                    }
                    break;
                }
            };
            if(!state.finished&&!state.playerDNF)
                check(state,previousPlayer,true);
            racers.forEach((r,i)=>check(r,previousRivals[i],false));
        }

        // W02: large, repeatable silhouettes and mid-range scenery. Visual only.
        // Fixed arrays, shared materials and geometries; Map4 scenery is never an
        // invisible hitbox. Physical canyon hazards are a separate W03 deliverable.

