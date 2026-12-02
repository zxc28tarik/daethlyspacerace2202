        /* UIUX-06: all metric text is derived from existing authoritative results.
           Nothing here changes ranks, validity, rewards, times or game state. */
        function uiSetResultOverview(mapId,status,metrics) {
            const screen=document.getElementById('gameover-screen');
            if(!['map1','map2','map4'].includes(mapId))return false;
            if(!['win','finish','dnf'].includes(status))return false;
            if(!Array.isArray(metrics)||metrics.length!==4)return false;
            screen.dataset.uiResultMap=mapId;
            screen.dataset.uiResultStatus=status;
            document.getElementById('ui-result-mode').textContent=mapId==='map4'?
                '04 / GEZEGEN · AVCI YARIŞI':mapId==='map2'?'02 / KEEP IT LOW':'01 / KORİDOR · HIZ YARIŞI';
            document.getElementById('ui-result-outcome').textContent=
                status==='win'?'BİRİNCİLİK':status==='dnf'?
                'GÖREV TAMAMLANAMADI':'GEÇERLİ VARIŞ';
            for(let i=0;i<4;i++) {
                const [label,value]=metrics[i];
                document.getElementById('ui-result-metric-'+(i+1)+'-label').textContent=String(label);
                document.getElementById('ui-result-metric-'+(i+1)+'-value').textContent=String(value);
            }
            document.getElementById('ui-result-criteria').textContent=mapId==='map4'?
                'SIRALAMA · önce 300 sn içinde geçerli çıkış, sonra avcı puanı, eşitlikte gerçek süre':
                'SIRALAMA · geçerli bitişte en kısa yarış süresi; DNF için derece uydurulmaz';
            document.getElementById('ui-results-table-title').textContent=mapId==='map4'?
                'AVCI İMHA YARIŞI · 6 PİLOT':'KORİDOR YARIŞI · 6 PİLOT';
            document.getElementById('ui-results-table-legend').textContent=mapId==='map4'?
                'PUAN / İMHA / GERÇEK VARIŞ':'PİLOT / PROFİL / SÜRE';
            window.deathlyResultsUiTelemetry={
                map:mapId,status,
                metrics:metrics.map(([label,value])=>({label:String(label),value:String(value)}))
            };
            return true;
        }

        function renderHunterRaceResults(standings) {
            const rank=standings.findIndex(row=>row.isPlayer)+1;
            const player=standings.find(row=>row.isPlayer);
            const leader=standings[0];
            const title=document.getElementById('gameover-title');
            const success=player.validFinish && rank===1;
            const failure=!player.validFinish;
            title.textContent = failure ? 'HARİTA 4 // GÖREV TAMAMLANAMADI · DNF'
                : success ? 'HARİTA 4 // AVCI YARIŞI ZAFERİ'
                : 'HARİTA 4 // SIRALAMA ' + rank + ' / ' + standings.length;
            title.className='text-2xl sm:text-4xl font-black tracking-widest uppercase mb-2 '+
                (failure?'text-red-500':success?'text-emerald-400':'text-cyan-300');
            title.style.textShadow='0 0 20px '+(failure?'#ff0044':success?'#00ff88':'#00f3ff');
            document.getElementById('race-summary-banner').textContent =
                'GERCEK '+(player.validFinish?formatRaceTime(player.finishTime):'DNF')+
                ' · AVCI '+player.kills+' · İMHA PUANI '+player.score+
                ' · LIDER '+(leader?leader.name:'—');
            document.getElementById('race-bonus-summary').textContent =
                'GERÇEK SÜRE LİMİTİ: '+MAP4_RACE_RULES.realTimeLimit+
                's · NORMAL AVCI +1 / ELİT AVCI +3 PUAN';
            document.getElementById('race-sector-splits').textContent =
                '5 DAKİKADA UZAY KATMANINA ÇIKIŞ ŞART; ÖNCE PUAN · EŞİTLİKTE HIZ';
            document.getElementById('race-telemetry-summary').textContent =
                'OYUNCU: '+player.shots+' ÇİFT ATIŞ / '+player.hits+' İSABET / '+player.kills+
                ' AVCI İMHA';
            document.getElementById('race-standings-head').innerHTML =
                '<div class="col-span-2">SIRA</div><div class="col-span-3">PILOT</div>'+
                '<div class="col-span-2">PUAN</div><div class="col-span-5 text-right">İMHA / GERÇEK VARIŞ</div>';
            const list=document.getElementById('race-standings-list');
            list.innerHTML='';
            standings.forEach((entry,index)=>{
                const row=document.createElement('div');
                row.className='grid grid-cols-12 items-center gap-1 py-1.5 px-2 rounded '+
                    (entry.isPlayer?'bg-cyan-500/20 border border-cyan-300/70 text-white font-bold':
                        'bg-slate-950/60 border border-slate-800 text-slate-300');
                const raw=entry.validFinish?formatRaceTime(entry.finishTime):
                    (entry.finished && Number.isFinite(entry.finishTime)?'GEC KALDI':'DNF');
                const cells=[
                    ['col-span-2 text-yellow-300',String(index+1)],
                    ['col-span-3 truncate',entry.name],
                    ['col-span-2 text-amber-300',String(entry.score)],
                    ['col-span-5 text-right text-[10px] sm:text-xs',entry.kills+' İMHA / '+raw]
                ];
                for(const [cls,value] of cells){
                    const node=document.createElement('div');
                    node.className=cls;
                    node.textContent=value;
                    row.appendChild(node);
                }
                list.appendChild(row);
            });
            document.getElementById('combat-stats-box').classList.add('hidden');
            const hunterTime=player.validFinish?
                formatRaceTime(player.finishTime):
                (player.finished&&Number.isFinite(player.finishTime)?
                    'GEÇ VARIŞ':'DNF');
            uiSetResultOverview('map4',failure?'dnf':success?'win':'finish',[
                ['SIRALAMA',player.validFinish?rank+' / '+standings.length:'DNF'],
                ['AVCI PUANI',player.score.toLocaleString('tr-TR')],
                ['AVCI İMHA',String(player.kills)],
                ['GERÇEK VARIŞ',hunterTime]
            ]);
            window.starbladeHunterFinal={
                realTimeLimit:MAP4_RACE_RULES.realTimeLimit,
                scoreRules:{normal:MAP4_RACE_RULES.normalHunterPoints,elite:MAP4_RACE_RULES.eliteHunterPoints},
                standings:standings.map(x=>({...x}))
            };
        }


