        /* UIUX14: view-only podium. Race timing, ranks, pilots and physics remain authoritative. */
        const UI_PODIUM_HOLD_MS=3400;
        let uiPodiumTimer=null;
        let uiPodiumSequence=0;
        function uiResetRacePodium(){
            uiPodiumSequence++;
            if(uiPodiumTimer!==null){clearTimeout(uiPodiumTimer);uiPodiumTimer=null;}
            const screen=document.getElementById('gameover-screen');
            delete screen.dataset.uiPodiumPhase;
            screen.classList.remove('ui-map-result-scene');
            delete screen.dataset.uiResultArtwork;
            const artwork=document.getElementById('ui-result-map-art');
            artwork.hidden=true;
            artwork.removeAttribute('src');
            const stage=document.getElementById('ui-race-podium');
            stage.hidden=true;
            document.getElementById('ui-podium-places').replaceChildren();
            document.getElementById('ui-podium-status').textContent='';
            document.getElementById('ui-results-reveal-wrap').removeAttribute('aria-hidden');
        }
        // UIUX15: reuse the exact approved illustration from the completed map's selection card.
        // No artwork duplication, remote dependency or new loading path is introduced.
        function uiSetRaceResultBackdrop(mapId){
            const imageByMap={
                map1:'#map-choice-1 .ui-map-retro-race-illustration',
                map4:'#map-choice-4 .ui-map-retro-city-illustration'
            };
            const srcNode=document.querySelector(imageByMap[mapId]||'#ui-never-match');
            const target=document.getElementById('ui-result-map-art');
            const screen=document.getElementById('gameover-screen');
            if(!srcNode || !(srcNode.currentSrc||srcNode.src)){
                target.hidden=true;
                target.removeAttribute('src');
                return;
            }
            target.src=srcNode.currentSrc||srcNode.src;
            target.hidden=false;
            screen.classList.add('ui-map-result-scene');
            screen.dataset.uiResultArtwork=mapId;
        }
        function uiPodiumFallbackShip(entry){
            const index=entry.isPlayer?-1:Math.max(0,racers.findIndex(r=>r.name===entry.name));
            const paint=entry.isPlayer?'#c45447':
                ['#74c7d0','#e3a268','#8da2ca','#b4c1ca','#d3b378'][index%5];
            const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 110" aria-hidden="true">'+
                '<path d="M52 88 105 70 117 27 123 27 137 70 189 88 148 91 134 86 130 97 110 97 106 86 92 91Z" fill="#b9c7d0" stroke="#233b4d" stroke-width="3"/>'+
                '<path d="M120 34 111 81 129 81Z" fill="#284c61"/>'+
                '<path d="M105 73 50 87 80 88 110 82M135 73 190 87 160 88 130 82" fill="'+paint+'"/>'+
                '<path d="M112 94 110 104 116 96M128 94 130 104 124 96" fill="#85c2d4"/>'+
                '<path d="M91 91h14m30 0h14" stroke="#233b4d" stroke-width="3"/>'+
                '</svg>';
            return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
        }
        function uiPodiumSnapshotShip(entry,painter){
            const fallback=uiPodiumFallbackShip(entry);
            if(!painter)return fallback;
            const source=entry.isPlayer?geoSwordMesh:
                (racers.find(r=>r.name===entry.name)||{}).mesh;
            if(!source)return fallback;
            try{
                const ship=source.clone(true);
                ship.position.set(0,0,0);
                ship.rotation.set(0,0,0);
                ship.visible=true;
                const scene=new THREE.Scene();
                scene.add(new THREE.AmbientLight(0xf2e8d5,1.85));
                const key=new THREE.DirectionalLight(0xe7eef2,2.2);key.position.set(25,35,22);scene.add(key);
                const fill=new THREE.DirectionalLight(0x6eafcb,1.2);fill.position.set(-15,8,-18);scene.add(fill);
                scene.add(ship);
                ship.updateMatrixWorld(true);
                const box=new THREE.Box3();
                ship.traverseVisible(node=>{
                    if(!node.isMesh||!node.geometry)return;
                    if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();
                    box.union(node.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld));
                });
                if(box.isEmpty())return fallback;
                const size=box.getSize(new THREE.Vector3());
                const center=box.getCenter(new THREE.Vector3());
                const dimension=Math.max(1,size.x,size.z,size.y*1.8);
                const halfHeight=dimension*.67;
                const camera=new THREE.OrthographicCamera(-halfHeight*2.4,halfHeight*2.4,
                    halfHeight,-halfHeight,.01,dimension*10+80);
                // Elevated near-vertical view: top hull, wings and nose, not a face-on craft.
                camera.position.set(center.x,center.y+dimension*2.5,
                    center.z+dimension*.12);
                camera.up.set(0,0,1);
                camera.lookAt(center);
                camera.updateProjectionMatrix();
                painter.render(scene,camera);
                // Tight framing: render the authentic craft, then crop transparent
                // WebGL margins so each pilot's ship reads at card size.
                const frame=document.createElement('canvas');frame.width=240;frame.height=100;
                const fctx=frame.getContext('2d',{willReadFrequently:true});
                fctx.drawImage(painter.domElement,0,0);
                const rgba=fctx.getImageData(0,0,240,100).data;
                let left=240,top=100,right=-1,bottom=-1;
                for(let y=0;y<100;y++)for(let x=0;x<240;x++){
                    if(rgba[(y*240+x)*4+3]<=45)continue;
                    if(x<left)left=x;if(x>right)right=x;
                    if(y<top)top=y;if(y>bottom)bottom=y;
                }
                if(right<left)return fallback;
                const width=right-left+1,height=bottom-top+1;
                const zoom=Math.min(222/width,88/height);
                const output=document.createElement('canvas');output.width=240;output.height=100;
                output.getContext('2d').drawImage(frame,left,top,width,height,
                    (240-width*zoom)/2,(100-height*zoom)/2,width*zoom,height*zoom);
                return output.toDataURL('image/png');
            }catch(err){
                return fallback; // no second WebGL context: static craft is still shown
            }
        }
        function uiShowRacePodium(standings,mapId){
            uiResetRacePodium();
            if(!Array.isArray(standings)||!standings.length)return;
            const screen=document.getElementById('gameover-screen');
            const stage=document.getElementById('ui-race-podium');
            const places=document.getElementById('ui-podium-places');
            stage.hidden=false;
            uiSetRaceResultBackdrop(mapId);
            screen.dataset.uiPodiumPhase='intro';
            document.getElementById('ui-results-reveal-wrap').setAttribute('aria-hidden','true');
            let painter=null;
            try{
                painter=new THREE.WebGLRenderer({canvas:document.createElement('canvas'),
                    alpha:true,antialias:false,preserveDrawingBuffer:true});
                painter.setSize(240,100,false);
                painter.setPixelRatio(1);
                painter.setClearColor(0x000000,0);
            }catch(err){painter=null;}
            // Visual order: silver, gold, bronze. Rank source: the actual results array.
            for(const index of [1,0,2]){
                const entry=standings[index];
                if(!entry)continue;
                const rank=index+1;
                const place=document.createElement('div');
                place.className='ui-podium-place';
                place.dataset.rank=String(rank);
                place.dataset.player=String(!!entry.isPlayer);
                place.setAttribute('role','listitem');
                place.setAttribute('aria-label',rank+'. '+entry.name);
                const ship=document.createElement('div');ship.className='ui-podium-craft';
                const img=document.createElement('img');img.alt=entry.name+' gemisi';
                img.decoding='async';
                img.src=uiPodiumSnapshotShip(entry,painter);
                ship.appendChild(img);
                const name=document.createElement('strong');name.className='ui-podium-name';
                name.textContent=entry.isPlayer?'SEN':entry.name;
                const metric=document.createElement('span');metric.className='ui-podium-meta';
                metric.textContent=mapId==='map4'
                    ?'PUAN '+String(entry.score||0)
                    :entry.finished&&!entry.dnf&&Number.isFinite(entry.finishTime)
                        ?formatRaceTime(entry.finishTime):'DNF';
                const step=document.createElement('div');step.className='ui-podium-step';
                step.textContent=String(rank);
                const label=document.createElement('div');label.className='ui-podium-label';
                label.append(step,name);
                place.append(ship,label,metric);
                places.appendChild(place);
            }
            if(painter){
                painter.dispose();
                if(typeof painter.forceContextLoss==='function')painter.forceContextLoss();
            }
            document.getElementById('ui-podium-status').textContent='TAM SIRALAMA BİRAZDAN GÖRÜNECEK';
            const token=uiPodiumSequence;
            const reveal=()=>{
                if(token!==uiPodiumSequence||screen.classList.contains('hidden'))return;
                screen.dataset.uiPodiumPhase='reveal';
                document.getElementById('ui-results-reveal-wrap').removeAttribute('aria-hidden');
                document.getElementById('ui-podium-status').textContent='TAM YARIŞ SIRALAMASI';
                uiPodiumTimer=null;
            };
            if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)
                reveal();
            else uiPodiumTimer=setTimeout(reveal,UI_PODIUM_HOLD_MS);
            const shell=screen.querySelector('.ui-results-shell');
            if(shell)shell.scrollTop=0;
        }

        function endGame(completedRoute = false) {
            // AI-31: Sonuç ekranını tek sefer oluştur; aynı karede ikinci DNF / bitiş işlenmesin.
            if (!state.running) return;
            state.paused = false;
            state.isFiring = false;
            document.getElementById('flight-help-screen').classList.add('hidden');
            document.getElementById('race-warning').classList.add('hidden');
            uiFirstFlightHide();
            cancelCenterAnnouncement();
            state.running = false;
            sound.updateEngine(0, false);
            const centerBox = document.getElementById('center-msg');
            centerBox.style.opacity = '0';

            // Oyuncu DNF olduysa veya bitiş ekranına geçildiyse, henüz bitirmemiş yarışçılara uydurma zaman yazılmaz (DNF işaretlenir)
            racers.forEach(r => {
                if (!r.finished) {
                    r.dnf = true;
                }
            });
            if (!state.finished) {
                state.playerDNF = true;
            }

            const standings = state.activeMap === MAP_MODES.MAP4 ? computeHunterRaceStandings() : computeLiveRaceStandings();
            if (state.activeMap === MAP_MODES.MAP4) {
                state.rank = standings.findIndex(e=>e.isPlayer)+1;
                renderHunterRaceResults(standings);
                uiShowRacePodium(standings,'map4');
                document.getElementById('gameover-screen').classList.remove('hidden');
                clearHunterRivalShots();
                return;
            }
            const playerIndex = standings.findIndex(e => e.isPlayer);
            const playerRank = playerIndex >= 0 ? (playerIndex + 1) : 6;
            state.rank = playerRank;
            const leader = standings[0];

            const titleEl = document.getElementById('gameover-title');
            if (state.playerDNF || !completedRoute || !state.finished) {
                titleEl.textContent = 'HARİTA 1 // YARIŞ TAMAMLANAMADI · DNF';
                titleEl.className = 'text-2xl sm:text-4xl font-black text-red-500 tracking-widest uppercase mb-2';
                titleEl.style.textShadow = '0 0 20px #ff0044';
            } else if (playerRank === 1) {
                titleEl.textContent = 'HARİTA 1 // BİRİNCİLİK ZAFERİ';
                titleEl.className = 'text-2xl sm:text-4xl font-black text-emerald-400 tracking-widest uppercase mb-2';
                titleEl.style.textShadow = '0 0 20px #00ff88';
            } else {
                titleEl.textContent = `HARİTA 1 // SIRALAMA ${playerRank} / ${state.totalRacers}`;
                titleEl.className = 'text-2xl sm:text-4xl font-black text-cyan-300 tracking-widest uppercase mb-2';
                titleEl.style.textShadow = '0 0 20px #00f3ff';
            }

            // Oyuncu derecesi ve 1. ile zaman farkı özeti
            const summaryBanner = document.getElementById('race-summary-banner');
            let gapText = 'GAP TO LEADER: N/A (DNF)';
            if (state.finished && state.finishTime !== null && leader && leader.finished && leader.finishTime !== null) {
                const diff = Math.max(0, state.finishTime - leader.finishTime);
                gapText = playerRank === 1 ? 'GAP TO LEADER: +0.00s (LEADER)' : `GAP TO LEADER: +${diff.toFixed(2)}s`;
            }
            summaryBanner.textContent = `YOUR RANK: ${ state.playerDNF ? 'DNF' : `POS ${playerRank} / ${state.totalRacers}` } | ${gapText}`;
            const bonusResult = document.getElementById('race-bonus-summary');
            bonusResult.textContent = `SKOR ${state.score.toLocaleString('tr-TR')} · YAKIN GEÇİŞ ${state.nearMisses} · KUTU ${state.powerUpsCollected}`;
            const sectorTimes = makeRaceSectorSplits(state.checkpointTimes,
                state.finished ? state.finishTime : null);
            document.getElementById('race-sector-splits').textContent = sectorTimes.length ?
                `SEKTÖR SÜRELERİ · ${sectorTimes.join('  ·  ')}` : 'SEKTÖR SÜRELERİ · KAYIT YOK';
            document.getElementById('race-telemetry-summary').textContent =
                `LAZER ${state.obstacleLaserShots} ATIŞ / ${state.laserHits} İSABET / ${state.obstaclesDestroyed} KIRILAN`+
                ` · ENERJİ: LAZER ${Math.round(state.laserEnergySpent)}, BOOST ${Math.round(state.boostEnergySpent)}`+
                ` · ÇARPIŞMA: ASTEROİT ${state.asteroidHits}, ENKAZ ${state.barrierHits}, GEMİ ${state.shipContacts}`+
                ` · SINIR KALKAN KAYBI ${Math.round(state.boundaryDamageTotal)}`;

            // 6 Yarışçılı Sonuç Listesini Oluştur
            const listEl = document.getElementById('race-standings-list');
            if (listEl) {
                listEl.innerHTML = '';
                standings.forEach((entry, idx) => {
                    const posNum = idx + 1;
                    const row = document.createElement('div');
                    const isPlayerRow = entry.isPlayer;
                    row.className = `grid grid-cols-12 items-center py-1.5 px-2 rounded ${
                        isPlayerRow
                            ? 'bg-cyan-500/20 border border-cyan-300/70 text-white font-bold shadow-[0_0_12px_rgba(0,243,255,0.25)]'
                            : 'bg-slate-950/60 border border-slate-800 text-slate-300'
                    }`;

                    let timeLabel = 'DNF';
                    let timeColor = 'text-red-400';
                    if (entry.finished && entry.finishTime !== null) {
                        timeLabel = formatRaceTime(entry.finishTime);
                        if (leader && leader.finished && leader.finishTime !== null && posNum > 1) {
                            timeLabel += ` (+${Math.max(0,entry.finishTime-leader.finishTime).toFixed(2)}s)`;
                        }
                        timeColor = posNum === 1 ? 'text-emerald-400' : (isPlayerRow ? 'text-cyan-200' : 'text-cyan-300');
                    }

                    const posColor = posNum === 1 ? 'text-yellow-300 font-black' : (isPlayerRow ? 'text-cyan-300' : 'text-slate-400');

                    row.innerHTML = `
                        <div class="col-span-2 ${posColor}">#${posNum}</div>
                        <div class="col-span-4 truncate ${isPlayerRow ? 'text-yellow-300' : 'text-white'}">${entry.name}</div>
                        <div class="col-span-3 text-[11px] text-cyan-400/90">${entry.profile}</div>
                        <div class="col-span-3 text-right ${timeColor}">${timeLabel}</div>
                    `;
                    listEl.appendChild(row);
                });
            }

            // Savaş istatistiklerini gelecekteki silahlı haritalar için koru ve yalnızca combatEnabled açıkken göster
            const combatStatsBox = document.getElementById('combat-stats-box');
            if (combatStatsBox) {
                if (state.combatEnabled) combatStatsBox.classList.remove('hidden');
                else combatStatsBox.classList.add('hidden');
            }

            const validRaceFinish=state.finished&&!state.playerDNF&&
                completedRoute&&Number.isFinite(state.finishTime);
            const validLeader=validRaceFinish&&leader&&leader.finished&&
                Number.isFinite(leader.finishTime);
            const leaderGap=validLeader?
                (playerRank===1?'+0,00 sn':
                    '+'+Math.max(0,state.finishTime-leader.finishTime).toFixed(2).replace('.',',')+' sn'):
                '—';
            uiSetResultOverview(state.activeMap,!validRaceFinish?'dnf':
                playerRank===1?'win':'finish',[
                ['SIRALAMA',validRaceFinish?playerRank+' / '+state.totalRacers:'DNF'],
                ['YARIŞ SÜRESİ',validRaceFinish?formatRaceTime(state.finishTime):'—'],
                ['LİDER FARKI',leaderGap],
                ['ÖDÜL KUTUSU',String(state.powerUpsCollected)]
            ]);
            uiShowRacePodium(standings,state.activeMap);
            document.getElementById('gameover-screen').classList.remove('hidden');
            document.getElementById('final-score').textContent = state.score.toLocaleString('en-US');
            document.getElementById('final-kills').textContent = state.kills;
            document.getElementById('final-stage').textContent = `STAGE ${state.stage}`;
        }

