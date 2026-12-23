// src/knights/sound/engine.ts — plays the Knights sounds: one-shots, the crowd's murmur, and a joust
// kept in step with its film.
//
// The joust screen calls `ready()` while the riders wait, `play()` as a pass starts, `tick()` every
// frame with the film's own clock, and `leave()` on the way out. A paused film goes quiet by itself.
import { installAudioUnlock, Mixer, type ListenTarget, type MixerSettings } from '../../fx/mixer';
import { CROWD_WAITING, soundtrackFor, type JoustFilm, type Soundtrack } from './joust';
import { KNIGHT_SOUNDS, type KnightSound } from './presets';

/** Cues are handed to the audio clock this many film milliseconds early, so they don't wobble with the frame rate. */
export const AHEAD = 100;
/** A cue this late (a sleeping tab, a long frame) is dropped: a pile of old hooves is worse than none. */
export const LATE = 80;
/** Noise is dense, so the murmur is kept well under the one-shots. */
const CROWD_OUT = 0.32;

export class KnightsAudio extends Mixer<KnightSound> {
  private track: Soundtrack | null = null;
  private nextCue = 0;
  private nextCrowd = 0;
  /** Everything in the current pass goes through this, so a cut can silence what is already booked. */
  private film: GainNode | null = null;
  private crowd: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  private level = 0;
  private hushed = false;

  constructor(settings: () => MixerSettings, ctx?: AudioContext) { super(KNIGHT_SOUNDS, settings, ctx); }

  /** Riders waiting at the ends of the lists: only the murmur. */
  ready(): void { this.cut(); this.murmur(CROWD_WAITING, 600); }

  /** A pass begins, or is replayed. The same seed sounds the same. */
  play(film: JoustFilm, seed: number): void {
    this.cut();
    this.track = soundtrackFor(film, seed); this.nextCue = 0; this.nextCrowd = 0;
  }

  /** The film has reached `time` and is running at `rate` times normal speed. */
  tick(time: number, rate = 1): void {
    const { track } = this;
    if (!track || rate <= 0) return;
    const until = time + AHEAD * rate, wait = (at: number): number => Math.max(0, (at - time) / rate / 1000);
    for (; this.nextCrowd < track.crowd.length && track.crowd[this.nextCrowd]!.at <= until; this.nextCrowd++) {
      const c = track.crowd[this.nextCrowd]!;
      this.murmur(c.level, c.over / rate, wait(c.at));
    }
    for (; this.nextCue < track.cues.length && track.cues[this.nextCue]!.at <= until; this.nextCue++) {
      const c = track.cues[this.nextCue]!;
      if (time - c.at > LATE * rate) continue;
      const out = this.panned(c.pan);
      if (out) this.playSfx(c.sound, { gain: c.gain, pitch: c.pitch, delay: wait(c.at), gap: 0, out });
    }
  }

  /** Off the joust screen. */
  leave(): void { this.cut(); this.murmur(0, 800); }

  /** The page has gone to the background, or come back. */
  hush(on: boolean): void { this.hushed = on; this.settleCrowd(150, 0); }

  /** After the first tap wakes the sound, the murmur can start. */
  woken(): void { this.settleCrowd(600, 0); }

  /** How loud the crowd is meant to be, 0 to 1. */
  get crowdLevel(): number { return this.level; }

  dispose(): void {
    this.cut();
    this.crowd?.source.stop();
    this.crowd = null;
    if (this.ctx && this.ctx.state !== 'closed') void this.ctx.close();
  }

  /** Drop the pass, with anything already handed to the audio clock. Quick, but not a click. */
  private cut(): void {
    this.track = null;
    if (!this.ctx || !this.film) return;
    const old = this.film, now = this.ctx.currentTime;
    old.gain.setValueAtTime(1, now);
    old.gain.linearRampToValueAtTime(0, now + 0.08);
    this.film = null;
  }

  private panned(pan: number): AudioNode | null {
    if (!this.ctx || !this.master || !this.running) return null;
    if (!this.film) { this.film = this.ctx.createGain(); this.film.connect(this.master); }
    if (typeof this.ctx.createStereoPanner !== 'function') return this.film; // older phones: straight down the middle
    const node = this.ctx.createStereoPanner();
    node.pan.value = Math.min(1, Math.max(-1, pan));
    node.connect(this.film);
    return node;
  }

  private murmur(level: number, over: number, delay = 0): void { this.level = level; this.settleCrowd(over, delay); }

  private settleCrowd(over: number, delay: number): void {
    if (!this.ctx || !this.running) return;
    const crowd = this.crowd ??= this.level > 0 ? this.gather() : null;
    if (!crowd) return;
    const at = this.ctx.currentTime + delay, { gain } = crowd.gain;
    gain.cancelScheduledValues(at);
    gain.setTargetAtTime(this.hushed ? 0 : this.level * CROWD_OUT, at, Math.max(0.02, over / 3000));
  }

  /** The murmur: noise through two throats' worth of filter, swaying slowly so it sounds like people and not rain. */
  private gather(): { source: AudioBufferSourceNode; gain: GainNode } | null {
    const { ctx, master } = this, buffer = this.makeNoiseBuffer(3);
    if (!ctx || !master || !buffer) return null;
    const source = ctx.createBufferSource(), gain = ctx.createGain(), sway = ctx.createGain();
    source.buffer = buffer; source.loop = true;
    gain.gain.value = 0; sway.gain.value = 1;
    for (const [freq, Q, much] of [[520, 1.1, 1], [1250, 1.6, 0.55]] as const) {
      const throat = ctx.createBiquadFilter(), share = ctx.createGain();
      throat.type = 'bandpass'; throat.frequency.value = freq; throat.Q.value = Q; share.gain.value = much;
      source.connect(throat); throat.connect(share); share.connect(sway);
    }
    for (const [rate, depth] of [[0.43, 0.14], [2.7, 0.1]] as const) {
      const lfo = ctx.createOscillator(), by = ctx.createGain();
      lfo.frequency.value = rate; by.gain.value = depth;
      lfo.connect(by); by.connect(sway.gain); lfo.start();
    }
    sway.connect(gain); gain.connect(master); source.start();
    return { source, gain };
  }
}

/**
 * The sound for a screen: wakes on the first tap (phones insist), and hushes the crowd while the page is in
 * the background. `settings` is read whenever it matters; call `audio.applyMasterGain()` after changing them.
 */
export function openKnightsAudio(
  settings: () => MixerSettings,
  win: ListenTarget = window,
  doc: ListenTarget & { visibilityState?: string } = document,
  ctx?: AudioContext,
): { audio: KnightsAudio; close: () => void } {
  const audio = new KnightsAudio(settings, ctx);
  const asleep = installAudioUnlock(audio, win, doc, () => audio.woken());
  const onVisible = (): void => audio.hush(doc.visibilityState === 'hidden');
  doc.addEventListener('visibilitychange', onVisible);
  return { audio, close: () => { asleep(); doc.removeEventListener('visibilitychange', onVisible); audio.dispose(); } };
}
