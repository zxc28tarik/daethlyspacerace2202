        function scheduleMap2FinalDistricts({firstTechnicalStart,districtContext,facilities,architectureSurfaces,roadSurfaceY}) {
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

        }

