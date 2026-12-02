        // NEXT11C8: architecture, not more collision boxes. Overlay an authored
        // ventilated facade and service flutes on the EXISTING protected W02
        // physical shells. The exact 34 historical mesh geometries/AABBs stay.
        // A single batched mesh per geometry family; no physical registration.
        const h4Gfx11c8Stats={
            facades:0,boxFacades:0,towerFacades:0,batches:0,
            trianglesAdded:0,groundAtlases:0,groundUpdated:0,
            addedColliders:0,addedLights:0,
            protectedGeometryUnchanged:true,protectedNavigationUnchanged:true,
            lookEnabled:true,nativeGpuVerified:false,humanAestheticApproval:false
        };
        let h4Gfx11c8Root=null,h4Gfx11c8Ground=null,
            h4Gfx11c8GroundMaterial=null,h4Gfx11c8GroundFallback=null;
        function h4Gfx11c8FacadeGeometry(tower){
            const box=new THREE.BoxGeometry(1,1,1).toNonIndexed();
            const positions=[],normals=[],colors=[],uvs=[];
            const matrix=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3();
            const p=new THREE.Vector3(),sc=new THREE.Vector3();
            const q=new THREE.Quaternion(),e=new THREE.Euler();
            const v=new THREE.Vector3(),n=new THREE.Vector3();
            const pa=box.getAttribute('position'),na=box.getAttribute('normal'),
                ua=box.getAttribute('uv');
            const add=(x,y,z,w,h,d,hex,angle=0)=>{
                p.set(x,y,z);e.set(0,angle,0);q.setFromEuler(e);
                sc.set(w,h,d);matrix.compose(p,q,sc);
                normalMatrix.getNormalMatrix(matrix);
                const color=new THREE.Color(hex);
                appendBakedGeometryVertices(pa,na,ua,matrix,normalMatrix,color,
                    positions,normals,colors,uvs,1.5,v,n);
            };
            const dark=0x24353f,steel=0x617782,
                copper=0x8a6b57,light=0x8fa5aa;
            if(!tower){
                // True recessed negative-space vent slots and braced facade:
                // dark voids, horizontal louvres and exposed vertical members.
                // Protrusion stays within ~2% of the original unit-shell size.
                for(const side of [-1,1]){
                    const z=side*.511;
                    for(const x of [-.42,.42])
                        add(x,.015,z,.045,.87,.025,steel);
                    for(const y of [-.37,.37])
                        add(0,y,z,.86,.055,.026,dark);
                    for(const cx of [-.255,0,.255])
                        for(const cy of [-.15,.19]){
                            add(cx,cy,z,.207,.22,.018,dark);
                            for(const slit of [-1,0,1])
                                add(cx,cy+slit*.058,z+side*.013,
                                    .186,.020,.018,slit===0?copper:light);
                        }
                    // Irregular maintenance hatches identify machinery,
                    // not another generic cube/wall.
                    add(.31,-.33,z+side*.012,.13,.09,.012,copper);
                }
                for(const x of [-.47,.47])
                    for(const z of [-.32,.32])
                        add(x,0,z,.024,.91,.055,dark);
                for(const x of [-.38,.38])
                    add(x,.49,0,.055,.018,.79,steel);
                add(0,.49,0,.59,.021,.42,dark);
            }else{
                // Seven-sided original cylindrical shell. Vertical heat
                // exchangers instead of glowing rings or bright toy collars.
                for(let i=0;i<7;i++){
                    const angle=i*Math.PI*2/7;
                    const x=Math.sin(angle)*1.009,
                          z=Math.cos(angle)*1.009;
                    add(x,-.01,z,.085,.85,.028,i%3===0?copper:steel,
                        angle);
                    for(const y of [-.26,.16])
                        add(x,y,z+Math.cos(angle)*.014,.10,.058,.036,
                            dark,angle);
                }
                // Slim roof fixture (still visual only) with open centre.
                for(let i=0;i<4;i++){
                    const angle=(i+.5)*Math.PI/2;
                    add(Math.sin(angle)*.67,.475,
                        Math.cos(angle)*.67,.12,.022,.16,light,angle);
                }
            }
            box.dispose();
            const geometry=new THREE.BufferGeometry();
            geometry.name=tower?
                'MAP4_GFX11C8_SCULPTED_TOWER_COOLING_FLUTES':
                'MAP4_GFX11C8_INDUSTRIAL_LV_VENT_FACADE';
            geometry.setAttribute('position',
                new THREE.Float32BufferAttribute(positions,3));
            geometry.setAttribute('normal',
                new THREE.Float32BufferAttribute(normals,3));
            geometry.setAttribute('color',
                new THREE.Float32BufferAttribute(colors,3));
            geometry.setAttribute('uv',
                new THREE.Float32BufferAttribute(uvs,2));
            geometry.computeBoundingBox();geometry.computeBoundingSphere();
            return geometry;
        }
        function h4Gfx11c8GroundAtlas(){
            const canvas=document.createElement('canvas');
            canvas.width=canvas.height=256;
            const context=canvas.getContext('2d');
            const data=context.createImageData(256,256);
            const hash=(x,y)=>{
                let v=Math.imul(x+77,374761393)^
                    Math.imul(y+133,668265263);
                v=Math.imul(v^(v>>>13),1274126177);
                return ((v^(v>>>16))>>>0)/4294967295;
            };
            for(let y=0;y<256;y++)for(let x=0;x<256;x++){
                const noise=hash(x,y),patch=hash(x>>4,y>>4),
                    gravel=hash(x>>2,y>>2);
                const hairline=x%77<2||y%91<2;
                const stain=Math.sin((x+32)*.038)*
                    Math.sin((y+14)*.065)>.68;
                const value=Math.max(50,Math.min(230,
                    Math.round(188+(noise-.5)*45+(gravel-.5)*34+
                        (patch-.5)*30-(hairline?35:0)-(stain?23:0))));
                const at=(y*256+x)*4;
                data.data[at]=value;
                data.data[at+1]=value+1;
                data.data[at+2]=Math.min(255,value+3);
                data.data[at+3]=255;
            }
            context.putImageData(data,0,0);
            // Small irregular tar seams and oil drips, not perfect checker.
            context.strokeStyle='rgba(37,42,43,.32)';
            context.lineWidth=1.4;
            for(let i=0;i<17;i++){
                const x=(i*47+23)%256,y=(i*79+51)%256;
                context.beginPath();context.moveTo(x,y);
                context.lineTo(x+10+(i%4)*6,y+3);
                context.lineTo(x+22+(i%3)*7,y+8+(i%5)*3);
                context.stroke();
            }
            const texture=new THREE.CanvasTexture(canvas);
            texture.name='MAP4_GFX11C8_AUTHORED_CONCRETE_SILT_ALBEDO';
            texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
            texture.encoding=THREE.sRGBEncoding;
            texture.anisotropy=4;
            texture.needsUpdate=true;
            return texture;
        }
        function h4Gfx11c8BuildFacades(zone){
            if(h4Gfx11c8Root)return;
            if(!h4Gfx11c5WeatherMap)
                throw new Error('NEXT11C8 requires existing steel atlas');
            const shells=zone.children.filter(m=>m.isMesh&&
                m.userData.h4Vis02Protected&&!!m.userData.h4Collider);
            if(shells.length<20)
                throw new Error('NEXT11C8 missing W02 protected facades');
            const originals=shells.map(m=>({
                mesh:m,geo:m.geometry,collider:m.userData.h4Collider
            }));
            const root=new THREE.Group();
            root.name='MAP4_GFX11C8_AUTHORED_INDUSTRY_FACADES';
            root.userData.visualOnly=true;
            root.userData.noCollider=true;
            for(const isTower of [false,true]){
                const targets=shells.filter(m=>m.geometry===
                    (isTower?H4_MESHES.tower:H4_MESHES.structure));
                if(!targets.length)continue;
                const geometry=h4Gfx11c8FacadeGeometry(isTower);
                const material=new THREE.MeshStandardMaterial({
                    name:isTower?'MAP4_GFX11C8_COOLING_FLUTE_PBR':
                        'MAP4_GFX11C8_VENTILATED_FACADE_PBR',
                    map:h4Gfx11c5WeatherMap,
                    bumpMap:h4Gfx11c5WeatherMap,bumpScale:.009,
                    vertexColors:true,color:0xb9c3c4,
                    metalness:.50,roughness:.80,
                    side:THREE.DoubleSide
                });
                const batch=new THREE.InstancedMesh(
                    geometry,material,targets.length);
                batch.name=isTower?'MAP4_GFX11C8_TOWER_FACADES':
                    'MAP4_GFX11C8_BLOCK_FACADES';
                batch.userData.visualOnly=true;
                batch.userData.noCollider=true;
                batch.frustumCulled=false;
                for(let i=0;i<targets.length;i++){
                    const source=targets[i];
                    source.updateMatrix();
                    batch.setMatrixAt(i,source.matrix);
                    batch.setColorAt(i,new THREE.Color(
                        [0xb5a798,0x9bb0b7,0x9fa1ab][i%3]));
                }
                batch.instanceMatrix.setUsage(THREE.StaticDrawUsage);
                batch.instanceMatrix.needsUpdate=true;
                if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
                root.add(batch);
                h4Gfx11c8Stats.facades+=targets.length;
                if(isTower)h4Gfx11c8Stats.towerFacades+=targets.length;
                else h4Gfx11c8Stats.boxFacades+=targets.length;
                h4Gfx11c8Stats.batches++;
                h4Gfx11c8Stats.trianglesAdded+=
                    geometry.getAttribute('position').count/3*targets.length;
            }
            if(h4Gfx11c8Stats.facades!==shells.length)
                throw new Error('NEXT11C8 lost a protected facade');
            for(const original of originals)
                if(original.mesh.geometry!==original.geo||
                   original.mesh.userData.h4Collider!==original.collider)
                    throw new Error('NEXT11C8 changed W02 physics identity');
            const groundEntry=h4Gfx11c7Styled.find(x=>x.kind==='GROUND');
            if(!groundEntry||!groundEntry.mesh.userData.h4TerrainSceneryOnly)
                throw new Error('NEXT11C8 missing C7 visual-only ground');
            const atlas=h4Gfx11c8GroundAtlas();
            h4Gfx11c8Ground=groundEntry.mesh;
            h4Gfx11c8GroundFallback=groundEntry;
            h4Gfx11c8GroundMaterial=groundEntry.styled.clone();
            h4Gfx11c8GroundMaterial.name=
                'MAP4_GFX11C8_WORN_INDUSTRIAL_GROUND';
            h4Gfx11c8GroundMaterial.map=atlas;
            h4Gfx11c8GroundMaterial.color.setHex(0xc6c8c6);
            h4Gfx11c8GroundMaterial.roughness=1;
            h4Gfx11c8GroundMaterial.metalness=0;
            h4Gfx11c8GroundMaterial.needsUpdate=true;
            h4Gfx11c8Stats.groundAtlases=1;
            h4Gfx11c8Stats.groundUpdated=1;
            zone.add(root);h4Gfx11c8Root=root;
            h4Gfx11c8UpdateQuality();
        }
        function h4Gfx11c8SetLook(enabled){
            h4Gfx11c8Stats.lookEnabled=!!enabled;
            h4Gfx11c8UpdateQuality();
        }
        function h4Gfx11c8UpdateQuality(){
            if(!h4Gfx11c8Root)return;
            const active=h4Gfx11c8Stats.lookEnabled &&
                state.activeMap===MAP_MODES.MAP4 &&
                state.map4Phase===3 && h4Gfx10ProfileName!=='LOW';
            h4Gfx11c8Root.visible=active;
            const fallback=h4Gfx11c7Stats.lookEnabled &&
                state.activeMap===MAP_MODES.MAP4 &&
                state.map4Phase===3 && h4Gfx10ProfileName!=='LOW'?
                    h4Gfx11c8GroundFallback.styled:
                    h4Gfx11c8GroundFallback.original;
            const target=active?h4Gfx11c8GroundMaterial:fallback;
            if(h4Gfx11c8Ground.material!==target)
                h4Gfx11c8Ground.material=target;
        }


