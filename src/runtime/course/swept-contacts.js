        // AI-33: Süpürmeli çarpışma, yüksek hızda tek kare içinde geçilen nesneleri
        // algılar. Kutu köşelerinde eksenlere genişletilmiş AABB yerine gerçek
        // "küre merkezinin kutuya en yakın uzaklığı" kullanılır.
        function courseSegmentSphereImpact(o, previous, current, shipRadius) {
            const x0=previous.routeProgress-o.routeProgress;
            const y0=previous.laneX-o.laneX, z0=previous.laneY-o.laneY;
            const dx=current.routeProgress-previous.routeProgress;
            const dy=current.laneX-previous.laneX, dz=current.laneY-previous.laneY;
            const len2=dx*dx+dy*dy+dz*dz;
            const t=len2>1e-10?THREE.MathUtils.clamp(-(x0*dx+y0*dy+z0*dz)/len2,0,1):0;
            const x=x0+dx*t,y=y0+dy*t,z=z0+dz*t;
            return x*x+y*y+z*z <= (o.radius+shipRadius)**2 ? t : null;
        }
        function movingCourseTouch(rock, prevShip, nowShip, shipRadius) {
            const prevRock = rock.prevCourse || rock;
            const x0=prevShip.routeProgress-prevRock.routeProgress;
            const y0=prevShip.laneX-prevRock.laneX;
            const z0=prevShip.laneY-prevRock.laneY;
            const x1=nowShip.routeProgress-rock.routeProgress;
            const y1=nowShip.laneX-rock.laneX;
            const z1=nowShip.laneY-rock.laneY;
            const dx=x1-x0,dy=y1-y0,dz=z1-z0;
            const lenSq=dx*dx+dy*dy+dz*dz;
            const t=lenSq>1e-10?THREE.MathUtils.clamp(-(x0*dx+y0*dy+z0*dz)/lenSq,0,1):0;
            const cx=x0+dx*t,cy=y0+dy*t,cz=z0+dz*t;
            return cx*cx+cy*cy+cz*cz <= (rock.radius+shipRadius)**2;
        }
        function courseSegmentBoxImpact(o, previous, current, shipRadius) {
            // 3B çizgi parçası ile gerçek AABB arasındaki en küçük kare uzaklık.
            // Her eksenin kutu yüzeyini kestiği t değerlerinde parçaladığımız
            // fonksiyon konveks ve parça-parça ikinci derecedir: köşe hayalet
            // çarpışmalarını ve hızlı tünellemeyi birlikte ortadan kaldırır.
            const dims=[
                [previous.routeProgress-o.routeProgress,current.routeProgress-o.routeProgress,o.halfDepth],
                [previous.laneX-o.laneX,current.laneX-o.laneX,o.halfX],
                [previous.laneY-o.laneY,current.laneY-o.laneY,o.halfY]
            ];
            const cuts=[0,1];
            for(const [a,b,h] of dims){
                const delta=b-a;
                if(Math.abs(delta)<1e-10)continue;
                for(const edge of [-h,h]){
                    const t=(edge-a)/delta;
                    if(t>0 && t<1) cuts.push(t);
                }
            }
            cuts.sort((a,b)=>a-b);
            let bestDistSq=Infinity, bestT=0;
            const evalDist=(t)=>{
                let sum=0;
                for(const [a,b,h] of dims){
                    const v=a+(b-a)*t;
                    const outside=Math.max(0,Math.abs(v)-h);
                    sum+=outside*outside;
                }
                if(sum<bestDistSq){bestDistSq=sum;bestT=t;}
            };
            evalDist(0);evalDist(1);
            for(let i=0;i<cuts.length-1;i++){
                const lo=cuts[i],hi=cuts[i+1];
                if(hi-lo<1e-10)continue;
                const mid=(lo+hi)*0.5;
                let quadratic=0,linear=0;
                for(const [a,b,h] of dims){
                    const slope=b-a, v=a+slope*mid;
                    const offset=v>h?a-h:v< -h?a+h:null;
                    if(offset===null)continue;
                    quadratic+=slope*slope;
                    linear+=offset*slope;
                }
                const t=quadratic>1e-10?THREE.MathUtils.clamp(-linear/quadratic,lo,hi):lo;
                evalDist(t);
            }
            return bestDistSq <= shipRadius*shipRadius+1e-7 ? bestT : null;
        }
        function courseSegmentImpact(o, previous, current, shipRadius) {
            return o.type==='WRECK_BOX' ? courseSegmentBoxImpact(o,previous,current,shipRadius) :
                courseSegmentSphereImpact(o,previous,current,shipRadius);
        }
        function courseSegmentTouch(o, prev, current, shipRadius) {
            return courseSegmentImpact(o,prev,current,shipRadius)!==null;
        }
        // Aynı geçidin iki farklı paneli veya panel + asteroit, tek karede
        // art arda kalkanı tüketmesin. Oyuncu ve bütün AI için aynı 0.65 sn.
        const COURSE_IMPACT_GRACE = 0.65;
        function registerCourseImpact(ship) {
            const last = ship.lastCourseImpactAt === undefined ? -Infinity : ship.lastCourseImpactAt;
            if (state.raceTime-last < COURSE_IMPACT_GRACE) return false;
            ship.lastCourseImpactAt=state.raceTime;
            return true;
        }
