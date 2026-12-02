        window.addEventListener('mousemove', e => {
            state.mouseX = e.clientX;
            state.mouseY = e.clientY;
        });

        window.addEventListener('mousedown', e => {
            if (!state.running || state.paused) return;
            if (e.button === 0) state.isFiring = true;
            if (e.button === 2) triggerEMPShield();
        });
        window.addEventListener('mouseup', e => {
            if (e.button === 0) state.isFiring = false;
        });
        window.addEventListener('contextmenu', e => e.preventDefault());

        window.addEventListener('keydown', e => {
            if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
            if (['KeyP', 'KeyH'].includes(e.code) && !e.repeat) {
                e.preventDefault();
                toggleFlightPaused();
                return;
            }
            if (e.code === 'Escape' && state.paused) {
                setFlightPaused(false);
                return;
            }
            if (!state.running || state.paused) return;
            keys[e.code] = true;
            if (e.repeat) return;
            if (state.activeMap===MAP_MODES.MAP4){
                const powerKeys={
                    Digit1:'BALANCED',Digit2:'ENGINES',
                    Digit3:'WEAPONS',Digit4:'SHIELDS',
                    Numpad1:'BALANCED',Numpad2:'ENGINES',
                    Numpad3:'WEAPONS',Numpad4:'SHIELDS'
                };
                if(powerKeys[e.code]) h4PowerChange(powerKeys[e.code]);
                if(e.code==='KeyX')h4PowerTryDrift();
            }
            if (e.code === 'Space') triggerEMPShield();
            if (e.code === 'KeyQ') triggerBarrelRoll(-1);
            if (e.code === 'KeyE') triggerBarrelRoll(1);
            if (e.code === 'KeyC') toggleCameraMode();
            if (e.code === 'F7' && state.activeMap===MAP_MODES.MAP4){
                e.preventDefault();
                const next=(H4_GFX10_ORDER.indexOf(h4Gfx10ProfileName)+1)%H4_GFX10_ORDER.length;
                h4Gfx10SetProfile(H4_GFX10_ORDER[next]);
            }
            if (e.code === 'F8' && h4Gfx09PhotoDebug && state.activeMap===MAP_MODES.MAP4){
                e.preventDefault();
                h4Gfx09CameraInfo.photoMode=!h4Gfx09CameraInfo.photoMode;
                document.body.classList.toggle('gfx09-photo-mode',h4Gfx09CameraInfo.photoMode);
            }
        });
        window.addEventListener('keyup', e => {
            keys[e.code] = false;
        });

