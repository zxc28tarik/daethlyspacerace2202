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

