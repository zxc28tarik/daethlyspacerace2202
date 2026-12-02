        // AI-26: Basit öngörülü nişan. Sadece vurulabilir engelleri kilitler.
        // Hareketli asteroitlerin yerel salınım hızını, lazerin uçuş süresi kadar öne taşır.
        function isLaserDestructible(o) {
            return !!o && o.active === true && Number.isFinite(o.durability) && o.durability > 0;
        }
        function predictObstacleAimPoint(o) {
            const pos = o.mesh.position.clone();
            if (!o.moveType || o.moveType === 'STATIC' || o.type) return pos;
            const time = Math.min(0.42, state.pos.distanceTo(pos) / 4550);
            const frame = getRaceFrameAtDistance(o.routeProgress);
            const offsetSpeed = o.motionAmplitude * o.motionRate * Math.cos(o.motionPhase);
            return pos.addScaledVector(frame.right, (o.motionAxisX || 0) * offsetSpeed * time)
                .addScaledVector(frame.up, (o.motionAxisY || 0) * offsetSpeed * time)
                .addScaledVector(frame.tangent, o.moveType === 'APPROACH' ? -(o.approachSpeed || 0) * time : 0);
        }
        function getLaserTargetLabel(o) {
            if (!isLaserDestructible(o)) return 'HEDEF: —';
            const size = o.sizeClass === 'SMALL' ? 'KÜÇÜK ASTEROİT' :
                o.sizeClass === 'MEDIUM' ? 'ORTA ASTEROİT' : 'HAFİF BARİYER';
            return `${size} · ${o.durability}/${o.maxDurability} DAYANIKLILIK`;
        }

        // AI-23: Engel vurma. Işın süpürme + gerçek panel hacmi; rakip gemiler hedef değildir.
        function sweptLaserSphere(from,to,center,radius) {
            const d=to.clone().sub(from);
            const lenSq=d.lengthSq();
            const t=lenSq>1e-10?THREE.MathUtils.clamp(center.clone().sub(from).dot(d)/lenSq,0,1):0;
            const point=from.clone().addScaledVector(d,t);
            return point.distanceToSquared(center)<=(radius*radius)?{t,point}:null;
        }
        function sweptLaserBulkhead(from,to,o) {
            const f=getRaceFrameAtDistance(o.routeProgress);
            const toLocal=p=>{
                const d=p.clone().sub(f.center);
                return [d.dot(f.tangent),d.dot(f.right),d.dot(f.up)];
            };
            const a=toLocal(from),b=toLocal(to),
                  mid=[0,o.laneX,o.laneY],half=[o.halfDepth+2,o.halfX+2,o.halfY+2];
            let enter=0,leave=1;
            for(let k=0;k<3;k++) {
                const delta=b[k]-a[k], lo=mid[k]-half[k],hi=mid[k]+half[k];
                if(Math.abs(delta)<1e-8){if(a[k]<lo||a[k]>hi)return null;continue;}
                const t0=(lo-a[k])/delta,t1=(hi-a[k])/delta;
                enter=Math.max(enter,Math.min(t0,t1));
                leave=Math.min(leave,Math.max(t0,t1));
                if(enter>leave)return null;
            }
            return {t:enter,point:from.clone().lerp(to,enter)};
        }
        function findObstacleLaserImpact(from,to) {
            // Kaba rota aralığı filtresi sayesinde sahnedeki yüzlerce obje her seferinde ayrıntılı test edilmez.
            let best=null;
            const frame=getRaceFrameAtDistance(state.routeProgress);
            const alongFrom=from.clone().sub(state.pos).dot(frame.tangent);
            const alongTo=to.clone().sub(state.pos).dot(frame.tangent);
            const lo=state.routeProgress+Math.min(-80,alongFrom,alongTo)-120;
            const hi=state.routeProgress+Math.max(1400,alongFrom,alongTo)+180;
            const record=(o,test)=>{
                if(!test || best && test.t>=best.t)return;
                best={obstacle:o,t:test.t,point:test.point};
            };
            for(const a of asteroids){
                if(!a.active || a.routeProgress<lo || a.routeProgress>hi)continue;
                record(a,sweptLaserSphere(from,to,a.mesh.position,a.radius+1.5));
            }
            for(const o of staticObstacles){
                if(!o.active || o.routeProgress<lo || o.routeProgress>hi)continue;
                if(o.type==='WRECK_BOX') record(o,sweptLaserBulkhead(from,to,o));
                else record(o,sweptLaserSphere(from,to,o.mesh.position,o.radius+1.5));
            }
            return best;
        }
        // AI-26: Parçacık yerine gerçek, dönen metal/kaya kırıkları. Tekrar oynama ve
        // bellek güvenliği için paylaşılan geometri, paylaşılan materyal ve sert üst sınır.
        const obstacleShardGroup = new THREE.Group();
        scene.add(obstacleShardGroup);
        const obstacleShardGeometry = new THREE.TetrahedronGeometry(1, 0);
        const obstacleShardMats = [
            new THREE.MeshBasicMaterial({ color: 0x9ad7e4 }),
            new THREE.MeshBasicMaterial({ color: 0x77798b }),
            new THREE.MeshBasicMaterial({ color: 0xffad6d })
        ];
        const obstacleShards = [];
        // AI-28: Brief three-dimensional scorch pulses make 1/3 and 2/3 HP
        // hits legible at 3,000-5,000 km/s without cluttering the course.
        const laserImpactGroup = new THREE.Group();
        scene.add(laserImpactGroup);
        const laserImpactGeometry = new THREE.RingGeometry(4, 10, 12);
        const laserImpactMaterials = [
            new THREE.MeshBasicMaterial({color:0x79ffff, transparent:true, opacity:0.88, depthWrite:false,side:THREE.DoubleSide}),
            new THREE.MeshBasicMaterial({color:0xffba6a, transparent:true, opacity:0.88, depthWrite:false,side:THREE.DoubleSide})
        ];
        const laserImpacts = [];
