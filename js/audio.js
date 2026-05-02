// ============================================================
// GlobeGame v2.0 — Adaptive Audio System
// ============================================================

class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicVolume = 0.3;
    this.sfxVolume = 0.5;
    this.muted = false;
    this.musicPlaying = false;
    this._musicNodes = [];
    this.currentZone = 'city';
    this._loopTimeout = null;
  }

  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.masterGain = this.ctx.createGain();
    this.masterGain.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicVolume;
    this.musicGain.connect(this.masterGain);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.sfxVolume;
    this.sfxGain.connect(this.masterGain);
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMusicVolume(v) {
    this.musicVolume = v;
    if (this.musicGain) this.musicGain.gain.value = v;
  }

  setSfxVolume(v) {
    this.sfxVolume = v;
    if (this.sfxGain) this.sfxGain.gain.value = v;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain) this.masterGain.gain.value = this.muted ? 0 : 1;
    return this.muted;
  }

  // --- SFX ---
  _playTone(freq, duration, type = 'sine', volume = 0.3, detune = 0) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = detune;
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playBounce() {
    this._playTone(400, 0.15, 'sine', 0.25);
    this._playTone(600, 0.1, 'sine', 0.15);
  }

  playCoin() {
    this._playTone(880, 0.1, 'square', 0.12);
    setTimeout(() => this._playTone(1175, 0.15, 'square', 0.12), 80);
  }

  playPowerUp() {
    [523, 659, 784, 1047].forEach((n, i) => {
      setTimeout(() => this._playTone(n, 0.15, 'square', 0.1), i * 70);
    });
  }

  playHit() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 0.15;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
    source.connect(gain);
    gain.connect(this.sfxGain);
    source.start();
    this._playTone(200, 0.2, 'sawtooth', 0.2);
  }

  playBlow() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 0.4;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI) * 0.3;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 800;
    filter.Q.value = 0.5;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.3;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    source.start();
  }

  playGameOver() {
    [440, 392, 349, 262].forEach((n, i) => {
      setTimeout(() => this._playTone(n, 0.4, 'triangle', 0.2), i * 200);
    });
  }

  playClick() { this._playTone(800, 0.05, 'square', 0.1); }

  playBoost() {
    this._playTone(300, 0.2, 'sine', 0.15);
    setTimeout(() => this._playTone(500, 0.15, 'sine', 0.12), 50);
    setTimeout(() => this._playTone(700, 0.1, 'sine', 0.1), 100);
  }

  playNearMiss() {
    this._playTone(600, 0.1, 'sine', 0.1);
    setTimeout(() => this._playTone(900, 0.08, 'sine', 0.08), 60);
  }

  playBossWarning() {
    [200, 250, 200, 250, 200, 150].forEach((n, i) => {
      setTimeout(() => this._playTone(n, 0.2, 'sawtooth', 0.12), i * 180);
    });
  }

  playBossHit() {
    this._playTone(150, 0.2, 'sawtooth', 0.2);
    this._playTone(100, 0.3, 'square', 0.15);
  }

  playBossDefeat() {
    [262, 330, 392, 523, 659, 784, 1047].forEach((n, i) => {
      setTimeout(() => this._playTone(n, 0.3, 'square', 0.1), i * 80);
    });
  }

  playAchievement() {
    [523, 659, 784, 1047, 1319].forEach((n, i) => {
      setTimeout(() => this._playTone(n, 0.2, 'triangle', 0.1), i * 100);
    });
  }

  playBonusStart() {
    [392, 494, 587, 784].forEach((n, i) => {
      setTimeout(() => this._playTone(n, 0.25, 'square', 0.12), i * 120);
    });
  }

  // --- Zone-Adaptive Music ---
  setZone(zone) {
    if (zone === this.currentZone) return;
    this.currentZone = zone;
    // Music will adapt on next loop iteration
  }

  startMusic() {
    if (!this.ctx || this.musicPlaying) return;
    this.musicPlaying = true;
    this._playMusicLoop();
  }

  stopMusic() {
    this.musicPlaying = false;
    this._musicNodes.forEach(n => { try { n.stop(); } catch(e) {} });
    this._musicNodes = [];
    if (this._loopTimeout) { clearTimeout(this._loopTimeout); this._loopTimeout = null; }
  }

  _playMusicLoop() {
    if (!this.musicPlaying || !this.ctx) return;

    const zone = this.currentZone;
    const musicData = this._getMusicForZone(zone);
    const bpm = musicData.bpm;
    const beatDur = 60 / bpm;
    const melody = musicData.melody;
    const bass = musicData.bass;
    const loopDuration = melody.length * beatDur;

    melody.forEach((note, i) => {
      if (note === 0) return; // rest
      const time = this.ctx.currentTime + i * beatDur;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = musicData.melodyType || 'triangle';
      osc.frequency.value = note;
      gain.gain.setValueAtTime(0.07, time);
      gain.gain.setValueAtTime(0.07, time + beatDur * 0.7);
      gain.gain.exponentialRampToValueAtTime(0.001, time + beatDur * 0.95);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + beatDur);
      this._musicNodes.push(osc);

      // Bass
      if (bass[i]) {
        const osc2 = this.ctx.createOscillator();
        const gain2 = this.ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.value = bass[i] / 2;
        gain2.gain.setValueAtTime(0.05, time);
        gain2.gain.exponentialRampToValueAtTime(0.001, time + beatDur * 0.9);
        osc2.connect(gain2);
        gain2.connect(this.musicGain);
        osc2.start(time);
        osc2.stop(time + beatDur);
        this._musicNodes.push(osc2);
      }

      // Percussion
      if (musicData.percussion && i % musicData.percBeat === 0) {
        const bufSize = this.ctx.sampleRate * 0.03;
        const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let j = 0; j < bufSize; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / bufSize, 4);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const g = this.ctx.createGain();
        g.gain.value = musicData.percVol || 0.04;
        src.connect(g);
        g.connect(this.musicGain);
        src.start(time);
        this._musicNodes.push(src);
      }
    });

    this._loopTimeout = setTimeout(() => {
      this._musicNodes = [];
      if (this.musicPlaying) this._playMusicLoop();
    }, loopDuration * 1000 - 50);
  }

  _getMusicForZone(zone) {
    switch (zone) {
      case 'city':
        return {
          bpm: 140, melodyType: 'triangle',
          melody: [523, 587, 659, 784, 659, 587, 523, 659, 784, 880, 784, 659, 523, 587, 659, 523],
          bass:   [262, 262, 330, 330, 349, 349, 262, 262, 262, 262, 330, 330, 349, 349, 262, 262],
          percussion: true, percBeat: 2, percVol: 0.04
        };
      case 'sky':
        return {
          bpm: 120, melodyType: 'sine',
          melody: [659, 784, 880, 784, 659, 587, 659, 0, 784, 880, 988, 880, 784, 659, 784, 0],
          bass:   [330, 330, 392, 392, 330, 294, 330, 330, 392, 392, 494, 494, 392, 330, 392, 392],
          percussion: true, percBeat: 4, percVol: 0.02
        };
      case 'storm':
        return {
          bpm: 160, melodyType: 'sawtooth',
          melody: [392, 440, 392, 349, 392, 440, 523, 440, 392, 349, 330, 349, 392, 440, 392, 349],
          bass:   [196, 196, 220, 220, 196, 196, 262, 262, 196, 196, 165, 165, 196, 196, 220, 220],
          percussion: true, percBeat: 1, percVol: 0.06
        };
      case 'sunset':
        return {
          bpm: 130, melodyType: 'triangle',
          melody: [659, 784, 988, 880, 784, 659, 784, 880, 1047, 988, 880, 784, 659, 784, 880, 784],
          bass:   [330, 330, 494, 440, 392, 330, 392, 440, 523, 494, 440, 392, 330, 392, 440, 392],
          percussion: true, percBeat: 2, percVol: 0.03
        };
      case 'space':
        return {
          bpm: 100, melodyType: 'sine',
          melody: [440, 0, 523, 0, 659, 0, 523, 0, 440, 0, 392, 0, 523, 0, 440, 0],
          bass:   [220, 220, 262, 262, 330, 330, 262, 262, 220, 220, 196, 196, 262, 262, 220, 220],
          percussion: false
        };
      case 'bonus':
        return {
          bpm: 170, melodyType: 'square',
          melody: [523, 659, 784, 880, 784, 659, 523, 784, 880, 1047, 880, 784, 659, 784, 880, 1047],
          bass:   [262, 330, 392, 440, 392, 330, 262, 392, 440, 523, 440, 392, 330, 392, 440, 523],
          percussion: true, percBeat: 1, percVol: 0.05
        };
      default:
        return this._getMusicForZone('city');
    }
  }
}
