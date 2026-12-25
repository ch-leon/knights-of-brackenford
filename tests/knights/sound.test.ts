import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { stanceAt } from '../../src/art/knights/horse';
import { AHEAD, KnightsAudio, LATE, openKnightsAudio } from '../../src/knights/sound/engine';
import { CROWD_HUSH, HUSH, LANDS, PULLED_UP, soundtrackFor, type JoustFilm } from '../../src/knights/sound/joust';
import { KNIGHT_SOUNDS, type KnightSound } from '../../src/knights/sound/presets';
import { riderAt, scriptFor } from '../../src/knights/joust/script';
import { jouster, OUTCOMES, simulateJoust, type JoustMatch, type Outcome } from '../../src/match/joust';

/** Real passes off the real sim and film, the first of each outcome. */
const films = new Map<Outcome, { match: JoustMatch; script: ReturnType<typeof scriptFor> }>();
for (let seed = 1; films.size < OUTCOMES.length && seed < 4000; seed++) {
  const match = simulateJoust({ seed, left: jouster('torra'), right: jouster('bram') });
  const last = match.passes[match.passes.length - 1]!;
  if (!films.has(last.outcome)) films.set(last.outcome, { match, script: scriptFor(match, false) });
}
const film = (o: Outcome) => films.get(o)!.script;
const plain = (outcome: Outcome, more: Partial<JoustFilm> = {}): JoustFilm =>
  ({ pass: { outcome, calls: { left: 'high', right: 'high' }, fallen: outcome === 'unhorse' ? 'right' : null }, contact: 2700, stop: 100, slow: false, winner: null, ...more });

