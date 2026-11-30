/**
 * Sound effects (Kenney CC0 interface sounds and jingles + small WebAudio synths), quiet music under speech,
 * and narration playback. Everything degrades silently when audio is unavailable.
 */
export type Sfx =
  | 'tap' | 'wood' | 'snap' | 'pluck' | 'sparkle' | 'correct' | 'success' | 'complete' | 'unlock'
  | 'soft' | 'pop' | 'brush' | 'tick' | 'toggle' | 'chime'
  | 'pencil' | 'erase' | 'chalk' | 'swish1' | 'swish2' | 'swish3' | 'pop1' | 'pop2' | 'bubble' | 'balloon'
  | 'ribbit' | 'tweet' | 'whoosh';

const SFX: Sfx[] = [
  'tap', 'wood', 'snap', 'pluck', 'sparkle', 'correct', 'success', 'complete', 'unlock', 'soft', 'pop', 'brush', 'tick', 'toggle', 'chime',
  'pencil', 'erase', 'chalk', 'swish1', 'swish2', 'swish3', 'pop1', 'pop2', 'bubble', 'balloon', 'ribbit', 'tweet', 'whoosh',
];
const BASE = import.meta.env.BASE_URL;

// major pentatonic ratios: counting climbs gently
const PENTA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3, 10 / 3, 4];

