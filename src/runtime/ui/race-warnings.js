        // AI-35: One compact warning at a time, based on actual route geometry.
        // An approximate forward projection avoids inventing a safe direction.
        function computeRaceHudWarning(progress, laneX, laneY, speed, gate, hazards) {
            if (gate && gate.distance + 185 >= progress && gate.distance - progress <= 2400) {
                const label = gate.mode === 'TOP_ONLY' ? 'ÜSTTEN GEÇ' :
                    gate.mode === 'BOTTOM_ONLY' ? 'ALTTAN GEÇ' : 'ORTADAN GEÇ';
                const remaining = Math.max(0, Math.round(gate.distance - progress));
                return {tone: remaining < 800 ? 'urgent' : 'caution',
                    title: `ENKAZ GEÇİDİ · ${label}`,
                    detail: `${remaining}m · açıklığa erken hizalan`};
            }
            let closest = null;
            const lookAhead = Math.min(2150, Math.max(950, speed * 1.5));
            for (const o of hazards) {
                if (!o.active || o.type === 'WRECK_BOX') continue;
                const delta = o.routeProgress - progress;
                if (delta <= 0 || delta > lookAhead + (o.radius || 0)) continue;
                const lateral = Math.hypot(laneX-o.laneX, laneY-o.laneY);
                if (lateral > (o.radius || 0) + 32) continue;
                if (!closest || delta < closest.delta) closest = {o, delta};
            }
            if (closest) {
                const remaining = Math.round(closest.delta);
                return {tone: remaining < 650 ? 'urgent' : 'caution',
                    title: closest.o.type === 'BARRIER' || closest.o.type === 'WRECK' ?
                        'SABİT ENGEL ÖNDE' : 'ASTEROİT ÖNDE',
                    detail: `${remaining}m · konumunu değiştir veya uygunsa lazer kullan`};
            }
            return null;
        }
        // MAP2-06: use the existing single-line warning, not another on-screen widget.
        // Choose the opening with the smallest safety-corridor correction; the cues
        // never control the ship and do not alter physical obstacles.
        function map2PlayerApertureCue(gate,progress,laneX,laneY,shipRadius=12.5) {
            if(!gate||!gate.openings||!gate.openings.length)return null;
            let best=null;
            gate.openings.forEach((p,openingIndex)=>{
                const marginX=Math.max(0,p.hx-shipRadius-14);
                const marginY=Math.max(0,p.hy-shipRadius-14);
                const dx=p.x-laneX,dy=p.y-laneY;
                const excessX=Math.max(0,Math.abs(dx)-marginX);
                const excessY=Math.max(0,Math.abs(dy)-marginY);
                const score=Math.hypot(excessX,excessY)*2+Math.hypot(dx,dy)*.12;
                if(!best||score<best.score)best={openingIndex,dx,dy,excessX,excessY,score};
            });
            const entry=Math.max(0,Math.round(gate.distance-gate.depth/2-progress));
            const aligned=best.excessX===0&&best.excessY===0;
            const fork=gate===map2TransferFork?.gate?map2TransferFork:map2WorksForks.get(gate);
            const passage=fork?.passages?.[best.openingIndex];
            let side=gate.openings.length>1?
                (gate.openings[0].x===gate.openings[1].x
                    ? (best.openingIndex===0?'ALT YÜKLEME KATI':'ÜST YÜKLEME KATI')
                    : (best.openingIndex===0?'SOL AÇIKLIK':'SAĞ AÇIKLIK')):'SANAYİ GEÇİDİ';
            if(passage?.id==='LOW_PIPE')side='ALT BORU HATTI';
            else if(passage?.id==='OUTER_SERVICE')side='DIŞ SERVİS HATTI';
            const multi=gate.openings.length>1;
            const moves=[];
            if(best.excessX>0)moves.push(best.dx<0?'SOLA':'SAĞA');
            if(best.excessY>0)moves.push(best.dy<0?'ALÇAL':'YÜKSEL');
            return {openingIndex:best.openingIndex,aligned,entry,dx:best.dx,dy:best.dy,
                tone:entry<650&&!aligned?'urgent':'caution',
                title:multi?'ALTERNATİF ROTA · '+side:(aligned?'GEÇİT HİZASI TAMAM':side),
                detail:entry+'m · '+(aligned?(multi?'SEÇİLEN HATTI KORU':'HATTI KORU'):moves.join(' / '))};
        }
        function updateRaceHudWarning() {
            if (state.finished || state.playerDNF) return null;
            const nextTick = Math.floor(state.raceTime * 8); // 125 ms, no costly DOM update every frame.
            if (nextTick !== state.hudWarningTick) {
                state.hudWarningTick = nextTick;
                const gate=upcomingWreckGate(state.routeProgress,2400*raceFlightScale());
                if(map2Active()){
                    state.hudWarning=map2PlayerApertureCue(gate,state.routeProgress,state.laneX,state.laneY);
                }else state.hudWarning = computeRaceHudWarning(state.routeProgress, state.laneX,
                    state.laneY, state.currentSpeed, gate, asteroids.concat(staticObstacles));
            }
            return state.hudWarning;
        }
