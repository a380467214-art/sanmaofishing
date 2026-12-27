// Pure Web Audio API 8-bit chiptune & sound effects synthesizer (zero external audio files)

class PixelAudioEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, volume = 0.06, delay = 0, filterFreq = 1200) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public click() {
    this.tone(540, 0.05, 'square', 0.05, 0, 680);
  }

  public cast() {
    this.tone(240, 0.14, 'triangle', 0.08, 0, 620);
    // Water splash plop after arc
    this.tone(420, 0.09, 'sine', 0.08, 0.24, 150);
    this.noise(0.14, 0.07, 0.24, 1500);
  }

  public bite() {
    this.tone(880, 0.08, 'square', 0.1, 0);
    this.tone(1174, 0.12, 'square', 0.1, 0.085);
    this.noise(0.1, 0.06, 0.02, 1800);
  }

  public reelTick(high = false) {
    this.tone(high ? 660 : 480, 0.035, 'square', 0.04, 0);
  }

  public escape() {
    this.tone(360, 0.12, 'sawtooth', 0.07, 0, 220);
    this.tone(220, 0.2, 'sawtooth', 0.06, 0.13, 120);
  }

  public catchFish(isLegendary: boolean) {
    if (isLegendary) {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
      const times = [0, 0.09, 0.18, 0.27, 0.42, 0.51, 0.62];
      notes.forEach((n, i) => {
        this.tone(n, i === notes.length - 1 ? 0.38 : 0.11, 'square', 0.09, times[i]);
        this.tone(n / 2, i === notes.length - 1 ? 0.38 : 0.11, 'triangle', 0.07, times[i]);
      });
    } else {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this.tone(n, i === 3 ? 0.22 : 0.08, 'square', 0.07, i * 0.08);
      });
    }
  }

  public purr() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    // Soft 8-bit vibrating purr + happy chirp
    for (let i = 0; i < 6; i++) {
      this.tone(95 + (i % 2) * 18, 0.065, 'triangle', 0.07, i * 0.065);
    }
    this.tone(680, 0.08, 'sine', 0.05, 0.18, 860);
  }

  public eat() {
    this.noise(0.06, 0.08, 0, 900);
    this.tone(260, 0.06, 'square', 0.05, 0.02, 180);
    this.noise(0.06, 0.08, 0.14, 1100);
    this.tone(300, 0.06, 'square', 0.05, 0.16, 200);
    this.tone(587, 0.12, 'triangle', 0.06, 0.28, 784);
  }

  public tease() {
    this.tone(520, 0.07, 'sine', 0.06, 0, 940);
    this.tone(740, 0.08, 'triangle', 0.06, 0.09, 1120);
  }

  public grillCoin() {
    // Sizzle + crisp coin ching
    this.noise(0.18, 0.06, 0, 2600);
    this.tone(987.77, 0.07, 'square', 0.08, 0.12);
    this.tone(1318.51, 0.18, 'square', 0.08, 0.19);
  }

  public buyItem() {
    this.tone(659.25, 0.07, 'square', 0.07, 0);
    this.tone(880, 0.07, 'square', 0.07, 0.07);
    this.tone(1174.66, 0.18, 'square', 0.08, 0.14);
  }
}

export const pixelAudio = new PixelAudioEngine();
