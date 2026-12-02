        // NEXT11C21I: original hazard geometry remains immutable. Two shared
        // lightweight 64px procedural paint maps add believable wear without
        // adding one triangle, draw call, RNG consumption or physics surface.
        function makeCourseHazardPaintMap(seed,stripes){
            const size=64,rgba=new Uint8Array(size*size*4);
            const fract=x=>x-Math.floor(x);
            const hash=(x,y)=>fract(Math.sin(
                (x+seed*17.7)*127.1+(y+seed*.51)*311.7
            )*43758.5453);
            for(let y=0;y<size;y++){
                for(let x=0;x<size;x++){
                    const coarse=hash(x>>2,y>>2),fine=hash(x,y),
                        scratch=(x%17===2||x%17===3)&&fine>.37,
                        seam=(y%27===0||y%27===1)&&fine>.30;
                    const grime=Math.max(.56,Math.min(1,
                        .70+.20*coarse+.10*fine-
                        (scratch?.19:0)-(seam?.13:0)
                    ));
                    const p=(y*size+x)*4;
                    const warning=stripes && ((x+y*2+seed*3)%43)<3;
                    const tone=grime*(warning?.92:1);
                    rgba[p]=Math.round(255*tone);
                    rgba[p+1]=Math.round(255*tone*(warning?.95:1));
                    rgba[p+2]=Math.round(255*tone*(warning?.87:1));
                    rgba[p+3]=255;
                }
            }
            const texture=new THREE.DataTexture(
                rgba,size,size,THREE.RGBAFormat,THREE.UnsignedByteType
            );
            texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
            texture.magFilter=THREE.LinearFilter;
            texture.minFilter=THREE.LinearMipmapLinearFilter;
            texture.generateMipmaps=true;
            texture.anisotropy=4;
            texture.needsUpdate=true;
            texture.name=stripes?'MAP1_C21I_HAZARD_PAINT':
                'MAP1_C21I_WEATHERED_PLATE';
            texture.userData={visualOnly:true,noCollider:true,
                c21i:true,shared:true,deterministic:true};
            return texture;
        }
        const courseHazardPaint=makeCourseHazardPaintMap(17,true);
        const courseWreckPaint=makeCourseHazardPaintMap(41,false);
        // NEXT11C21Q: immutable original-barrier palette shared by the
        // renderer and independent real-browser regression checks.
