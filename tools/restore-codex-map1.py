from pathlib import Path
import hashlib, json, re, subprocess
pairs=[('''                const receivedDamage = isPlayer ? map2PlayerShieldDamage(damage) : damage;
                ship.shield = Math.max(0, ship.shield - receivedDamage);
                ship.boundaryDamageTotal = (ship.boundaryDamageTotal || 0) + receivedDamage;''','''                if(map2Active() && isPlayer){
                    const receivedDamage = map2PlayerShieldDamage(damage);
                    ship.shield = Math.max(0, ship.shield - receivedDamage);
                    ship.boundaryDamageTotal = (ship.boundaryDamageTotal || 0) + receivedDamage;
                }else{
                    ship.shield = Math.max(0, ship.shield - damage);
                    ship.boundaryDamageTotal = (ship.boundaryDamageTotal || 0) + damage;
                }'''),('''            state.shield = Math.max(0, state.shield - map2PlayerShieldDamage(amount));''','''            if(map2Active())state.shield = Math.max(0, state.shield - map2PlayerShieldDamage(amount));
            else state.shield = Math.max(0, state.shield - amount);'''),('''            const gateWarning=upcomingWreckGate(state.routeProgress,2400*raceFlightScale());''','''            const gateWarning=map2Active()?upcomingWreckGate(state.routeProgress,2400*raceFlightScale()):upcomingWreckGate(state.routeProgress,2400);'''),('''            document.getElementById('shield-text').textContent =
                map2Active() && MAP2_TEST_SHIELD_MULTIPLIER > 1
                    ? `${shieldPct}% ×15 TEST` : `${shieldPct}%`;''','''            if(map2Active() && MAP2_TEST_SHIELD_MULTIPLIER > 1)
                document.getElementById('shield-text').textContent = `${shieldPct}% ×15 TEST`;
            else document.getElementById('shield-text').textContent = `${shieldPct}%`;'''),('''        async function selectMap(mapId) {''','''        function selectMap(mapId) {'''),('''                const library=await map2LoadIndependentLibrary();
                if(state.activeMap!==mapId||state.running)return;
                if(!library){
                    launch.disabled=true;
                    launch.textContent='HARİTA 2 AÇILAMADI — TARAYICIYI GÜNCELLE';
                    return;
                }
            }
            applyPlanetaryEnvironment();''','''                return map2LoadIndependentLibrary().then(library=>{
                    if(state.activeMap!==mapId||state.running)return;
                    if(!library){
                        launch.disabled=true;
                        launch.textContent='HARİTA 2 AÇILAMADI — TARAYICIYI GÜNCELLE';
                        return;
                    }
                    finishMapSelection(mapId);
                });
            }
            finishMapSelection(mapId);
        }
        function finishMapSelection(mapId){
            applyPlanetaryEnvironment();'''),('''            launch.disabled = !ready;
            launch.textContent='YARIŞI BAŞLAT';
            const isMap4=mapId===MAP_MODES.MAP4;''','''            launch.disabled = !ready;
            const isMap4=mapId===MAP_MODES.MAP4;''')]
def gitblob(data): return hashlib.sha1(('blob '+str(len(data))+'\0').encode()+data).hexdigest()
for name,expected in [('index.html','360e7e6bc4b1c1fe0ce2272bf150b1cf7fe421ad'),('dist/Uzay_Yarisi_Guncel_Oynanabilir.html','007ef2b32b49e0e15e3277a13ee5cf8533549d86')]:
    path=Path(name)
    assert gitblob(path.read_bytes())==expected,name
    s=path.read_text()
    for old,new in pairs:
        assert s.count(old)==1,old
        s=s.replace(old,new,1)
    path.write_text(s)
    for i,m in enumerate(re.finditer(r'<script\b[^>]*>(.*?)</script\s*>',s,re.S|re.I)):
        if not m.group(1).strip():continue
        tmp=Path('/tmp/map1-check.js')
        tmp.write_text(m.group(1))
        subprocess.run(['node','--check',str(tmp)],check=True)
    print(name,gitblob(path.read_bytes()))
dist=Path('dist/Uzay_Yarisi_Guncel_Oynanabilir.html').read_bytes()
assert gitblob(dist)=='82e4081f99312e7255a7b69ed31e6fac476e56ad'
manifest=Path('dist/gfx01-build-manifest.json')
m=json.loads(manifest.read_text());m['buildSha256']=hashlib.sha256(dist).hexdigest();m['bundleBytes']=len(dist)
manifest.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
print('CODEX MAP1 SOURCE AND PLAYABLE SYNTAX PASSED')
