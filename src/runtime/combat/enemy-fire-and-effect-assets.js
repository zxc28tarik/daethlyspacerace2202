        function fireEnemyAttack(originPos, isMissile = false) {
            const toPlayer = state.pos.clone().sub(originPos).normalize();

            if (isMissile) {
                // Burgulu Güdümlü Füze (Yavaşlatılmış)
                const mGroup = new THREE.Group();
                const mBody = new THREE.Mesh(
                    new THREE.ConeGeometry(1.1, 5.5, 6),
                    new THREE.MeshBasicMaterial({ color: 0xffffff })
                );
                mBody.rotation.x = Math.PI / 2;
                const mGlow = new THREE.Mesh(
                    new THREE.SphereGeometry(1.6, 8, 8),
                    new THREE.MeshBasicMaterial({ color: 0xffaa00 })
                );
                mGlow.position.z = -2.2;
                mGroup.add(mBody, mGlow);
                mGroup.position.copy(originPos);
                mGroup.lookAt(state.pos);
                scene.add(mGroup);

                enemyProjectiles.push({
                    mesh: mGroup,
                    isMissile: true,
                    hp: 1,
                    radius: 7.5,
                    basePos: originPos.clone(),
                    dir: toPlayer,
                    speed: 195,
                    spiralPhase: Math.random() * Math.PI * 2,
                    life: 6.5
                });
            } else {
                // Kırmızı-Turuncu Plazma Lazeri
                const pGeo = new THREE.CylinderGeometry(0.45, 0.45, 18, 6);
                pGeo.rotateX(Math.PI / 2);
                const pMesh = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: 0xff2a2a }));
                pMesh.position.copy(originPos);
                pMesh.lookAt(state.pos);
                scene.add(pMesh);

                enemyProjectiles.push({
                    mesh: pMesh,
                    isMissile: false,
                    hp: 1,
                    radius: 5.0,
                    dir: toPlayer,
                    speed: 320,
                    life: 4.0
                });
            }
        }

        // AI-31: Geçici patlama parçalarının geometri ve materyallerini serbest bırak.
        // Paylaşılan lazer/enkaz geometrileri bu fonksiyonla temizlenmez.

        // VQ03: layered battlefield explosion FX, Map4 only.
        // Smoke texture shared by sprites. Each sprite material is disposable,
        // while geometry and graphics stays self-contained in index.html.
        const h4ExplosionStats={smokeSprites:0,shockRings:0,emissions:0};
        const h4SmokeAtlas=(()=>{
            const canvas=document.createElement('canvas');
            canvas.width=canvas.height=128;
            const c=canvas.getContext('2d');
            const img=c.createImageData(128,128);
            for(let y=0;y<128;y++)for(let x=0;x<128;x++){
                const dx=(x-64)/64,dy=(y-64)/64;
                const r=Math.hypot(dx,dy);
                const eddies=Math.sin(x*.18+Math.sin(y*.12)*2)*.08+
                    Math.sin(y*.11-x*.07)*.09;
                const density=THREE.MathUtils.clamp(1-r*1.12+eddies,0,1);
                const i=(y*128+x)*4,noise=Math.sin(x*1.32+y*1.77)*10;
                img.data[i]=Math.round(100+noise);
                img.data[i+1]=Math.round(109+noise);
                img.data[i+2]=Math.round(127+noise);
                img.data[i+3]=Math.round(density*density*165);
            }
            c.putImageData(img,0,0);
            const t=new THREE.CanvasTexture(canvas);
            t.encoding=THREE.sRGBEncoding;
            return t;
        })();

        // GFX08: bounded event-driven VFX accents for Map4. The existing
        // VQ03 explosion layers and GFX05C engine plumes remain intact.
        // One InstancedMesh per type, shared geometry/material, no collider,
        // no per-event Mesh allocation and no Map1 emission.
        const H4_GFX08_TYPES=Object.freeze({
            MUZZLE:0,IMPACT:1,SHOCK:2,SMOKE:3,ENGINE:4
        });
        const H4_GFX08_LIMITS=Object.freeze([28,36,18,48,30]);
        const H4_GFX08_LIFE=Object.freeze([.19,.30,.54,.88,.35]);
        const h4Gfx08Stats={
            emitted:[0,0,0,0,0],evicted:0,dropped:0,updates:0,
            resets:0,active:[0,0,0,0,0],peak:0,drawPools:5,
            addedColliders:0
        };
        const h4Gfx08Root=new THREE.Group();
        h4Gfx08Root.name='MAP4_GFX08_TRANSIENT_POOLED_FX';
        h4Gfx08Root.userData.visualOnly=true;
        planetaryWorldGroup.add(h4Gfx08Root);
        // A shared feathered ring atlas replaces harsh white torus outlines.
        // One CanvasTexture is shared by hit, shockwave and engine glyphs.
        const h4Gfx08SoftRingAtlas=(()=>{
            const n=128,canvas=document.createElement('canvas');
            canvas.width=canvas.height=n;
            const c=canvas.getContext('2d'),data=c.createImageData(n,n);
            for(let y=0;y<n;y++)for(let x=0;x<n;x++){
                const dx=(x+0.5-n/2)/(n/2),dy=(y+0.5-n/2)/(n/2);
                const rad=Math.hypot(dx,dy);
                const ripple=Math.exp(-Math.pow((rad-.57)/.125,2));
                const halo=Math.exp(-Math.pow((rad-.60)/.28,2))*.19;
                const angle=Math.atan2(dy,dx);
                const breakup=.87+.13*Math.cos(angle*9+rad*4);
                const alpha=THREE.MathUtils.clamp(
                    (ripple+halo)*breakup,0,1)*155;
                const o=(y*n+x)*4;
                data.data[o]=255;data.data[o+1]=255;
                data.data[o+2]=255;data.data[o+3]=Math.round(alpha);
            }
            c.putImageData(data,0,0);
            const tex=new THREE.CanvasTexture(canvas);
            tex.name='MAP4_GFX08_SHARED_SOFT_IMPACT_RING_ATLAS';
            tex.encoding=THREE.sRGBEncoding;
            tex.generateMipmaps=true;
            return tex;
        })();
        const h4Gfx08Emitters=Object.freeze([
            new THREE.ConeGeometry(1,5,10,1),
            new THREE.PlaneGeometry(1,1),
            new THREE.PlaneGeometry(1,1),
            new THREE.PlaneGeometry(1,1),
            new THREE.PlaneGeometry(1,1)
        ]);
        h4Gfx08Emitters[0].rotateX(-Math.PI/2);
        const h4Gfx08Materials=Object.freeze([
            new THREE.MeshBasicMaterial({color:0xffffff,
                transparent:true,opacity:.35,depthWrite:false,
                blending:THREE.AdditiveBlending,side:THREE.DoubleSide}),
            new THREE.MeshBasicMaterial({map:h4Gfx08SoftRingAtlas,color:0xffffff,
                transparent:true,opacity:.55,depthWrite:false,
                blending:THREE.NormalBlending,side:THREE.DoubleSide}),
            new THREE.MeshBasicMaterial({map:h4Gfx08SoftRingAtlas,color:0xffffff,
                transparent:true,opacity:.42,depthWrite:false,
                blending:THREE.NormalBlending,side:THREE.DoubleSide}),
            new THREE.MeshBasicMaterial({map:h4SmokeAtlas,color:0xffffff,
                transparent:true,opacity:.36,depthWrite:false,
                side:THREE.DoubleSide}),
            new THREE.MeshBasicMaterial({map:h4Gfx08SoftRingAtlas,color:0xffffff,
                transparent:true,opacity:.31,depthWrite:false,
                blending:THREE.AdditiveBlending,side:THREE.DoubleSide})
        ]);
        const h4Gfx08Meshes=H4_GFX08_LIMITS.map((limit,i)=>{
            const mesh=new THREE.InstancedMesh(
                h4Gfx08Emitters[i],h4Gfx08Materials[i],limit);
            mesh.name='MAP4_GFX08_POOLED_'+Object.keys(H4_GFX08_TYPES)[i];
            mesh.count=0;mesh.frustumCulled=false;
            mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            mesh.userData.visualOnly=true;
            mesh.userData.h4Gfx08=true;
            mesh.userData.h4Gfx08Kind=i;
            h4Gfx08Root.add(mesh);
            return mesh;
        });
        const h4Gfx08Events=H4_GFX08_LIMITS.map(()=>[]);
        const h4Gfx08Dummy=new THREE.Object3D();
        const h4Gfx08ColorScratch=new THREE.Color();
        const h4Gfx08VecForward=new THREE.Vector3(0,0,-1);
        const h4Gfx08Blue=new THREE.Color(0x8cefff);
