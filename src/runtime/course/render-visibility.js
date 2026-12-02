        // AI-34: Görsel mesafe sınırı motoru, yarış fiziğini ve çarpışmayı değiştirmez.
        // Kameranın 4500 birimlik far plane'inden daha geniş bir alan bırakılır;
        // bu yüzden engel kamera görünümüne girmeden önce hazırlanmış olur.
        const COURSE_RENDER_BEHIND = 1650;
        const COURSE_RENDER_AHEAD = 5700;
        const COURSE_HAZARD_AI_MARGIN = 2600;
        const courseVisibility = { asteroids: 0, obstacles: 0, items: 0, sectors: 0 };
        function isCourseWithinRenderRange(progress, currentProgress) {
            return progress >= currentProgress - COURSE_RENDER_BEHIND &&
                progress <= currentProgress + COURSE_RENDER_AHEAD;
        }
        function updateCourseVisibility(playerProgress) {
            map2UpdateVisibility(playerProgress);
            if (state.activeMap===MAP_MODES.MAP4||map2Active()) {
                for(const a of asteroids){a.mesh.visible=false;if(a.movementTail)a.movementTail.visible=false;}
                for(const o of staticObstacles)o.mesh.visible=false;
                for(const m of wreckageModules)m.group.visible=false;
                for(const b of itemBoxes)b.mesh.visible=false;
                for(const s of (raceRoadGroup.userData.sectors||[]))s.visible=false;
                courseVisibility.asteroids=courseVisibility.obstacles=courseVisibility.items=courseVisibility.sectors=0;
                return;
            }
            let visibleAsteroids = 0, visibleObstacles = 0, visibleItems = 0, visibleSectors = 0;
            for (const a of asteroids) {
                a.mesh.visible = !!a.active && isCourseWithinRenderRange(a.routeProgress, playerProgress);
                if (a.mesh.visible) visibleAsteroids++;
                else if (a.movementTail) a.movementTail.visible = false;
            }
            for (const o of staticObstacles) {
                o.mesh.visible = !!o.active && isCourseWithinRenderRange(o.routeProgress, playerProgress);
                if (o.mesh.visible) visibleObstacles++;
            }
            // Enkaz kapısı dört sahte çarpışma kaydı değil, tek gerçek Three.Group içindedir.
            // Fizik kısmına dokunmadan gerçek 3D enkaz gövdesini de gizle.
            for (const module of wreckageModules) {
                module.group.visible = isCourseWithinRenderRange(module.distance, playerProgress);
            }
            for (const box of itemBoxes) {
                box.mesh.visible = isCourseWithinRenderRange(box.routeProgress, playerProgress);
                if (box.mesh.visible) visibleItems++;
            }
            for (const sector of (raceRoadGroup.userData.sectors || [])) {
                sector.visible = sector.userData.end >= playerProgress - COURSE_RENDER_BEHIND &&
                    sector.userData.start <= playerProgress + COURSE_RENDER_AHEAD;
                if (sector.visible) visibleSectors++;
            }
            courseVisibility.asteroids = visibleAsteroids;
            courseVisibility.obstacles = visibleObstacles;
            courseVisibility.items = visibleItems;
            courseVisibility.sectors = visibleSectors;
        }
        // Botların aynı karede görebileceği bütün engeller korunur. Min/max yarışçı
        // aralığı açıkça hesaplandığı için geride kalan yarışçıların tehlikeleri atlanmaz.
        const allRaceHazards = asteroids.concat(staticObstacles);
        function getRelevantRaceHazards() {
            if(state.activeMap===MAP_MODES.MAP4||map2Active()) return [];
            let minProgress = Infinity, maxProgress = -Infinity;
            if (!state.finished && !state.playerDNF) {
                minProgress = maxProgress = state.routeProgress;
            }
            for (const r of racers) {
                if (r.finished || r.dnf) continue;
                minProgress = Math.min(minProgress, r.routeProgress);
                maxProgress = Math.max(maxProgress, r.routeProgress);
            }
            if (!Number.isFinite(minProgress)) return [];
            const lower = minProgress - 260;
            const upper = maxProgress + COURSE_HAZARD_AI_MARGIN;
            return allRaceHazards.filter(h => h.active && h.type !== 'WRECK_BOX' && h.routeProgress >= lower && h.routeProgress <= upper);
        }
        function updateVisibleCorridor() {
            // Işık darbeleri sabit geometri üzerinde; rota matematiği değişmez.
            const m = corridorGuideGroup.userData;
            const pulse = 0.5 + 0.5 * Math.sin(state.raceTime * 3.2);
            const speed = THREE.MathUtils.clamp((state.currentSpeed - RACE_SPEEDS.BRAKE) / (RACE_SPEEDS.BOOST - RACE_SPEEDS.BRAKE), 0, 1);
            m.railMaterial.opacity = 0.45 + 0.18 * pulse + 0.07 * speed;
            m.railMaterial.uniforms.uOpacity.value=m.railMaterial.opacity;
            m.railMaterial.uniforms.uProgress.value=state.routeProgress;
            // NEXT11C20O: avoid blue micro-ring washout while
            // preserving emphasized primary gate and crash-boundary cues.
            // C21N: keep the original pulse and all critical guides,
            // but cap only minor-ring animation at 0.32 instead of 0.36.
            m.ringMaterial.opacity = MAP1_C21N_MINOR_RING_GRADE.pulseBase +
                MAP1_C21N_MINOR_RING_GRADE.pulseAmplitude * pulse;
            m.ringMaterial.uniforms.uOpacity.value=m.ringMaterial.opacity;
            m.ringMaterial.uniforms.uProgress.value=state.routeProgress;
            m.majorRingMaterial.opacity = 0.70 + 0.22 * pulse;
            m.boundaryHintMat.opacity = 0.12 + 0.11 * pulse;
            m.boundaryDangerMat.opacity = 0.17 + 0.14 * pulse + 0.15 * (state.boundaryLevel >= 2 ? 1 : 0);
            for(const mat of [m.majorRingMaterial,m.boundaryHintMat,m.boundaryDangerMat]){
                mat.uniforms.uOpacity.value=mat.opacity;
                mat.uniforms.uProgress.value=state.routeProgress;
            }
        }

