export class AudioManager {
    private context?: AudioContext;
    private master?: GainNode;
    private ambience?: GainNode;
    private enabled = true;
    private volume = .45;
    private sources = new Set<AudioScheduledSourceNode>();
    private nextBell = 0;
    private nextDrum = 0;
    async unlock() {
        if (!this.context) {
            this.context = new AudioContext();
            this.master = this.context.createGain();
            this.master.connect(this.context.destination);
            this.ambience = this.context.createGain();
            this.ambience.gain.value = .025;
            this.ambience.connect(this.master);
            const buffer = this.context.createBuffer(1, this.context.sampleRate * 3, this.context.sampleRate), data = buffer.getChannelData(0);
            let last = 0;
            for (let i = 0; i < data.length; i++) {
                last = (last + (Math.random() * 2 - 1) * .03) / 1.02;
                data[i] = last;
            }
            const src = this.context.createBufferSource();
            src.buffer = buffer;
            src.loop = true;
            const filter = this.context.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 380;
            src.connect(filter).connect(this.ambience);
            src.start();
            this.configure(this.enabled, this.volume);
        }
        if (this.context.state === 'suspended')
            await this.context.resume();
    }
    configure(enabled: boolean, volume: number) {
        this.enabled = enabled;
        this.volume = volume;
        // Immediate silence, including already-playing impacts and ambience.
        if (this.context && this.master)
            this.master.gain.setValueAtTime(enabled ? volume : 0, this.context.currentTime);
    }
    quiet(on: boolean) {
        if (this.context && this.ambience)
            this.ambience.gain.setTargetAtTime(on ? .004 : .025, this.context.currentTime, .35);
    }
    private playNoise(duration: number, level: number, frequency: number, kind: BiquadFilterType = 'bandpass') {
        if (!this.context || !this.master || !this.enabled)
            return;
        const c = this.context, b = c.createBuffer(1, Math.ceil(c.sampleRate * duration), c.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++)
            d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 6);
        const src = c.createBufferSource();
        src.buffer = b;
        const filter = c.createBiquadFilter();
        filter.type = kind;
        filter.frequency.value = frequency;
        filter.Q.value = 1.4;
        const gain = c.createGain();
        gain.gain.value = level;
        src.connect(filter).connect(gain).connect(this.master);
        src.start();
        this.sources.add(src);
        src.onended = () => { this.sources.delete(src); src.disconnect(); filter.disconnect(); gain.disconnect(); };
    }
    impact(index: number, strength = 1) {
        // ponytail: synthesized wood resonances; replace with licensed recordings after listening tests.
        this.playNoise(.17, .30 * strength, 900 + index * 120);
        if (!this.context || !this.master || !this.enabled)
            return;
        const c = this.context;
        for (const f of [190, 470, 1110]) {
            const osc = c.createOscillator(), gain = c.createGain();
            osc.type = 'sine';
            osc.frequency.value = f * (.95 + Math.random() * .1);
            gain.gain.setValueAtTime(.12 * strength, c.currentTime);
            gain.gain.exponentialRampToValueAtTime(.0001, c.currentTime + .15);
            osc.connect(gain).connect(this.master);
            osc.start();
            osc.stop(c.currentTime + .16);
            this.sources.add(osc);
            osc.onended = () => { this.sources.delete(osc); osc.disconnect(); gain.disconnect(); };
        }
    }
    paper() { this.playNoise(.45, .13, 2200, 'highpass'); }
    candle() { this.playNoise(.12, .09, 2600, 'highpass'); }
    incense() { this.playNoise(.16, .10, 1700); }
    oil() { this.playNoise(.32, .12, 450, 'lowpass'); }
    bell() {
        if (!this.context || !this.master || !this.enabled || this.context.currentTime < this.nextBell) return;
        this.nextBell = this.context.currentTime + 3;
        // shortcut: synthesized bell and drum; replace with licensed recordings after listening review.
        for (const [frequency, level] of [[160, .16], [442, .07], [651, .045], [893, .025]])
            this.resonance(frequency, frequency, level, 3);
    }
    drum() {
        if (!this.context || !this.master || !this.enabled || this.context.currentTime < this.nextDrum) return;
        this.nextDrum = this.context.currentTime + .8;
        this.playNoise(.12, .09, 320, 'lowpass');
        this.resonance(125, 55, .24, .8);
    }
    private resonance(start: number, end: number, level: number, duration: number) {
        const c = this.context!, osc = c.createOscillator(), gain = c.createGain();
        osc.frequency.setValueAtTime(start, c.currentTime);
        osc.frequency.exponentialRampToValueAtTime(end, c.currentTime + duration);
        gain.gain.setValueAtTime(.0001, c.currentTime);
        gain.gain.linearRampToValueAtTime(level, c.currentTime + .012);
        gain.gain.exponentialRampToValueAtTime(.0001, c.currentTime + duration);
        osc.connect(gain).connect(this.master!);
        this.sources.add(osc);
        osc.onended = () => { this.sources.delete(osc); osc.disconnect(); gain.disconnect(); };
        osc.start(); osc.stop(c.currentTime + duration + .02);
    }
    cancelImpacts() {
        for (const s of this.sources) {
            try {
                s.stop();
            }
            catch { /* already stopped */ }
        }
        this.sources.clear();
    }
}
