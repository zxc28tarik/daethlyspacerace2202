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