describe('the joust soundtrack', () => {
  it('has a film of every outcome to work from', () => expect([...films.keys()].sort()).toEqual([...OUTCOMES].sort()));

  it.each([...OUTCOMES])('puts one %s exactly on the hit', (o) => {
    const hits = soundtrackFor(film(o), 1).cues.filter((c) => (OUTCOMES as readonly string[]).includes(c.sound));
    expect(hits.map((c) => [c.sound, c.at])).toEqual([[o, film(o).contact]]);
  });

  it('is the same every time for one seed, and not for another', () => {
    expect(soundtrackFor(film('crack'), 5)).toEqual(soundtrackFor(film('crack'), 5));
    expect(soundtrackFor(film('crack'), 5)).not.toEqual(soundtrackFor(film('crack'), 6));
  });

  it('keeps its cues in order, for the player that walks them once', () => {
    for (const o of OUTCOMES) {
      const { cues, crowd } = soundtrackFor(film(o), 3);
      for (const list of [cues, crowd]) expect(list.map((c) => c.at)).toEqual(list.map((c) => c.at).sort((a, b) => a - b));
    }
  });

  it('quickens the hooves up to the hit, and more so for a rider who spurs', () => {
    const beats = (f: JoustFilm): number[] => soundtrackFor(f, 1).cues.filter((c) => c.sound === 'hoof' && c.pan < 0 && c.at < f.contact).map((c) => c.at);
    const count = (at: number[], from: number): number => at.filter((t) => t >= from && t < from + 900).length;
    const steady = beats(plain('miss'));
    expect(count(steady, 1800)).toBeGreaterThan(count(steady, 0) * 1.4);
    expect(beats(plain('miss', { pass: { outcome: 'miss', calls: { left: 'spur', right: 'high' }, fallen: null } })).length).toBeGreaterThan(steady.length);
  });

  it('sounds each approaching hoof when the corresponding leg plants', () => {
    for (const outcome of OUTCOMES) {
      const s = film(outcome), legs = ['nearHind', 'farHind', 'nearFore', 'farFore'] as const;
      for (const side of ['left', 'right'] as const) {
        const beats = soundtrackFor(s, 1).cues.filter((c) => c.sound === 'hoof' && c.at < s.contact && (c.pan < 0) === (side === 'left'));
        expect(beats.length).toBeGreaterThan(10);
        beats.forEach(({ at }, i) => {
          const leg = legs[i % 4]!;
          const height = (t: number): number => {
            const r = riderAt(s, side, t);
            return stanceAt(r.state, r.frame, false, r.step)[leg].y;
          };
          expect(height(at - 0.1)).toBeLessThan(0);
          expect(height(at + 0.1)).toBe(0);
        });
      }
    }
  });

  it('goes quiet just before the lances meet', () => {
    const { crowd } = soundtrackFor(plain('crack'), 1), before = crowd.filter((c) => c.at < 2700), hush = before[before.length - 1]!;
    expect(hush.level).toBe(CROWD_HUSH);
    expect(hush.at + hush.over).toBe(2700 - HUSH);
    expect(crowd.find((c) => c.at >= 2700)!.level).toBeGreaterThan(0.5);
  });

  it('holds the hooves through the hold on the hit', () => {
    const f = plain('crack', { stop: 170 });
    expect(soundtrackFor(f, 1).cues.filter((c) => c.sound === 'hoof' && c.at >= f.contact && c.at < f.contact + f.stop)).toEqual([]);
  });

  it('drops the armour when the body lands on screen, and lets one bit roll on after a pause', () => {
    const { match, script } = films.get('unhorse')!, fallen = match.passes[match.passes.length - 1]!.fallen!;
    const { cues, crowd } = soundtrackFor(script, 1), thud = cues.find((c) => c.sound === 'thud')!;
    expect(riderAt(script, fallen, thud.at - 5).fall!.landed).toBe(false);
    expect(riderAt(script, fallen, thud.at + 5).fall!.landed).toBe(true);
    const clanks = cues.filter((c) => c.sound.startsWith('clank')), rolls = cues.filter((c) => c.sound === 'roll'), end = cues.find((c) => c.sound === 'settle')!;
    expect(clanks.length).toBeGreaterThan(8);
    expect(rolls[0]!.at - clanks[clanks.length - 1]!.at).toBeGreaterThan(250);
    const gaps = rolls.slice(1).map((c, i) => c.at - rolls[i]!.at);
    for (let i = 1; i < gaps.length; i++) expect(gaps[i]!).toBeLessThan(gaps[i - 1]!);
    expect(end.at).toBeGreaterThan(rolls[rolls.length - 1]!.at);
    // Too long, but not so long that the next pass is waiting on it.
    expect(end.at - thud.at).toBeGreaterThan(2000);
    expect(end.at - thud.at).toBeLessThan(4200);
    // The crowd is out of the way while it rolls.
    expect(crowd.filter((c) => c.at < rolls[0]!.at).pop()!.level).toBeLessThan(0.2);
  });

  it('bounces the helmet when it touches the ground on screen', () => {
    const { match, script } = films.get('unhorse')!, fallen = match.passes[match.passes.length - 1]!.fallen!;
    const height = (t: number): number => riderAt(script, fallen, t).fall!.helmet.height;
    const hits = soundtrackFor(script, 1).cues.filter((c) => c.sound === 'helmet');
    expect(hits).toHaveLength(3);
    // Lower at the hit than just before, and no lower just after.
    for (const { at } of hits) { expect(height(at)).toBeLessThan(height(at - 25)); expect(height(at + 25)).toBeGreaterThanOrEqual(height(at) - 0.01); }
  });

  it('stops the hooves when the horses pull up on screen', () => {
    const s = film('miss'), last = soundtrackFor(s, 1).cues.filter((c) => c.sound === 'hoof').pop()!;
    expect(last.at).toBeLessThan(s.contact + s.stop + PULLED_UP);
    expect(riderAt(s, 'left', s.contact + s.stop + PULLED_UP + 1).speed).toBe(0);
    expect(LANDS).toBeLessThan(PULLED_UP);
  });
});

