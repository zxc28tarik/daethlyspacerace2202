        function makeCourseLocalGroup(progress, laneX, laneY) {
            const frame = getRaceFrameAtDistance(progress);
            const group = new THREE.Group();
            group.position.copy(frame.center).addScaledVector(frame.right, laneX).addScaledVector(frame.up, laneY);
            group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(frame.right, frame.up, frame.tangent.clone().negate()));
            return group;
        }
