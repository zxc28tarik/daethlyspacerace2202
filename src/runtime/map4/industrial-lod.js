        function h4Gfx06dBuildMicroMaps(){
            const n=512,heights=new Float32Array(n*n);
            const normalCanvas=document.createElement('canvas');
            const roughCanvas=document.createElement('canvas');
            normalCanvas.width=roughCanvas.width=n;
            normalCanvas.height=roughCanvas.height=n;
            const nc=normalCanvas.getContext('2d'),
                rc=roughCanvas.getContext('2d');
            const normal=nc.createImageData(n,n),
                rough=rc.createImageData(n,n);
            const rand=(x,y)=>{
                const ax=(x+n)%n,ay=(y+n)%n;
                let seed=Math.imul(ax+31,374761393)^Math.imul(ay+79,668265263);
                seed=Math.imul(seed^(seed>>>13),1274126177);
                return ((seed^(seed>>>16))>>>0)/4294967295;
            };
            const tau=Math.PI*2;
            for(let y=0;y<n;y++)for(let x=0;x<n;x++){
                const u=x/n,v=y/n;
                const low=Math.sin(tau*(2*u+v))*.22+
                    Math.cos(tau*(u-3*v))*.16;
                const longScratch=Math.sin(tau*(51*u+7*v))*.024;
                const sporadic=(rand(x,y)-.5)*.09;
                const pitting=Math.max(0,rand((x>>2)*4,(y>>2)*4)-.74)*.28;
                heights[y*n+x]=low+longScratch+sporadic-pitting;
            }
            const at=(x,y)=>heights[((y+n)%n)*n+((x+n)%n)];
            for(let y=0;y<n;y++)for(let x=0;x<n;x++){
                const index=(y*n+x)*4;
                const gx=(at(x+1,y)-at(x-1,y))*.80;
                const gy=(at(x,y+1)-at(x,y-1))*.80;
                const length=Math.hypot(gx,gy,1);
                normal.data[index]=Math.round(127.5-(gx/length)*127);
                normal.data[index+1]=Math.round(127.5-(gy/length)*127);
                normal.data[index+2]=Math.round(127.5+127/length);
                normal.data[index+3]=255;
                const rust=Math.max(0,Math.sin(tau*(3*x/n+2*y/n))*.13);
                const r=THREE.MathUtils.clamp(
                    .77+at(x,y)*.19+rust+(rand(x+7,y+13)-.5)*.075,
                    .54,.99);
                h4Gfx06dStats.noiseMin=Math.min(h4Gfx06dStats.noiseMin,r);
                h4Gfx06dStats.noiseMax=Math.max(h4Gfx06dStats.noiseMax,r);
                const grey=Math.round(255*r);
                rough.data[index]=rough.data[index+1]=
                    rough.data[index+2]=grey;
                rough.data[index+3]=255;
            }
            nc.putImageData(normal,0,0);
            rc.putImageData(rough,0,0);
            const make=(canvas,name)=>{
                const t=new THREE.CanvasTexture(canvas);
                t.name=name;
                t.wrapS=t.wrapT=THREE.RepeatWrapping;
                t.encoding=THREE.LinearEncoding;
                t.anisotropy=Math.min(8,
                    renderer.capabilities.getMaxAnisotropy());
                t.generateMipmaps=true;
                return t;
            };
            h4Gfx06dStats.normalMaps++;
            h4Gfx06dStats.roughnessMaps++;
            return Object.freeze({
                normal:make(normalCanvas,'MAP4_GFX06D_METAL_NORMAL_512'),
                roughness:make(roughCanvas,'MAP4_GFX06D_METAL_ROUGHNESS_512')
            });
        }
        const h4Gfx06dMaps=h4Gfx06dBuildMicroMaps();
        const h4Gfx06dMetals=[
            H4_GFX06M_MAT.oldSteel,H4_GFX06M_MAT.armour,
            H4_GFX06M_MAT.shadow,H4_GFX06M_MAT.warm,
            H4_GFX06A_MAT.paint,H4_GFX06A_MAT.dark,
            H4_GFX06A_MAT.copper,H4_GFX06A_MAT.cream,
            H4_GFX06B_MAT.armored,H4_GFX06B_MAT.heatSteel,
            H4_GFX06B_MAT.dark,H4_GFX06B_MAT.copper,
            H4_GFX06C_MAT.armor,H4_GFX06C_MAT.frame,
            H4_GFX06C_MAT.brass,H4_GFX06C_MAT.cargo,
            h4Vis02FacadeMats[0],h4Vis02FacadeMats[2]
        ];
        // Do not attach UV-based maps to h4Vis02Kits: its merged
        // vertex-color BufferGeometry deliberately contains no UV attribute.
        for(const material of h4Gfx06dMetals){
            material.normalMap=h4Gfx06dMaps.normal;
            material.roughnessMap=h4Gfx06dMaps.roughness;
            material.normalScale=new THREE.Vector2(.11,.11);
            material.needsUpdate=true;
            h4Gfx06dStats.metalMaterials++;
        }

        // GFX-06D-B / NEXT-05: genuine geometry LOD for 58 nonphysical
        // W02 skyline models, plus distance-culling of tiny hero details.
        // W02 34 physical meshes + W05 36 collider solids are never swapped.
        const h4Gfx06dLodObjects=[];
        const h4Gfx06dMicroObjects=[];
        function h4Gfx06dSilhouette(kind,far){
            // Each LOD preserves broad identity rather than falling back to
            // the original checkerboard boxes.
            const points=[],colors=[];
            const steel=new THREE.Color(0x647b88),
                dark=new THREE.Color(0x304552),
                copper=new THREE.Color(0xa68a6d);
            const b=new THREE.BoxGeometry(1,1,1),
                cyl=new THREE.CylinderGeometry(.5,.5,1,far?7:9),
                taper=new THREE.CylinderGeometry(.31,.48,1,far?7:9);
            const add=(geometry,x,y,z,sx,sy,sz,color)=>{
                const mesh=geometry.clone();
                mesh.scale(sx,sy,sz);mesh.translate(x,y,z);
                const data=mesh.index?mesh.toNonIndexed():mesh;
                const a=data.attributes.position;
                for(let i=0;i<a.count;i++){
                    points.push(a.getX(i),a.getY(i),a.getZ(i));
                    colors.push(color.r,color.g,color.b);
                }
                if(data!==mesh)data.dispose();
                mesh.dispose();
            };
            if(kind===0){
                add(taper,0,0,0,.57,.98,.59,steel);
                add(cyl,.32,-.20,.05,.20,.55,.20,copper);
                if(!far){
                    add(cyl,-.34,-.14,0,.17,.65,.17,dark);
                    add(b,0,.40,0,.86,.08,.61,dark);
                }
            }else if(kind===1){
                add(b,-.36,-.04,0,.17,.89,.39,steel);
                add(b,.36,-.04,0,.17,.89,.39,steel);
                add(b,0,.40,0,.90,.12,.52,dark);
                if(!far){
                    add(b,0,-.42,0,.88,.11,.60,dark);
                    add(b,0,.10,0,.11,.59,.17,copper);
                }
            }else if(kind===2){
                add(taper,-.25,0,0,.44,.92,.45,steel);
                add(taper,.25,0,0,.44,.92,.45,steel);
                if(!far){
                    add(b,0,-.42,0,.96,.12,.84,dark);
                    add(b,0,-.15,.36,.82,.10,.13,copper);
                }
            }else{
                add(b,0,-.01,0,.70,.85,.68,steel);
                add(cyl,-.36,-.07,.31,.18,.64,.18,copper);
                add(cyl,.36,-.07,.31,.18,.64,.18,copper);
                if(!far){
                    add(b,0,-.42,0,.95,.12,.82,dark);
                    add(taper,0,.39,0,.69,.21,.72,steel);
                }
            }
            for(const g of [b,cyl,taper])g.dispose();
            const result=new THREE.BufferGeometry();
            result.setAttribute('position',
                new THREE.Float32BufferAttribute(points,3));
            result.setAttribute('color',
                new THREE.Float32BufferAttribute(colors,3));
            result.computeVertexNormals();
            result.name='MAP4_GFX06D_LOD'+(far?2:1)+'_KIT_'+kind;
            return result;
        }
        const H4_GFX06D_LOD1=Object.freeze([0,1,2,3].map(
            i=>h4Gfx06dSilhouette(i,false)));
        const H4_GFX06D_LOD2=Object.freeze([0,1,2,3].map(
            i=>h4Gfx06dSilhouette(i,true)));
        function h4Gfx06dInitializeLod(zone){
            const wide=zone.getObjectByName('MAP4_W02_WIDE_SCENERY_2');
            if(!wide)throw new Error('GFX06D cannot find W02 visuals');
            wide.traverse(mesh=>{
                if(!mesh.userData.h4Vis02Sculpted)return;
                if(mesh.userData.h4Collider)throw new Error(
                    'GFX06D may not replace physical structure LOD');
                const kind=Number(mesh.geometry.name.slice(-1));
                if(!Number.isInteger(kind)||kind<0||kind>3)
                    throw new Error('Invalid GFX06D kit identity');
                mesh.userData.h4Gfx06dLevels=[
                    mesh.geometry,H4_GFX06D_LOD1[kind],H4_GFX06D_LOD2[kind]
                ];
                mesh.userData.h4Gfx06dLod=0;
                h4Gfx06dLodObjects.push(mesh);
            });
            for(const station of h4IndustrialGroups){
                const art=station.children.find(c=>
                    c.userData.h4Gfx06a||c.userData.h4Gfx06b||
                    c.userData.h4Gfx06c);
                if(!art)continue;
                art.traverse(child=>{
                    if(!child.isMesh||child.userData.h4Collider)return;
                    // Preserve all primary towers/gantries/toroids/coolers;
                    // only subpixel accessories can disappear at range.
                    if(/_(?:LAMP|LIGHT|WARNING|BEACON|COLLAR|VALVE|REINFORCEMENT|ROLLER|COIL|BRACE|WALKWAY_RING|THERMAL_BAND|PULLEY|FAN_RIM|HEAD_CAP|SERVICE|RAIL)/.test(child.name)){
                        child.userData.h4Gfx06dFineDetail=true;
                        h4Gfx06dMicroObjects.push(child);
                    }
                });
            }
            zone.userData.h4Gfx06dInitialized=true;
            h4Gfx06dStats.lodVisuals=h4Gfx06dLodObjects.length;
            h4Gfx06dStats.microDetailParts=h4Gfx06dMicroObjects.length;
        }
        function h4Gfx06dUpdateLod(){
            const zone=planetaryWorldRegions[2];
            if(!zone||!zone.visible||state.map4Phase===2)return;
            const range=h4Gfx10CurrentProfile().lodRange;
            let lod0=0,lod1=0,lod2=0;
            for(const mesh of h4Gfx06dLodObjects){
                // Each mesh is already in world-space with identity scene
                // parents. LOD geometry swaps never alter its transform.
                const d2=mesh.position.distanceToSquared(camera.position);
                const previous=mesh.userData.h4Gfx06dLod;
                let level=previous;
                // 250-500 unit hysteresis avoids visible LOD flicker.
                if(previous===0){
                    if(d2>(6100*range)**2)level=2;
                    else if(d2>(2900*range)**2)level=1;
                }else if(previous===1){
                    if(d2<(2500*range)**2)level=0;
                    else if(d2>(6100*range)**2)level=2;
                }else if(previous===2){
                    if(d2<(2500*range)**2)level=0;
                    else if(d2<(5550*range)**2)level=1;
                }
                if(level!==previous){
                    mesh.geometry=mesh.userData.h4Gfx06dLevels[level];
                    mesh.userData.h4Gfx06dLod=level;
                }
                if(level===0)lod0++;else if(level===1)lod1++;else lod2++;
            }
            h4Gfx06dStats.lod0=lod0;
            h4Gfx06dStats.lod1=lod1;
            h4Gfx06dStats.lod2=lod2;
            h4Gfx06dcUpdateRange();
            for(const mesh of h4Gfx06dMicroObjects){
                const d2=mesh.position.distanceToSquared(camera.position);
                if(mesh.visible&&d2>(6000*range)**2){
                    mesh.visible=false;h4Gfx06dStats.detailHidden++;
                }else if(!mesh.visible&&d2<(5500*range)**2){
                    mesh.visible=true;h4Gfx06dStats.detailRestored++;
                }
            }
        }

        // GFX-06D-C / NEXT-05C. Functional stencil, soot, runoff and hazard
        // patches on actual visible industrial hero bodies, with NO collider.
        // A single atlas + nine shared UV geometries; accessories hide past
        // 5.8km and restore at 5.3km. Never replace original physics meshes.
        const h4Gfx06dcStats={
            atlasCount:0,atlasSize:1024,tileCount:9,
            stations:0,labelInstances:0,sootInstances:0,
            rustInstances:0,hazardInstances:0,drawBatches:0,
            hiddenByDistance:0,restoredByDistance:0,
            addedColliders:0
        };
        const H4_GFX06DC_META=Object.freeze([
            ['01','FRACTIONATION','15750'],
            ['02','PRESSURE TRANSFER','18750'],
            ['03','HEAVY ASSEMBLY','21850'],
            ['04','COOLING RECOVERY','24950'],
            ['05','CARGO TERMINAL','28150'],
            ['06','REACTOR GRID','31500']
        ]);
        const H4_GFX06DC_ANCHORS=Object.freeze([
            'IN01_PIPE_RACK_BASE','IN02_MAIN_TRUSS',
            'IN03_ASSEMBLY_DECK','IN04_TURBINE_GENERATOR_HALL',
            'IN05_FREIGHT_TERMINAL_DECK','IN06_REACTOR_FOUNDATION'
        ]);
