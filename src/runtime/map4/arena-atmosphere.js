        function h4BuildGfx04DAtmosphere(zone){
            if(h4Gfx04DState.smoke)return;
            const count=H4_GFX04D_PLUMES.length*18;
            const xyz=new Float32Array(count*3);
            const sizes=new Float32Array(count);
            const fades=new Float32Array(count);
            const tints=new Float32Array(count*3);
            const positions=new THREE.BufferGeometry();
            positions.setAttribute('position',new THREE.BufferAttribute(xyz,3)
                .setUsage(THREE.DynamicDrawUsage));
            positions.setAttribute('aSize',new THREE.BufferAttribute(sizes,1)
                .setUsage(THREE.DynamicDrawUsage));
            positions.setAttribute('aFade',new THREE.BufferAttribute(fades,1)
                .setUsage(THREE.DynamicDrawUsage));
            positions.setAttribute('aTint',new THREE.BufferAttribute(tints,3));
            // Soft, layered billboard point sprites with actual per-point
            // sizes/opacity/tones. One draw call, no per-frame allocations.
            // Three r128 ShaderMaterial: no post-processing dependency.
            const smokeUniforms={
                uAtlas:{value:h4SmokeAtlas},
                uViewportHeight:{value:renderer.domElement.height||900}
            };
            const material=new THREE.ShaderMaterial({
                uniforms:smokeUniforms,transparent:true,
                depthWrite:false,depthTest:true,
                vertexShader:`
                    attribute float aSize;
                    attribute float aFade;
                    attribute vec3 aTint;
                    varying float vFade;
                    varying vec3 vTint;
                    uniform float uViewportHeight;
                    void main(){
                        vec4 mv=modelViewMatrix*vec4(position,1.0);
                        gl_Position=projectionMatrix*mv;
                        gl_PointSize=clamp(uViewportHeight*aSize/
                            max(1.0,-mv.z),2.0,128.0);
                        vFade=aFade;
                        vTint=aTint;
                    }
                `,
                fragmentShader:`
                    precision mediump float;
                    uniform sampler2D uAtlas;
                    varying float vFade;
                    varying vec3 vTint;
                    void main(){
                        vec4 cloud=texture2D(uAtlas,gl_PointCoord);
                        float radius=length(gl_PointCoord-vec2(.5));
                        float edge=1.0-smoothstep(.34,.50,radius);
                        float alpha=cloud.a*vFade*edge*.90;
                        if(alpha<.008)discard;
                        gl_FragColor=vec4(vTint*cloud.rgb*1.45,alpha);
                    }
                `
            });
            const smoke=new THREE.Points(positions,material);
            smoke.name='MAP4_GFX04D_BATTLE_SMOKE_FIELD';
            smoke.frustumCulled=false;
            smoke.userData.visualOnly=true;
            zone.add(smoke);
            h4Gfx04DState.smoke=smoke;
            H4_GFX04D_PLUMES.forEach(def=>{
                const frame=getRaceFrameAtDistance(def.progress);
                h4Gfx04DState.anchors.push({
                    world:h4WorldPosition(def.progress,def.side,def.alt),
                    up:frame.up.clone(),right:frame.right.clone(),
                    tangent:frame.tangent.clone(),seed:def.seed
                });
            });
            h4Gfx04DStats.plumes=H4_GFX04D_PLUMES.length;
            h4Gfx04DStats.smokePoints=count;
            h4Gfx04DStats.smokeFields=1;
            h4Gfx04EStats.shaderSmokeFields=1;
            h4Gfx04EStats.smokeUniforms=2;
            // GFX04E warfront contact art: three burnt pads and two tiny
            // heat sources illuminate real GLB armour without casting an
            // expensive full-scene shadow map or obstructing target visibility.
            for(const setting of [
                {progress:13150,side:-1440,width:1060,depth:1220,turn:.18},
                {progress:13345,side:-915,width:850,depth:1010,turn:-.31},
                {progress:12990,side:155,width:700,depth:960,turn:.09}
            ]){
                const burn=new THREE.Mesh(h4ShadowPlane,h4Gfx04BurnMaterial);
                burn.name='MAP4_GFX04E_BATTLE_SCORCH';
                burn.userData.visualOnly=true;
                burn.position.copy(h4WorldPosition(setting.progress,
                    setting.side,-434));
                burn.quaternion.setFromUnitVectors(H4_DECAL_UP,
                    getRaceFrameAtDistance(setting.progress).up);
                burn.scale.set(setting.width,setting.depth,1);
                burn.rotateZ(setting.turn);
                zone.add(burn);
                h4Gfx04EStats.scorchDecals++;
            }
            const fires=[
                {progress:13142,side:-1460,alt:-176,color:0xff9251,
                    strength:1.36,range:1750},
                {progress:13070,side:1690,alt:-137,color:0xff6151,
                    strength:1.12,range:1350}
            ];
            fires.forEach((def,index)=>{
                const light=new THREE.PointLight(def.color,0,def.range,2);
                light.name='MAP4_GFX04E_LOCAL_HEAT_LIGHT_'+index;
                light.position.copy(h4WorldPosition(def.progress,
                    def.side,def.alt));
                light.userData.visualOnly=true;
                zone.add(light);
                h4Gfx04EState.lights.push({light,strength:def.strength});
                const glow=new THREE.Sprite(new THREE.SpriteMaterial({
                    map:h4DustTex,color:def.color,transparent:true,
                    opacity:.26,depthWrite:false,depthTest:true,
                    blending:THREE.AdditiveBlending,fog:true
                }));
                glow.name='MAP4_GFX04E_HOT_CORE_'+index;
                glow.position.copy(light.position);
                glow.scale.set(145,145,1);
                glow.userData.visualOnly=true;
                glow.visible=false;
                zone.add(glow);
                h4Gfx04EState.glows.push(glow);
                h4Gfx04EStats.warmLights++;
                h4Gfx04EStats.coreGlows++;
            });
            const sparkGeo=new THREE.BufferGeometry();
            const sparkPositions=new Float32Array(H4_GFX04D_SPARK_CAP*3);
            const sparkColors=new Float32Array(H4_GFX04D_SPARK_CAP*3);
            for(let i=0;i<H4_GFX04D_SPARK_CAP;i++){
                sparkPositions[i*3]=sparkPositions[i*3+1]=
                    sparkPositions[i*3+2]=10000000;
                sparkColors[i*3]=1;sparkColors[i*3+1]=.72;sparkColors[i*3+2]=.32;
            }
            sparkGeo.setAttribute('position',new THREE.BufferAttribute(
                sparkPositions,3).setUsage(THREE.DynamicDrawUsage));
            sparkGeo.setAttribute('color',new THREE.BufferAttribute(
                sparkColors,3).setUsage(THREE.DynamicDrawUsage));
            const spark=new THREE.Points(sparkGeo,new THREE.PointsMaterial({
                map:h4DustTex,size:10,color:0xffffff,
                vertexColors:true,transparent:true,opacity:.90,
                blending:THREE.AdditiveBlending,depthWrite:false,
                sizeAttenuation:true,fog:true
            }));
            spark.name='MAP4_GFX04D_HIT_SPARK_POOL';
            spark.userData.visualOnly=true;
            spark.frustumCulled=false;
            spark.visible=false;
            planetaryWorldGroup.add(spark);
            h4Gfx04DState.spark=spark;
            h4Gfx04DStats.sparkDrawCalls=1;
            h4UpdateGfx04D(0,0);
        }
        function h4EmitGfx04DSparks(point,isElite){
            if(state.activeMap!==MAP_MODES.MAP4||!state.running||
                !h4Gfx04DState.spark)return;
            const geom=h4Gfx04DState.spark.geometry;
            const a=geom.attributes.position,b=geom.attributes.color;
            const total=isElite?9:6;
            const offset=h4Gfx04DStats.sparkEvents++;
            for(let n=0;n<total;n++){
                const i=h4Gfx04DState.sparkCursor;
                h4Gfx04DState.sparkCursor=(i+1)%H4_GFX04D_SPARK_CAP;
                const theta=(n*.6180339887+offset*.417)*Math.PI*2;
                const vx=Math.cos(theta)*(75+n*13),vz=Math.sin(theta)*(85+n*10);
                const vy=(n%3-1)*64+(isElite?35:10);
                const index=i*3;
                h4Gfx04DState.sparkVel[index]=vx;
                h4Gfx04DState.sparkVel[index+1]=vy;
                h4Gfx04DState.sparkVel[index+2]=vz;
                h4Gfx04DState.sparkLife[i]=.22+(n%4)*.055;
                a.setXYZ(i,point.x,point.y,point.z);
                b.setXYZ(i,isElite?1:.36,isElite?.70:.83,isElite?.24:1);
                h4Gfx04DStats.sparksEmitted++;
            }
            a.needsUpdate=true;b.needsUpdate=true;
            h4Gfx04DState.spark.visible=true;
        }
        function h4ResetGfx04D(){
            const mesh=h4Gfx04DState.spark;
            h4Gfx04DState.sparkCursor=0;
            h4Gfx04DState.sparkLife.fill(0);
            h4Gfx04DState.sparkVel.fill(0);
            if(mesh){
                const attr=mesh.geometry.attributes.position;
                for(let i=0;i<H4_GFX04D_SPARK_CAP;i++)
                    attr.setXYZ(i,10000000,10000000,10000000);
                attr.needsUpdate=true;mesh.visible=false;
            }
            h4Gfx04DStats.sparksActive=0;
            for(let i=0;i<h4Gfx04EState.lights.length;i++){
                h4Gfx04EState.lights[i].light.intensity=0;
                h4Gfx04EState.glows[i].visible=false;
            }
            h4Gfx04EStats.activeLights=0;
            h4Gfx04DStats.resets++;
        }
        function h4UpdateGfx04D(dt,time){
            if(state.activeMap!==MAP_MODES.MAP4)return;
            const smoke=h4Gfx04DState.smoke;
            if(smoke){
                const attr=smoke.geometry.attributes.position;
                const aSize=smoke.geometry.attributes.aSize;
                const aFade=smoke.geometry.attributes.aFade;
                const aTint=smoke.geometry.attributes.aTint;
                smoke.material.uniforms.uViewportHeight.value=
                    renderer.domElement.height||900;
                for(let p=0;p<h4Gfx04DState.anchors.length;p++){
                    const src=h4Gfx04DState.anchors[p];
                    for(let n=0;n<18;n++){
                        const i=p*18+n;
                        const t=((time*.115+n/18+p*.271)%1+1)%1;
                        const rise=95+t*730;
                        const swirl=Math.sin(t*8.8+p*2.19+n*.77)*(
                            20+t*125);
                        const drift=Math.cos(t*5.3+n*.31+p*.71)*(
                            15+t*85);
                        attr.setXYZ(i,
                            src.world.x+src.up.x*rise+src.right.x*swirl+
                                src.tangent.x*drift,
                            src.world.y+src.up.y*rise+src.right.y*swirl+
                                src.tangent.y*drift,
                            src.world.z+src.up.z*rise+src.right.z*swirl+
                                src.tangent.z*drift);
                        // A thicker, amber-lit source becomes a cooler,
                        // irregular, translucent crest. Layer widths differ.
                        const density=.75+.20*Math.sin(n*2.31+p*.83);
                        aSize.setX(i,(150+320*t)*density);
                        aFade.setX(i,Math.max(.08,
                            (.53*(1-t)+.12*t)*(p===0?.87:1)));
                        const soot=THREE.MathUtils.clamp(t*1.18,0,1);
                        aTint.setXYZ(i,
                            (p<2?.82:.90)*(1-soot)+.70*soot,
                            (p<2?.53:.55)*(1-soot)+.75*soot,
                            (p<2?.37:.45)*(1-soot)+.80*soot);
                    }
                }
                attr.needsUpdate=true;
                aSize.needsUpdate=true;
                aFade.needsUpdate=true;
                aTint.needsUpdate=true;
                h4Gfx04DStats.smokeUpdates++;
                h4Gfx04EStats.smokeShadeUpdates++;
            }
            const spark=h4Gfx04DState.spark;
            if(spark){
                const attr=spark.geometry.attributes.position;
                let count=0,changed=false;
                for(let i=0;i<H4_GFX04D_SPARK_CAP;i++){
                    if(h4Gfx04DState.sparkLife[i]<=0)continue;
                    changed=true;
                    h4Gfx04DState.sparkLife[i]-=dt;
                    if(h4Gfx04DState.sparkLife[i]<=0){
                        attr.setXYZ(i,10000000,10000000,10000000);
                    }else{
                        const k=i*3;
                        attr.setXYZ(i,
                            attr.getX(i)+h4Gfx04DState.sparkVel[k]*dt,
                            attr.getY(i)+h4Gfx04DState.sparkVel[k+1]*dt,
                            attr.getZ(i)+h4Gfx04DState.sparkVel[k+2]*dt);
                        count++;
                    }
                }
                if(changed)attr.needsUpdate=true;
                spark.visible=count>0;
                h4Gfx04DStats.sparksActive=count;
            }
            const active=state.map4Phase===2;
            for(let i=0;i<h4Gfx04EState.lights.length;i++){
                const source=h4Gfx04EState.lights[i];
                const pulse=.90+.10*Math.sin(time*6.5+i*2.71)+
                    .055*Math.sin(time*13.7+i*.93);
                source.light.intensity=active?Math.max(.2,
                    source.strength*pulse):0;
                const glow=h4Gfx04EState.glows[i];
                glow.visible=active;
                glow.material.opacity=active ?
                    .20+.055*Math.sin(time*7+i) : 0;
                if(active)glow.scale.setScalar(135+17*Math.sin(time*4+i));
            }
            h4Gfx04EStats.activeLights=active?
                h4Gfx04EState.lights.length:0;
            h4Gfx04EStats.lightUpdates++;
            h4Gfx04DStats.updates++;
        }

        function h4RefreshArenaHunters(){
            if(state.activeMap!==MAP_MODES.MAP4 || !state.map4ArenaStarted)return;
            // Reassign the EXISTING 8 targets; no leaks and no phantom kills.
            for(let i=0;i<hunterTargets.length;i++)spawnHunterTarget(hunterTargets[i],i);
        }
