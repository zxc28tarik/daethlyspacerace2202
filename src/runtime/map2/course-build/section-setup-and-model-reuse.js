        function map2BuildCourse(){
            if(map2Sections.length)return;
            buildMap2CityPanorama();
            const roadSurfaceY=-BOUNDARY_RULES.maxRadius-34;
            const firstTechnicalStart=MAP2_SEGMENTS[2].from*MAP2_DISTANCE;
            const architectureSurfaces=map2ArchitectureSurfaces();
            const facilities=map2FacilityDesigns();
            const equipmentShell=new THREE.MeshStandardMaterial({
                color:0x798590,map:architectureSurfaces.metal,metalness:.38,roughness:.64
            });
            const guideMat=new THREE.LineBasicMaterial({color:0x95b4b5,transparent:true,opacity:.55});
            const deckMat=H4_MATERIALS.wall;
            for(let from=0;from<MAP2_DISTANCE;from+=2500){
                const section=new THREE.Group();const to=Math.min(MAP2_DISTANCE,from+2500);
                section.userData.from=from;section.userData.to=to;
                // MAP2-27: the real buildings define TECH, not continuous painted rails.
                // Retain the original rails only in non-TECH sectors, split exactly at boundaries.
                for(const seg of MAP2_SEGMENTS){
                    if(seg.kind==='TECH')continue;
                    const start=Math.max(from,seg.from*MAP2_DISTANCE);
                    const end=Math.min(to,seg.to*MAP2_DISTANCE);
                    if(end-start<1)continue;
                    for(const side of [-1,1]){
                        const pts=[];
                        const append=d=>{
                            const f=getRaceFrameAtDistance(d);
                            pts.push(f.center.clone().addScaledVector(f.right,side*355).addScaledVector(f.up,-205));
                        };
                        for(let d=start;d<end;d+=125)append(d);
                        append(end);
                        const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),guideMat);
                        line.name='MAP2_OPEN_SECTOR_GUIDE';
                        line.userData={map2OpenSectorGuide:true,from:start,to:end,kind:seg.kind};
                        section.add(line);
                    }
                }
                map2Sections.push(section);map2CourseGroup.add(section);
            }
            const sectionAt=map2CourseSectionAt;

            // MAP2-13: exact copies of the FINAL Map4 W05 industrial stations.
            // h4IndustrialGroups are built by Map4 itself, then clone(true) preserves
            // their complete child tree, geometry and material references.
            const map2ExactMap4Sources=map2IndependentLibrary.stations.slice(0,6);
            if(map2ExactMap4Sources.length!==6)
                throw new Error('MAP2-13 requires six final Map4 industrial station groups');
            const map2CloneExactMap4Station=(...args)=>map2CloneStationFromSources(map2ExactMap4Sources,...args);

            // All Map2 archived model-copy implementations live in map2/model-reuse.js.

            window.starbladeMap2BuildingPassageAt=map2BuildingPassageAt;

