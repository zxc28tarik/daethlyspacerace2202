            // MAP2-40: full-course architectural rhythm.

            queueMicrotask(()=>map2PropagateArchitecturalSectors());
            queueMicrotask(()=>map2FinalizeArchitecturalRhythm());




            // MAP2-18: only after all authored gates and original physical solids
            // exist, derive collision directly from the visible Map4 building meshes.
            // This ordering lets the real buildings act as obstacles without
            // accidentally sealing the intended gate apertures.
            map2BuildPhysicalMap4BuildingObstacles();

            // MAP2-27: now that replacement Map4 collision exists, remove the old
            // CITY_TURN central-road scaffolding and artificial corner guides only
            // where long real-building chains have physically taken over.
            map2RetireLegacyCentralRoadScaffolding();

            // MAP2-27: the render sector is now the union of the original
            // chunk and the real building module/collider spans it contains.
            // A long building must not vanish while a pilot is still inside.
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


