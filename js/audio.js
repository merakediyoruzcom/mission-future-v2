// Mission: Future v2 - Procedural Web Audio Engine (100% Offline, Zero-Dependency)
class SoundSystem {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.initialized = false;
    }

    init() {
        if (this.initialized && this.ctx) return;
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContext();
            this.initialized = true;
        } catch (e) {
            console.warn("Web Audio API not supported", e);
        }
    }

    toggle() {
        this.enabled = !this.enabled;
        return this.enabled;
    }

    playTone(freq, type = 'sine', duration = 0.1, gainVal = 0.12) {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

        gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    click() {
        this.playTone(850, 'sine', 0.03, 0.07);
    }

    beep() {
        this.playTone(1200, 'triangle', 0.07, 0.09);
    }

    tick() {
        this.playTone(600, 'sine', 0.02, 0.04);
    }

    buildModule() {
        this.playTone(400, 'triangle', 0.08, 0.1);
        setTimeout(() => this.playTone(700, 'sine', 0.12, 0.12), 60);
        setTimeout(() => this.playTone(1100, 'sine', 0.18, 0.1), 120);
    }

    alert() {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(380, now);
        osc.frequency.linearRampToValueAtTime(760, now + 0.14);
        osc.frequency.linearRampToValueAtTime(380, now + 0.28);

        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.32);
    }

    repairSpark() {
        this.playTone(1800, 'square', 0.04, 0.05);
        setTimeout(() => this.playTone(2400, 'sine', 0.05, 0.05), 35);
    }

    success() {
        if (!this.enabled) return;
        const chords = [523.25, 659.25, 783.99, 1046.50]; // C Major
        chords.forEach((freq, idx) => {
            setTimeout(() => {
                this.playTone(freq, 'triangle', 0.22, 0.1);
            }, idx * 80);
        });
    }

    warp() {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(1300, now + 0.45);

        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.5);
    }
}

window.soundSystem = new SoundSystem();
