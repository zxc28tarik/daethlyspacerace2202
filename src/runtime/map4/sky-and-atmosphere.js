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
