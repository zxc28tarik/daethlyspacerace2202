        // NEXT-11C20: SB-07 "ZENIT", built from the user's APPROVED
        // reference image. Map1 only. This REPLACES, not layers over, R-01.
        // White ceramic/silver metal with red racing stripes, a long wedge
        // prow, broad swept wings, tall red/grey OUTBOARD vertical endplates
        // and two intricately ringed blue-plasma thrusters. No weapons.
        // Image is a visual target, not a 3D mesh or copyrighted asset.
        function h4Ship20ZenitBuild(){
            const root=new THREE.Group();
            root.name='NEXT11C20_SB-07_ZENIT_MAP1_RACECRAFT';
            root.userData={
                visualOnly:true,noCollider:true,authoredShipId:'SB-07',
                authoredShipName:'ZENİT',raceOnly:true,
                source:'user-approved design concept',
                replacementFor:'R-01 VEKTÖR',
                shipType:'racing',weaponMounts:0
            };
            const parts={HULL:[],SECOND:[],RED:[],DARK:[],
                GLASS:[],ORANGE:[],PLASMA:[]};
            // NEXT11C20G: antialias was already enabled at the renderer.
            // Increase the ACTUAL silhouette and machining geometry:
            // 12-sided round seam strips (was 4-sided box),
            // 24-sided barrels and 10x32 circular exhaust rims.
            const cube=new THREE.BoxGeometry(1,1,1),
                lineTube=new THREE.CylinderGeometry(.5,.5,1,16,1,false),
                tube=new THREE.CylinderGeometry(.5,.5,1,32),
                ring=new THREE.TorusGeometry(.5,.085,10,40);
            const m=new THREE.Matrix4(),
                p=new THREE.Vector3(),s=new THREE.Vector3(),
                q=new THREE.Quaternion(),e=new THREE.Euler();
            let partCount=0,roundLineCount=0;
            const emit=(geom,key,x=0,y=0,z=0,w=1,h=1,d=1,
                rx=0,ry=0,rz=0)=>{
                m.compose(p.set(x,y,z),
                    q.setFromEuler(e.set(rx,ry,rz)),
                    s.set(w,h,d));
                const transformed=geom.clone().applyMatrix4(m);
                const unindexed=transformed.index?
                    transformed.toNonIndexed():transformed;
                if(unindexed!==transformed)transformed.dispose();
                parts[key].push(unindexed);
                partCount++;
            };
            const box=(key,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>
                emit(cube,key,x,y,z,w,h,d,rx,ry,rz);
            const cyl=(key,x,y,z,r,length)=>
                emit(tube,key,x,y,z,r*2,length,r*2,Math.PI/2);
            const hoop=(key,x,y,z,r)=>
                emit(ring,key,x,y,z,r*2,r*2,1);
            const line=(key,a,b,thick)=>{
                const A=new THREE.Vector3(...a),
                    B=new THREE.Vector3(...b),
                    mid=A.clone().add(B).multiplyScalar(.5),
                    vec=B.clone().sub(A);
                const helper=new THREE.Matrix4();
                helper.makeRotationFromQuaternion(
                    new THREE.Quaternion().setFromUnitVectors(
                        new THREE.Vector3(0,1,0),vec.clone().normalize()));
                // Smooth machined tubular seam instead of jagged
                // four-corner extrusion. Still merged into 7 batches.
                const temp=lineTube.clone();
                // NEXT11C20H: stable minimum machining seam diameter
                // prevents 0.038-0.049 details from disappearing at
                // cinematic chase distance (no global blur or FXAA).
                const diameter=Math.max(thick,.056);
                temp.applyMatrix4(new THREE.Matrix4().compose(
                    mid,new THREE.Quaternion().setFromRotationMatrix(helper),
                    new THREE.Vector3(diameter,vec.length(),diameter)));
                const g=temp.index?temp.toNonIndexed():temp;
                if(g!==temp)temp.dispose();
                parts[key].push(g);partCount++;roundLineCount++;
            };
            const {hullRoofY,sb07RoofNormalCounts,sb07PolishedRoofNormalCounts}=buildZenitHullAndWings(emit,line);
            buildZenitNoseAndCockpit(emit,box,line,hullRoofY);
            buildZenitEngineAndRear(emit,box,cyl,hoop,line,sb07RoofNormalCounts,sb07PolishedRoofNormalCounts);
            const mats=createZenitMaterials();
            const {balancedColorKeys,balancedColorVertexCount,balancedColorVertexByFamily,triangleCount}=buildZenitBatches(root,parts,mats);
            addZenitEngineHalos(root);
            // Retained only used reusable source primitives.
            for(const g of [cube,lineTube,tube,ring])g.dispose();
            root.userData.parts=partCount;
            root.userData.triangles=triangleCount;
            root.userData.materialBatches=root.children.length;
            root.userData.detailPass='NEXT11C20K';
            root.userData.paintSurfaceLift=.016;
            root.userData.flapSurfaceLift=.012;
            root.userData.rootLipSurfaceLift=.012;
            root.userData.duplicateEngineRingsRemoved=2;
            root.userData.overlapSurfaceAudit=true;
            root.userData.noseStripeHullStations=5;
            root.userData.noseStripeWidthSamples=3;
            root.userData.noseStripeSkinClearance=.018;
            root.userData.flushedWingShrouds=2;
            root.userData.colorHierarchy='SB07_BALANCED';
            root.userData.hullContourRevision='NEXT11C21U';
            root.userData.hullContourNewObjects=0;
            root.userData.hullContourVertexOnly=true;
            root.userData.raceRedFlowVersion='NEXT11C21C';
            root.userData.engineToneVersion='NEXT11C21D';
            root.userData.engineToneOriginalEnergy=true;
            root.userData.raceRedFlowOriginalGeometry=true;
            root.userData.colorHierarchyVersion='NEXT11C21B-E';
            root.userData.colorHierarchyFamilies=balancedColorKeys.slice();
            root.userData.colorHierarchyPigmentVertices=
                balancedColorVertexCount;
            root.userData.colorHierarchyByFamily=
                balancedColorVertexByFamily;
            root.userData.colorHierarchyNativeAA=true;
            root.userData.colorHierarchyDrawCallNeutral=true;
            root.userData.colorHierarchyNoExtraShipParts=true;
            root.userData.colorHierarchyOriginalMaterialHex=true;
            root.userData.pbrCeramicGunmetalSplit=true;
            root.userData.pbrFinishAtlasSize=128;
            root.userData.pbrFinishFamilies=['ceramic','gunmetal'];
            root.userData.pbrMaterialBatchCountUnchanged=7;
            root.userData.pbrRedFinishPreserved=true;
            root.userData.pbrOriginalMSAA=true;
            root.userData.pbrNoNewGeometry=true;
            root.userData.polishedNoseAndEngineRoofs=true;
            root.userData.noseRoofNormalCount=sb07RoofNormalCounts.nose;
            root.userData.engineRoofNormalCount=sb07RoofNormalCounts.engine;
            root.userData.noseHullSideWindingOutward=true;
            root.userData.engineSpineWindingOutward=true;
            root.userData.hullEndCapsUnchanged=true;
            root.userData.noseAndEnginePositionsUnchanged=true;
            root.userData.noseAndEngineNativeMSAA=true;
            root.userData.noseAndEngineOnlyNormalsAndWinding=true;
            root.userData.polishedLoftRoofNormals=true;
            root.userData.polishedLoftNormalCounts=[
                sb07PolishedRoofNormalCounts.wingRoot,
                sb07PolishedRoofNormalCounts.frontShoulder,
                sb07PolishedRoofNormalCounts.aftEngineBridge
            ];
            root.userData.polishedLoftNormalTypes=3;
            root.userData.aftBridgeWindingCorrected=true;
            root.userData.noNormalOverlayGeometry=true;
            root.userData.contouredFrontShoulders=2;
            root.userData.frontShoulderStations=5;
            root.userData.frontShoulderCrossSections=7;
            root.userData.frontShoulderPaintGrids=[9,3];
            root.userData.frontShoulderRedClearance=.012;
            root.userData.taperedAftWingBridges=2;
            root.userData.aftBridgeStations=5;
            root.userData.shoulderBoxesReplaced=4;
            root.userData.aftBoxesReplaced=2;
            root.userData.shoulderGeometryNoExtraPieces=true;
            root.userData.shoulderOriginalMSAA=true;
            root.userData.conformalWingPaintStrips=2;
            root.userData.wingPaintTessellation=[17,3];
            root.userData.wingPaintSurfaceY=-.096;
            root.userData.oldWingPaintExtrusionsReplaced=2;
            root.userData.inlaidFlapSeams=2;
            root.userData.oldFlapCylindersReplaced=2;
            root.userData.wingPaintOriginalMSAA=true;
            root.userData.wingPaintNoExtraPieces=true;
            root.userData.unifiedWingRootBridges=2;
            root.userData.wingRootBridgeStations=5;
            root.userData.wingRootBridgeColumns=6;
            root.userData.wingRootFormerSeamsReplaced=2;
            root.userData.wingRootNoAdditionalPieces=true;
            root.userData.wingRootPreservesOriginalMSAA=true;
            root.userData.contouredEngineSpines=2;
            root.userData.roofConformalSpineStripes=2;
            root.userData.engineSpineStations=6;
            root.userData.engineSpinePaintLift=.014;
            root.userData.engineSpineDetachedTipRemoved=true;
            root.userData.geometryPartReductionProtected=true;
            root.userData.unifiedNoseStripe=true;
            root.userData.integratedWingRootPanels=4;
            root.userData.integratedWingRootChannels=2;
            root.userData.continuousCanopyRails=2;
            root.userData.integratedWingRearRails=4;
            root.userData.integratedNacelleGrooves=2;
            root.userData.integratedAnnularBands=6;
            root.userData.connectedCoolantConduits=2;
            root.userData.consolidationPass=true;
            root.userData.minMachiningLineDiameter=.056;
            root.userData.boundedHaloOpacity=[.14,.38];
            root.userData.boundedHaloSize=[1.68,2.06];
            root.userData.reviewStudioCapture=true;
            root.userData.lineRadialSegments=16;
            root.userData.roundLineCount=roundLineCount;
            root.userData.engineBarrelSegments=32;
            root.userData.engineRimRadialSegments=40;
            root.userData.engineRimTubularSegments=10;
            root.userData.wingBevelSegments=4;
            root.userData.finBevelSegments=4;
            root.userData.deckBevelSegments=2;
            root.userData.canopyCrossSections=11;
            root.userData.haloMipmapped=true;
            root.userData.engineHaloCount=2;
            root.userData.engineHaloTextureSize=128;
            root.userData.nozzleRecesses=0;
            root.userData.sealedWingRootLines=2;
            root.userData.flushWingTopcoats=true;
            root.userData.recessedWingLouverPairs=2;
            root.userData.engineThroatRings=6;
            root.userData.thermalShieldSegments=0;
            root.userData.controlSurfacePanels=2;
            root.userData.engineStatorVanes=20;
            root.userData.bellySpars=4;
            root.userData.nacelleLouverPairs=2;
            root.userData.coolantManifolds=2;
            root.userData.aeroIntakes=2;
            root.userData.finStructuralPass=true;
            root.userData.cockpitClearcoat=.75;
            root.userData.thrustGlow=0;
            root.userData.facetedCanopy=true;
            root.userData.wingDeckPanels=14;
            root.userData.nozzleCrowns=2;
            root.userData.nozzlePetals=0;
            root.userData.sharedMicrofinish=true;
            root.userData.visualSpan=15.6;
            root.userData.maxTailFinY=2.9;
            h4Ship19Stats.raceParts=partCount;
            h4Ship19Stats.batches+=root.children.length;
            return root;
        }