describe('the sounds themselves', () => {
  it.each(Object.keys(KNIGHT_SOUNDS) as KnightSound[])('%s can be heard on a phone speaker', (name) => {
    const { tones, noises } = KNIGHT_SOUNDS[name] as { tones: { freq: number; gain: number }[]; noises: { freqStart: number; gain: number }[] };
    expect(Math.max(0, ...tones.filter((t) => t.freq >= 300).map((t) => t.gain), ...noises.filter((n) => n.freqStart >= 450).map((n) => n.gain))).toBeGreaterThan(0.05);
  });
  it('every envelope has time to rise and fall', () => {
    for (const { tones, noises } of Object.values(KNIGHT_SOUNDS)) for (const s of [...tones, ...noises]) expect(s.duration).toBeGreaterThan(s.attack);
  });
});

// ── The player, on a pretend audio context ─────────────────────────────────

function fakeContext(state = 'running') {
  const starts: number[] = [], heard: Record<string, (() => void)[]> = {};
  const param = () => ({ value: 0, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), setTargetAtTime: vi.fn(), cancelScheduledValues: vi.fn() });
  const gains: { gain: ReturnType<typeof param> }[] = [];
  const node = (more = {}) => ({ connect: vi.fn(), disconnect: vi.fn(), ...more });
  const source = () => node({ frequency: param(), type: '', buffer: null, loop: false, start: (at = 0) => { starts.push(at); }, stop: vi.fn() });
  const ctx = {
    state, currentTime: 0, sampleRate: 100, destination: {}, starts, gains,
    createGain: () => { const g = node({ gain: param() }) as unknown as { gain: ReturnType<typeof param> }; gains.push(g); return g; },
    createDynamicsCompressor: () => node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }),
    createOscillator: source, createBufferSource: source,
    createBiquadFilter: () => node({ type: '', frequency: param(), Q: param() }),
    createStereoPanner: () => node({ pan: param() }),
    createBuffer: (_: number, n: number) => ({ getChannelData: () => new Float32Array(n) }),
    addEventListener: (t: string, fn: () => void) => { (heard[t] ??= []).push(fn); }, removeEventListener: vi.fn(),
    resume: async () => { ctx.state = 'running'; }, close: async () => { ctx.state = 'closed'; },
  };
  return ctx;
}
const loud = { muted: false, volume: 1 };
const audioOn = (ctx: ReturnType<typeof fakeContext>, settings = loud) => new KnightsAudio(() => settings, ctx as unknown as AudioContext);

/** Run a film at `rate`, `frame` real milliseconds at a time, and list what was played and when, in film time. */
function watch(audio: KnightsAudio, ctx: ReturnType<typeof fakeContext>, f: JoustFilm, rate = 1, frame = 16, until = 9000) {
  const heard: { name: string; at: number }[] = [], play = vi.spyOn(audio, 'playSfx');
  audio.play(f, 7);
  for (let real = 0; real * rate < until; real += frame) {
    ctx.currentTime = real / 1000;
    const seen = play.mock.calls.length;
    audio.tick(real * rate, rate);
    for (const [name, o] of play.mock.calls.slice(seen)) heard.push({ name, at: (real + (o?.delay ?? 0) * 1000) * rate });
  }
  play.mockRestore();
  return heard;
}

