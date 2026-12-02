// Twin Tether — tiny WebAudio synth. No audio files, no network: every sound is
// an oscillator (or a filtered noise burst) shaped on the fly.

class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      return true;
    } catch {
      return false;
    }
  }

  tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqFrom), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  noiseBurst(seconds, volume) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    src.connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  kill(combo) {
    const lift = Math.min(combo, 20) * 18;
    this.tone(620 + lift, 140, 0.14, 'square', 0.10);
    this.noiseBurst(0.08, 0.05);
  }

  bossTick() {
    this.tone(180, 90, 0.07, 'sawtooth', 0.05);
  }

  shipHit() {
    this.tone(300, 55, 0.32, 'sawtooth', 0.16);
    this.noiseBurst(0.25, 0.12);
  }

  shieldBlock() {
    this.tone(880, 440, 0.18, 'triangle', 0.14);
  }

  powerup() {
    this.tone(520, 520, 0.07, 'triangle', 0.12);
    this.tone(660, 660, 0.07, 'triangle', 0.12, 0.07);
    this.tone(880, 880, 0.12, 'triangle', 0.12, 0.14);
  }

  waveClear() {
    this.tone(440, 440, 0.09, 'square', 0.09);
    this.tone(554, 554, 0.09, 'square', 0.09, 0.09);
    this.tone(659, 659, 0.16, 'square', 0.09, 0.18);
  }

  gameOver() {
    this.tone(392, 392, 0.22, 'triangle', 0.14);
    this.tone(311, 311, 0.22, 'triangle', 0.14, 0.22);
    this.tone(233, 110, 0.55, 'triangle', 0.14, 0.44);
  }
}

export const sound = new SoundBank();
