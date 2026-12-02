        // MAP2-01: new scene root and lists, Map4 model/material kit reused without modifying it.
        const map2CourseGroup=new THREE.Group();
        const map2FinishPortal=new THREE.Group();
        map2FinishPortal.name='MAP2_FINISH_PORTAL';
        map2FinishPortal.visible=false;
        map2CourseGroup.add(map2FinishPortal);
        map2CourseGroup.name='MAP2_KEEP_IT_LOW_COURSE';map2CourseGroup.visible=false;scene.add(map2CourseGroup);
        const MAP2_SECTION_LENGTH=2500;
        // Shared runtime state. Keep existing external QA/diagnostic names as live aliases.
        const map2CourseData=Object.create(null);
        for(const [field,externalName] of [
            ['buildingRoad','starbladeMap2BuildingRoad'],
            ['throughRoute','starbladeMap2ThroughRoute'],
            ['buildingColliders','starbladeMap2BuildingColliders'],
            ['playablePassages','starbladeMap2PlayablePassages'],
            ['fullGapSystem','starbladeMap2FullGapSystem'],
            ['gapBlockSystem','starbladeMap2GapBlockSystem']
        ]){
            map2CourseData[field]=window[externalName];
            Object.defineProperty(window,externalName,{
                configurable:true,enumerable:true,
                get:()=>map2CourseData[field],
                set:value=>{map2CourseData[field]=value;}
            });
        }
        const map2Obstacles=[],map2Items=[],map2Gates=[],map2Sections=[];
        let map2CourseGpuReady=false;
        let map2CourseWarming=false;
        renderer.domElement.addEventListener('webglcontextrestored',()=>{map2CourseGpuReady=false;});
        const map2VisualStageStats={deckSlabs:0,sideBlocks:0,stacks:0,trusses:0,fastMarkers:0,pipeRuns:0,tanks:0,roofUnits:0,catwalks:0,signals:0,gateDetails:0,chokeWalls:0,turnFrames:0,silhouetteTowers:0,rooflineRails:0,safeApertureLights:0,exactMap4StationClones:0,exactMap4Meshes:0,exactMap4CityDistrictClones:0,exactMap4CityMeshes:0,exactMap4LandmarkClones:0,exactMap4LandmarkMeshes:0,exactMap4CorridorClusters:0,exactMap4CorridorMeshes:0,exactMap4IndustrialVisualParts:0,exactMap4IndustrialVisualMeshes:0,map4BuildingColliders:0,map4BuildingColliderBins:0,map4BuildingCenterBlocks:0,map4BuildingSideBlocks:0,map4BuildingOverheads:0,routeBuildingGroups:0,routeBuildingShells:0,routeBuildingApertures:0,routeBuildingShifted:0,routeBuildingMaxShift:0,routeBuildingFramedApertures:0,chainCompactedGroups:0,chainLongitudinalMoves:0,chainMaxShift:0,chainMaxGapBefore:0,chainMaxGapAfter:0,authoredSequences:0,sequenceReorderedGroups:0,sequenceLaneSwings:0,sequenceVerticalSwings:0,transitionBuildingClones:0,transitionBuildingKnots:0,transitionMaxGapBefore:0,transitionMaxGapAfter:0,architecturalAlignedGroups:0,architecturalYawTurns:0,architecturalMaxYawDeg:0,architecturalFacingPairs:0,canyonLinkedTransitions:0,canyonShiftedTransitions:0,canyonMaxLaneShift:0,canyonPredictedMaxJumpBefore:0,canyonPredictedMaxJumpAfter:0,throughBuildingModules:0,throughBuildingAnchors:0,throughBuildingFramedAnchors:0,throughBuildingDeepModules:0,throughBuildingMaxDepth:0,throughBuildingRouteKnots:0,throughBuildingLegacySafetyRejects:0,throughBuildingRetiredLegacyObstacles:0,longChainBridgeClones:0,longChainBridgeModules:0,longChainBridgeAnchors:0,longChainCoveragePct:0,longChainLongestSpan:0,longChainMaxGapAfter:0,longChainBadLinksAfter:0,legacyRoadTurnsRetired:0,legacyRoadMeshesHidden:0,legacyApertureGuidesHidden:0,legacyRoadObstaclesBefore:0,legacyRoadObstaclesAfter:0,legacyRoadGateObstaclesPreserved:0};
        const MAP2_CITY_PANORAMA_URL = "assets/map2-city-panorama.jpg";
        // MAP2-VIS01/02: optional, purely cosmetic pass. Disabled view exactly
        // retains the pre-pass atlas, model details, and instance color tints.
        const MAP2_VISUAL_POLISH = new URLSearchParams(window.location.search)
            .get('map2VisualPolish') !== 'off';
        window.starbladeMap2VisualPolishEnabled=MAP2_VISUAL_POLISH;
        function buildMap2CityPanorama() {
            const material = new THREE.ShaderMaterial({
                side: THREE.BackSide,
                depthWrite: false,
                uniforms: {panorama: {value: null}},
                vertexShader: [
                    'varying vec2 skyUV;',
                    'void main() {',
                    '    skyUV = uv;',
                    // Keep the panorama aligned to world directions. Camera translation
                    // has no effect on the horizon and it always sits at the far depth.
                    '    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);',
                    '    gl_Position = clip.xyww;',
                    '}'
                ].join('\n'),
                fragmentShader: [
                    'uniform sampler2D panorama;',
                    'varying vec2 skyUV;',
                    'void main() {',
                    '    float u = skyUV.x;',
                    '    float v = clamp(0.49 + (skyUV.y - 0.5) * 1.75, 0.0, 1.0);',
                    '    vec3 sky = texture2D(panorama, vec2(0.04 + 0.92 * u, v)).rgb;',
                    // Blend a short overlap at the wrap. At both sides of the seam
                    // the same pair of texels contributes equally.
                    '    float edge = min(u, 1.0 - u);',
                    '    if (edge < 0.035) {',
                    '        float other = u < 0.5 ? 0.96 + u : u - 0.96;',
                    '        vec3 overlap = texture2D(panorama, vec2(other, v)).rgb;',
                    '        sky = mix(overlap, sky, 0.5 + 0.5 * smoothstep(0.0, 0.035, edge));',
                    '    }',
                    '    gl_FragColor = vec4(sky, 1.0);',
                    '}'
                ].join('\n')
            });
            const dome = new THREE.Mesh(new THREE.SphereGeometry(1,64,32), material);
            dome.name = 'MAP2_CITY_PANORAMA';
            dome.frustumCulled = false;
            dome.visible = false;
            // Draw after opaque buildings so depth testing skips covered pixels.
            dome.renderOrder = 10000;
            map2CourseGroup.add(dome);
            new THREE.TextureLoader().load(MAP2_CITY_PANORAMA_URL, texture => {
                material.uniforms.panorama.value = texture;
                dome.visible = true;
            });
        }


