// src/fx/mixer.ts — the WebAudio mixer: one context, a master gain, a limiter, one-shot sounds from
// tables of tones and noise, and the listeners that wake it on the first tap. It knows no game: the
// rugby sounds (audio.ts) and the Knights sounds (src/knights/sound/) both sit on top of it.
// Keep it free of imports, so loading it loads nothing else.

export interface MixerSettings { muted: boolean; volume: number }

/** Clamp an incoming volume to the [0,1] range. NaN → 0. */
export function clampVolume(v: number): number {
  if (Number.isNaN(v)) return 0;
  if (v < 0) return 0;
  if (v > 1) return 1;
  return v;
}

/** Master gain from settings: muted → 0, else the clamped volume. */
export function masterGainFor(settings: MixerSettings): number {
  return settings.muted ? 0 : clampVolume(settings.volume);
}

/** A single scheduled oscillator segment within an SFX preset. */
export interface SfxTone {
  type: OscillatorType;
  freq: number; // Hz (frequency at note start)
  freqEnd?: number; // Hz (linear ramp target, if a glide is wanted)
  start: number; // offset seconds from sfx trigger
  duration: number; // seconds
  gain: number; // peak gain 0..1 (before master)
  attack: number; // seconds to reach peak
}

/** A noise segment (white-noise buffer through an optional filter). */
export interface SfxNoise {
  filter?: 'lowpass' | 'bandpass';
  freqStart: number; // filter cutoff/centre at start
  freqEnd?: number; // filter sweep target
  Q?: number;
  start: number; // offset seconds
  duration: number; // seconds
  gain: number; // peak gain 0..1
  attack: number; // seconds to peak
}

export interface SfxPreset {
  tones: SfxTone[];
  noises: SfxNoise[];
}

/**
 * A repeatable pitch multiplier in about 0.93..1.07 from a counter: the same sequence on every run, and never
 * the sim's RNG (a drawn sound must not move a match).
 */
export function pitchVariation(n: number): number {
  const h = Math.imul(n + 1, 2654435761) >>> 0;
  return 0.93 + ((h >>> 8) % 1000) / 1000 * 0.14;
}

// ── Environment guard ──────────────────────────────────────────────────────

interface AudioCtor {
  new (): AudioContext;
}

/** Resolve an AudioContext constructor, or null in non-browser/old envs. */
function resolveAudioCtor(): AudioCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: AudioCtor;
    webkitAudioContext?: AudioCtor;
  };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

// WebKit can finish starting a new context *after* close() resolved. Listen only
// on the discarded context and close it once more if that late start arrives.
async function closeFailedContext(ctx: AudioContext, watchStartup = true): Promise<void> {
  try {
    const starting = watchStartup && ctx.state === 'suspended';
    await ctx.close();
    if (!starting) return;
    const afterStart = (): void => {
      if (ctx.state !== 'running') return;
      ctx.removeEventListener('statechange', afterStart);
      void closeFailedContext(ctx, false);
    };
    ctx.addEventListener('statechange', afterStart);
    afterStart();
  } catch {
    // A refused audio device can also refuse cleanup. The game stays silent.
  }
}

const SFX_GAP = 0.05; // the same SFX again within this many seconds is dropped (one burst, one sound)

export interface PlayOptions {
  /** Multiplies the preset's gain (default 1). */
  gain?: number;
  /** Seconds to wait before it starts. */
  delay?: number;
  /** Nudge the pitch a little so repeats do not sound identical. */
  vary?: boolean;
  /** Multiplies the pitch, on top of `vary` (default 1). */
  pitch?: number;
  /** Drop it if the same sound was asked for within this many seconds (default SFX_GAP). */
  gap?: number;
  /** Where to send it instead of straight to the master. */
  out?: AudioNode;
}

// ── Mixer ──────────────────────────────────────────────────────────────────

export class Mixer<Name extends string> {
  protected ctx: AudioContext | null = null;
  protected master: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private sfxCount = 0;
  /** When each SFX last started (audio time), for SFX_GAP. */
  private sfxStarted = new Map<Name, number>();

