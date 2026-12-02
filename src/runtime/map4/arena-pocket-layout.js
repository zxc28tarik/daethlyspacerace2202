        // H4-CITY01: three combat pockets within the 60-second navigable city sphere.
        // The 8 shared fighters still require REAL physical projectile hits.
        // Slots 3 and 7 are elites assigned to the dangerous defense wing.
        const H4_ARENA_POCKETS=Object.freeze([
            {id:'CENTER',name:'ACIK MERKEZ',side:0,altitude:120,
                minAhead:330,maxAhead:890,rangeX:310,rangeY:165,slots:[0,1,2]},
            {id:'WRECK',name:'KRUVAZOR ENKAZI',side:-1250,altitude:300,
                minAhead:380,maxAhead:1140,rangeX:255,rangeY:195,slots:[4,5,6]},
            {id:'DEFENSE',name:'ELIT SAVUNMA HATTI',side:1250,altitude:380,
                minAhead:470,maxAhead:1300,rangeX:330,rangeY:215,slots:[3,7]}
        ]);
        const h4ArenaWarfrontGroups=[];
        const h4ArenaWarfrontStats={geometryCount:0,groups:0,byPocket:[0,0,0]};
        function h4ArenaPocketForSlot(slot) {
            return H4_ARENA_POCKETS.find(p=>p.slots.includes(slot))||H4_ARENA_POCKETS[0];
        }
        function h4ArenaPocketForLane(laneX) {
            if(laneX<-570)return H4_ARENA_POCKETS[1];
            if(laneX>570)return H4_ARENA_POCKETS[2];
            return H4_ARENA_POCKETS[0];
        }

