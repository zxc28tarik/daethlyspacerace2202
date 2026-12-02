        // GFX-05C: twenty-eight real 3D tapered heat wakes across the player,
        // five pilots and eight hunter craft in ONE instanced draw-call.
        // In Map4 this replaces the old rectangular 17m racer streaks; Map1
        // keeps its original approved speed trails and visual identity.
        const H4_GFX05C_LIMIT=28;
        const h4Gfx05cStats={
            capacity:H4_GFX05C_LIMIT,models:1,textureCount:1,
            activeInstances:0,updates:0,resets:0,
            burstInstances:0,drawCalls:1,
            visualOnly:true,vertexCount:0,sharedColorWrites:0
        };
        const h4Gfx05cPalette=Object.freeze(h4Gfx05Paint.map((colors)=>{
            return new THREE.Color(colors[2]);
        }));
        function h4Gfx05cHeatTexture(){
            const size=128,canvas=document.createElement('canvas');
            canvas.width=canvas.height=size;
            const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(size,size);
            for(let y=0;y<size;y++)for(let x=0;x<size;x++){
                const u=x/(size-1),v=y/(size-1);
                const shell=.87+.11*Math.cos(u*Math.PI*4.0);
                const scallop=.055*Math.sin(u*21.1+v*36.0)+
                    .035*Math.sin(u*40.3-v*8.6);
                const fade=Math.sin(Math.PI*Math.pow(v,.76));
                const glow=THREE.MathUtils.clamp(fade*(shell+scallop),0,1);
                const idx=(y*size+x)*4;
                pixels.data[idx]=Math.round(245-75*v);
                pixels.data[idx+1]=Math.round(250-128*v);
                pixels.data[idx+2]=Math.round(255-145*v);
                pixels.data[idx+3]=Math.round(220*glow);
            }
            ctx.putImageData(pixels,0,0);
            const tex=new THREE.CanvasTexture(canvas);
            tex.name='MAP4_GFX05C_TAPERED_HEAT_ATLAS';
            tex.encoding=THREE.sRGBEncoding;
            tex.wrapS=THREE.RepeatWrapping;
            tex.wrapT=THREE.ClampToEdgeWrapping;
            tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
            return tex;
        }
        const h4Gfx05cTex=h4Gfx05cHeatTexture();
        const h4Gfx05cGeometry=h4Gfx05TrackGeometry(
            new THREE.CylinderGeometry(.045,.73,1,12,1,true));
        h4Gfx05cGeometry.rotateX(Math.PI/2);
        const h4Gfx05cMaterial=h4Gfx05TrackMaterial(new THREE.MeshBasicMaterial({
            map:h4Gfx05cTex,color:0xffffff,
            transparent:true,opacity:.60,depthWrite:false,
            depthTest:true,side:THREE.DoubleSide,
            blending:THREE.AdditiveBlending,fog:true
        }));
        const h4Gfx05cMesh=new THREE.InstancedMesh(
            h4Gfx05cGeometry,h4Gfx05cMaterial,H4_GFX05C_LIMIT);
        h4Gfx05cMesh.name='MAP4_GFX05C_INSTANCED_ENGINE_HEAT';
        h4Gfx05cMesh.userData.visualOnly=true;
        h4Gfx05cMesh.userData.h4Gfx05cExhaust=true;
        h4Gfx05cMesh.frustumCulled=false;
        h4Gfx05cMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        h4Gfx05cMesh.count=0;
        planetaryWorldGroup.add(h4Gfx05cMesh);
        h4Gfx05cStats.vertexCount=h4Gfx05cGeometry.attributes.position.count;
        const h4Gfx05cDummy=new THREE.Object3D();
        const h4Gfx05cPosition=new THREE.Vector3();
        const h4Gfx05cQuaternion=new THREE.Quaternion();
        const h4Gfx05cScale=new THREE.Vector3();
        function h4ResetGfx05c(){
            h4Gfx05cMesh.count=0;
            h4Gfx05cStats.activeInstances=0;
            h4Gfx05cStats.burstInstances=0;
            h4Gfx05cStats.resets++;
        }
        function h4UpdateGfx05cExhaust(time){
            if(state.activeMap!==MAP_MODES.MAP4||!state.running){
                h4Gfx05cMesh.count=0;
                h4Gfx05cStats.activeInstances=0;
                return;
            }
            let slot=0,boosted=0;
            const addCraft=(craft,power)=>{
                if(!craft||!craft.visible||!craft.parent)return;
                craft.updateWorldMatrix(true,false);
                // A short pooled ion ring at boosted twin exhaust onset,
                // not new full-frame trail geometry or extra physics.
                if(power&&time-(craft.userData.h4Gfx08LastEngine||-99)>.22){
                    const ring=craft.localToWorld(
                        new THREE.Vector3(0,-.2,5.5));
                    h4Gfx08Emit('ENGINE',ring,1.5,0x91eaff);
                    craft.userData.h4Gfx08LastEngine=time;
                }
                craft.getWorldQuaternion(h4Gfx05cQuaternion);
                craft.getWorldScale(h4Gfx05cScale);
                const style=craft.userData.h4Gfx05Palette||0;
                const turbo=power?1.45:1.0;
                const jitter=1+.04*Math.sin(time*14.3+style*.82);
                for(const side of [-1,1]){
                    if(slot>=H4_GFX05C_LIMIT)break;
                    // The craft nose is -Z, so the heat plume projects out
                    // of the +Z twin nozzles and follows bank/roll exactly.
                    h4Gfx05cPosition.set(side*1.68,-.20,4.62+3.1*turbo);
                    craft.localToWorld(h4Gfx05cPosition);
                    h4Gfx05cDummy.position.copy(h4Gfx05cPosition);
                    h4Gfx05cDummy.quaternion.copy(h4Gfx05cQuaternion);
                    h4Gfx05cDummy.scale.set(
                        .68*h4Gfx05cScale.x*turbo,
                        .68*h4Gfx05cScale.y*turbo,
                        6.2*h4Gfx05cScale.z*turbo*jitter
                    );
                    h4Gfx05cDummy.updateMatrix();
                    h4Gfx05cMesh.setMatrixAt(slot,h4Gfx05cDummy.matrix);
                    h4Gfx05cMesh.setColorAt(slot,h4Gfx05cPalette[style]);
                    slot++;
                    if(power)boosted++;
                }
            };
            if(geoSwordMesh.visible)
                addCraft(h4GeoSwordArt.userData.h4Gfx05Craft,
                    state.currentSpeed>state.baseSpeed*1.17 ||
                    state.itemTurboTimer>0);
            for(const pilot of racers){
                if(!pilot.finished&&!pilot.dnf&&pilot.mesh.visible)
                    addCraft(pilot.mesh.userData.h4Gfx05Craft,
                        pilot.isBoosting||pilot.itemTurboTimer>0);
            }
            for(const hunter of hunterTargets){
                if(hunter.alive&&hunter.mesh.visible)
                    addCraft(hunter.mesh.userData.h4Gfx05Craft,
                        hunter.arenaPocketId==='DEFENSE');
            }
            h4Gfx05cMesh.count=slot;
            h4Gfx05cMesh.instanceMatrix.needsUpdate=slot>0;
            if(h4Gfx05cMesh.instanceColor&&slot>0)
                h4Gfx05cMesh.instanceColor.needsUpdate=true;
            h4Gfx05cStats.activeInstances=slot;
            h4Gfx05cStats.burstInstances=boosted;
            h4Gfx05cStats.sharedColorWrites+=slot;
            h4Gfx05cStats.updates++;
        }
        function h4Gfx05CreateCraft(type,livery=0){
            const style=type==='PLAYER'?0:
                type==='ELITE'?6:type==='HUNTER'?7:
                    1+(livery%5);
            const mat=H4_GFX05_MAT[style],g=H4_GFX05_GEO;
            const result=new THREE.Group();
            result.name='MAP4_GFX05_'+type+'_SCULPT';
            result.userData.h4Gfx05Type=type;
            result.userData.h4Gfx05VisualOnly=true;
            const put=(name,geo,material,x,y,z,sx,sy,sz)=>{
                const obj=new THREE.Mesh(geo,material);
                obj.name='GFX05_'+name;obj.position.set(x,y,z);
                obj.scale.set(sx,sy,sz);obj.userData.visualOnly=true;
                result.add(obj);return obj;
            };
            put('TAPERED_3D_HULL',g.hull,mat.hull,0,0,0,1,1,1);
            for(const side of [-1,1]){
                put('SWEPT_WING_'+(side<0?'LEFT':'RIGHT'),
                    side<0?g.wingLeft:g.wingRight,mat.wing,0,0,0,1,1,1);
                put('IDENTITY_WING_PANEL',
                    side<0?g.paintLeft:g.paintRight,mat.trim,
                    0,0,0,1,1,1);
                put('WING_PAINT_RAIL',g.spine,mat.trim,side*6.3,.04,.53,
                    .18,.12,2.25).rotation.y=side*-.28;
                put('VERTICAL_STABILIZER',g.fin,mat.hull,side*1.95,.27,2.25,
                    1,.85,1).rotation.y=side*.13;
                const jet=put('TWIN_ENGINE_HOUSING',g.nozzle,mat.rail,
                    side*1.68,-.20,3.55,1.13,1.70,1.13);
                jet.rotation.x=Math.PI/2;
                const ring=put('THERMAL_NOZZLE_RING',g.ring,mat.trim,
                    side*1.68,-.20,4.42,1.15,1.15,1);
                const lamp=put('LIVE_THRUSTER',g.lamp,mat.glow,
                    side*1.68,-.20,4.52,1.12,.93,.90);
                if(!result.userData.h4Gfx05Engines)
                    result.userData.h4Gfx05Engines=[];
                result.userData.h4Gfx05Engines.push(lamp);
                put('ARMOR_WEATHERING',g.scorch,mat.scorch,
                    side*2.13,.43,.30,1.18,1.05,1).rotation.x=-Math.PI/2;
                // The 4 extra elements are deliberately large enough to
                // read at chase camera distance, but do not change hit radii.
                put('HEEL_ARMOR_STRIP',g.spine,mat.rail,
                    side*2.36,.27,.30,.28,.16,2.35)
                    .rotation.y=side*.13;
                put('THERMAL_ENGINE_SHROUD',g.nozzle,mat.hull,
                    side*1.68,-.20,3.98,.94,.48,.94).rotation.x=Math.PI/2;
                h4Gfx05bStats.details+=2;
                h4Gfx05Stats.wingSurfaces++;
            }
            put('COCKPIT_TEARDROP',g.canopy,mat.canopy,
                0,.59,-1.45,1.04,.57,2.25);
            put('DORSAL_SPINE',g.spine,mat.rail,
                0,.43,1.05,.31,.20,4.95);
            put('PROW_ANTENNA',g.spine,mat.trim,
                0,.10,-5.50,.10,.12,1.20);
            put('REAR_SERVICING_RAIL',g.spine,mat.rail,
                0,-.40,3.05,2.28,.17,.50);
            const damage=put('BATTLE_DAMAGE_STRIPE',g.spine,mat.trim,
                0,.74,.85,.24,.10,1.90);
            damage.visible=false;
            result.userData.h4Gfx05Damage=damage;
            result.userData.h4Gfx05OriginalScale=1;
            result.userData.h4Gfx05Palette=style;
            h4Gfx05Stats.models++;
            h4Gfx05Stats.enginePairs++;
            if(type==='PLAYER')h4Gfx05Stats.player++;
            else if(type==='RACER')h4Gfx05Stats.racers++;
            else h4Gfx05Stats.hunters++;
            return result;
        }
        function h4Gfx05AnimateCraft(dt,time){
            if(state.activeMap!==MAP_MODES.MAP4||!state.running)return;
            const animate=(group,boost,damage,phase)=>{
                if(!group)return;
                const ratio=THREE.MathUtils.clamp(damage,0,1);
                group.userData.h4Gfx05Engines.forEach((lamp,index)=>{
                    const pulse=.90+.06*Math.sin(time*13+phase+index*2.4);
                    const power=boost?1.60:.85;
                    lamp.scale.set(1.12*power*pulse,.93*power*pulse,
                        .90*power*pulse);
                });
                const stripe=group.userData.h4Gfx05Damage;
                if(stripe){
                    const before=stripe.visible;
                    stripe.visible=ratio<.52;
                    if(stripe.visible&&!before)
                        h4Gfx05Stats.damageActivations++;
                }
            };
            animate(h4GeoSwordArt.userData.h4Gfx05Craft,
                state.currentSpeed>state.baseSpeed*1.17 ||
                    state.itemTurboTimer>0,
                state.shield/100,0);
            for(let i=0;i<racers.length;i++){
                const r=racers[i];
                animate(r.mesh.userData.h4Gfx05Craft,
                    r.isBoosting||r.itemTurboTimer>0,
                    r.hp/r.maxHp,i*.91);
            }
            hunterTargets.forEach((hunter,i)=>{
                if(!hunter.alive)return;
                animate(hunter.mesh.userData.h4Gfx05Craft,
                    hunter.arenaPocketId==='DEFENSE',
                    hunter.hp/hunter.maxHp,i*.83);
            });
            h4Gfx05Stats.animationFrames++;
            h4UpdateGfx05cExhaust(time);
        }
        // Assemble the single GFX05 player model after the shared geometry
        // and material atlases above have finished initializing.
        h4GeoSwordArt.children.forEach(obj=>{obj.visible=false;});
        const h4PlayerGfx05=h4Gfx05CreateCraft('PLAYER',0);
        h4GeoSwordArt.userData.h4Gfx05Craft=h4PlayerGfx05;
        h4GeoSwordArt.add(h4PlayerGfx05);

