        function h4IndustrialRoute(progress,x,y){
            if(state.activeMap!==MAP_MODES.MAP4||
                progress<H4_INDUSTRY.from||progress>=H4_INDUSTRY.to)return 'NONE';
            if(x<0 && Math.abs(x-H4_INDUSTRY.fastCenter)<310 && y<140)return 'FAST_LOW';
            if(x>420 && Math.abs(x-H4_INDUSTRY.huntCenter)<480)return 'HUNTER_FLANK';
            if(y>=470)return 'SAFE_UPPER';
            return 'CENTRAL';
        }
        function h4IndustrialAdvanceMultiplier(progress,ship){
            return ship && h4IndustrialRoute(progress,ship.laneX,ship.laneY)==='FAST_LOW'?
                H4_INDUSTRY.fastBonus:1;
        }
        function h4IndustrialPreferredRoute(style){
            if(style==='SPRINTER')return {x:H4_INDUSTRY.fastCenter,y:H4_INDUSTRY.lowY};
            if(style==='HUNTER'||style==='ELITE')
                return {x:H4_INDUSTRY.huntCenter,y:310};
            if(style==='CAUTIOUS')return {x:0,y:970};
            return {x:0,y:H4_INDUSTRY.upperY};
        }
        function h4IndustrialAvoidance(r,targetX,targetY){
            if(state.activeMap!==MAP_MODES.MAP4||
                r.routeProgress<H4_INDUSTRY.from || r.routeProgress>=H4_INDUSTRY.to)
                return {x:targetX,y:targetY,avoiding:false};
            // Look ahead to a visible structure spanning our intended lane.
            // Pick a real open side, never an imaginary passage through a pipe.
            const threat=h4IndustrialColliders.find(c=>
                c.progress>=r.routeProgress+65 && c.progress<=r.routeProgress+850 &&
                Math.abs(targetX-c.side)<c.halfSide+85 &&
                Math.abs(targetY-c.altitude)<c.halfUp+75);
            if(!threat)return {x:targetX,y:targetY,avoiding:false};
            const upper=threat.altitude+threat.halfUp+165;
            const lower=threat.altitude-threat.halfUp-155;
            if(upper<=map4BoundaryProfile(r.routeProgress).safeRadius*0.65 &&
                Math.abs(upper-targetY)<Math.abs(lower-targetY))
                return {x:targetX,y:upper,avoiding:true};
            if(lower>=-320)return {x:targetX,y:lower,avoiding:true};
            const left=threat.side-threat.halfSide-190;
            const right=threat.side+threat.halfSide+190;
            return {x:Math.abs(left-targetX)<Math.abs(right-targetX)?left:right,
                y:targetY,avoiding:true};
        }

