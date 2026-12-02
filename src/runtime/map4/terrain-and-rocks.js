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
