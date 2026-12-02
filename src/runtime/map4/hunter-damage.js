        function damageHunterTarget(target, damage, attackerId = 'PLAYER', impactPoint = null) {
            if (state.activeMap !== MAP_MODES.MAP4 || !state.running ||
                    state.raceTime > MAP4_RACE_RULES.realTimeLimit + MAP4_RACE_RULES.finishTolerance ||
                    !target || !target.alive || !hunterTargets.includes(target) ||
                    !Number.isFinite(damage) || damage <= 0) return {hit: false, destroyed: false};
            const creditedRacer = attackerId === 'PLAYER' ? null : racers.find(r => r.name === attackerId);
            if(attackerId === 'PLAYER' && (state.finished || state.playerDNF)) return {hit:false,destroyed:false};
            if(creditedRacer && (creditedRacer.finished || creditedRacer.dnf)) return {hit:false,destroyed:false};
            if(attackerId !== 'PLAYER' && !creditedRacer) return {hit:false,destroyed:false};
            target.hp = Math.max(0, target.hp - damage);
            const point = impactPoint || target.mesh.position;
            h4EmitGfx04DSparks(point,target.isElite);
            h4Gfx08Emit('IMPACT',point,target.isElite?1.55:1.10,
                target.isElite?0xffbc72:0x7bffff);
            createExplosion(point, 0x00f3ff, 4, 0.4);
            sound.playHit();
            if (attackerId === 'PLAYER') { state.hitMarkerTimer = 0.16; state.hunterHits++; }
            else if (creditedRacer) creditedRacer.hunterHits++;
            if (target.hp > 0) return {hit: true, destroyed: false, remainingHp: target.hp};
            const pos = target.mesh.position.clone();
            beginHunterRespawn(target);
            hunterCounters.destroyed++;
            createExplosion(pos, target.isElite ? 0xffaa33 : 0xff5522, target.isElite ? 30 : 22,
                target.isElite ? 1.6 : 1.15);
            const pts=target.isElite?MAP4_RACE_RULES.eliteHunterPoints:MAP4_RACE_RULES.normalHunterPoints;
            if(attackerId==='PLAYER'){
                state.hunterKills++;state.hunterScore+=pts;
                if(target.arenaPocketId && state.map4Phase===2)
                    state.hunterPocketKills[target.arenaPocketId]++;
            }else if(creditedRacer){
                creditedRacer.hunterKills++;creditedRacer.hunterScore+=pts;
                if(target.arenaPocketId && state.map4Phase===2)
                    creditedRacer.hunterPocketKills[target.arenaPocketId]++;
            }
            spawnFloatingText(pos, target.isElite ? 'ELIT AVCI IMHA' : 'AVCI IMHA', '#ffdd44');
            return {hit: true, destroyed: true, targetId: target.id, attackerId};
        }
