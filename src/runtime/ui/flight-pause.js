        function setFlightPaused(paused) {
            if (!state.running || state.finished || state.playerDNF) return;
            state.paused = !!paused;
            document.getElementById('flight-help-screen').classList.toggle('hidden', !state.paused);
            if(state.paused){
                uiFirstFlightHide();
                // UIUX10: pause is one clear decision; advanced settings on demand.
                document.getElementById('ui-settings-panel').open=false;
            }
            state.isFiring = false;
            Object.keys(keys).forEach(k => { keys[k] = false; });
            if (state.paused) sound.updateEngine(0, false);
            else sound.updateEngine(state.currentSpeed, true);
        }
        function toggleFlightPaused() { setFlightPaused(!state.paused); }
        function makeRaceSectorSplits(checkpointTimes, finishTime) {
            const marks = checkpointTimes.slice();
            if (Number.isFinite(finishTime)) marks.push(finishTime);
            return marks.map((t,i) => `S${i+1}: ${formatRaceTime(Math.max(0,t-(i?marks[i-1]:0)))}`);
        }


