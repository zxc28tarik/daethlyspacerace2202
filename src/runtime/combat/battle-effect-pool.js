        function h4Gfx08Emit(kind,position,size=1,color=0xffffff,direction=null){
            if(state.activeMap!==MAP_MODES.MAP4||!state.running||
                !position||!Number.isFinite(size)||size<=0){
                h4Gfx08Stats.dropped++;return false;
            }
            const slot=H4_GFX08_TYPES[kind];
            if(slot===undefined){h4Gfx08Stats.dropped++;return false;}
            const live=h4Gfx08Events[slot],limit=H4_GFX08_LIMITS[slot];
            if(live.length>=limit){live.shift();h4Gfx08Stats.evicted++;}
            const event={
                pos:position.clone(),size:Math.min(size,22),
                color:new THREE.Color(color),age:0,
                life:H4_GFX08_LIFE[slot],quaternion:null
            };
            if(direction&&direction.lengthSq()>.0001)
                event.quaternion=new THREE.Quaternion()
                    .setFromUnitVectors(h4Gfx08VecForward,
                        direction.clone().normalize());
            live.push(event);h4Gfx08Stats.emitted[slot]++;
            h4Gfx08Stats.peak=Math.max(h4Gfx08Stats.peak,
                h4Gfx08Events.reduce((n,a)=>n+a.length,0));
            return true;
        }
        function h4Gfx08Update(dt){
            if(state.activeMap!==MAP_MODES.MAP4||!state.running){
                for(const mesh of h4Gfx08Meshes)mesh.count=0;
                return;
            }
            for(let type=0;type<h4Gfx08Meshes.length;type++){
                const list=h4Gfx08Events[type],mesh=h4Gfx08Meshes[type];
                let visible=0;
                for(let i=list.length-1;i>=0;i--){
                    const e=list[i];e.age+=dt;
                    if(e.age>=e.life){list.splice(i,1);continue;}
                }
                // Muzzle/impact/shock remain fully readable; thin only smoke and engine accents.
                const budget=type>=3?Math.max(12,Math.floor(H4_GFX08_LIMITS[type]*h4Gfx10CurrentProfile().fxCap)):H4_GFX08_LIMITS[type];
                for(let n=Math.max(0,list.length-budget);n<list.length;n++){
                    const e=list[n];
                    const t=THREE.MathUtils.clamp(e.age/e.life,0,1);
                    const fade=1-t;
                    const growth=type===3?1+2.0*t:
                        type===2?1+3.2*t:type===4?1+1.9*t:
                        type===1?1+1.6*t:1+.8*t;
                    h4Gfx08Dummy.position.copy(e.pos);
                    h4Gfx08Dummy.quaternion.copy(
                        e.quaternion||camera.quaternion);
                    // Ring quads are soft decals; scale back to the former
                    // torus diameter so blast/hit timing and framing hold.
                    const ringDiameter=type===1?8:type===2?14:type===4?5:1;
                    const radius=e.size*growth*ringDiameter;
                    h4Gfx08Dummy.scale.set(
                        radius,radius,type===0?radius:1);
                    h4Gfx08Dummy.updateMatrix();
                    mesh.setMatrixAt(visible,h4Gfx08Dummy.matrix);
                    h4Gfx08ColorScratch.copy(e.color)
                        .multiplyScalar(Math.max(.035,fade*fade));
                    mesh.setColorAt(visible,h4Gfx08ColorScratch);
                    visible++;
                }
                mesh.count=visible;
                if(visible){
                    mesh.instanceMatrix.needsUpdate=true;
                    if(mesh.instanceColor)
                        mesh.instanceColor.needsUpdate=true;
                }
                h4Gfx08Stats.active[type]=visible;
            }
            h4Gfx08Stats.updates++;
        }
        function h4Gfx08Reset(){
            for(const list of h4Gfx08Events)list.length=0;
            for(const mesh of h4Gfx08Meshes)mesh.count=0;
            h4Gfx08Stats.active.fill(0);
            h4Gfx08Stats.resets++;
        }
