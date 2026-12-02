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
