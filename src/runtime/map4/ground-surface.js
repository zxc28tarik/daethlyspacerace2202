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


