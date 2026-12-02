        // AI-22: Paylaşılan slipstream; tüm gemiler aynı koşulda enerji kazanır.
        // Motor sınırları DEĞİŞMEZ. Arkadan takip, uzun boost için enerji sağlar.
        const DRAFT_RULES = Object.freeze({ minGap: 48, maxGap: 410, maxLateral: 105, recharge: 5.0 });
        function getSlipstreamBonus(ship, isPlayer = false) {
            const selfId = isPlayer ? 'PLAYER' : ship.name;
            const selfProgress = ship.routeProgress;
            const everyone = racers.slice();
            if (!state.finished && !state.playerDNF) everyone.push(state);
            let best = 0;
            for (const lead of everyone) {
                if (lead === ship || (!isPlayer && lead.name === selfId) || lead.finished || lead.dnf) continue;
                const gap = lead.routeProgress - selfProgress;
                if (gap < DRAFT_RULES.minGap || gap > DRAFT_RULES.maxGap) continue;
                const lateral = Math.hypot(lead.laneX - ship.laneX, lead.laneY - ship.laneY);
                if (lateral > DRAFT_RULES.maxLateral) continue;
                const longitudinal = (gap - DRAFT_RULES.minGap) / (DRAFT_RULES.maxGap - DRAFT_RULES.minGap);
                const bonus = Math.max(0, 1-longitudinal*0.5) * (1 - lateral / DRAFT_RULES.maxLateral);
                best = Math.max(best, bonus);
            }
            return best;
        }
        function applySlipstreamEnergy(ship, dt, isPlayer = false) {
            if (ship.finished || ship.dnf || (isPlayer && state.playerDNF)) return;
            const bonus = getSlipstreamBonus(ship,isPlayer);
            ship.draftStrength = bonus;
            if (bonus > 0) {
                const regen = DRAFT_RULES.recharge * bonus * dt;
                const gained=Math.min(100-ship.energy,regen);
                ship.energy = Math.min(100, ship.energy + regen);
                ship.draftEnergyEarned = (ship.draftEnergyEarned||0) + Math.max(0, gained);
            }
        }

