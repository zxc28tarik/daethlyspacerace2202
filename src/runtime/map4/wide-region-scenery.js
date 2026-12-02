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

