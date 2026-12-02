        function buildMap2CourseSections(guideMat) {
            for(let from=0;from<MAP2_DISTANCE;from+=MAP2_SECTION_LENGTH){
                const section=new THREE.Group();const to=Math.min(MAP2_DISTANCE,from+MAP2_SECTION_LENGTH);
                section.userData.from=from;section.userData.to=to;
                // MAP2-27: the real buildings define TECH, not continuous painted rails.
                // Retain the original rails only in non-TECH sectors, split exactly at boundaries.
                for(const seg of MAP2_SEGMENTS){
                    if(seg.kind==='TECH')continue;
                    const start=Math.max(from,seg.from*MAP2_DISTANCE);
                    const end=Math.min(to,seg.to*MAP2_DISTANCE);
                    if(end-start<1)continue;
                    for(const side of [-1,1]){
                        const pts=[];
                        const append=d=>{
                            const f=getRaceFrameAtDistance(d);
                            pts.push(f.center.clone().addScaledVector(f.right,side*355).addScaledVector(f.up,-205));
                        };
                        for(let d=start;d<end;d+=125)append(d);
                        append(end);
                        const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),guideMat);
                        line.name='MAP2_OPEN_SECTOR_GUIDE';
                        line.userData={map2OpenSectorGuide:true,from:start,to:end,kind:seg.kind};
                        section.add(line);
                    }
                }
                map2Sections.push(section);map2CourseGroup.add(section);
            }
        }

        function extendMap2ArchitectureVisibilitySpans() {
            const sectionSet=new Set(map2Sections);
            const extend=(obj,from,to)=>{
                let owner=obj;
                while(owner&&!sectionSet.has(owner))owner=owner.parent;
                if(!owner||!Number.isFinite(from)||!Number.isFinite(to))return;
                owner.userData.architectureFrom=Math.min(owner.userData.architectureFrom??owner.userData.from,from);
                owner.userData.architectureTo=Math.max(owner.userData.architectureTo??owner.userData.to,to);
            };
            const roots=map2ExactBuildingRoots();
            for(const root of roots){
                const d=root.userData.map2TargetDistance;
                if(!Number.isFinite(d))continue;
                extend(root,root.userData.map2ThroughEntrance??d,root.userData.map2ThroughExit??d);
            }
            for(const obstacle of map2Obstacles){
                if(!obstacle.map2BuildingDerived)continue;
                const d=obstacle.routeProgress,half=obstacle.halfDepth||0;
                extend(obstacle.mesh,d-half,d+half);
            }
            map2VisualStageStats.architectureExtendedSections=map2Sections.filter(g=>
                (g.userData.architectureFrom??g.userData.from)<g.userData.from||
                (g.userData.architectureTo??g.userData.to)>g.userData.to).length;


        }

