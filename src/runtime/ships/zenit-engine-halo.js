        function addZenitEngineHalos(root) {
            // Soft, fully original procedural plasma halo; the existing
            // seven merged physical material batches stay untouched.
            // Two nested sprites add just two transparent draw calls
            // when Map1 SB-07 is visible, with no point light/particle.
            const glowCanvas=document.createElement('canvas');
            glowCanvas.width=glowCanvas.height=128;
            const g2d=glowCanvas.getContext('2d');
            const radial=g2d.createRadialGradient(
                64,64,2,64,64,63);
            radial.addColorStop(0,'rgba(220,249,255,.90)');
            radial.addColorStop(.20,'rgba(125,220,255,.66)');
            radial.addColorStop(.48,'rgba(48,145,255,.28)');
            radial.addColorStop(.76,'rgba(22,93,190,.065)');
            radial.addColorStop(1,'rgba(0,60,130,0)');
            g2d.fillStyle=radial;
            g2d.fillRect(0,0,128,128);
            const glowTexture=new THREE.CanvasTexture(glowCanvas);
            glowTexture.generateMipmaps=true;
            glowTexture.minFilter=THREE.LinearMipmapLinearFilter;
            glowTexture.magFilter=THREE.LinearFilter;
            glowTexture.anisotropy=4;
            const plasmaMesh=root.children.find(
                child=>child.name==='NEXT11C20_SB07_PLASMA');
            for(const side of [-1,1]){
                const halo=new THREE.Sprite(new THREE.SpriteMaterial({
                    map:glowTexture,color:0xa4e9ff,
                    transparent:true,opacity:.14,
                    blending:THREE.AdditiveBlending,
                    depthWrite:false,depthTest:true,
                    toneMapped:false
                }));
                halo.name='SB07_ENGINE_HALO_'+(side<0?'L':'R');
                halo.userData.visualOnly=true;
                halo.userData.noCollider=true;
                halo.position.set(side*1.80,-.25,6.65);
                halo.scale.set(1.68,1.68,1);
                plasmaMesh.add(halo);
            }
        }

