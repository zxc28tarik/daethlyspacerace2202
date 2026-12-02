        function map2ArchitectureSurfaces() {
            function texture(draw) {
                const canvas=document.createElement('canvas');
                canvas.width=canvas.height=256;
                draw(canvas.getContext('2d'));
                const result=new THREE.CanvasTexture(canvas);
                result.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
                return result;
            }
            function shape(ctx,points,fill,edge) {
                ctx.beginPath();
                points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
                ctx.closePath();
                ctx.fillStyle=fill;
                ctx.fill();
                if(edge){ctx.strokeStyle=edge;ctx.lineWidth=1.5;ctx.stroke();}
            }
            const metal=texture(ctx=>{
                ctx.fillStyle='#8e8993';
                ctx.fillRect(0,0,256,256);
                const alloy=ctx.createLinearGradient(0,10,236,246);
                alloy.addColorStop(0,'#ebe5e5');
                alloy.addColorStop(.56,'#d0cbd4');
                alloy.addColorStop(1,'#9a94a4');
                shape(ctx,[[0,0],[256,0],[256,54],[219,54],[172,116],[0,116]],alloy,'#9f99a7');
                shape(ctx,[[0,123],[174,123],[222,60],[256,60],[256,177],[107,177],[79,216],[0,216]],
                    '#c4bfca','#a49ba8');
                shape(ctx,[[0,222],[82,222],[111,184],[256,184],[256,256],[0,256]],
                    '#dcd5db','#b6aebc');
                shape(ctx,[[0,116],[172,116],[219,54],[237,54],[175,126],[0,126]],'#756e83');
                shape(ctx,[[88,216],[116,184],[173,184],[138,197],[120,219]],'#918899');
                ctx.fillStyle='#a09aa9';
                for(const [x,y] of [[14,13],[245,18],[34,105],[120,105],[15,198],[235,167],[143,235]])
                    ctx.fillRect(x,y,5,2);
                if(MAP2_VISUAL_POLISH){
                    // Engraved flush seams rather than additional 3D objects.
                    ctx.save();
                    ctx.strokeStyle='rgba(38,43,60,.28)';ctx.lineWidth=1.15;
                    for(const x of [21,81,146,213]){
                        ctx.beginPath();ctx.moveTo(x,3);ctx.lineTo(x-7,56);
                        ctx.lineTo(x-18,110);ctx.stroke();
                    }
                    ctx.strokeStyle='rgba(246,239,241,.25)';
                    for(const [x,y,w] of [[12,140,55],[112,140,85],[20,238,64],[140,238,91]]){
                        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.stroke();
                    }
                    for(let row=0;row<5;row++)for(let col=0;col<4;col++){
                        const x=18+col*63+(row%2)*7,y=18+row*51;
                        ctx.fillStyle='rgba(35,41,57,.38)';ctx.fillRect(x,y,3,3);
                        ctx.fillStyle='rgba(242,235,238,.40)';ctx.fillRect(x+4,y,2,2);
                    }
                    ctx.restore();
                }
            });
            const systems=texture(ctx=>{
                ctx.fillStyle='#1c2031';ctx.fillRect(0,0,256,256);
                const well=ctx.createLinearGradient(54,0,202,238);
                well.addColorStop(0,'#323951');well.addColorStop(.62,'#101927');well.addColorStop(1,'#252b42');
                shape(ctx,[[26,7],[217,7],[249,43],[249,212],[209,249],[28,249],[6,224],[6,34]],well,'#777387');
                shape(ctx,[[44,29],[211,29],[227,48],[227,89],[189,116],[66,116],[29,89],[29,48]],
                    '#222d43','#526578');
                shape(ctx,[[57,44],[201,44],[215,57],[215,73],[179,96],[71,96],[42,75],[42,58]],
                    '#3a586d','#608d9b');
                shape(ctx,[[63,51],[196,51],[208,61],[208,66],[53,66]],'#79d6d2');
                // Radiator teeth on either side of a protected vertical bus.
                for(let i=0;i<5;i++){
                    const y=131+i*14, notch=(i%2)*6;
                    shape(ctx,[[31,y],[102-notch,y],[110-notch,y+7],[31,y+7]],'#495166','#181d32');
                    shape(ctx,[[146+notch,y],[223,y],[223,y+7],[141+notch,y+7]],'#495166','#181d32');
                }
                shape(ctx,[[127,115],[138,127],[138,203],[124,216],[114,205],[114,132]],'#2f574f','#78978c');
                shape(ctx,[[125,126],[131,131],[131,201],[125,204],[120,199],[120,134]],'#59a491');
                shape(ctx,[[28,221],[91,221],[102,232],[47,232]],'#a57259');
                shape(ctx,[[166,226],[224,226],[215,231],[163,231]],'#dca276');
                if(MAP2_VISUAL_POLISH){
                    // No animated lights, extra materials or draw calls.
                    ctx.save();
                    ctx.fillStyle='rgba(9,14,26,.66)';
                    for(const x of [36,62,167,193])for(let i=0;i<5;i++){
                        ctx.fillRect(x,138+i*14,15,3);
                    }
                    ctx.strokeStyle='rgba(119,166,176,.50)';ctx.lineWidth=2;
                    ctx.strokeRect(20,17,215,220);
                    ctx.fillStyle='rgba(110,211,208,.78)';
                    for(const x of [54,76,98,161,183])ctx.fillRect(x,104,9,2);
                    ctx.fillStyle='rgba(231,169,112,.75)';
                    for(const x of [44,179])ctx.fillRect(x,218,18,3);
                    ctx.restore();
                }
            });
            return {metal,systems};
        }