  /** `ctx` injectable for tests. If omitted, one is created when available. */
  constructor(
    private readonly presets: Readonly<Record<Name, SfxPreset>>,
    /** Read each time it matters, so whoever owns the settings only has to call applyMasterGain(). */
    protected readonly settings: () => MixerSettings,
    ctx?: AudioContext,
  ) {
    try {
      const Ctor = ctx ? null : resolveAudioCtor();
      if (Ctor) ctx = new Ctor();
    } catch {
      return; // A browser may expose AudioContext even when it cannot open one.
    }
    if (!ctx) return;

    const gain = masterGainFor(this.settings());
    try {
      this.master = ctx.createGain();
      this.master.gain.value = gain;
      // A limiter after the master (#636): the crowd, a tackle and a cheer can sum past full scale, which clips.
      this.limiter = ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -10;
      this.limiter.knee.value = 8;
      this.limiter.ratio.value = 12;
      this.limiter.attack.value = 0.003;
      this.limiter.release.value = 0.25;
      this.master.connect(this.limiter);
      this.limiter.connect(ctx.destination);
      this.ctx = ctx;
    } catch {
      this.master = null;
      this.limiter = null;
      void closeFailedContext(ctx);
    }
  }

  /** True when audio is usable (a context exists). */
  get available(): boolean {
    return this.ctx !== null;
  }

  /** True when the context is actually running (not suspended, or interrupted by a call or the lock screen). */
  get running(): boolean {
    return this.ctx?.state === 'running';
  }

  /**
   * Resume the context. No-op if running/unavailable. Safari also reports 'interrupted' (a call, the
   * lock screen), which resumes the same way. Call it synchronously inside a gesture: iOS only honours that.
   */
  async resume(): Promise<void> {
    if (!this.ctx) return;
    const state = this.ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      try {
        await this.ctx.resume();
      } catch {
        /* refused outside a gesture: the unlock listeners try again on the next tap */
      }
    }
  }

  /** Call `fn` whenever the context drops to suspended or interrupted. Returns the unsubscribe. */
  onStalled(fn: () => void): () => void {
    const ctx = this.ctx;
    if (!ctx || typeof ctx.addEventListener !== 'function') return () => {};
    const h = (): void => {
      const state = ctx.state as string;
      if (state === 'suspended' || state === 'interrupted') fn();
    };
    ctx.addEventListener('statechange', h);
    return () => ctx.removeEventListener('statechange', h);
  }

  /** Re-read settings and push master gain (also used after external changes). */
  applyMasterGain(): void {
    if (!this.ctx || !this.master) return;
    const target = masterGainFor(this.settings());
    this.master.gain.setValueAtTime(target, this.ctx.currentTime);
  }

  /** Play a one-shot SFX. No-op if muted, unavailable, or context suspended. */
  playSfx(name: Name, opts: PlayOptions = {}): void {
    if (!this.ctx || !this.master) return;
    if (this.ctx.state !== 'running') return;
    if (this.settings().muted) return;
    const now = this.ctx.currentTime;
    // A skipped match lands the rest of its events in one go (N10.4): hundreds of the same few
    // sounds at one moment, each a fresh noise buffer, cost Skip ~200 ms of main thread at ×4
    // and play as one burst (QA finding 16). The first of a kind in the moment is enough.
    const last = this.sfxStarted.get(name);
    if (last !== undefined && now - last < (opts.gap ?? SFX_GAP)) return;
    this.sfxStarted.set(name, now);
    const preset = this.presets[name];
    const at = now + (opts.delay ?? 0);
    const gain = opts.gain ?? 1;
    const pitch = (opts.pitch ?? 1) * (opts.vary ? pitchVariation(this.sfxCount++) : 1);
    const out = opts.out ?? this.master;
    for (const tone of preset.tones) this.renderTone(tone, at, gain, pitch, out);
    for (const noise of preset.noises) this.renderNoise(noise, at, gain, pitch, out);
  }

  private renderTone(tone: SfxTone, now: number, gain: number, pitch: number, out: AudioNode): void {
    if (!this.ctx) return;
    const at = now + tone.start;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = tone.type;
    osc.frequency.setValueAtTime(tone.freq * pitch, at);
    if (tone.freqEnd !== undefined) {
      osc.frequency.linearRampToValueAtTime(tone.freqEnd * pitch, at + tone.duration);
    }
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(tone.gain * gain, at + tone.attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + tone.duration);
    osc.connect(g);
    g.connect(out);
    osc.start(at);
    osc.stop(at + tone.duration + 0.02);
  }

  private renderNoise(noise: SfxNoise, now: number, gain: number, pitch: number, out: AudioNode): void {
    if (!this.ctx) return;
    const at = now + noise.start;
    const buffer = this.makeNoiseBuffer(noise.duration);
    if (!buffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const g = this.ctx.createGain();
    let node: AudioNode = src;
    if (noise.filter) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = noise.filter;
      filter.frequency.setValueAtTime(noise.freqStart * pitch, at);
      if (noise.freqEnd !== undefined) {
        filter.frequency.linearRampToValueAtTime(noise.freqEnd * pitch, at + noise.duration);
      }
      if (noise.Q !== undefined) filter.Q.value = noise.Q;
      src.connect(filter);
      node = filter;
    }
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(noise.gain * gain, at + noise.attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + noise.duration);
    node.connect(g);
    g.connect(out);
    src.start(at);
    src.stop(at + noise.duration + 0.02);
  }

  protected makeNoiseBuffer(duration: number): AudioBuffer | null {
    if (!this.ctx) return null;
    const rate = this.ctx.sampleRate || 44100;
    const len = Math.max(1, Math.floor(rate * duration));
    const buffer = this.ctx.createBuffer(1, len, rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }
}