export class AudioService {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxGain!: GainNode;
  voiceGain!: GainNode;
  private buffers = new Map<string, AudioBuffer>();
  private music: HTMLAudioElement | null = null;
  private musicWanted = false;
  private ducked = false;
  muted = false;
  sfxOn = true;
  musicOn = true;

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.55;
    this.sfxGain.connect(this.master);
    this.voiceGain = this.ctx.createGain();
    this.voiceGain.gain.value = 1;
    this.voiceGain.connect(this.master);
    this.applyMute();
    for (const s of SFX) void this.load(`${BASE}audio/sfx/${s}.mp3`);
    if (this.musicWanted) this.startMusic();
  }

  async load(url: string): Promise<AudioBuffer | null> {
    if (this.buffers.has(url)) return this.buffers.get(url)!;
    if (!this.ctx) return null;
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
      this.buffers.set(url, buf);
      return buf;
    } catch {
      return null;
    }
  }

  setMuted(m: boolean) {
    this.muted = m;
    this.applyMute();
  }
  private applyMute() {
    if (this.master) this.master.gain.value = this.muted ? 0 : 1;
    if (this.music) this.music.muted = this.muted;
  }

  play(name: Sfx, opts: { rate?: number; vol?: number; delay?: number } = {}) {
    if (!this.ctx || !this.sfxOn) return;
    const buf = this.buffers.get(`${BASE}audio/sfx/${name}.mp3`);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = opts.rate ?? 1;
    const g = this.ctx.createGain();
    g.gain.value = opts.vol ?? 1;
    src.connect(g).connect(this.sfxGain);
    src.start(this.ctx.currentTime + (opts.delay ?? 0));
  }

  /** Plucked note that climbs with the count (1..10). */
  countNote(i: number) {
    if (!this.ctx || !this.sfxOn) return;
    const ratio = PENTA[Math.max(0, Math.min(PENTA.length - 1, i - 1))];
    this.play('pluck', { rate: ratio * 0.9, vol: 0.9 });
    this.bell(392 * ratio, 0.18, 0.5);
  }

  /** Soft sine bell. */
  bell(freq: number, vol = 0.2, dur = 0.6, delay = 0) {
    if (!this.ctx || !this.sfxOn) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o2.type = 'triangle';
    o.frequency.value = freq;
    o2.frequency.value = freq * 2;
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.15;
    o2.connect(g2).connect(g);
    o.connect(g).connect(this.sfxGain);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t);
    o2.start(t);
    o.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }

  /** Little rising arpeggio for success actions. */
  sparkleRun(n = 4) {
    for (let i = 0; i < n; i++) this.bell(523 * PENTA[i * 2 % PENTA.length], 0.12, 0.45, i * 0.07);
  }

  /** Brush swish: band-passed noise sweep. */
  brush() {
    if (!this.ctx || !this.sfxOn) return;
    const ctx = this.ctx;
    const dur = 0.35;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.2;
    const t = ctx.currentTime;
    bp.frequency.setValueAtTime(900, t);
    bp.frequency.exponentialRampToValueAtTime(3200, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(g).connect(this.sfxGain);
    src.start(t);
  }

  /** Random brush swish for colouring strokes. */
  swish() {
    this.play((['swish1', 'swish2', 'swish3'] as Sfx[])[Math.floor(Math.random() * 3)], { vol: 0.35, rate: 0.9 + Math.random() * 0.25 });
  }

  /** Random soft pop for stamps and placements. */
  popRandom() {
    this.play(Math.random() < 0.5 ? 'pop1' : 'pop2', { vol: 0.7, rate: 0.9 + Math.random() * 0.3 });
  }

  /* ---------- continuous drawing sound (pencil / chalk / crayon) ---------- */
  private loop: { src: AudioBufferSourceNode; gain: GainNode; kind: Sfx } | null = null;
  private loopIdle = 0;

  /** Call on every pointer move while drawing; the scratch follows the hand and fades when it stops. */
  drawing(kind: 'pencil' | 'chalk' | 'erase' = 'pencil', speed = 1) {
    if (!this.ctx || !this.sfxOn) return;
    const buf = this.buffers.get(`${BASE}audio/sfx/${kind}.mp3`);
    if (!buf) return;
    if (!this.loop || this.loop.kind !== kind) {
      this.stopDrawing(true);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      src.connect(gain).connect(this.sfxGain);
      src.start(0, Math.random() * buf.duration);
      this.loop = { src, gain, kind };
    }
    const t = this.ctx.currentTime;
    const target = Math.min(0.75, 0.25 + speed * 0.5);
    this.loop.gain.gain.cancelScheduledValues(t);
    this.loop.gain.gain.setTargetAtTime(target, t, 0.03);
    this.loop.src.playbackRate.setTargetAtTime(0.85 + Math.min(0.4, speed * 0.3), t, 0.05);
    clearTimeout(this.loopIdle);
    this.loopIdle = window.setTimeout(() => this.stopDrawing(), 110);
  }

  stopDrawing(immediate = false) {
    if (!this.loop || !this.ctx) return;
    const l = this.loop;
    this.loop = null;
    const t = this.ctx.currentTime;
    l.gain.gain.cancelScheduledValues(t);
    l.gain.gain.setTargetAtTime(0, t, immediate ? 0.005 : 0.05);
    setTimeout(() => {
      try {
        l.src.stop();
      } catch {
        /* stopped */
      }
    }, immediate ? 30 : 400);
  }

  /** Character voices for countable objects (CC0 frog/bird recordings, pitched). */
  critter(kind: string, i = 1) {
    if (kind === 'frog') this.play('ribbit', { vol: 0.5, rate: 1 + (i % 3) * 0.08 });
    else if (kind === 'bird' || kind === 'chick' || kind === 'duck') this.play('tweet', { vol: 0.35, rate: 1 + (i % 4) * 0.07 });
    else if (kind === 'bee') this.bell(220 + i * 10, 0.05, 0.3);
  }

  /* ---------- music ---------- */
  setMusic(on: boolean) {
    this.musicOn = on;
    if (on && this.musicWanted) this.startMusic();
    else this.music?.pause();
  }
  wantMusic(on: boolean) {
    this.musicWanted = on;
    if (on) this.startMusic();
    else this.music?.pause();
  }
  private startMusic() {
    if (!this.musicOn || !this.ctx) return;
    if (!this.music) {
      this.music = new Audio(`${BASE}audio/music/town.mp3`);
      this.music.loop = true;
      this.music.muted = this.muted;
    }
    this.music.volume = this.ducked ? 0.04 : 0.13;
    void this.music.play().catch(() => undefined);
  }
  duck(on: boolean) {
    this.ducked = on;
    if (this.music) this.music.volume = on ? 0.04 : 0.13;
  }
}

export const audio = new AudioService();
