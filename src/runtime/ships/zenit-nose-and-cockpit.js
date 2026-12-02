        function buildZenitNoseAndCockpit(emit,box,line,hullRoofY) {
            // Long pointed wedge, blue-black glass canopy, red racing
            // center stripe and lightweight raised fuselage armor.
            // The original three disconnected nose patches become
            // one conformal 3D ribbon that follows the upper hull
            // stations, ending just before the smoked canopy.
            // The existing single ribbon now CONFORMS to the
            // faceted 14-sided hull, even across the stripe width.
            // Three width samples per station prevent the centre
            // sinking into the hull or the side edges hovering.
            const noseStripeStations=[
                [-8.76,.060],[-7.85,.105],[-6.40,.155],
                [-4.95,.198],[-4.58,.206]
            ];
            const nosePos=[],noseUV=[],noseIdx=[];
            noseStripeStations.forEach(([z,w],j)=>{
                for(let i=0;i<3;i++){
                    const x=w*(i-1);
                    nosePos.push(x,hullRoofY(z,x)+.018,z);
                    noseUV.push(i/2,j/4);
                }
                if(j<4)for(let i=0;i<2;i++){
                    const v=j*3+i,n=v+3;
                    noseIdx.push(v,n,v+1,v+1,n,n+1);
                }
            });
            const unifiedNose=new THREE.BufferGeometry();
            unifiedNose.setAttribute('position',
                new THREE.Float32BufferAttribute(nosePos,3));
            unifiedNose.setAttribute('uv',
                new THREE.Float32BufferAttribute(noseUV,2));
            unifiedNose.setIndex(noseIdx);
            unifiedNose.computeVertexNormals();
            emit(unifiedNose,'RED');unifiedNose.dispose();
            const cockpitShell=sb07CanopyGlass();
            emit(cockpitShell,'GLASS');cockpitShell.dispose();
            // Narrow front/rear sealing seams on the custom glass.
            line('SECOND',[-.42,.74,-4.14],[.42,.74,-4.14],.046);
            line('SECOND',[-.17,.48,-.53],[.17,.48,-.53],.051);
            line('DARK',[0,1.21,-2.62],[0,1.09,-1.82],.038);
            const glassRails=[
                [-4.14,.34,.61],[-3.46,.54,.88],
                [-2.64,.65,1.01],[-1.84,.59,.92],
                [-1.00,.38,.66]
            ];
            for(const side of [-1,1]){
                // One smooth tube follows all original canopy rail
                // guide points. No more four detached straight rods.
                const railCurve=new THREE.CatmullRomCurve3(
                    glassRails.map(([z,x,y])=>
                        new THREE.Vector3(side*x,y,z)));
                const canopyRail=new THREE.TubeGeometry(
                    railCurve,32,.027,10,false);
                emit(canopyRail,'SECOND');
                canopyRail.dispose();
                for(const [z,w,top] of [
                    [-3.46,.68,1.07],[-2.64,.80,1.20],
                    [-1.84,.72,1.10]
                ]){
                    line('SECOND',[side*w*.72,.39+(top-.39)*.90,z],
                        [0,top+.013,z],.042);
                }
            }
            // NEXT11C20C: central nose shear lines and paired recessed
            // intake cheeks make the ship read as a designed racer,
            // without turning any aperture into a weapon hardpoint.
            box('DARK',0,.18,-6.18,.16,.08,3.66);
            for(const side of [-1,1]){
                line('SECOND',[side*.27,.30,-6.18],
                    [side*.90,.36,-3.73],.075);
                line('HULL',[side*.47,.47,-4.10],
                    [side*1.14,.48,-2.66],.085);
                box('DARK',side*1.12,.23,-2.06,.30,.19,1.13,
                    0,side*.10);
                box('SECOND',side*1.30,.30,-1.79,.06,.075,.77,
                    0,side*.10);
                for(let k=0;k<3;k++)
                    box('SECOND',side*(1.08+k*.12),.41,-1.70,
                        .065,.065,.40,0,side*.12);
            }
        }

