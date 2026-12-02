        // Local-space spring keeps zoom meaningful when travel speed is
        // hundreds of units/sec. The camera does not steer/shift the ship.
        const h4Ship19CameraGoal=new THREE.Vector3();
        const h4Ship19CameraOffset=new THREE.Vector3(-1.45,5.1,18.2);
        const h4Ship19Race=h4Ship20ZenitBuild();
        const h4Ship19Combat=h4Ship19Build('COMBAT');
        // NEXT11C20C: lighting-only exhaust response uses the real
        // player speed / boost state. No new particles, point lights or
        // draw calls, and no influence over physics, enemy AI or Map4.
        const h4Ship20ZenitPlasma=h4Ship19Race.children.find(
            mesh=>mesh.material.name==='SB07_BLUE_PLASMA');
        const h4Ship20ZenitAmber=h4Ship19Race.children.find(
            mesh=>mesh.material.name==='SB07_ENGINE_AMBER');
        const h4Ship20ZenitGlass=h4Ship19Race.children.find(
            mesh=>mesh.material.name==='SB07_SMOKED_BLUE_COCKPIT');
        const h4Ship20ZenitHalos=h4Ship20ZenitPlasma.children.filter(
            object=>object.isSprite);
        const h4Ship20BasePlasma=new THREE.Color(0x6dd9ff);
        const h4Ship20BoostPlasma=new THREE.Color(0xd8faff);
        const h4Ship20BaseAmber=new THREE.Color(0xfaa15d);
        const h4Ship20BoostAmber=new THREE.Color(0xffd19a);
        let h4Ship20GlowBlend=0;
        function h4Ship20ZenitVisualTick(dt){
            if(state.activeMap!==MAP_MODES.MAP1 ||
                !state.running||state.paused||state.finished) return;
            const boostHeld=!!(keys['ShiftLeft']||
                keys['ShiftRight']||keys['KeyW'])&&state.energy>4;
            const turbo=state.itemTurboTimer>0;
            const speedRatio=THREE.MathUtils.clamp(
                (state.currentSpeed-RACE_SPEEDS.NORMAL)/
                (RACE_SPEEDS.BOOST-RACE_SPEEDS.NORMAL),0,1);
            const target=Math.max(speedRatio,
                (boostHeld||turbo)?.88:0);
            h4Ship20GlowBlend+=
                (target-h4Ship20GlowBlend)*Math.min(1,dt*8);
            h4Ship20ZenitPlasma.material.color.copy(
                h4Ship20BasePlasma).lerp(
                    h4Ship20BoostPlasma,h4Ship20GlowBlend);
            h4Ship20ZenitAmber.material.color.copy(
                h4Ship20BaseAmber).lerp(
                    h4Ship20BoostAmber,h4Ship20GlowBlend*.70);
            h4Ship20ZenitGlass.material.emissiveIntensity=
                .38+.08*h4Ship20GlowBlend;
            // Small additive halos blend smoothly without ever
            // modifying scene lighting, actual speed or ship controls.
            for(const halo of h4Ship20ZenitHalos){
                // Better ring readability at high speed, with capped
                // additive bloom and no extra dynamic lights.
                halo.material.opacity=.14+.24*h4Ship20GlowBlend;
                const size=1.68+.38*h4Ship20GlowBlend;
                halo.scale.set(size,size,1);
            }
            h4Ship19Race.userData.thrustGlow=h4Ship20GlowBlend;
        }

        // NEXT11C21G: ONLY collectible HYPER_TURBO, NEVER Shift/W.
        // Four bounded GPU draws while earned; no new SB-07 mesh batches.
        const h4RewardTurboFx=new THREE.Group();
        h4RewardTurboFx.name='MAP1_REWARD_HYPER_TURBO_ONLY';
        h4RewardTurboFx.visible=false;
        h4RewardTurboFx.userData.visualOnly=true;
        h4RewardTurboFx.userData.noCollider=true;
        const h4RewardTrailMat=new THREE.MeshBasicMaterial({
            color:0xab82ff,transparent:true,opacity:.30,
            blending:THREE.AdditiveBlending,depthWrite:false,
            side:THREE.DoubleSide,toneMapped:false
        });
        const h4RewardRingMat=new THREE.MeshBasicMaterial({
            color:0xe3c4ff,transparent:true,opacity:.58,
            blending:THREE.AdditiveBlending,depthWrite:false,
            side:THREE.DoubleSide,toneMapped:false
        });
        const h4RewardTrailShape=new THREE.CylinderGeometry(
            .045,.43,4.8,12,1,true);
        h4RewardTrailShape.rotateX(Math.PI/2);
        const h4RewardRingShape=new THREE.TorusGeometry(.92,.075,8,32);
        const h4RewardTurboTrails=[],h4RewardTurboRings=[];
        for(const side of [-1,1]){
            const trail=new THREE.Mesh(h4RewardTrailShape,h4RewardTrailMat);
            trail.position.set(side*1.80,-.25,9);
            trail.name=side<0?'HYPER_REWARD_TRAIL_L':'HYPER_REWARD_TRAIL_R';
            const rim=new THREE.Mesh(h4RewardRingShape,h4RewardRingMat);
            rim.position.set(side*1.80,-.25,6.76);
            rim.name=side<0?'HYPER_REWARD_RIM_L':'HYPER_REWARD_RIM_R';
            trail.userData.visualOnly=rim.userData.visualOnly=true;
            trail.userData.noCollider=rim.userData.noCollider=true;
            h4RewardTurboFx.add(trail,rim);
            h4RewardTurboTrails.push(trail);h4RewardTurboRings.push(rim);
        }
        function h4RewardTurboVisualTick(dt){
            const active=state.activeMap===MAP_MODES.MAP1 &&
                state.running&&!state.paused&&!state.finished &&
                state.itemTurboTimer>0;
            h4RewardTurboFx.visible=active;
            if(!active)return;
            const phase=state.raceTime*23,wave=.5+.5*Math.sin(phase);
            h4RewardTrailMat.opacity=.29+.075*wave;
            h4RewardRingMat.opacity=.47+.12*wave;
            for(let i=0;i<2;i++){
                h4RewardTurboTrails[i].scale.z=1+.12*Math.sin(phase+i*1.5);
                const size=1+.065*Math.sin(phase+i*2.1);
                h4RewardTurboRings[i].scale.set(size,size,1);
            }
        }

        h4Ship19Stats.stylePass='SB07_ZENIT_RACER__DARK_AMBER_B04';
        h4Ship19Stats.referenceStyleOnly=true;
        geoSwordMesh.add(h4Ship19Race,h4RewardTurboFx);
        h4GeoSwordArt.add(h4Ship19Combat);
        function h4Ship19Select(){
            const map4=state.activeMap===MAP_MODES.MAP4;
            h4Ship19Race.visible=!map4;
            h4Ship19Combat.visible=map4;
            if(map4)h4RewardTurboFx.visible=false;
            // Preserve old geometries for backward tests but never draw
            // the bare prototype craft on top of our R-01 design.
            for(const old of [noseCone,cockpit,mainWings,
                wingTipL,wingTipR,thrusterGlow])old.visible=false;
        }

        function h4EnrichFighter(group,isElite,isRacer,liveryIndex=0){
            const shell=new THREE.MeshStandardMaterial({
                map:h4SurfaceMaps.darkSteel,color:isRacer?0xc9dceb:0x9f9da0,
                metalness:.61,roughness:.42});
            const canopy=new THREE.MeshStandardMaterial({
                color:0x1a4666,metalness:.78,roughness:.12,
                emissive:0x045678,emissiveIntensity:.38});
            const signal=new THREE.MeshBasicMaterial({
                color:isRacer?0x64ecff:isElite?0xffc47d:0xff685b});
            const add=(g,m,x,y,z,sx,sy,sz)=>{
                const q=new THREE.Mesh(g,m);q.position.set(x,y,z);
                q.scale.set(sx,sy,sz);group.add(q);return q;
            };
            add(new THREE.SphereGeometry(1,12,8),canopy,0,.75,1,1.35,.52,2.1);
            add(new THREE.BoxGeometry(1,1,1),shell,0,-.21,-.45,3.2,.9,5);
            for(const side of [-1,1]){
                add(new THREE.BoxGeometry(1,1,1),shell,side*5,.3,-1.7,4.5,.25,2.5)
                    .rotation.z=side*.10;
                add(new THREE.BoxGeometry(1,1,1),signal,side*7,.53,-1.6,.2,.12,2.2);
                add(new THREE.TorusGeometry(.7,.14,6,12),signal,
                    side*2.3,-.2,-5.2,1,1,1);
            }
            h4AddSweptFins(group,{hull:shell,trim:signal},
                isElite?8.2:isRacer?7.7:7.0,isElite?6.0:5.4);
            // Replace the basic cones, square wings and prior VQ03 layer
            // with one identifiable craft. Keep all old parts in memory
            // only for regression continuity, not extra GPU draw calls.
            group.children.forEach(obj=>{obj.visible=false;});
            const kind=isRacer?'RACER':isElite?'ELITE':'HUNTER';
            const detail=h4Gfx05CreateCraft(kind,liveryIndex);
            group.userData.h4Gfx05Craft=detail;
            group.add(detail);
            group.userData.h4DetailedCraft=true;
            h4VisualQuality.enhancedAircraft++;
        }

