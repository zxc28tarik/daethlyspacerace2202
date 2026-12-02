        function resetItemAndBarrierCourse() {
            if(map2Active()){
                map2ContactIndex=null;map2ContactPrevious.clear();
                for(const key of Object.keys(map2ContactStats))map2ContactStats[key]=0;
            }
            activeCourseObstacles().forEach(o=>{
                o.touchingShips.clear();o.hitTimes=Object.create(null);
                o.active=true; o.durability=o.maxDurability===undefined?Infinity:o.maxDurability;
                if(o.mesh && o.mesh.visible!==undefined)o.mesh.visible=true;
            });
            activeCourseItems().forEach(b=>b.claimed.clear());
        }

        function animateItemBoxes(dt) {
            activeCourseItems().forEach((box,i)=>{
                if(!box.mesh.visible)return; // original distant-object culling
                // Original rotation, softer breathing pulse, no orbital art.
                box.spin.rotation.x+=dt*.67;
                box.spin.rotation.y+=dt*1.15;
                const pulse=1+.042*Math.sin(state.raceTime*3+i*.6);
                box.mesh.scale.setScalar(pulse);
                box.core.scale.setScalar(
                    1+.065*Math.sin(state.raceTime*3.8+i*.7)
                );
            });
        }

