        function map2BuildCourse(){
            if(map2Sections.length)return;
            buildMap2CityPanorama();
            const roadSurfaceY=-BOUNDARY_RULES.maxRadius-34;
            const firstTechnicalStart=MAP2_SEGMENTS[2].from*MAP2_DISTANCE;
            const architectureSurfaces=map2ArchitectureSurfaces();
            const facilities=map2FacilityDesigns();
            const equipmentShell=new THREE.MeshStandardMaterial({
                color:0x798590,map:architectureSurfaces.metal,metalness:.38,roughness:.64
            });
            const guideMat=new THREE.LineBasicMaterial({color:0x95b4b5,transparent:true,opacity:.55});
            const deckMat=H4_MATERIALS.wall;
            buildMap2CourseSections(guideMat);

            // MAP2-13: exact copies of the FINAL Map4 W05 industrial stations.
            // The archived model library preserves original source geometry and materials.
            const map2ExactMap4Sources=map2IndependentLibrary.stations.slice(0,6);
            if(map2ExactMap4Sources.length!==6)
                throw new Error('MAP2-13 requires six final Map4 industrial station groups');
            const map2CloneExactMap4Station=(...args)=>map2CloneStationFromSources(map2ExactMap4Sources,...args);

            // All Map2 archived model-copy implementations live in map2/model-reuse.js.

            window.starbladeMap2BuildingPassageAt=map2BuildingPassageAt;

            const visualKit=createMap2CourseVisualKit();
            buildMap2IndustrialScenery(roadSurfaceY,visualKit);
            placeMap2ArchivedBuildings(map2CloneExactMap4Station);
            const gateKit=createMap2LegacyGateKit(visualKit);
            buildMap2LegacyGateLayout(deckMat,gateKit,visualKit);

            // MAP2-20: close the multi-kilometre gaps first. Existing Map4
            // complexes are re-spaced into two continuous TECH building chains.
            map2CompactBuildingRoadChains();

            // MAP2-21: replace the uniform repeated rhythm with authored sequences
            // built only from the existing real Map4 groups.
            map2ArrangeAuthoredBuildingSequences();

            // MAP2-22: insert genuine Map4 stations between adjacent authored
            // building beats so the visible road hands off building-to-building.
            map2AddTransitionBuildingHandoffs(map2CloneExactMap4Station);

            // MAP2-24: pull each real W05 handoff shell onto the midpoint corridor
            // between its two neighbouring core complexes. Core buildings stay put,
            // so authored macro turns survive while micro-gaps become one canyon.
            map2LinkTransitionCanyons();

            // MAP2-23: rotate complete real building shells toward the next opening.
            // This removes the parallel/roadside-building read and creates connected
            // architectural canyons without altering source geometry or materials.
            map2AlignArchitecturalHandoffs();

            // MAP2-19: after canyon linking + architectural orientation, re-scan each
            // real shell and place the route through its actual surviving opening.
            map2OrganizeBuildingsAsRoad();

            // MAP2-25: expand each suitable real complex from a single centre
            // aperture into entrance/interior/exit route anchors before physics is
            // derived, so collision preservation follows the real through-building tube.
            map2BuildThroughBuildingRouteModules();

            // MAP2-26: fill the remaining long/violent EXIT->ENTRY handoffs with
            // exact Map4 W05 buildings, then turn those buildings into real
            // entrance/interior/exit modules as well.
            map2AddLongIndustrialBuildingBridges(map2CloneExactMap4Station);

            // MAP2-25: remove obsolete generic road obstacles that conflict with
            // the now-denser real building route before deriving Map4 collision.
            map2RetireLegacyObstaclesOnBuildingRoute();

            map2RetireLegacyRoadVisuals();

            // MAP2-28: turn the longest real Map4 building chains into authored
            // architectural chicanes. The established MAP2-19 building-road groups
            // remain the authoritative backbone; we relocate whole real complexes,
            // then propagate the same smooth displacement into every through-building
            // and bridge module between them. No placeholder road/building is created.
            map2AuthorArchitecturalChicaneChains();

            // MAP2-29B: modular structural ground
            // MAP2-29: grounded architectural route.
            // The copied Map4 buildings are no longer allowed to hover around a
            // straight visual road. Their own local structural bases define a
            // smoothed ground profile; small vertical corrections seat each complex
            // onto that profile, while short industrial foundation/connector slabs
            // fill only the architecture-to-architecture handoffs. This is NOT a
            // replacement asphalt ribbon: the buildings remain the route.
            map2GroundArchitecturalRoute(visualKit.map2VisualMats);


            // MAP2-35: architectural decision sightlines.
            // Multi-route choices must read from the architecture itself, not from
            // floating arrows or a painted road. After the full course exists, toe
            // the real Map4 shells framing SPLIT_GATE / MULTI_HUB complexes slightly
            // outward. Every accepted change must preserve ALL validated branches.

            // MAP2-34: controlled architectural chaos
            // MAP2-32/33: building roles and playable multi-passage complexes
            // MAP2-30/31: systematic building blocks and real gap classification.
            // The first long TECH chain is the golden sector. We segment its REAL Map4
            // architecture into irregular 600–1600-ish metre design blocks, then scan
            // the actual copied geometry for distinct pilot-sized openings. Systematic
            // structure protects playability; authored CHAOS blocks deliberately break
            // cadence/symmetry so the industrial city never becomes a sterile pattern.
            map2BuildBuildingGapBlockSystem();

            // MAP2-32/33: building roles and playable multi-passage complexes.
            // MAP2-30 found candidate gaps from real Map4 geometry. This pass turns
            // those candidates into design roles and rejects any alternative whose
            // entry->opening->exit tube is not collision-free in the actual copied
            // architecture. No fake second or third lane is manufactured.
            map2BuildPlayableGapComplexes();

            // MAP2-34: controlled architectural chaos.
            // Chaos means real Map4 complexes stop sitting at neat parallel angles,
            // NOT that collision/navigation becomes random. We skew complete building
            // shells around their existing grounded footprint, refresh their derived
            // physics, and automatically revert any skew that closes the real route.
            // Defer until map2BuildCourse finishes so all derived physics, supports
            // and route structures are guaranteed to exist.
            queueMicrotask(()=>map2AuthorControlledChaos());

            // MAP2-36/37: architectural ground rhythm and measured route costs.

            queueMicrotask(()=>map2ShapeDecisionSightlines());

            // MAP2-39: sector-by-sector architectural propagation.

            queueMicrotask(()=>map2RefineGapGroundAndCosts());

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
            extendMap2ArchitectureVisibilitySpans();

            // MAP2-41: continuous world terrain and real Map4 city frontage.
            // World surface is not a race road. All architecture remains above it.
            map2BuildWorldCity(architectureSurfaces,facilities);

            // MAP2-42: rebuild the widened TECH course as a real urban canyon.
            // MAP2-41 doubled lateral freedom, so the old centre architecture could
            // be bypassed through empty side space. Reuse ORIGINAL Map4 city meshes
            // as a near frontage inside the new width; collision is an aggregate of
            // those continuously overlapping buildings, never an invisible guide line.
            map2BuildWideUrbanCourse(architectureSurfaces,facilities);

            // MAP2-42 final reconciliation. Some alternate passages are authored by
            // deferred architectural passes after the initial frontage placement.
            // Recheck against the FINAL branch graph, push a conflicting aggregate
            // collider outward when possible, otherwise remove only that collider.
            // Visual Map4 frontage remains continuous either way.
            queueMicrotask(()=>queueMicrotask(()=>map2ReconcileWideUrbanPassages()));

            // MAP2-44: keep the doubled-width course genuinely architectural.
            // The near Map4 frontage already defines the usable TECH corridor, but
            // its aggregate collision boxes used to stop just short of the doubled
            // soft boundary. A pilot could therefore slip around the OUTSIDE of a
            // visible building row. Preserve every inner face (so the road never
            // becomes narrow again) and extend only the outer face beyond the
            // reachable envelope. Final primary/alternate routes are checked with a
            // conservative player-sized radius before the shell is sealed.
            const districtSolid=createMap2DistrictSolid(architectureSurfaces);
            const districtContext={facilities,equipmentShell,districtSolid,
                map2VisualMats:visualKit.map2VisualMats,
                addVisualBlock:visualKit.addVisualBlock,addVisualPipe:visualKit.addVisualPipe};
            scheduleMap2FinalDistricts({firstTechnicalStart,districtContext,facilities,architectureSurfaces,roadSurfaceY});

            window.starbladeMap2Layout={distance:MAP2_DISTANCE,actualArc:map2RouteCurve.getLength(),
                map1Arc:RACE_ROUTE_TOTAL_ARC_LENGTH,segments:MAP2_SEGMENTS,structures:map2Obstacles.length,
                gates:map2Gates.length,items:map2Items.length,gateKinds:gateKit.gateKinds.slice(),kitCounts:gateKit.kitCounts.slice(),openings:map2Gates.reduce((n,g)=>n+g.openings.length,0),apertureGuides:gateKit.apertureGuideCount,
                visualStage:{...map2VisualStageStats},
                closure:map2RouteCurve.getPointAt(0).distanceTo(map2RouteCurve.getPointAt(1))};
        }

