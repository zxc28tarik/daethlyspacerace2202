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
