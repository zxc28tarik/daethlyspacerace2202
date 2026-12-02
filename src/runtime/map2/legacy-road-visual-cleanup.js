        const map2RetireLegacyRoadVisuals=()=>{
            const modules=window.starbladeMap2ThroughRoute.modules;
            const chains=window.starbladeMap2LongBuildingChains.chains||[];
            const covered=d=>modules.some(m=>d>=m.entrance.distance-240&&d<=m.exit.distance+240)||
                chains.some(c=>c.span>=10000&&d>=c.from&&d<=c.to);
            const counts={deck:0,tunnel:0,secondary:0,total:0,retainedOpenDeck:0};
            const retired=[];
            const tunnel=/^MAP2_(?:GATE_SHELL_|HANGAR_RIB_|HANGAR_TOWER_|GANTRY_PIPE_|GANTRY_PYLON_|DUAL_FACTORY_MASS_|DUAL_TANK_|DUAL_PIPE_|SLOT_FIN_|SLOT_MACHINE_|SLOT_CROWN_|VISUAL_TRUSS_|CHOKE_WALL_|TURN_FRAME_|TURN_TOWER_)/;
            const secondary=/^MAP2_(?:VISUAL_STACK_|PIPE_|TANK_|ROOF_UNIT_|ROOF_VENT_|CATWALK_|CATWALK_SUPPORT_)/;
            for(const section of map2Sections){
                for(const root of section.children.slice()){
                    if(!root.userData?.map2VisualOnly)continue;
                    const d=root.userData.map2Distance;
                    if(!Number.isFinite(d))continue;
                    const deck=root.name.startsWith('MAP2_VISUAL_DECK_');
                    if(map2Segment(d).kind!=='TECH'){
                        if(deck)counts.retainedOpenDeck++;
                        continue;
                    }
                    let kind=null;
                    if(deck)kind='deck';
                    else if(covered(d)&&tunnel.test(root.name))kind='tunnel';
                    else if(covered(d)&&secondary.test(root.name))kind='secondary';
                    if(!kind)continue;
                    // These are non-colliding helper groups; detach the complete
                    // group, not individual meshes, so no ghost visual remains.
                    retired.push({name:root.name,d,kind});
                    section.remove(root);
                    counts[kind]++;counts.total++;
                }
            }
            window.starbladeMap2LegacyRoadCleanup={...counts,retired};
            Object.assign(map2VisualStageStats,{
                retiredRoadDecks:counts.deck,retiredFakeTunnels:counts.tunnel,
                retiredSecondaryRoadVisuals:counts.secondary,
                retiredLegacyRoadVisuals:counts.total,retainedOpenRoadDecks:counts.retainedOpenDeck
            });
        };

