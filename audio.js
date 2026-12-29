// Procedural Web Audio API synthesizer for Monsoon Quadrupole
class MonsoonAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmMuted = false;
    this.rainNode = null;
    this.rainGain = null;
    this.bgmTimer = null;
    this.unlocked = false;
  }

  unlock() {
    if (this.unlocked) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      this.startRainBed();
      this.startBGM();
      this.unlocked = true;
    } catch (_) {
      // Ignore audio errors on restricted devices
    }
  }

  startBGM() {
    if (!this.ctx || this.bgmTimer) return;
    // Gentle monsoon pentatonic ambient pad
    const scale = [196.0, 220.0, 261.63, 293.66, 329.63, 392.0];
    let step = 0;
    this.bgmTimer = setInterval(() => {
      if (this.muted || this.bgmMuted || !this.ctx) return;
      const freq = scale[(step * 2 + (step % 3)) % scale.length];
      this.playTone(freq, 2.2, "sine", 0.025);
      step += 1;
    }, 2400);
  }

  toggleBGM() {
    this.bgmMuted = !this.bgmMuted;
    return this.bgmMuted;
  }

  startRainBed() {
    if (!this.ctx || this.rainNode) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.25;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 900;
    filter.Q.value = 0.6;

    const gain = this.ctx.createGain();
    gain.gain.value = this.muted ? 0 : 0.045;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start();

    this.rainNode = noise;
    this.rainGain = gain;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(muted ? 0 : 0.045, this.ctx.currentTime, 0.08);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  playTone(freq, duration, type = "sine", volume = 0.12, endFreq = null) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playFlip(polarity) {
    if (polarity > 0) {
      this.playTone(320, 0.14, "triangle", 0.11, 560);
    } else {
      this.playTone(420, 0.14, "triangle", 0.11, 210);
    }
  }

  playCollect() {
    this.playTone(587.33, 0.12, "sine", 0.12, 880);
    setTimeout(() => this.playTone(880, 0.18, "sine", 0.09, 1174.66), 60);
  }

  playBounce() {
    this.playTone(150, 0.09, "sine", 0.08, 70);
  }

  playLevelComplete() {
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.28, "triangle", 0.11), idx * 90);
    });
  }

  playThunder() {
    this.playTone(68, 0.7, "sawtooth", 0.05, 34);
  }
}

window.MonsoonAudio = MonsoonAudio;