// ── Unlocking ──────────────────────────────────────────────────────────────

/** The gestures that can unlock audio. touchend and click are the ones iOS accepts; pointerdown alone is not enough there. */
export const UNLOCK_EVENTS = ['pointerdown', 'keydown', 'touchend', 'click'] as const;

/** The part of a mixer that waking it needs. */
export type Unlockable = Pick<Mixer<string>, 'running' | 'resume' | 'onStalled'>;

export interface ListenTarget {
  addEventListener(type: string, fn: () => void, opts?: unknown): void;
  removeEventListener(type: string, fn: () => void): void;
}

/**
 * Keep audio unlocked (#636). Listens for a gesture until the context is actually running (a gesture
 * that leaves it suspended keeps the listeners), then stands down. If the context is later suspended or
 * interrupted (a call, the lock screen, switching apps), or the page comes back to the foreground and it
 * is not running, it tries `resume()` and arms the listeners again. `onUnlocked` runs each time it gets going.
 * Returns a remover. `win` and `doc` are injectable for the unit test.
 */
export function installAudioUnlock(
  eng: Unlockable,
  win: ListenTarget,
  doc: ListenTarget & { visibilityState?: string },
  onUnlocked: () => void = () => {},
): () => void {
  let armed = false;
  const disarm = (): void => {
    if (!armed) return;
    armed = false;
    for (const t of UNLOCK_EVENTS) win.removeEventListener(t, onGesture);
  };
  const arm = (): void => {
    if (armed) return;
    armed = true;
    for (const t of UNLOCK_EVENTS) win.addEventListener(t, onGesture);
  };
  function onGesture(): void {
    void eng.resume().then(() => {
      if (!eng.running) return; // still asleep: stay armed for the next tap
      disarm();
      onUnlocked();
    });
  }
  const retry = (): void => {
    if (eng.running) return;
    arm();
    void eng.resume().then(() => {
      if (eng.running) {
        disarm();
        onUnlocked();
      }
    });
  };
  const onVisible = (): void => {
    if (doc.visibilityState === 'visible') retry();
  };
  arm();
  doc.addEventListener('visibilitychange', onVisible);
  const offStalled = eng.onStalled(retry);
  return () => {
    disarm();
    doc.removeEventListener('visibilitychange', onVisible);
    offStalled();
  };
}
