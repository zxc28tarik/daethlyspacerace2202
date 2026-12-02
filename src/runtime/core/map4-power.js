        // NEXT-11C18: independently balanced three-system power distribution.
        // Scope: Map4 exclusively; Map1 shared energy and every AI unchanged.
        // This route-based game retains 3D sidestep/altitude, not full 6DOF.
        const H4_POWER_PROFILES=Object.freeze({
            BALANCED:Object.freeze({engine:10,weapons:10,shields:9,boost:1,repair:0}),
            ENGINES:Object.freeze({engine:18,weapons:3,shields:3,boost:1.05,repair:0}),
            WEAPONS:Object.freeze({engine:4,weapons:24,shields:3,boost:1,repair:0}),
            SHIELDS:Object.freeze({engine:4,weapons:4,shields:24,boost:1,repair:1.5})
        });
        const H4_WEAPON_SHOT_COST=5;
        const H4_DRIFT_COST=8;
        const H4_DRIFT_LENGTH=.72;
        const H4_POWER_NAMES=Object.freeze({
            BALANCED:"DENGELİ",ENGINES:"MOTOR",WEAPONS:"SİLAH",SHIELDS:"KALKAN"
        });
        function createH4PowerState(){
            return {mode:"BALANCED",weapons:100,shields:100,
                lastDamageAt:-1e9,lastBoostAt:-1e9,
                driftTimer:0,driftCount:0,modeSwitches:0,shotsDenied:0};
        }
        function h4PowerReset(){
            state.h4Power=createH4PowerState();
        }
        function h4PowerChange(mode){
            if(state.activeMap!==MAP_MODES.MAP4||
                !state.running||state.finished||state.playerDNF||
                !H4_POWER_PROFILES[mode])return false;
            if(state.h4Power.mode===mode)return false;
            state.h4Power.mode=mode;
            state.h4Power.modeSwitches++;
            return true;
        }
        function h4PowerTick(dt,boosting,braking,itemTurbo){
            if(state.activeMap!==MAP_MODES.MAP4)return;
            const p=state.h4Power,profile=H4_POWER_PROFILES[p.mode];
            // Legacy engine meter state.energy stays unchanged outside Map4.
            // While boosting, energy only drains; switching priority changes
            // post-boost regeneration and boost performance.
            if(!boosting || braking || itemTurbo)
                state.energy=Math.min(100,state.energy+
                    dt*(profile.engine+(braking?4:0)));
            p.weapons=Math.min(100,p.weapons+dt*profile.weapons);
            p.shields=Math.min(100,p.shields+dt*profile.shields);
            // Repairs are deliberately slow, shield-focused ONLY, and
            // forbidden while suffering real physical/boundary damage.
            if(profile.repair && state.shield>0 && state.shield<100 &&
                state.boundaryDamageRate<=0 &&
                state.raceTime-p.lastDamageAt>=6){
                const repair=Math.min(100-state.shield,
                    profile.repair*dt,p.shields/2);
                state.shield+=repair;
                p.shields-=repair*2;
            }
            p.driftTimer=Math.max(0,p.driftTimer-dt);
        }
        function h4PowerTryDrift(){
            if(state.activeMap!==MAP_MODES.MAP4||
                !state.running||state.paused||state.finished||state.playerDNF)return false;
            const p=state.h4Power;
            if(p.driftTimer>0 || state.energy<H4_DRIFT_COST ||
                state.raceTime-p.lastBoostAt>1.25)return false;
            state.energy-=H4_DRIFT_COST;
            p.driftTimer=H4_DRIFT_LENGTH;
            p.driftCount++;
            return true;
        }
        function h4PowerHud(){
            const active=state.activeMap===MAP_MODES.MAP4;
            const panel=document.getElementById('h4-power-panel');
            panel.classList.toggle('hidden',!active);
            document.getElementById('energy-caption').textContent=active?
                'MOTOR KAPASİTÖRÜ':'ENERGY (BOOST / LAZER)';
            if(!active)return;
            const p=state.h4Power;
            document.getElementById('h4-power-mode').textContent=
                H4_POWER_NAMES[p.mode];
            for(const [id,value] of [
                ['engine',state.energy],['weapon',p.weapons],
                ['shield-power',p.shields]]){
                const v=Math.max(0,Math.min(100,value));
                document.getElementById('h4-'+id+'-bar').style.width=
                    v.toFixed(1)+'%';
                document.getElementById('h4-'+id+'-pct').textContent=
                    String(Math.round(v));
            }
            document.getElementById('h4-maneuver-hud').textContent=
                p.driftTimer>0?'DRIFT AKTİF · '+p.driftTimer.toFixed(1)+'s':
                'X: BOOST SONRASI DRIFT · ALT: SERBEST BAKIŞ';
            window.starbladePowerTelemetry={
                map:'MAP4',mode:p.mode,engine:+state.energy.toFixed(2),
                weapons:+p.weapons.toFixed(2),shieldReserve:+p.shields.toFixed(2),
                physicalShield:+state.shield.toFixed(2),
                lastDamageAt:p.lastDamageAt,
                driftTimer:+p.driftTimer.toFixed(2),
                driftCount:p.driftCount,modeSwitches:p.modeSwitches,
                shotsDenied:p.shotsDenied
            };
        }

