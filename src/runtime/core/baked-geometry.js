        // Append authored, transformed triangle vertices without changing source geometry.
        // Callers retain their original primitive lifetime, tint, UV scale and transforms.
        function appendBakedGeometryVertices(position,normal,uv,matrix,normalMatrix,tint,
            positions,normals,colors,uvs,uvScale,point,direction) {
            for(let i=0;i<position.count;i++){
                point.fromBufferAttribute(position,i).applyMatrix4(matrix);
                direction.fromBufferAttribute(normal,i).applyMatrix3(normalMatrix).normalize();
                positions.push(point.x,point.y,point.z);
                normals.push(direction.x,direction.y,direction.z);
                colors.push(tint.r,tint.g,tint.b);
                uvs.push(uv?uv.getX(i)*uvScale:0,uv?uv.getY(i)*uvScale:0);
            }
        }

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


        // Common attribute layout for authored non-indexed industrial geometry.
        // Bounds and primitive disposal stay with the caller.
        function createColoredBakedGeometry(positions,normals,colors,uvs,name){
            const geometry=new THREE.BufferGeometry();
            geometry.name=name;
            geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
            geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
            geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
            geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
            return geometry;
        }
