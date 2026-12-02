        // NEXT-07 / GFX07: final-sector composition cleanup, NOT physics.
        // 28 old flight-corridor boxes + 58 W02 near/far skyline meshes are
        // replaced IN PLACE by five original single-drawcall silhouette kits.
        // Existing landmark art, 12 waypoints, ship AI and colliders remain.
        const h4Gfx07Stats={corridor:0,near:0,far:0,replaced:0,
            families:5,heroShadows:0,localLights:0,addedColliders:0,
            activeLights:0,finalAtmosphereWeight:0,groundAtlasCount:0};
        const h4Gfx07Styled=[];
        const h4Gfx07Lights=[];
        const h4Gfx07Shadows=[];
        const h4Gfx07Palette=Object.freeze({
            steel:new THREE.Color(0x72808a),
            armor:new THREE.Color(0x9aa4a9),
            graphite:new THREE.Color(0x334451),
            copper:new THREE.Color(0x9f8067),
            concrete:new THREE.Color(0x827b7a)
        });
        function h4Gfx07SilhouetteGeometry(kind){
            const box=new THREE.BoxGeometry(1,1,1);
            const tower=new THREE.CylinderGeometry(.38,.47,1,10);
            const roof=new THREE.CylinderGeometry(.27,.50,1,10);
            const dish=new THREE.SphereGeometry(.5,12,8);
            const pole=new THREE.CylinderGeometry(.06,.09,1,8);
            const arch=H4_GFX06E_GEO.frame;
            const pieces=[],palette=h4Gfx07Palette;
            const add=(base,x,y,z,w,h,d,color,angle=0)=>{
                let g=base.clone();
                if(g.index){const raw=g;g=raw.toNonIndexed();raw.dispose()}
                g.scale(w,h,d);if(angle)g.rotateZ(angle);g.translate(x,y,z);
                const a=g.attributes.position,rgba=[];
                for(let i=0;i<a.count;i++)rgba.push(color.r,color.g,color.b);
                g.setAttribute('color',
                    new THREE.Float32BufferAttribute(rgba,3));
                pieces.push(g);
            };
            // Coordinates normalized to original mesh bounds (about 1x1x1).
            // Type 0: stepped military depot / perimeter bunker.
            if(kind===0){
                add(box,0,-.31,0,.92,.32,.83,palette.concrete);
                add(box,0,-.04,0,.75,.35,.66,palette.steel);
                add(box,0,.24,0,.88,.13,.72,palette.graphite);
                add(box,-.37,.32,-.27,.20,.28,.20,palette.copper);
                add(box,.37,.32,-.27,.20,.28,.20,palette.copper);
            // Type 1: genuinely open hangar building.
            }else if(kind===1){
                add(arch,0,-.04,0,1.03,.94,.76,palette.armor);
                add(box,0,-.44,0,1.02,.10,.90,palette.graphite);
                add(box,0,.43,-.17,1.09,.09,.64,palette.copper);
                add(box,0,-.09,.37,.94,.43,.09,palette.steel);
            // Type 2: radome, bridge and radar mast.
            }else if(kind===2){
                add(tower,0,-.20,0,.51,.66,.52,palette.steel);
                add(box,0,.20,0,.75,.09,.75,palette.graphite);
                add(dish,0,.39,0,.72,.31,.74,palette.armor);
                add(pole,.23,.37,-.22,.08,.33,.08,palette.copper);
            // Type 3: logistics gantry with readable open negative space.
            }else if(kind===3){
                add(arch,0,-.02,0,1.12,.96,.62,palette.steel);
                add(box,0,.45,0,1.17,.09,.75,palette.graphite);
                add(box,-.23,-.35,0,.19,.12,.73,palette.copper);
                add(box,.23,-.35,0,.19,.12,.73,palette.copper);
                add(pole,0,.04,.21,.09,.47,.09,palette.copper);
            // Type 4: comms/control spire with dish, not a plain cylinder.
            }else{
                add(roof,0,-.19,0,.64,.65,.64,palette.concrete);
                add(tower,0,.18,0,.25,.55,.25,palette.steel);
                add(box,0,.41,0,.54,.09,.54,palette.graphite);
                add(dish,0,.48,0,.36,.22,.42,palette.armor);
                add(pole,.17,.33,-.10,.08,.30,.08,palette.copper);
            }
            const xyz=[],rgb=[];
            for(const g of pieces){
                const position=g.attributes.position,color=g.attributes.color;
                for(let i=0;i<position.count;i++){
                    xyz.push(position.getX(i),position.getY(i),position.getZ(i));
                    rgb.push(color.getX(i),color.getY(i),color.getZ(i));
                }
                g.dispose();
            }
            for(const g of [box,tower,roof,dish,pole])g.dispose();
            const result=new THREE.BufferGeometry();
            result.setAttribute('position',
                new THREE.Float32BufferAttribute(xyz,3));
            result.setAttribute('color',
                new THREE.Float32BufferAttribute(rgb,3));
            result.computeVertexNormals();
            result.name='MAP4_GFX07_FINAL_SKYLINE_FAMILY_'+kind;
            return result;
        }
        const H4_GFX07_KITS=Object.freeze([0,1,2,3,4].map(
            h4Gfx07SilhouetteGeometry));
        const h4Gfx07SkylineMaterial=new THREE.MeshStandardMaterial({
            vertexColors:true,color:0x677482,metalness:.52,roughness:.70,
            side:THREE.DoubleSide,flatShading:false
        });
        function h4Gfx07GroundTexture(){
            // Fewer visible checker/grid repeats: broad dusty metal-rich
            // earth/landing-pad gradations and fine low-alpha erosion.
            const n=512,canvas=document.createElement('canvas');
            canvas.width=canvas.height=n;
            const ctx=canvas.getContext('2d'),data=ctx.createImageData(n,n);
            const tau=Math.PI*2;
            let random=0x4a156c0d;
            const rng=()=>{
                random^=random<<13;random^=random>>>17;random^=random<<5;
                return (random>>>0)/4294967295;
            };
            for(let y=0;y<n;y++)for(let x=0;x<n;x++){
                const u=x/n,v=y/n,o=(y*n+x)*4;
                const large=Math.sin(tau*(2*u+v*.65))*.082+
                    Math.cos(tau*(u*1.3-v*2.6))*.061;
                const grit=(rng()-.5)*.062;
                const scratches=Math.sin(tau*(34*u+5*v))*.012;
                const weather=large+grit+scratches;
                data.data[o]=Math.round(165*(.96+weather));
                data.data[o+1]=Math.round(172*(.96+weather));
                data.data[o+2]=Math.round(180*(.96+weather));
                data.data[o+3]=255;
            }
            ctx.putImageData(data,0,0);
            const tex=new THREE.CanvasTexture(canvas);
            tex.name='MAP4_GFX07_512_FINAL_GROUND_MATTE_ATLAS';
            tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
            tex.encoding=THREE.sRGBEncoding;
            tex.anisotropy=Math.min(8,
                renderer.capabilities.getMaxAnisotropy());
            tex.generateMipmaps=true;
            h4Gfx07Stats.groundAtlasCount++;
            return tex;
        }
        const h4Gfx07GroundMap=h4Gfx07GroundTexture();
        function h4Gfx07DressFinalSector(zone){
            if(zone.userData.h4Gfx07Applied)return;
            const wide=zone.getObjectByName('MAP4_W02_WIDE_SCENERY_3');
            if(!wide)throw new Error('GFX07 final-sector W02 missing');
            const near=wide.getObjectByName('NEAR_TERRAIN_AND_SETTLEMENT');
            const far=wide.getObjectByName('HORIZON_SILHOUETTE');
            const corridor=zone.children.filter(obj=>
                obj.isMesh&&!obj.userData.h4Collider&&
                (obj.geometry===H4_MESHES.structure||
                 obj.geometry===H4_MESHES.tower)&&obj.scale.y>=200);
            const style=(mesh,kind,category)=>{
                if(mesh.userData.h4Collider)throw new Error(
                    'GFX07 cannot swap collider mesh');
                mesh.userData.h4Gfx07OriginalGeometry=mesh.geometry;
                mesh.userData.h4Gfx07OriginalMaterial=mesh.material;
                mesh.geometry=H4_GFX07_KITS[kind];
                mesh.material=h4Gfx07SkylineMaterial;
                mesh.userData.h4Gfx07Styled=true;
                mesh.userData.h4Gfx07Kind=kind;
                mesh.userData.visualOnly=true;
                mesh.name='MAP4_GFX07_'+category+'_STRUCTURE';
                h4Gfx07Styled.push(mesh);
                h4Gfx07Stats.replaced++;
                h4Gfx07Stats[category.toLowerCase()]++;
            };
            corridor.forEach((m,i)=>style(m,(i*3+2)%5,'CORRIDOR'));
            near.children.filter(m=>m.isMesh)
                .forEach((m,i)=>style(m,(i*2+1)%5,'NEAR'));
            far.children.filter(m=>m.isMesh)
                .forEach((m,i)=>style(m,(i*3+4)%5,'FAR'));
            // Soft pre-existing transparent contact-shadow texture, no
            // costly whole-scene shadowMap flip or fake collision walls.
            for(const landmark of h4WorldLandmarks.filter(l=>l.zone===3)){
                const art=landmark.group.children.find(m=>m.userData.h4Gfx06e);
                if(!art)throw new Error('GFX07 missing final hero '+landmark.kind);
                const shadow=new THREE.Mesh(h4ShadowPlane,h4ShadowMat);
                shadow.name='MAP4_GFX07_SOFT_HERO_CONTACT_'+landmark.kind;
                shadow.position.copy(h4WorldPosition(landmark.at,
                    art.userData.anchorSide,-432));
                shadow.quaternion.setFromUnitVectors(H4_DECAL_UP,
                    getRaceFrameAtDistance(landmark.at).up);
                shadow.scale.set(2000,1400,1);
                shadow.userData.visualOnly=true;
                landmark.group.add(shadow);
                h4Gfx07Shadows.push(shadow);
                h4Gfx07Stats.heroShadows++;
                const light=new THREE.PointLight(
                    landmark.kind==='outpost'?0xffbc86:
                    landmark.kind==='spaceport'?0xa2d8f2:0xc4c0ff,
                    landmark.kind==='launch'?1.7:1.5,
                    2700,2);
                light.name='MAP4_GFX07_HERO_BOUNCE_'+landmark.kind;
                light.position.copy(h4WorldPosition(landmark.at,
                    art.userData.anchorSide,
                    landmark.kind==='launch'?870:480));
                light.userData.h4Gfx07=true;
                // The anchor never moves. Avoid searching all landmarks per frame.
                light.userData.h4Gfx07AnchorAt=landmark.at;
                landmark.group.add(light);
                h4Gfx07Lights.push(light);
                h4Gfx07Stats.localLights++;
            }
            zone.userData.h4Gfx07Applied=true;
        }
        function h4Gfx07UpdateLighting(){
            // Zone is already hidden for Map1; additionally gate the three
            // local lights by range to avoid waste in the canyon/industry.
            if(state.activeMap!==MAP_MODES.MAP4)return;
            let visible=0;
            for(const light of h4Gfx07Lights){
                const anchor=light.userData.h4Gfx07AnchorAt;
                const delta=Number.isFinite(anchor)?
                    Math.abs(anchor-state.routeProgress):Infinity;
                light.visible=h4Gfx10CurrentProfile().localLights&&delta<3500&&state.map4Phase===4;
                if(light.visible)visible++;
            }
            h4Gfx07Stats.activeLights=visible;
        }
        const h4WideScenery={byRegion:[0,0,0,0],total:0};
        const h4SceneryGroups=[];
        function h4PopulateWideScenery(zone,regionIndex,def){
            const scenery=new THREE.Group();
            scenery.name='MAP4_W02_WIDE_SCENERY_'+regionIndex;
            const near=new THREE.Group(),far=new THREE.Group();
            near.name='NEAR_TERRAIN_AND_SETTLEMENT';
            far.name='HORIZON_SILHOUETTE';
            scenery.add(far,near);
            const make=(progress,side,height,geometry,material,scale,target)=>{
                const m=new THREE.Mesh(geometry,material);
                m.position.copy(h4WorldPosition(progress,side,-440+height));
                m.quaternion.setFromUnitVectors(H4_UP,getRaceFrameAtDistance(progress).up);
                m.scale.set(scale[0],scale[1],scale[2]);
                target.add(m);
                if(regionIndex===0 && target===near){
                    const sightline=[
                        {at:1950,x:-2080},{at:6100,x:2300},{at:10100,x:-2260}
                    ];
                    if(sightline.some(point=>
                        Math.abs(progress-point.at)<780 &&
                        Math.abs(side-point.x)<850)){
                        m.visible=false;
                        h4Gfx03bCompositionStats.sightlineProps++;
                    }
                }
                h4WideScenery.total++;
                h4WideScenery.byRegion[regionIndex]++;
            };
            const count=regionIndex===1?16:30;
            for(let i=0;i<count;i++){
                const length=def.to-def.from;
                const progress=def.from+(i+0.3)*length/count;
                const sign=i%2===0?-1:1;
                const side=sign*(1680+(i*151)%1510);
                const tall=270+(i*79)%710;
                const geom=regionIndex===0?h4Gfx02RockVariants[(i*3)%8]:
                    regionIndex===1?(i%3===0?H4_GFX04_GEO.brokenPlate:H4_GFX04_GEO.charredCore):
                    regionIndex===2?(i%3?H4_MESHES.structure:H4_MESHES.tower):
                    (i%3?H4_MESHES.structure:H4_MESHES.tower);
                const material=regionIndex===0?h4Gfx02RockMaterial:
                    regionIndex===1?(i%2?H4_GFX04_MAT.soot:H4_GFX04_MAT.armor):
                    regionIndex===2?(i%2?H4_MATERIALS.steel:H4_DETAIL_MAT.oxidized):
                    (i%3?H4_MATERIALS.wall:H4_DETAIL_MAT.armor);
                const h=regionIndex===1?100+(i*17)%150:tall;
                make(progress,side,h*0.5,geom,material,
                    [regionIndex===1?190:180+(i%4)*75,h,170+(i%3)*60],near);
            }
            // Distant skyline reads even when pilots use the expanded flight zone.
            for(let i=0;i<28;i++){
                const progress=def.from+(i+0.4)*(def.to-def.from)/28;
                const sign=i%2===0?-1:1;
                const side=sign*(3850+(i*103)%950);
                const size=regionIndex===0?450+(i*117)%750:
                    regionIndex===1?250+(i*43)%310:
                    regionIndex===2?580+(i*83)%880:500+(i*67)%920;
                const geometry=regionIndex===0?h4Gfx02RockVariants[(i*5)%8]:
                    regionIndex===1?(i%4===0?H4_GFX04_GEO.fracturedCarrier:
                        H4_GFX04_GEO.brokenPlate):
                    regionIndex===2?H4_MESHES.tower:H4_MESHES.structure;
                const material=regionIndex===0?h4Gfx02RockMaterial:
                    regionIndex===1?(i%2?H4_GFX04_MAT.armor:H4_GFX04_MAT.soot):
                    regionIndex===2?H4_MATERIALS.steel:H4_MATERIALS.wall;
                make(progress,side,size*0.5,geometry,material,
                    [220+(i%3)*100,size,250+(i%4)*60],far);
            }
            // A memorable opening panorama: large formations flank the launch area
            // but never block its central takeoff path.
            if(regionIndex===0){
                for(let i=0;i<8;i++){
                    const side=(i%2?1:-1)*(1100+(i%4)*390);
                    const d=250+Math.floor(i/2)*620;
                    const h=360+(i%3)*210;
                    make(d,side,h*0.5,h4Gfx02RockVariants[(i*5)%8],
                        h4Gfx02RockMaterial,
                        [200+(i%3)*90,h,190+(i%2)*100],near);
                }
            }
            zone.add(scenery);
            h4SceneryGroups.push({near,far,regionIndex});
        }

