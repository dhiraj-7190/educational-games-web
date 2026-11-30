import { audio } from './audio';
import { voiceFile } from './voiceKey';

const BASE = import.meta.env.BASE_URL;

/**
 * Narration: pre-recorded Piper lines when available, browser speech synthesis as a fallback.
 * Only one prompt plays at a time; a new prompt interrupts the previous one.
 */
export class Voice {
  enabled = true;
  private manifest: Record<string, string> | null = null;
  private current: { stop: () => void } | null = null;
  private token = 0;
  private listeners = new Set<(text: string | null) => void>();
  private synthVoice: SpeechSynthesisVoice | null = null;

  async init() {
    try {
      const res = await fetch(`${BASE}audio/vo/manifest.json`);
      if (res.ok) this.manifest = await res.json();
    } catch {
      this.manifest = null;
    }
    if ('speechSynthesis' in window) {
      const pick = () => {
        const vs = speechSynthesis.getVoices();
        this.synthVoice = vs.find((v) => /en-GB/i.test(v.lang) && /female|libby|sonia|serena|kate/i.test(v.name)) ?? vs.find((v) => /en-GB/i.test(v.lang)) ?? vs.find((v) => /^en/i.test(v.lang)) ?? null;
      };
      pick();
      speechSynthesis.onvoiceschanged = pick;
    }
  }

  onSpeak(fn: (text: string | null) => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  has(text: string) {
    return !!this.manifest?.[text];
  }

  preload(texts: string[]) {
    if (!this.manifest || !audio.ctx) return;
    for (const t of texts) if (this.manifest[t]) void audio.load(`${BASE}audio/vo/${this.manifest[t]}`);
  }

  stop() {
    this.token++;
    this.current?.stop();
    this.current = null;
    audio.duck(false);
    this.listeners.forEach((l) => l(null));
  }

  get speaking() {
    return this.current != null;
  }

  /** Speak one or more lines in sequence. Resolves true when finished, false if interrupted. */
  async say(lines: string | string[], opts: { gap?: number } = {}): Promise<boolean> {
    const list = (Array.isArray(lines) ? lines : [lines]).filter(Boolean);
    this.stop();
    const my = ++this.token;
    if (!this.enabled || audio.muted) {
      // keep pacing similar so sequences still read naturally
      for (const l of list) {
        if (my !== this.token) return false;
        this.listeners.forEach((f) => f(l));
        await new Promise((r) => setTimeout(r, 250 + l.length * 25));
      }
      if (my === this.token) this.listeners.forEach((f) => f(null));
      return my === this.token;
    }
    audio.duck(true);
    for (const l of list) {
      if (my !== this.token) return false;
      this.listeners.forEach((f) => f(l));
      await this.playLine(l, my);
      if (my !== this.token) return false;
      if (opts.gap) await new Promise((r) => setTimeout(r, opts.gap));
    }
    if (my === this.token) {
      this.current = null;
      audio.duck(false);
      this.listeners.forEach((f) => f(null));
    }
    return my === this.token;
  }

  private async playLine(text: string, my: number): Promise<void> {
    const file = this.manifest?.[text] ?? (this.manifest ? null : voiceFile(text));
    if (file && audio.ctx) {
      const buf = await audio.load(`${BASE}audio/vo/${file}`);
      if (my !== this.token) return;
      if (buf) {
        await new Promise<void>((resolve) => {
          const src = audio.ctx!.createBufferSource();
          src.buffer = buf;
          src.connect(audio.voiceGain);
          let done = false;
          const finish = () => {
            if (done) return;
            done = true;
            resolve();
          };
          src.onended = finish;
          this.current = {
            stop: () => {
              try {
                src.stop();
              } catch {
                /* already stopped */
              }
              finish();
            },
          };
          src.start();
          setTimeout(finish, buf.duration * 1000 + 400);
        });
        return;
      }
    }
    await this.synth(text, my);
  }

  private synth(text: string, my: number): Promise<void> {
    if (!('speechSynthesis' in window)) return new Promise((r) => setTimeout(r, 300 + text.length * 30));
    return new Promise((resolve) => {
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.9;
      u.pitch = 1.15;
      if (this.synthVoice) u.voice = this.synthVoice;
      let done = false;
      const finish = () => {
        if (!done) {
          done = true;
          resolve();
        }
      };
      u.onend = finish;
      u.onerror = finish;
      this.current = { stop: () => { speechSynthesis.cancel(); finish(); } };
      if (my !== this.token) return finish();
      speechSynthesis.speak(u);
      setTimeout(finish, 1500 + text.length * 90);
    });
  }
}

export const voice = new Voice();
