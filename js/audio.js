// Procedural Web Audio API Sound & Monsoon Ambience

class SoundManager {
  constructor() {
    this.ctx = null;
    this.ambienceStarted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (!this.ambienceStarted) {
      this.startRainAmbience();
      this.ambienceStarted = true;
    }
  }

  startRainAmbience() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;
    filter.Q.value = 0.7;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.035;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start();
  }

  playTone(freq, duration, type = 'sine', vol = 0.08) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playRingClick() {
    this.playTone(420, 0.05, 'triangle', 0.07);
  }

  playBoilStart() {
    this.playTone(260, 0.14, 'sine', 0.06);
  }

  playSteamRelease() {
    this.playTone(740, 0.25, 'sine', 0.07);
    setTimeout(() => this.playTone(980, 0.22, 'sine', 0.06), 90);
  }

  playPuzzleSuccess() {
    this.playTone(523.25, 0.2, 'triangle', 0.09);
    setTimeout(() => this.playTone(659.25, 0.2, 'triangle', 0.09), 110);
    setTimeout(() => this.playTone(783.99, 0.35, 'triangle', 0.1), 220);
  }

  playPuzzleError() {
    this.playTone(165, 0.2, 'sawtooth', 0.06);
  }

  playSluiceOpen() {
    this.playTone(120, 0.45, 'sawtooth', 0.07);
  }

  playWarning() {
    this.playTone(580, 0.12, 'square', 0.03);
  }
}

const sound = new SoundManager();
