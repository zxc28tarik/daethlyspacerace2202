        // H4-P01: One continuous planetary theatre in four connected regions.
        // Geometry is native Three.js, with bounded static allocations (no frame-by-frame creation).
        const PLANETARY_REGIONS = Object.freeze([
            {from:0,to:12500,name:'KAYALIK VADİLER',type:'canyon',ground:0x886044,sky:0xa6725c},
            {from:12500,to:14000,name:'SAVAŞ ŞEHRİ',type:'battlefield',ground:0x725648,sky:0x96736a},
            {from:14000,to:34000,name:'ENDÜSTRİ BÖLGESİ',type:'industrial',ground:0x494c51,sky:0x647484},
            {from:34000,to:50001,name:'ASKERÎ ÜS VE YÖRÜNGE ÇIKIŞI',type:'fortress',ground:0x57434c,sky:0x735b72}
        ]);
        const PLANETARY_FLIGHT_RADIUS = 1340; // Legacy baseline, kept for comparison.
        // W02: each phase has a genuinely different wide airspace envelope.
        // These are local 3D radial flight-space units, not screen pixels.
        const MAP4_AIRSPACE = Object.freeze({
            opening:3700, arena:4100, industry:3350, ascent:3550,
            safeFraction:0.82, warningFraction:0.91,
            cautionFraction:1.00, pressureFraction:1.08, maxFraction:1.18,
            transition:1300
        });
        function map4AirspaceRadius(progress) {
            const smooth=(t)=>{const n=THREE.MathUtils.clamp(t,0,1);return n*n*(3-2*n);};
            const edge=MAP4_PHASES.introEnd;
            const industry=MAP4_PHASES.arenaEnd;
            const ascent=MAP4_PHASES.industryEnd;
            const openingToArena=smooth((progress-edge+MAP4_AIRSPACE.transition)/
                (MAP4_AIRSPACE.transition*2));
            const arenaToIndustry=smooth((progress-industry)/
                (MAP4_AIRSPACE.transition*2));
            const industryToAscent=smooth((progress-ascent)/
                (MAP4_AIRSPACE.transition*2));
            const first=THREE.MathUtils.lerp(MAP4_AIRSPACE.opening,MAP4_AIRSPACE.arena,openingToArena);
            const second=THREE.MathUtils.lerp(first,MAP4_AIRSPACE.industry,arenaToIndustry);
            return THREE.MathUtils.lerp(second,MAP4_AIRSPACE.ascent,industryToAscent);
        }
        function map4BoundaryProfile(progress) {
            const radius=map4AirspaceRadius(progress);
            return {
                safeRadius:radius*MAP4_AIRSPACE.safeFraction,
                softRadius:radius*MAP4_AIRSPACE.warningFraction,
                scrapeRadius:radius*MAP4_AIRSPACE.cautionFraction,
                outsideRadius:radius*MAP4_AIRSPACE.pressureFraction,
                maxRadius:radius*MAP4_AIRSPACE.maxFraction
            };
        }
        function evaluatePlanetaryBoundary(laneX,laneY,wingHalfSpan,roll,progress) {
            const wingCos=Math.cos(roll)*wingHalfSpan,wingSin=Math.sin(roll)*wingHalfSpan;
            const left=Math.hypot(laneX-wingCos,laneY-wingSin);
            const right=Math.hypot(laneX+wingCos,laneY+wingSin);
            const radial=Math.hypot(laneX,laneY);
            const contactRadius=Math.max(left,right,radial);
            const edge=map4BoundaryProfile(progress);
            const lerp=(a,b,start,end)=>{
                const t=THREE.MathUtils.clamp((contactRadius-start)/(end-start),0,1);
                return THREE.MathUtils.lerp(a,b,t);
            };
            let level=0,factor=1,damagePerSecond=0;
            if(contactRadius>edge.outsideRadius){
                level=4;
                factor=lerp(0.64,0.36,edge.outsideRadius,edge.maxRadius);
                damagePerSecond=lerp(1.5,3.5,edge.outsideRadius,edge.maxRadius);
            }else if(contactRadius>edge.scrapeRadius){
                level=3;
                factor=lerp(0.86,0.64,edge.scrapeRadius,edge.outsideRadius);
                damagePerSecond=lerp(0,1.5,edge.scrapeRadius,edge.outsideRadius);
            }else if(contactRadius>edge.softRadius){
                level=2;
                factor=lerp(1,0.86,edge.softRadius,edge.scrapeRadius);
            }else if(contactRadius>edge.safeRadius){
                level=1; // Radar advisory only: no friction and no damage.
            }
            const leftHit=left>edge.safeRadius,rightHit=right>edge.safeRadius;
            const side=leftHit&&rightHit?'BOTH':leftHit?'LEFT':rightHit?'RIGHT':'NONE';
            return {level,factor,damagePerSecond,side,contactRadius,radial};
        }
