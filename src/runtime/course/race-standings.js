        function formatRaceTime(seconds) {
            if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) {
                return '00:00.00';
            }
            const mins = Math.floor(seconds / 60);
            const secs = Math.floor(seconds % 60);
            const hundredths = Math.floor((seconds - Math.floor(seconds)) * 100);
            return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
        }

        function computeLiveRaceStandings() {
            const entries = [
                {
                    id: 'PLAYER',
                    name: 'YOU',
                    profile: 'PLAYER',
                    isPlayer: true,
                    finished: state.finished,
                    finishTime: state.finishTime,
                    dnf: state.playerDNF,
                    routeProgress: state.routeProgress
                },
                ...racers.map(r => ({
                    id: r.name,
                    name: r.name,
                    profile: r.profile,
                    isPlayer: false,
                    finished: !!r.finished,
                    finishTime: r.finishTime,
                    dnf: !!r.dnf,
                    routeProgress: r.routeProgress
                }))
            ];

            entries.sort((a, b) => {
                // 1. Bitirmiş olanlar her zaman bitirmemişlerden öndedir ve kendi aralarında finishTime'a göre sıralanır
                if (a.finished && b.finished) {
                    if (a.finishTime !== b.finishTime) return a.finishTime - b.finishTime;
                    return a.isPlayer !== b.isPlayer ? (a.isPlayer ? -1 : 1) : a.id.localeCompare(b.id);
                }
                if (a.finished !== b.finished) {
                    return a.finished ? -1 : 1;
                }
                // 2. DNF olanlar aktif yarışanların gerisinde yer alır
                if (a.dnf !== b.dnf) {
                    return a.dnf ? 1 : -1;
                }
                // 3. İkisi de yarışa devam ediyorsa (veya ikisi de DNF ise) routeProgress'e göre sıralanır (Eşitlikte oyuncu önde sayılır)
                if (b.routeProgress !== a.routeProgress) {
                    return b.routeProgress - a.routeProgress;
                }
                return a.isPlayer !== b.isPlayer ? (a.isPlayer ? -1 : 1) : a.id.localeCompare(b.id);
            });

            return entries;
        }

