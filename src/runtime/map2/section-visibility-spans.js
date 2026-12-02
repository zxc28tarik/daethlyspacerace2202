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

