        // Three r128 tests the geometry's bounds against the camera.
        // Give each static batch its own bounds while sharing its vertex buffers.
        function map2StaticBatchGeometry(source,matrices){
            if(!source.boundingBox)source.computeBoundingBox();
            const geometry=new THREE.BufferGeometry();
            geometry.setIndex(source.index);
            for(const [name,attribute] of Object.entries(source.attributes))
                geometry.setAttribute(name,attribute);
            geometry.groups=source.groups;
            geometry.drawRange=source.drawRange;
            const bounds=new THREE.Box3(), transformed=new THREE.Box3();
            for(const matrix of matrices)
                bounds.union(transformed.copy(source.boundingBox).applyMatrix4(matrix));
            geometry.boundingBox=bounds;
            geometry.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
            return geometry;
        }

