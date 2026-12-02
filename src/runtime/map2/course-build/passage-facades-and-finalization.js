

            queueMicrotask(()=>queueMicrotask(()=>queueMicrotask(()=>{
                map2SealWideUrbanEscapePaths();
                map2ClearDistrict(firstTechnicalStart,96250);
                buildTransferDistrict(districtContext);
                buildIndustrialWorks(districtContext);
                map2ClearDistrict(MAP2_SPEEDWAY.to,MAP2_DISTANCE);
                buildFinalCity(districtContext);
                map2BuildPassageFacades(facilities,architectureSurfaces);
                buildOrbitalTerminals(architectureSurfaces,firstTechnicalStart,roadSurfaceY);
                map2FinishDistricts(MAP2_SPEEDWAY.to,MAP2_DISTANCE);
                map2FinishDistricts(firstTechnicalStart,96250);
            })));

            window.starbladeMap2Layout={distance:MAP2_DISTANCE,actualArc:map2RouteCurve.getLength(),
                map1Arc:RACE_ROUTE_TOTAL_ARC_LENGTH,segments:MAP2_SEGMENTS,structures:map2Obstacles.length,
                gates:map2Gates.length,items:map2Items.length,gateKinds:gateKinds.slice(),kitCounts:kitCounts.slice(),openings:map2Gates.reduce((n,g)=>n+g.openings.length,0),apertureGuides:apertureGuideCount,
                visualStage:{...map2VisualStageStats},
                closure:map2RouteCurve.getPointAt(0).distanceTo(map2RouteCurve.getPointAt(1))};
        }

