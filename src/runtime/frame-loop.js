        function renderRaceFrame(){
            if(!map2Active()||!scene.autoUpdate){
                renderer.render(scene,camera);
                return;
            }
            // Three r128 traverses invisible branches during matrix updates.
            // Limit race rendering to live roots and the already visible Map 2 chunks.
            scene.updateWorldMatrix(false,false);
            for(const object of scene.children){
                if(!object.visible)continue;
                if(object===map2CourseGroup){
                    object.updateWorldMatrix(false,false);
                    for(const chunk of object.children){
                        if(chunk.visible)chunk.updateMatrixWorld(true);
                    }
                }else object.updateMatrixWorld(true);
            }
            scene.autoUpdate=false;
            try{
                renderer.render(scene,camera);
            }finally{
                scene.autoUpdate=true;
            }
        }

        let lastTime = performance.now();
        function animate(now) {
            requestAnimationFrame(animate);
            const rawFrameMs=now-lastTime;
            const dt = Math.min(0.05, rawFrameMs / 1000);
            lastTime = now;

            if (state.running && !state.paused) {
                updateGame(dt);
            } else if (!state.running) {
                // Başlangıç ekranında arka plandaki Nebula ve yıldızların sinematik dönüşü
                camera.rotation.y = Math.sin(now * 0.00025) * 0.35;
                camera.rotation.x = Math.cos(now * 0.0002) * 0.15;
            }

            if(state.activeMap===MAP_MODES.MAP4){
                h4UpdateSkyVisuals();
                h4UpdateCinematicAtmosphere(now*.001);
                h4UpdateGfx01LOD();
                if(state.running&&!state.paused)
                    h4Gfx05AnimateCraft(dt,now*.001);
                if(state.running&&!state.paused)
                    h4UpdateGfx04D(dt,now*.001);
            }
            h4Gfx09PostFrame();
            renderRaceFrame();
            h4Gfx10RecordFrame(rawFrameMs);
        }

        window.onload = () => {
            animate(performance.now());
        };
