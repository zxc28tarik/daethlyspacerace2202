        // MAP2-48: the final Map2 model sources are now embedded in this
        // self-contained HTML. All placement/physics rules stay in Map2.
        let map2IndependentLibrary=null;
        let map2IndependentLoadPromise=null;
        async function map2LoadIndependentLibrary(){
            if(map2IndependentLibrary)return map2IndependentLibrary;
            if(map2IndependentLoadPromise)return map2IndependentLoadPromise;
            map2IndependentLoadPromise=(async()=>{
                const content=document.getElementById('map2-48-gzip-archive')?.content?.textContent?.trim();
                const manifestContent=document.getElementById('map2-48-source-manifest')?.content?.textContent;
                if(!content||!manifestContent)
                    throw new Error('MAP2-48 embedded asset snapshot missing');
                if(typeof DecompressionStream!=='function')
                    throw new Error('MAP2-48 gzip decoding unavailable in this browser');
                const bytes=Uint8Array.from(atob(content),c=>c.charCodeAt(0));
                const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
                const json=await new Response(stream).text();
                const model=new THREE.ObjectLoader().parse(JSON.parse(json));
                const manifest=JSON.parse(manifestContent);
                const sources=new Map(model.children.map(obj=>[obj.userData.map2LibraryId,obj]));
                const get=id=>{
                    const result=sources.get(id);
                    if(!result)throw new Error('MAP2-48 missing archived source: '+id);
                    return result;
                };
                const stations=Array.from({length:6},(_,i)=>get('station-'+i));
                const city=get('urban-district');
                const landmarks=manifest.sourceManifest
                    .filter(m=>m.id.startsWith('landmark-'))
                    .map(m=>({at:m.progress,group:get(m.id)}));
                const finalCorridors=manifest.sourceManifest
                    .filter(m=>m.id.startsWith('final-corridor-'))
                    .map(m=>get(m.id));
                const industrialVisuals=get('industrial-visuals');
                if(stations.length!==6||landmarks.length!==8||finalCorridors.length<20)
                    throw new Error('MAP2-48 source family incomplete');
                map2IndependentLibrary={stations,city,landmarks,finalCorridors,industrialVisuals,
                    manifest,model};
                window.starbladeMap2IndependentAssets={
                    mode:'ARCHIVED_MAP2_SOURCES',roots:manifest.libraryRootCount,
                    meshes:manifest.originalMeshCount,compressedBytes:bytes.byteLength,
                    map4WorldConstructed:false
                };
                return map2IndependentLibrary;
            })().catch(error=>{
                // MAP2-50: reject missing independent sources; never construct Map4.
                console.error('MAP2 independent asset load failed:',error);
                window.starbladeMap2IndependentAssets={mode:'MAP2_ASSET_LOAD_FAILED',error:String(error)};
                map2IndependentLoadPromise=null;
                return null;
            });
            return map2IndependentLoadPromise;
        }

