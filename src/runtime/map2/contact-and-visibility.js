        // MAP2-45: progress-indexed static collision broadphase. The swept
        // narrowphase, damage and original obstacle order remain unchanged.
        const MAP2_CONTACT_BIN=1000;
        let map2ContactIndex=null;
        const map2ContactPrevious=new Map();
        const map2ContactStats={queries:0,fullScanCandidates:0,indexCandidates:0,maxCandidates:0};
        function map2BuildContactIndex(){
            const bins=new Map(),order=new Map(),dynamic=[];
            map2Obstacles.forEach((o,i)=>{
                order.set(o,i);
                if(o.moveType!=='STATIC'||!Number.isFinite(o.routeProgress)){
                    dynamic.push(o);return;
                }
                const half=o.type==='WRECK_BOX'?o.halfDepth:o.radius;
                if(!Number.isFinite(half)){dynamic.push(o);return;}
                const first=Math.floor((o.routeProgress-half)/MAP2_CONTACT_BIN);
                const last=Math.floor((o.routeProgress+half)/MAP2_CONTACT_BIN);
                for(let bin=first;bin<=last;bin++){
                    if(!bins.has(bin))bins.set(bin,[]);
                    bins.get(bin).push(o);
                }
            });
            map2ContactIndex={bins,order,dynamic,length:map2Obstacles.length};
            return map2ContactIndex;
        }
        function map2ContactCandidates(previous,current,radius,shipId=null){
            if(!map2ContactIndex||map2ContactIndex.length!==map2Obstacles.length)
                map2BuildContactIndex();
            const index=map2ContactIndex;
            const low=Math.min(previous.routeProgress,current.routeProgress)-radius-8;
            const high=Math.max(previous.routeProgress,current.routeProgress)+radius+8;
            if(!Number.isFinite(low)||!Number.isFinite(high))return map2Obstacles;
            const result=new Set(index.dynamic);
            for(let i=Math.floor(low/MAP2_CONTACT_BIN);i<=Math.floor(high/MAP2_CONTACT_BIN);i++)
                for(const o of index.bins.get(i)||[])result.add(o);
            // Keep last-frame contacts so the existing leave-contact semantics
            // work even when the ship moves into a completely different bin.
            if(shipId!==null)for(const o of map2ContactPrevious.get(shipId)||[])
                if(index.order.has(o))result.add(o);
            const list=Array.from(result).sort((a,b)=>index.order.get(a)-index.order.get(b));
            map2ContactStats.queries++;
            map2ContactStats.fullScanCandidates+=map2Obstacles.length;
            map2ContactStats.indexCandidates+=list.length;
            map2ContactStats.maxCandidates=Math.max(map2ContactStats.maxCandidates,list.length);
            return list;
        }
        function activeCourseObstacles(){return map2Active()?map2Obstacles:staticObstacles;}
        function activeCourseItems(){return map2Active()?map2Items:itemBoxes;}
        function map2UpdateVisibility(progress){
            map2CourseGroup.visible=map2Active();
            if(!map2Active())return;
            const windowStart=progress-2400,windowEnd=progress+9000;
            for(const g of map2Sections){
                const from=g.userData.architectureFrom??g.userData.from;
                const to=g.userData.architectureTo??g.userData.to;
                g.visible=(to>=windowStart&&from<=windowEnd)||
                    (to>=windowStart-MAP2_DISTANCE&&from<=windowEnd-MAP2_DISTANCE)||
                    (to>=windowStart+MAP2_DISTANCE&&from<=windowEnd+MAP2_DISTANCE);
            }
            finishGateGroup.visible=false;
            map2FinishPortal.visible=progress>=MAP2_DISTANCE-4000;
        }

        function map2WarmCourseGpu(){
            // Use the race's own meshes, lighting and output encoding so the first
            // view of a district can reuse the same GPU buffers and shader programs.
            const target=new THREE.WebGLRenderTarget(1,1);
            target.texture.encoding=renderer.outputEncoding;
            const previousTarget=renderer.getRenderTarget();
            const show=[...map2Sections,map2FinishPortal].filter(object=>!object.visible);
            const uncull=[];
            try{
                for(const object of show)object.visible=true;
                scene.traverseVisible(object=>{
                    if((object.isMesh||object.isLine||object.isPoints||object.isSprite)&&object.frustumCulled){
                        object.frustumCulled=false;
                        uncull.push(object);
                    }
                });
                renderer.setRenderTarget(target);
                // Warm the course geometry and materials only; no patrol shader or light.
                renderRaceFrame();
                renderer.readRenderTargetPixels(target,0,0,1,1,new Uint8Array(4));
            }finally{
                renderer.setRenderTarget(previousTarget);
                for(const object of uncull)object.frustumCulled=true;
                for(const object of show)object.visible=false;
                target.dispose();
            }
        }

