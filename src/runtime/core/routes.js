        // 50 km, 5 ayrı bölgeden oluşan gerçek 3D yarış yolu. Z her noktada geriye akar;
        // dönüşler hem yatay hem dikey olduğundan parkur bir kopyala-yapıştır düzlüğü değildir.
        const raceRouteControlPoints = [];
        for (let i = 0; i <= 50; i++) {
            const z = -i * 1000;
            const x = i <= 1 || i === 50 ? 0 :
                Math.sin(i * 0.61) * 540 + Math.sin(i * 0.23) * 330 + Math.sin(i * 0.095) * 240;
            const y = i <= 1 || i === 50 ? 0 :
                Math.cos(i * 0.48) * 180 + Math.sin(i * 0.19) * 160;
            raceRouteControlPoints.push(new THREE.Vector3(x, y, z));
        }

        const raceRouteCurve = new THREE.CatmullRomCurve3(raceRouteControlPoints, false, 'centripetal', 0.5);
        raceRouteCurve.arcLengthDivisions = 5000;
        raceRouteCurve.updateArcLengths();
        let RACE_ROUTE_NOMINAL_DISTANCE = 50000;
        // Oyuncu ve 5 bot bu aynı hız limitlerini ve enerji kurallarını kullanır.
        const RACE_ROUTE_TOTAL_ARC_LENGTH = raceRouteCurve.getLength();
        const WORLD_UP_VECTOR = new THREE.Vector3(0, 1, 0);
        // MAP2-01: separate closed track. Original Map1/Map4 curve never mutated.
        const MAP2_DISTANCE=175000;
        const MAP2_ARRIVAL_END=45000;
        // Temporary Map2 tempo. Internal flight speeds stay in the pilot's reference units.
        const MAP2_SPEED_MULTIPLIER=3;
        function raceFlightScale(){return map2Active()?MAP2_SPEED_MULTIPLIER:1;}
        function displayRaceSpeed(referenceSpeed){return referenceSpeed*SPEED_DISPLAY_SCALE*raceFlightScale();}
        const MAP2_SEGMENTS=Object.freeze([
            {from:0,to:.05,kind:'LINK'},
            {from:.05,to:.20,kind:'FAST'},
            {from:.20,to:.55,kind:'TECH'},
            {from:.55,to:.65,kind:'FAST'},
            {from:.65,to:1,kind:'TECH'}
        ]);
        function map2Active(){return state.activeMap===MAP_MODES.MAP2;}
        function map2Segment(d){const u=THREE.MathUtils.clamp(d/MAP2_DISTANCE,0,1);return MAP2_SEGMENTS.find(s=>u>=s.from&&u<s.to)||MAP2_SEGMENTS[4];}
        const MAP2_SPEEDWAY = Object.freeze({
            from: MAP2_SEGMENTS[3].from * MAP2_DISTANCE,
            to: MAP2_SEGMENTS[3].to * MAP2_DISTANCE
        });
        const MAP2_FINALE_FROM=149000,MAP2_ARENA_FROM=162550;
        const MAP2_WORKS_DISTRICTS=[
            [54200,'quarry'],[65200,'cargo'],[73500,'cooling'],
            [82200,'forge'],[90200,'locks'],[MAP2_SPEEDWAY.from,'power']
        ];
        const MAP2_CIVIC_DISTRICTS=[[124900,'viaduct'],[138200,'archive'],[MAP2_FINALE_FROM,'terrace']];
        const MAP2_FRONTAGE_DISTRICTS=[
            [MAP2_ARRIVAL_END,'arrival'],...MAP2_WORKS_DISTRICTS,[MAP2_SPEEDWAY.to,'speedway'],
            ...MAP2_CIVIC_DISTRICTS,[MAP2_ARENA_FROM,'observatory'],[MAP2_DISTANCE,'stadium']
        ];
        function map2FrontageDistrictAt(distance,offset=0){
            const d=((distance+offset)%MAP2_DISTANCE+MAP2_DISTANCE)%MAP2_DISTANCE;
            return MAP2_FRONTAGE_DISTRICTS.find(([end])=>d<end)[1];
        }
        function map2SpeedwayWidth(progress) {
            const {from,to}=MAP2_SPEEDWAY;
            if(progress<=from || progress>=to)return 0;
            return THREE.MathUtils.smoothstep(progress,from,from+2300) *
                (1-THREE.MathUtils.smoothstep(progress,to-3500,to));
        }
        function map2LateralScale(progress) {
            return 2 + map2SpeedwayWidth(progress);
        }
        const map2RouteCurve=(()=>{
            const points=[[0,0],[0,-2],[0,-10],[0,-19],[1,-20],[7,-20],[8,-19],[8,-15],
                [13,-15],[14,-14],[14,-8],[14,-3],[13,-2],[7,-2],[7,2],[6,3],[1,3],[0,2]]
                .map(([x,z])=>new THREE.Vector3(x,0,z));
            const c=new THREE.CatmullRomCurve3(points,true,'centripetal',.5);
            c.arcLengthDivisions=6000;c.updateArcLengths();
            const scale=RACE_ROUTE_TOTAL_ARC_LENGTH*3.5/c.getLength();
            points.forEach(p=>p.multiplyScalar(scale));
            c.updateArcLengths();return c;
        })();

        function getRaceFrameAtDistance(distance) {
            return sampleRaceFrame(map2Active()?map2RouteCurve:raceRouteCurve, RACE_ROUTE_NOMINAL_DISTANCE, distance);
        }

        // Explicit curve and distance scale: callers need not switch the active map.
        function sampleRaceFrame(curve, nominalDistance, distance) {
            const clampedDist = THREE.MathUtils.clamp(Number(distance) || 0, 0, nominalDistance);
            const u = clampedDist / nominalDistance;

            // Gerçek eğri uzunluğu (arc-length) parametresi üzerinden örnekleme
            const center = curve.getPointAt(u);
            const tangent = curve.getTangentAt(u).normalize();

            // İleri yöne ve dünya yukarı yönüne dik normalize sağ vektör (tangent x worldUp)
            const right = new THREE.Vector3().crossVectors(tangent, WORLD_UP_VECTOR);
            if (right.lengthSq() < 1e-6) {
                right.set(1, 0, 0);
            } else {
                right.normalize();
            }

            // İleri yöne ve sağ yöne dik normalize yukarı vektör (right x tangent)
            const up = new THREE.Vector3().crossVectors(right, tangent).normalize();

            return { center, tangent, right, up };
        }



