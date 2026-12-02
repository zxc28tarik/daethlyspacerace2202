        /* UIUX-05: versioned preferences, safe even when file:// storage is blocked. */
        const UI_SETTINGS_KEY='deathly-space-race.uiux05.v1';
        const UI_SETTINGS_DEFAULTS=Object.freeze({
            masterVolume:100,graphics:'HIGH',hudText:'NORMAL',hudDensity:'COMPACT',
            highContrast:false,reducedMotion:false
        });
        function uiLoadSettings(){
            let saved=null;
            try{saved=JSON.parse(localStorage.getItem(UI_SETTINGS_KEY)||'null');}
            catch(_err){saved=null;}
            const prefs={...UI_SETTINGS_DEFAULTS};
            if(!saved||typeof saved!=='object')return prefs;
            if(Number.isFinite(saved.masterVolume)&&saved.masterVolume>=0&&saved.masterVolume<=100)
                prefs.masterVolume=Math.round(saved.masterVolume/5)*5;
            if(['HIGH','BALANCED','LOW'].includes(saved.graphics))prefs.graphics=saved.graphics;
            if(['NORMAL','LARGE'].includes(saved.hudText))prefs.hudText=saved.hudText;
            if(['COMPACT','DETAILED'].includes(saved.hudDensity))prefs.hudDensity=saved.hudDensity;
            if(typeof saved.highContrast==='boolean')prefs.highContrast=saved.highContrast;
            if(typeof saved.reducedMotion==='boolean')prefs.reducedMotion=saved.reducedMotion;
            return prefs;
        }
        const uiSettings=uiLoadSettings();
        let uiStorageAvailable=null;
        function uiSaveSettings(){
            try{localStorage.setItem(UI_SETTINGS_KEY,JSON.stringify(uiSettings));uiStorageAvailable=true;}
            catch(_err){uiStorageAvailable=false;}
            const status=document.getElementById('ui-settings-save-status');
            if(status)status.textContent=uiStorageAvailable?
                'Tercihler bu tarayıcıya kaydedildi':'Depolama kapalı · geçici ayarlar';
            return uiStorageAvailable;
        }
        class OverdriveSound {
            constructor() {
                this.ctx = null;
                this.engineOsc = null;
                this.engineGain = null;
                this.masterGain=null;
                this.masterVolume=uiSettings.masterVolume;
            }
            setVolume(level){
                const n=Number(level);
                this.masterVolume=Number.isFinite(n)?Math.max(0,Math.min(100,Math.round(n))):100;
                if(this.ctx&&this.masterGain)this.masterGain.gain.setTargetAtTime(
                    this.masterVolume/100,this.ctx.currentTime,.02);
            }
            init() {
                if (!this.ctx) {
                    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
                }
                if (this.ctx.state === 'suspended') this.ctx.resume();
                if(!this.masterGain){
                    this.masterGain=this.ctx.createGain();
                    this.masterGain.gain.value=this.masterVolume/100;
                    this.masterGain.connect(this.ctx.destination);
                }
                if (!this.engineOsc) {
                    // Tek sefer kurulan düşük seviyeli motor sesi; restart'ta osilatör birikmez.
                    this.engineOsc = this.ctx.createOscillator();
                    this.engineGain = this.ctx.createGain();
                    this.engineOsc.type = 'triangle';
                    this.engineOsc.frequency.value = 95;
                    this.engineGain.gain.value = 0;
                    this.engineOsc.connect(this.engineGain);
                    this.engineGain.connect(this.masterGain);
                    this.engineOsc.start();
                }
            }
            updateEngine(speed, active) {
                if (!this.ctx || !this.engineOsc || !this.engineGain) return;
                const now = this.ctx.currentTime;
                const level = active ? THREE.MathUtils.clamp((speed - 90) / 240, 0, 1) : 0;
                this.engineOsc.frequency.setTargetAtTime(75 + Math.max(0, speed) * 0.38, now, 0.10);
                this.engineGain.gain.setTargetAtTime(active ? 0.012 + 0.025 * level : 0, now, 0.12);
            }
            playLaser() {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(1150, now);
                osc.frequency.exponentialRampToValueAtTime(140, now + 0.13);
                gain.gain.setValueAtTime(0.11, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
                osc.connect(gain);
                gain.connect(this.masterGain);
                osc.start(now);
                osc.stop(now + 0.13);
            }
            playLock() {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(1480, now);
                osc.frequency.setValueAtTime(1960, now + 0.04);
                gain.gain.setValueAtTime(0.06, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
                osc.connect(gain);
                gain.connect(this.masterGain);
                osc.start(now);
                osc.stop(now + 0.09);
            }
            playHit() {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(520, now);
                osc.frequency.exponentialRampToValueAtTime(90, now + 0.08);
                gain.gain.setValueAtTime(0.14, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                osc.connect(gain);
                gain.connect(this.masterGain);
                osc.start(now);
                osc.stop(now + 0.08);
            }
            playExplosion(big = false) {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const dur = big ? 0.65 : 0.35;
                const bufferSize = this.ctx.sampleRate * dur;
                const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) {
                    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * (big ? 0.22 : 0.1)));
                }
                const noise = this.ctx.createBufferSource();
                noise.buffer = buffer;

                const filter = this.ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(big ? 420 : 680, now);
                filter.frequency.exponentialRampToValueAtTime(55, now + dur);

                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(big ? 0.35 : 0.22, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

                noise.connect(filter);
                filter.connect(gain);
                gain.connect(this.masterGain);
                noise.start(now);
            }
            playEMP() {
                if (!this.ctx) return;
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(180, now);
                osc.frequency.exponentialRampToValueAtTime(1200, now + 0.25);
                osc.frequency.exponentialRampToValueAtTime(90, now + 0.55);
                gain.gain.setValueAtTime(0.25, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
                osc.connect(gain);
                gain.connect(this.masterGain);
                osc.start(now);
                osc.stop(now + 0.55);
            }
        }

        const sound = new OverdriveSound();

