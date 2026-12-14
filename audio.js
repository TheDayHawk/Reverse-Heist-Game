// Procedural Web Audio API synthesizer for Reverse Heist

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _playTone(freq, duration, type = 'sine', gainVal = 0.15, slideTo = null, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playFracture() {
    if (this.muted || !this.ctx) return;
    this._playTone(880, 0.18, 'sawtooth', 0.14, 140, 0);
    this._playTone(440, 0.28, 'square', 0.12, 95, 0.08);
    this._playTone(1240, 0.15, 'sawtooth', 0.1, 220, 0.16);
  }

  playTick(urgent = false) {
    if (this.muted || !this.ctx) return;
    this._playTone(urgent ? 1250 : 900, 0.035, 'triangle', urgent ? 0.09 : 0.04, 600);
  }

  playStep() {
    if (this.muted || !this.ctx) return;
    this._playTone(110, 0.045, 'sine', 0.035, 55);
  }

  playItemReturn() {
    if (this.muted || !this.ctx) return;
    this._playTone(523.25, 0.14, 'sine', 0.14, null, 0);
    this._playTone(659.25, 0.16, 'sine', 0.14, null, 0.07);
    this._playTone(783.99, 0.24, 'triangle', 0.14, null, 0.14);
  }

  playCameraOn() {
    if (this.muted || !this.ctx) return;
    this._playTone(320, 0.12, 'square', 0.1, 640, 0);
    this._playTone(960, 0.18, 'sine', 0.12, null, 0.12);
  }

  playLasersOn() {
    if (this.muted || !this.ctx) return;
    this._playTone(180, 0.25, 'sawtooth', 0.14, 520, 0);
    this._playTone(520, 0.22, 'sawtooth', 0.1, 260, 0.12);
  }

  playDoorLock() {
    if (this.muted || !this.ctx) return;
    // Heavy slam + deadbolt click + rattle
    this._playTone(140, 0.14, 'triangle', 0.22, 45, 0);
    this._playTone(780, 0.06, 'square', 0.12, 420, 0.16);
    this._playTone(210, 0.06, 'sawtooth', 0.08, 170, 0.35);
    this._playTone(225, 0.06, 'sawtooth', 0.08, 165, 0.46);
    this._playTone(205, 0.07, 'sawtooth', 0.07, 155, 0.57);
  }

  playAlertTick() {
    if (this.muted || !this.ctx) return;
    this._playTone(680, 0.07, 'sawtooth', 0.08, 760);
  }

  playBusted() {
    if (this.muted || !this.ctx) return;
    this._playTone(440, 0.2, 'sawtooth', 0.18, 220, 0);
    this._playTone(310, 0.35, 'sawtooth', 0.18, 110, 0.18);
  }

  playWin() {
    if (this.muted || !this.ctx) return;
    this._playTone(523.25, 0.22, 'triangle', 0.14, null, 0);
    this._playTone(659.25, 0.22, 'triangle', 0.14, null, 0.1);
    this._playTone(783.99, 0.25, 'triangle', 0.14, null, 0.2);
    this._playTone(1046.5, 0.45, 'sine', 0.16, null, 0.3);
  }
}

export const sound = new SoundEngine();
