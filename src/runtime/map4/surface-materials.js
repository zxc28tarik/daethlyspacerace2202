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
