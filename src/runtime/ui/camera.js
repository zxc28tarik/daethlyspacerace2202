        // GFX09 visual camera safety. This never moves the physical ship, collider,
        // rival, weapon projectile or race state; it ONLY shortens the chase view.
        const h4Gfx09CameraInfo={occlusionChecks:0,occlusionAdjustments:0,occluded:false,
            lastFov:68,photoMode:false};
        const h4Gfx09PhotoDebug=new URLSearchParams(window.location.search).has('gfx09debug');
        // Scratch vectors reused only in the single synchronous camera path.
        const h4Gfx10bCameraDelta=new THREE.Vector3();
        const h4Gfx10bCameraSafe=new THREE.Vector3();
        const h4Gfx10bChaseOffset=new THREE.Vector3();
        const h4Gfx10bChaseTarget=new THREE.Vector3();
        function h4Gfx09SafeChase(candidate,frame){
            if(state.activeMap!==MAP_MODES.MAP4||state.map4Phase!==3){
                h4Gfx09CameraInfo.occluded=false;
                return candidate;
            }
            const delta=h4Gfx10bCameraDelta.copy(candidate).sub(state.pos);
            let fraction=1;
            // GFX10B: walk the two existing collider arrays WITHOUT concat.
            // Art-only decorations never add collision or alter camera physics.
            for(let attempt=0;attempt<5;attempt++){
                const p=state.routeProgress+delta.dot(frame.tangent)*fraction;
                const x=state.laneX+delta.dot(frame.right)*fraction;
                const y=state.laneY+delta.dot(frame.up)*fraction;
                let collision=false;
                for(let group=0;group<2&&!collision;group++){
                    const blockers=group===0?planetaryBuildingColliders:h4IndustrialColliders;
                    for(const c of blockers){
                        if(Math.abs(c.progress-state.routeProgress)>350)continue;
                        h4Gfx09CameraInfo.occlusionChecks++;
                        if(Math.abs(p-c.progress)<c.halfDepth+12 &&
                           Math.abs(x-c.side)<c.halfSide+12 &&
                           Math.abs(y-c.altitude)<c.halfUp+12){
                            collision=true;
                            break;
                        }
                    }
                }
                if(!collision)break;
                fraction*=.52;
            }
            h4Gfx09CameraInfo.occluded=fraction<1;
            if(fraction<1)h4Gfx09CameraInfo.occlusionAdjustments++;
            return fraction===1?candidate:
                h4Gfx10bCameraSafe.copy(state.pos).addScaledVector(delta,fraction);
        }
        function h4Gfx09PostFrame(){
            h4Gfx11bUpdateCameraMask();
            const active=state.activeMap===MAP_MODES.MAP4;
            const overlay=document.getElementById('h4-post-overlay');
            if(!active){overlay.style.opacity='0';return;}
            // No fullscreen composer / blur / DOF: preserve the hunter reticle.
            const ratio=THREE.MathUtils.clamp(
                (state.currentSpeed-RACE_SPEEDS.NORMAL)/
                (RACE_SPEEDS.BOOST-RACE_SPEEDS.NORMAL),0,1);
            overlay.style.opacity=String(state.running ? .11+.13*ratio : .08);
            h4Gfx09CameraInfo.lastFov=camera.fov;
        }

        function toggleCameraMode() {
            if (state.cameraMode === 'TURRET') {
                state.cameraMode = 'CHASE';
                turretGroup.visible = false;
                geoSwordMesh.visible = true;
                document.getElementById('cam-mode-text').textContent = state.activeMap===MAP_MODES.MAP4 ? 'B-04 3RD PERSON' : 'SB-07 3RD PERSON';
            } else {
                state.cameraMode = 'TURRET';
                turretGroup.visible = true;
                geoSwordMesh.visible = false;
                document.getElementById('cam-mode-text').textContent = 'TURRET POV';
            }
        }

