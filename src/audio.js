export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.volume = 0.6;
    this.muted = false;
    this.musicStarted = false;
    this.lastMirrorTick = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (!this.musicStarted) {
      this.startAmbientMusic();
    }
  }

  setVolume(value) {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.masterGain && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  startAmbientMusic() {
    if (!this.ctx || !this.musicGain) return;
    this.musicStarted = true;

    // Gentle subterranean drone chord (D2, A2, F3)
    const freqs = [73.42, 110.0, 174.61];
    for (let i = 0; i < freqs.length; i += 1) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = i === 0 ? "sine" : "triangle";
      osc.frequency.value = freqs[i];

      filter.type = "lowpass";
      filter.frequency.value = 340 + i * 120;

      gain.gain.value = i === 0 ? 0.35 : 0.12;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start();
    }
  }

  playTone({ freq, endFreq = null, duration = 0.18, type = "sine", gainLevel = 0.16 }) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playMirrorRotate() {
    const now = performance.now();
    if (now - this.lastMirrorTick < 95) return;
    this.lastMirrorTick = now;
    this.playTone({ freq: 520, endFreq: 610, duration: 0.06, type: "triangle", gainLevel: 0.05 });
  }

  playBounce() {
    this.playTone({ freq: 680, endFreq: 960, duration: 0.09, type: "sine", gainLevel: 0.08 });
  }

  playTargetActivate() {
    this.playTone({ freq: 523.25, endFreq: 783.99, duration: 0.22, type: "sine", gainLevel: 0.18 });
    setTimeout(() => {
      this.playTone({ freq: 783.99, endFreq: 1046.5, duration: 0.24, type: "triangle", gainLevel: 0.12 });
    }, 65);
  }

  playBonus() {
    this.playTone({ freq: 659.25, endFreq: 1318.5, duration: 0.28, type: "sine", gainLevel: 0.16 });
  }

  playCollision() {
    this.playTone({ freq: 180, endFreq: 70, duration: 0.14, type: "sawtooth", gainLevel: 0.12 });
  }

  playHazard() {
    this.playTone({ freq: 240, endFreq: 65, duration: 0.3, type: "sawtooth", gainLevel: 0.18 });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      setTimeout(() => {
        this.playTone({ freq: f, duration: 0.35, type: "triangle", gainLevel: 0.16 });
      }, idx * 95);
    });
  }

  playFailure() {
    const notes = [329.63, 277.18, 220.0];
    notes.forEach((f, idx) => {
      setTimeout(() => {
        this.playTone({ freq: f, endFreq: f * 0.85, duration: 0.32, type: "sawtooth", gainLevel: 0.13 });
      }, idx * 140);
    });
  }
}