describe('the player', () => {
  it.each([1, 1.5, 2])('plays every cue once, on time, at %s times speed', (rate) => {
    const ctx = fakeContext(), f = plain('unhorse'), want = soundtrackFor(f, 7).cues, got = watch(audioOn(ctx), ctx, f, rate);
    expect(got.map((c) => c.name)).toEqual(want.map((c) => c.sound));
    got.forEach((c, i) => expect(Math.abs(c.at - want[i]!.at)).toBeLessThan(0.01));
  });

  it('keeps every hoof on a stuttering phone', () => {
    const ctx = fakeContext(), f = plain('miss');
    expect(watch(audioOn(ctx), ctx, f, 1, 90)).toHaveLength(soundtrackFor(f, 7).cues.length);
  });

  it('drops what it slept through', () => {
    const ctx = fakeContext(), audio = audioOn(ctx), play = vi.spyOn(audio, 'playSfx'), f = plain('miss');
    audio.play(f, 7); audio.tick(2600);
    const cues = soundtrackFor(f, 7).cues.filter((c) => c.at >= 2600 - LATE && c.at <= 2600 + AHEAD);
    expect(play.mock.calls.map(([n]) => n)).toEqual(cues.map((c) => c.sound));
  });

  it('says nothing more while the film is paused', () => {
    const ctx = fakeContext(), audio = audioOn(ctx), play = vi.spyOn(audio, 'playSfx');
    audio.play(plain('miss'), 7); audio.tick(1000);
    const n = play.mock.calls.length;
    for (let i = 0; i < 100; i++) audio.tick(1000);
    expect(play.mock.calls.length).toBe(n);
  });

  it('starts over for a replay, and stops dead when cut', () => {
    const ctx = fakeContext(), audio = audioOn(ctx), f = plain('crack');
    const first = watch(audio, ctx, f);
    expect(watch(audio, ctx, f)).toEqual(first);
    const play = vi.spyOn(audio, 'playSfx');
    audio.play(f, 7); audio.tick(500); audio.leave();
    const n = play.mock.calls.length;
    audio.tick(2700);
    expect(play.mock.calls.length).toBe(n);
    expect(audio.crowdLevel).toBe(0);
  });

  it('starts no sound when muted', () => {
    const ctx = fakeContext(), audio = audioOn(ctx, { muted: true, volume: 1 });
    audio.play(plain('crack'), 7); audio.tick(2690);
    // Only the murmur's three loops, and they run through a master gain of 0.
    expect(ctx.starts.length).toBeLessThanOrEqual(3);
    expect(ctx.gains[0]!.gain.value).toBe(0);
  });

  it('is silent and harmless with no audio at all', () => {
    const audio = new KnightsAudio(() => loud);
    expect(() => { audio.ready(); audio.play(plain('crack'), 1); audio.tick(2700); audio.hush(true); audio.leave(); audio.dispose(); }).not.toThrow();
  });

  it('wakes on the first tap with the crowd already murmuring, and hushes in the background', async () => {
    const ctx = fakeContext('suspended'), on: Record<string, (() => void)[]> = {};
    const target = { visibilityState: 'visible', addEventListener: (t: string, fn: () => void) => { (on[t] ??= []).push(fn); }, removeEventListener: vi.fn() };
    const { audio, close } = openKnightsAudio(() => loud, target, target, ctx as unknown as AudioContext);
    audio.ready();
    expect(ctx.starts).toHaveLength(0);
    on['pointerdown']![0]!();
    await new Promise((r) => setTimeout(r, 0));
    expect(ctx.starts.length).toBeGreaterThan(0);
    const murmur = (): number => Math.max(...ctx.gains.flatMap((g) => g.gain.setTargetAtTime.mock.calls.slice(-1).map((c) => c[0] as number)));
    expect(murmur()).toBeGreaterThan(0);
    target.visibilityState = 'hidden'; for (const fn of on['visibilitychange']!) fn();
    expect(murmur()).toBe(0);
    target.visibilityState = 'visible'; for (const fn of on['visibilitychange']!) fn();
    expect(murmur()).toBeGreaterThan(0);
    close();
    expect(ctx.state).toBe('closed');
  });
});

describe('what it loads', () => {
  it('never pulls in the rugby game', () => {
    const imports = (file: string): string[] => [...readFileSync(file, 'utf8').matchAll(/from '([^']+)'/g)].map((m) => m[1]!);
    expect(imports('src/fx/mixer.ts')).toEqual([]);
    const allowed = ['../../fx/mixer', '../../match/joust', '../../utils/rng', '../joust/script', './engine', './joust', './presets'];
    for (const f of readdirSync('src/knights/sound')) for (const i of imports(`src/knights/sound/${f}`)) expect(allowed).toContain(i);
  });
});
