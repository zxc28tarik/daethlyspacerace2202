        // AI-20: Dairesel boost/enerji toplama halkaları, checkpoint ve tehlike
        // çemberleri kaldırıldı. Sektör ve tehlike verileri görsel halkalara bağlı değil.
        const checkpointDistances = [10000, 20000, 30000, 40000];
        const dangerBands = Array.from({length:5}, (_, sector) =>
            [[2050, 2850], [5600, 6550], [8100, 8850]]
                .map(([a,b])=>[a+sector*10000,b+sector*10000])).flat();

        // NEXT11C21J — restrained directional danger accents, only on the
        // EXISTING Map1 2D fx canvas. No collectible rings, new 3D meshes,
        // particle emissions, collision/radius/timing/reward changes.
        const map1ContactCue={
            kind:'',side:0,at:-100,duration:0,
            count:{NEAR:0,ASTEROID:0,BARRIER:0,SHIELD:0},
            lastNearAt:-100
        };
        function triggerMap1ContactCue(kind,hazardLaneX=state.laneX){
            if(state.activeMap!==MAP_MODES.MAP1||
                !state.running||state.finished||state.playerDNF)return false;
            if(!Object.prototype.hasOwnProperty.call(
                map1ContactCue.count,kind))return false;
            if(kind==='NEAR'&&state.raceTime-map1ContactCue.lastNearAt<.22)
                return false;
            if(kind==='NEAR')map1ContactCue.lastNearAt=state.raceTime;
            // The strongest recent collision wins over an incidental near miss.
            if(kind==='NEAR'&&map1ContactCue.kind!=='NEAR'&&
                state.raceTime-map1ContactCue.at<.17)return false;
            const relative=hazardLaneX-state.laneX;
            map1ContactCue.side=relative>9?1:relative< -9?-1:0;
            map1ContactCue.kind=kind;
            map1ContactCue.at=state.raceTime;
            map1ContactCue.duration=kind==='NEAR'?.36:
                kind==='SHIELD'?.30:.32;
            map1ContactCue.count[kind]++;
            return true;
        }
        function paintMap1ContactCue(){
            if(!fxCtx||!state.running||state.finished||
                state.activeMap!==MAP_MODES.MAP1)return;
            const cue=map1ContactCue;
            const age=state.raceTime-cue.at;
            if(age<0||age>=cue.duration)return;
            const progress=THREE.MathUtils.clamp(age/cue.duration,0,1);
            const fade=(1-progress)*(1-progress);
            const color=cue.kind==='NEAR'?[255,207,122]:
                cue.kind==='SHIELD'?[107,224,218]:
                cue.kind==='ASTEROID'?[255,153,95]:
                [255,180,103];
            const impact=cue.kind!=='NEAR';
            // Stay peripheral: no full-screen red flash or aiming occlusion.
            // Side selection follows the ACTUAL obstacle lane, not random FX.
            const sides=cue.side===0?[-1,1]:[cue.side];
            fxCtx.save();
            for(const side of sides){
                const edge=side<0?0:W;
                const span=Math.max(28,Math.min(106,W*.10));
                const inner=edge-side*span;
                const gradient=fxCtx.createLinearGradient(inner,0,edge,0);
                gradient.addColorStop(0,'rgba(0,0,0,0)');
                gradient.addColorStop(1,'rgba('+color.join(',')+','+
                    (fade*(impact?.16:.09)).toFixed(3)+')');
                fxCtx.fillStyle=gradient;
                fxCtx.fillRect(Math.min(inner,edge),H*.19,span,H*.62);
                fxCtx.strokeStyle='rgba('+color.join(',')+','+
                    (fade*(impact?.66:.39)).toFixed(3)+')';
                fxCtx.lineWidth=impact?2:1.3;
                const x=edge-side*Math.max(16,Math.min(43,W*.045));
                for(let i=-1;i<=1;i++){
                    const y=H*(.53+i*.085);
                    fxCtx.beginPath();
                    fxCtx.moveTo(x-side*11,y-12);
                    fxCtx.lineTo(x,y);
                    fxCtx.lineTo(x-side*11,y+12);
                    fxCtx.stroke();
                }
            }
            fxCtx.restore();
        }

        function updatePlayerNearMisses(previousProgress) {
            if (state.finished || state.playerDNF) return;
            for (const a of asteroids) {
                if (!a.active || a.nearMissClaimed) continue;
                if (previousProgress < a.routeProgress && state.routeProgress >= a.routeProgress) {
                    a.nearMissClaimed = true;
                    if (a.hitTimes.PLAYER !== undefined) continue;
                    const clearance = Math.hypot(state.laneX - a.laneX, state.laneY - a.laneY) - a.radius - 10;
                    if (clearance >= 7 && clearance <= 46) {
                        state.nearMisses++;
                        state.score += 300;
                        state.energy = Math.min(100, state.energy + 5);
                        spawnFloatingText(a.mesh.position, 'NEAR MISS +300 / +5 ENERGY', '#ffdc61');
                        triggerMap1ContactCue('NEAR',a.laneX);
                    }
                }
            }
        }

        function updatePlayerCheckpoints(previousProgress, previousTime, dt) {
            (map2Active()?checkpointDistances.map(d=>d*MAP2_DISTANCE/50000):checkpointDistances).forEach((distance, idx) => {
                if (state.checkpointTimes[idx] !== undefined) return;
                if (previousProgress < distance && state.routeProgress >= distance) {
                    const delta = state.routeProgress - previousProgress;
                    const fraction = delta > 0 ? THREE.MathUtils.clamp((distance - previousProgress) / delta, 0, 1) : 1;
                    state.checkpointTimes[idx] = previousTime + fraction * dt;
                    state.currentSector = idx + 2;
                    state.score += 150;
                    const frame = getRaceFrameAtDistance(distance);
                    spawnFloatingText(frame.center, `SECTOR ${idx + 1} CLEAR +150`, '#b1e7ff');
                }
            });
        }

