        function tickFlightEnvironment(dt) {
            // Yıldızların ve Nebulaların Sonsuz Döngüsü
            const posAttr = starGeo.attributes.position;
            for (let i = 0; i < starCount; i++) {
                let sx = posAttr.getX(i);
                let sy = posAttr.getY(i);
                let sz = posAttr.getZ(i);
                if (sx - state.pos.x > 1800) sx -= 3600;
                if (sx - state.pos.x < -1800) sx += 3600;
                if (sy - state.pos.y > 1800) sy -= 3600;
                if (sy - state.pos.y < -1800) sy += 3600;
                if (sz - state.pos.z > 600) sz -= 3600;
                if (sz - state.pos.z < -3000) sz += 3600;
                posAttr.setXYZ(i, sx, sy, sz);
            }
            posAttr.needsUpdate = true;

            nebulaGroup.children.forEach(neb => {
                if (neb.position.z > state.pos.z + 500) {
                    neb.position.z -= 3400;
                }
            });

            // Asteroitleri yapay zekâ hesaplarından ÖNCE hareket ettir; çarpışmayı
            // bütün araçlar bu karede ilerledikten SONRA süpürmeli olarak çöz.
            updateCourseVisibility(state.routeProgress);
            if(!map2Active())asteroids.forEach(a => {
                if (!a.active) return;
                a.prevCourse = {routeProgress:a.routeProgress,laneX:a.laneX,laneY:a.laneY};
                if (a.mesh.visible) {
                    a.mesh.rotation.x += a.rotSpeed * dt;
                    a.mesh.rotation.y += a.rotSpeed * dt;
                }
                updateAsteroidMotion(a, dt);
                // Yaklaşan asteroid görünür alana girdiyse bir sonraki kareyi
                // beklemeden mesh konumunu bu karede de güncelle.
                if (state.activeMap!==MAP_MODES.MAP4 && !a.mesh.visible && isCourseWithinRenderRange(a.routeProgress, state.routeProgress)) {
                    a.mesh.visible = true;
                    updateAsteroidMotion(a, 0);
                }
            });

        }

