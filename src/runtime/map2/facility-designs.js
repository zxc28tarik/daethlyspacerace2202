        function map2FacilityDesigns(){
            // An interchange, a quarry or a telescope each has a different roof section.
            // Entries are altitude, outboard center, width, longitudinal offset and depth.
            const boom=[[0,.51,.81,0,.87],[.28,.60,.69,-.04,.73],[.56,.51,.62,.015,.66],
                [.71,.40,.68,.12,.82],[.90,.31,.57,.09,.72],[1,.29,.39,.045,.50]];
            const strata=[[0,.48,.94,.06,.92],[.25,.50,.90,.06,.90],[.31,.56,.72,.015,.83],
                [.58,.61,.63,-.035,.67],[.65,.66,.50,-.08,.61],[.82,.68,.44,-.10,.53],[1,.73,.23,-.15,.36]];
            const customs=[[0,.54,.71,-.03,.65],[.37,.58,.52,-.04,.54],[.53,.51,.93,.07,.94],
                [.76,.49,.97,.08,.96],[.87,.51,.91,.055,.93],[1,.58,.63,.004,.68]];
            const exchanger=[[0,.51,.88,0,.86],[.22,.53,.88,0,.84],[.42,.54,.53,-.02,.53],
                [.62,.54,.54,0,.58],[.82,.58,.81,.04,.83],[1,.57,.70,.035,.71]];
            const furnace=[[0,.49,.97,0,.97],[.20,.49,.93,0,.95],[.43,.55,.73,-.05,.71],
                [.49,.55,.71,-.05,.68],[.69,.56,.71,-.026,.66],[.78,.58,.48,-.06,.54],[1,.61,.30,-.11,.40]];
            const lock=[[0,.50,.94,0,.89],[.21,.49,.88,.04,.94],[.47,.51,.89,.055,.95],
                [.61,.54,.78,.015,.79],[.78,.64,.55,-.09,.67],[1,.66,.41,-.16,.50]];
            const spire=[[0,.50,.90,0,.85],[.22,.54,.76,0,.78],[.42,.57,.58,-.05,.59],
                [.63,.62,.39,-.11,.42],[.82,.65,.25,-.17,.32],[1,.74,.14,-.22,.19]];
            const pier=[[0,.53,.90,0,.85],[.24,.57,.75,-.02,.80],[.43,.62,.56,-.05,.70],
                [.67,.49,.65,.025,.82],[.83,.44,.71,.056,.90],[1,.41,.43,.061,.62]];
            const archive=[[0,.56,.87,-.06,.89],[.20,.57,.88,-.04,.92],[.28,.61,.59,-.08,.69],
                [.51,.52,.85,.018,.92],[.68,.52,.85,.018,.92],[.78,.51,.68,.045,.80],[1,.49,.59,.07,.66]];
            const atrium=[[0,.52,.88,0,.90],[.23,.51,.87,0,.88],[.39,.59,.74,-.04,.82],
                [.57,.56,.82,.018,.90],[.76,.59,.68,.045,.78],[1,.65,.25,.045,.47]];
            const cupola=[[0,.54,.80,-.040,.79],[.21,.52,.72,-.045,.70],[.45,.53,.80,.014,.91],
                [.59,.53,.91,.06,.93],[.80,.57,.75,.038,.79],[.94,.59,.53,-.028,.61],[1,.62,.28,-.053,.46]];
            const canopy=[[0,.59,.68,0,.82],[.35,.56,.62,-.01,.73],[.56,.49,.76,.02,.94],
                [.71,.46,.90,.04,.98],[.81,.53,.89,.063,.96],[1,.65,.37,.06,.78]];
            return {
                transfer:{profile:boom,rise:264,armor:0x566974,core:0x253441,steel:0x8b989d,accent:0xffc77e,face:'transfer'},
                quarry:{profile:strata,rise:311,armor:0x676864,core:0x34312d,steel:0x918b7f,accent:0xeab17b,face:'quarry'},
                cargo:{profile:customs,rise:278,armor:0x536574,core:0x293744,steel:0x86939a,accent:0xf6c36d,face:'cargo'},
                cooling:{profile:exchanger,rise:300,armor:0x4f6c70,core:0x233c40,steel:0x819898,accent:0x7de5d7,face:'cooling'},
                forge:{profile:furnace,rise:312,armor:0x6d5d5a,core:0x362b2a,steel:0x8e8078,accent:0xff9a64,face:'forge'},
                locks:{profile:lock,rise:256,armor:0x4c626e,core:0x233440,steel:0x8297a2,accent:0x8bceff,face:'locks'},
                power:{profile:spire,rise:432,armor:0x5a6076,core:0x272b43,steel:0x8490a4,accent:0xb7beff,face:'power'},
                viaduct:{profile:pier,rise:233,armor:0x5c6c76,core:0x2a3946,steel:0x97a7af,accent:0xa0d6df,face:'viaduct'},
                archive:{profile:archive,rise:288,armor:0x506584,core:0x252e49,steel:0x8495ad,accent:0xe5ba7b,face:'archive'},
                terrace:{profile:atrium,rise:329,armor:0x526d67,core:0x253a38,steel:0x97aaa0,accent:0xa2dac3,face:'terrace'},
                observatory:{profile:cupola,rise:322,armor:0x56697f,core:0x26364a,steel:0x8e9fae,accent:0xb1c2f2,face:'optics'},
                stadium:{profile:canopy,rise:302,armor:0x546674,core:0x293742,steel:0x919d9e,accent:0xedc489,face:'stadium'}
            };
        }

