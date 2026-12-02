        // AI-15: Sabit tehlikeler (yerinden oynamazlar) ve özgün neon güçlendirme kutuları.
        // Sabit engeller hareketli asteroidlerden ayrıdır; AI her iki türü de önceden görür.
        const staticObstacleGroup = new THREE.Group();
        const itemBoxGroup = new THREE.Group();
        scene.add(staticObstacleGroup, itemBoxGroup);
        const staticObstacles = [];
        const itemBoxes = [];
        const baseObstacleBlueprints = [
            [510, -118, 26, 44], [1360, 128, -75, 42], [2110, -64, 28, 40],
            [3060, 24, 48, 47], [3710, 144, 13, 40], [4460, -133, -62, 43],
            [5400, 112, 118, 44], [6280, -92, 74, 42], [7110, -18, -45, 49],
            [7860, -84, -132, 39], [8750, 135, 72, 47], [9560, -143, -12, 45]
        ];
        const obstacleBlueprints = Array.from({length:5}, (_, sector) =>
            baseObstacleBlueprints.map(([distance, x, y, radius], index) => {
                const turn = sector * 0.44;
                // Farklı sektörlerde tehlikeler yalnızca kaydırılmaz, çapraz konum da değiştirir.
                const shiftX = x * Math.cos(turn) - y * Math.sin(turn);
                const shiftY = x * Math.sin(turn) + y * Math.cos(turn);
                return [distance + sector * 10000,
                    shiftX * COURSE_WIDTH_SCALE, shiftY * COURSE_WIDTH_SCALE,
                    (radius + (index % 4) * 2) * COURSE_WIDTH_SCALE, 'BARRIER'];
            })
        ).flat();
        const baseItemBlueprints = [
            [745, 8, -10], [1880, 90, 15], [2795, -80, -25], [3935, 58, 64],
            [5070, -45, 60], [6050, 20, -95], [7475, 72, 48], [8370, -92, -18],
            [9400, 5, 18], [4730, 148, -32], [9080, -128, 84]
        ];
        const itemBlueprints = Array.from({length:5},(_,sector)=>
            baseItemBlueprints.map(([dist,x,y])=>[dist+sector*10000,
                (x * Math.cos(sector * 0.35) - y * Math.sin(sector * 0.35)) * COURSE_WIDTH_SCALE,
                (x * Math.sin(sector * 0.35) + y * Math.cos(sector * 0.35)) * COURSE_WIDTH_SCALE])
        ).flat();
        // Ek dar ama geçilebilir riskli geçitler: koridorun ters kenarlarındaki çift bariyer.
        for (let sector=0; sector<5; sector++) {
            for (let p=0; p<3; p++) {
                const d=sector*10000 + 3030 + p*1840;
                const ang=(sector*3+p)*1.2;
                obstacleBlueprints.push([d, Math.cos(ang)*148*COURSE_WIDTH_SCALE, Math.sin(ang)*148*COURSE_WIDTH_SCALE, 48*COURSE_WIDTH_SCALE, 'BARRIER']);
                obstacleBlueprints.push([d+95, -Math.cos(ang)*142*COURSE_WIDTH_SCALE, -Math.sin(ang)*142*COURSE_WIDTH_SCALE, 43*COURSE_WIDTH_SCALE, 'BARRIER']);
            }
        }

        // Genişleyen kesitte yan kuşaklarda da tehdit kalsın: 5 sektörde 25 ek bariyer.
        for (let sector=0; sector<5; sector++) {
            for (let slot=0; slot<5; slot++) {
                const d=sector*10000+1140+slot*1880;
                const angle=sector*0.91+slot*2.399963;
                const laneR=(158+(slot%3)*17)*COURSE_WIDTH_SCALE;
                obstacleBlueprints.push([d,Math.cos(angle)*laneR,Math.sin(angle)*laneR,
                    (40+slot%3*5)*COURSE_WIDTH_SCALE,'BARRIER']);
            }
        }

        // AI-21: El yapımı hissi veren sekiz enkaz bölümü. Kestirme yok:
        // her bölüm tek, net ve test edilebilir bir geçiş ağzına sahiptir.
        const chokepointPlan = [
            [6840, 'CENTER_ONLY'], [12840, 'TOP_ONLY'],
            [17620, 'BOTTOM_ONLY'], [23680, 'CENTER_ONLY'],
            [28760, 'TOP_ONLY'], [34640, 'BOTTOM_ONLY'],
            [39720, 'CENTER_ONLY'], [45680, 'TOP_ONLY']
        ];
        const wreckageModules = [];
