        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x040310);
        // NEXT11C21K: preserve all obstacles, but retain material contrast
        // farther down the rail. At 1,500 route units original 0.00055
        // fog transmission was ~0.51; 0.00044 yields ~0.65.
        // Map4 uses its own existing planetary atmosphere unchanged.
        const MAP1_C21K_DISTANCE_GRADE=Object.freeze({
            fogColor:0x0d0e21,
            density:0.00044,
            smallColor:0xb0b3be,
            mediumColor:0xa09aa7,
            largeColor:0xa3928a
        });
        scene.fog = new THREE.FogExp2(
            MAP1_C21K_DISTANCE_GRADE.fogColor,
            MAP1_C21K_DISTANCE_GRADE.density
        );

        // NEXT11C21L: restrained Map1-only existing-light hierarchy. No
        // new 3D parts, spawn changes, collisions or gameplay side effects.
        // Cooler purple rewards, restrained industrial amber warnings and
        // smaller distant stars keep the original pickups readable.
        const MAP1_C21L_LIGHT_BALANCE=Object.freeze({
            starSize:2.5,starOpacity:.78,
            barrierGlow:0xf4a667,barrierGlowOpacity:.74,
            barrierLine:0xf1c58d,barrierLineOpacity:.74,
            rewardRoughness:.48,rewardEmissive:.44,
            rewardEdge:0xd7c9ff,rewardEdgeOpacity:.82,
            rewardCore:0x95dcea,rewardCoreOpacity:.78
        });

        const camera = new THREE.PerspectiveCamera(68, W / H, 0.5, 4500);
        const renderer = new THREE.WebGLRenderer({ canvas: gameCanvas, antialias: true });
        renderer.setSize(W, H);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        // NEXT10/GFX10: user-selectable render budgets for Map4 only.
        // All game rules, weapon timing, pilot AI and collision remain invariant.
        const H4_GFX10_PROFILES=Object.freeze({
            HIGH:Object.freeze({resolutionScale:1,lodRange:1,detailRange:1,fxCap:1,localLights:true}),
            BALANCED:Object.freeze({resolutionScale:.84,lodRange:.86,detailRange:.84,fxCap:.75,localLights:true}),
            LOW:Object.freeze({resolutionScale:.67,lodRange:.68,detailRange:.66,fxCap:.50,localLights:false})
        });
        const H4_GFX10_ORDER=Object.freeze(['HIGH','BALANCED','LOW']);
        let h4Gfx10ProfileName=uiSettings.graphics;
        const h4Gfx10Stats={preset:'HIGH',pixelRatio:Math.min(window.devicePixelRatio||1,2),
            samples:0,frameP95Ms:null,frameMedianMs:null,renderCalls:0,
            triangles:0,geometries:0,textures:0,profileChanges:0,
            changedColliders:0,hardwareGpuFpsVerified:false};
        const h4Gfx10FrameWindow=[];
        function h4Gfx10CurrentProfile(){return H4_GFX10_PROFILES[h4Gfx10ProfileName];}
        function h4Gfx10SetProfile(preset){
            if(!Object.prototype.hasOwnProperty.call(H4_GFX10_PROFILES,preset))return false;
            h4Gfx10ProfileName=preset;
            if(uiSettings.graphics!==preset){uiSettings.graphics=preset;uiSaveSettings();}
            const pauseQuality=document.getElementById('ui-setting-graphics');
            if(pauseQuality)pauseQuality.value=preset;
            h4Gfx10Stats.preset=preset;
            h4Gfx10Stats.profileChanges++;
            const isMap4=state.activeMap===MAP_MODES.MAP4;
            const dpr=Math.min(window.devicePixelRatio||1,2);
            const ratio=isMap4?dpr*h4Gfx10CurrentProfile().resolutionScale:dpr;
            renderer.setPixelRatio(ratio);
            h4Gfx10Stats.pixelRatio=ratio;
            const select=document.getElementById('h4-quality-select');
            if(select)select.value=preset;
            const hud=document.getElementById('h4-quality-hud');
            if(hud){
                hud.textContent='GFX: '+preset+' (F7)';
                hud.classList.toggle('hidden',!isMap4);
            }
            return true;
        }
        function h4Gfx10RecordFrame(frameMilliseconds){
            if(state.activeMap!==MAP_MODES.MAP4||!state.running||
                state.paused||!Number.isFinite(frameMilliseconds)||
                frameMilliseconds<=0||frameMilliseconds>250)return;
            h4Gfx10FrameWindow.push(frameMilliseconds);
            if(h4Gfx10FrameWindow.length>240)h4Gfx10FrameWindow.shift();
            h4Gfx10Stats.samples++;
            h4Gfx10Stats.renderCalls=renderer.info.render.calls;
            h4Gfx10Stats.triangles=renderer.info.render.triangles;
            h4Gfx10Stats.geometries=renderer.info.memory.geometries;
            h4Gfx10Stats.textures=renderer.info.memory.textures;
            if(h4Gfx10FrameWindow.length>=30 && h4Gfx10Stats.samples%30===0){
                const ordered=[...h4Gfx10FrameWindow].sort((a,b)=>a-b);
                h4Gfx10Stats.frameMedianMs=ordered[Math.floor((ordered.length-1)*.5)];
                h4Gfx10Stats.frameP95Ms=ordered[Math.floor((ordered.length-1)*.95)];
            }
            // Browser rAF timing/SwiftShader != real native-GPU timing;
            // this flag intentionally stays false until external acceptance.
        }


        // Işıklandırma
        const ambientLight = new THREE.AmbientLight(0x443366, 1.6);
        scene.add(ambientLight);

        const nebulaLight1 = new THREE.DirectionalLight(0xff55aa, 1.8);
        nebulaLight1.position.set(-500, 400, -600);
        scene.add(nebulaLight1);

        const nebulaLight2 = new THREE.DirectionalLight(0x00e5ff, 1.6);
        nebulaLight2.position.set(500, -300, 400);
        scene.add(nebulaLight2);

        // NEXT11C21S: harmonize the EXISTING 2600 stars + 38 original
        // nebulae into a calmer cool-white/blue/violet/amber space field.
