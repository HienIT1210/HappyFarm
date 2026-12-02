import { WeatherType } from '../../shared/types';

class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public bgmEnabled = true;

  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private minuteOfDay = 420;
  private weather: WeatherType = 'sunny';
  private rainSource: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private unlocked = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlockFromGesture() {
    if (this.unlocked) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlocked = true;
    if (this.bgmEnabled) {
      this.startBgmLoop();
      this.syncRainAmbience();
    }
  }

  setEnvironment(minuteOfDay: number, weather: WeatherType) {
    const prevIsNight = this.minuteOfDay >= 1080;
    const nextIsNight = minuteOfDay >= 1080;
    const weatherChanged = this.weather !== weather;
    this.minuteOfDay = minuteOfDay;
    this.weather = weather;

    if (this.unlocked && this.bgmEnabled && (prevIsNight !== nextIsNight || weatherChanged)) {
      this.syncRainAmbience();
    }
  }

  setBgmEnabled(next: boolean) {
    this.bgmEnabled = next;
    if (!next) {
      this.stopBgmLoop();
      this.stopRainAmbience();
    } else if (this.unlocked) {
      this.startBgmLoop();
      this.syncRainAmbience();
    }
  }

  private startBgmLoop() {
    if (this.bgmTimer !== null || typeof window === 'undefined') return;
    const tick = () => {
      if (!this.bgmEnabled) {
        this.bgmTimer = null;
        return;
      }
      this.playBgmBeat();
      const isNight = this.minuteOfDay >= 1080 || this.weather === 'meteor_night';
      const intervalMs = isNight ? 1350 : 950;
      this.bgmTimer = window.setTimeout(tick, intervalMs);
    };
    this.bgmTimer = window.setTimeout(tick, 220);
  }

  private stopBgmLoop() {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private playBgmBeat() {
    if (!this.bgmEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const isNight = this.minuteOfDay >= 1080 || this.weather === 'meteor_night';
    const dayMelody = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 392.0];
    const nightMelody = [440.0, 523.25, 587.33, 659.25, 587.33, 493.88, 440.0, 329.63];
    const melody = isNight ? nightMelody : dayMelody;
    const note = melody[this.bgmStep % melody.length];

    // Gentle acoustic chime pluck
    this.playRawTone(
      ctx,
      note,
      isNight ? 1.15 : 0.72,
      isNight ? 'sine' : 'triangle',
      0,
      isNight ? 0.022 : 0.026
    );

    // Warm soft bass pad every 4 notes
    if (this.bgmStep % 4 === 0) {
      const bassRootsDay = [261.63, 220.0, 174.61, 196.0];
      const bassRootsNight = [220.0, 174.61, 196.0, 164.81];
      const bassIdx = Math.floor(this.bgmStep / 4) % 4;
      const root = isNight ? bassRootsNight[bassIdx] : bassRootsDay[bassIdx];
      this.playRawTone(ctx, root, 2.6, 'sine', 0, 0.024);
      this.playRawTone(ctx, root * 1.5, 2.4, 'sine', 0.06, 0.013);
    }

    this.bgmStep = (this.bgmStep + 1) % 64;
  }

  private syncRainAmbience() {
    if (!this.bgmEnabled || this.weather !== 'rainy') {
      this.stopRainAmbience();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || this.rainSource) return;

    // 2-second looping soft filtered noise for cozy rain texture
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.4;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1150;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.018, ctx.currentTime + 0.8);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.rainSource = src;
    this.rainGain = gain;
  }

  private stopRainAmbience() {
    if (this.rainSource) {
      try {
        this.rainSource.stop();
        this.rainSource.disconnect();
      } catch {
        // ignore
      }
      this.rainSource = null;
    }
    if (this.rainGain) {
      try {
        this.rainGain.disconnect();
      } catch {
        // ignore
      }
      this.rainGain = null;
    }
  }

  private playRawTone(
    ctx: AudioContext,
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    delaySec = 0,
    gainPeak = 0.08
  ) {
    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec + 0.03);
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    delaySec = 0,
    gainPeak = 0.08
  ) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playRawTone(ctx, freq, durationSec, type, delaySec, gainPeak);
  }

  playPop() {
    this.playTone(520, 0.09, 'triangle', 0, 0.07);
    this.playTone(680, 0.1, 'sine', 0.04, 0.05);
  }

  playCoin() {
    this.playTone(987.77, 0.12, 'sine', 0, 0.06);
    this.playTone(1318.51, 0.22, 'sine', 0.07, 0.07);
  }

  playClaimCascade() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => this.playTone(n, 0.24, 'triangle', idx * 0.07, 0.07));
  }

  playEggWobble() {
    this.playTone(280, 0.12, 'triangle', 0, 0.06);
    this.playTone(330, 0.1, 'triangle', 0.08, 0.05);
  }

  playEggCrack() {
    this.playTone(210, 0.08, 'sawtooth', 0, 0.05);
    this.playTone(440, 0.14, 'triangle', 0.05, 0.07);
  }

  playHatchFanfare(highTier = false) {
    const chord = highTier
      ? [523.25, 659.25, 783.99, 987.77, 1318.51, 1567.98]
      : [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((n, i) => this.playTone(n, 0.35, 'triangle', i * 0.065, 0.075));
  }

  playNpcTalk() {
    this.playTone(440, 0.08, 'triangle', 0, 0.055);
    this.playTone(554.37, 0.11, 'sine', 0.05, 0.055);
  }

  playGiftHeart(loved: boolean) {
    const notes = loved
      ? [587.33, 739.99, 880.0, 1174.66]
      : [523.25, 659.25, 783.99];
    notes.forEach((n, idx) => this.playTone(n, 0.22, 'sine', idx * 0.06, 0.065));
  }

  playMorningChime() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => this.playTone(n, 0.3, 'triangle', idx * 0.08, 0.065));
  }

  playWaterSplash() {
    this.playTone(392, 0.08, 'sine', 0, 0.05);
    this.playTone(587.33, 0.12, 'triangle', 0.04, 0.055);
  }

  playFishBite() {
    this.playTone(783.99, 0.09, 'triangle', 0, 0.08);
    this.playTone(1046.5, 0.14, 'sine', 0.06, 0.085);
  }

  playFishCatch() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => this.playTone(n, 0.2, 'triangle', idx * 0.055, 0.07));
  }

  playPickaxeHit(ore = false) {
    this.playTone(ore ? 660 : 195, 0.07, ore ? 'triangle' : 'square', 0, 0.045);
    if (ore) this.playTone(990, 0.11, 'sine', 0.04, 0.05);
  }

  playCraftChime() {
    this.playTone(440, 0.09, 'triangle', 0, 0.06);
    this.playTone(554.37, 0.1, 'triangle', 0.06, 0.06);
    this.playTone(659.25, 0.2, 'sine', 0.12, 0.07);
  }

  playBuildPlace() {
    this.playTone(261.63, 0.07, 'triangle', 0, 0.06);
    this.playTone(392.0, 0.12, 'triangle', 0.045, 0.065);
  }
}

export const cozyAudio = new CozyAudioEngine();
