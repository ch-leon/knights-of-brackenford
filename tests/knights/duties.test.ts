// Light duties (src/knights/house/duties.ts): one gentle job a week for a hurt knight, and never better than being fit.
import { describe, expect, it } from 'vitest';
import { STAT_IDS } from '../../src/art/knights/roster';
import { askDuty, CHECKS, gameFrom, newGame, nextWeek, saveOf, SCREENS, type Game } from '../../src/knights/game';
import { DUTIES, DUTY_IDS, hurt, infirmary, knightIn, letGo, noDuties, send, TRAINING, turnOf, whereabouts, type Duty, type HouseState } from '../../src/knights/house';
import { comfortProblems } from '../../src/knights/ui/rules';
import { INFIRMARY_CSS, noPupils } from '../../src/knights/ui/screens/infirmary';

const start = (seed = 7): Game => newGame({ seed, name: 'Brackenford', colours: 'lastlight-teal' });
/** This knight is in bed for the whole of this week and the next `weeks - 1`. */
const inBed = (g: Game, id: string, weeks = 2): Game => {
  // Set by hand: hurt() may one day heal some knights sooner than others.
  const next = nextWeek({ ...g, house: { ...g.house, hurt: { ...g.house.hurt, [id]: turnOf(g.house) + 1 + weeks } } });
  expect(whereabouts(next.house, id)).toEqual({ at: 'hurt', weeks });
  return next;
};
const ask = (g: Game, id: string, duty: Duty | null): Game => { const a = askDuty(g, id, duty); if (!a.ok) throw new Error(a.message); return a.game; };
const refused = (g: Game, id: string, duty: Duty): string => { const a = askDuty(g, id, duty); if (a.ok) throw new Error('That was allowed'); return a.message; };
const points = (h: HouseState, id: string): number => STAT_IDS.reduce((n, s) => n + knightIn(h, id)!.stats[s], 0);
const coachPip: Duty = { job: 'coach', pupil: 'pip' };

describe('light duties', () => {
  it('pays each job when the week ends, on top of the week they would have had in bed', () => {
    const g = inBed(start(), 'torra'), bed = nextWeek(g).house;
    const after = (duty: Duty): HouseState => nextWeek(ask(g, 'torra', duty)).house;
    expect(ask(g, 'torra', { job: 'tavern' }).house).toBe(g.house);
    expect(after({ job: 'tavern' })).toMatchObject({ crowns: bed.crowns + DUTIES.tavern.crowns, renown: bed.renown });
    expect(after({ job: 'memoirs' })).toMatchObject({ crowns: bed.crowns, renown: bed.renown + DUTIES.memoirs.renown });
    const taught = after(coachPip);
    expect(points(taught, 'pip')).toBe(points(bed, 'pip') + 1);
    expect(taught.lastWeek!.lines.some((l) => l.knightId === 'pip' && l.text.includes('coached by Torra'))).toBe(true);
  });

  it('never slows the healing, works in the last week in bed, and asks again every week', () => {
    let g = inBed(start(), 'torra', 2);
    g = nextWeek(ask(g, 'torra', { job: 'tavern' }));
    expect(g.duties).toEqual(noDuties());
    expect(whereabouts(g.house, 'torra')).toEqual({ at: 'hurt', weeks: 1 });
    const { renown } = g.house;
    g = nextWeek(ask(g, 'torra', { job: 'memoirs' }));
    expect(g.house.renown).toBe(renown + DUTIES.memoirs.renown);
    expect(whereabouts(g.house, 'torra').at).toBe('home');
  });

  it('is one job each, which can be changed or dropped before the week ends', () => {
    const g = inBed(start(), 'torra'), bed = nextWeek(g).house, changed = ask(ask(g, 'torra', { job: 'tavern' }), 'torra', { job: 'memoirs' });
    expect(nextWeek(changed).house).toMatchObject({ crowns: bed.crowns, renown: bed.renown + DUTIES.memoirs.renown });
    expect(nextWeek(ask(changed, 'torra', null)).house).toEqual(bed);
  });

  it('is only for the infirmary', () => {
    const g = start();
    expect(refused(g, 'torra', { job: 'tavern' })).toContain('infirmary');
    expect(refused(g, 'nobody', { job: 'tavern' })).toContain('your own house');
    // Hurt this very week, while out riding: they are still out.
    const out = send(g.house, ['torra'], { kind: 'competition', id: 'pigs', title: 'The Pig Fair Tilt' });
    if (!out.ok) throw new Error(out.message);
    expect(refused({ ...g, house: hurt(out.house, 'torra', 1, 'a pig') }, 'torra', { job: 'tavern' })).toContain('infirmary');
  });

  it('is worth less than a fit week', () => {
    expect(DUTIES.coach.xp).toBeLessThan(TRAINING.week);
    expect(DUTIES.tavern.crowns).toBeLessThan(Math.min(...start().house.knights.filter((k) => k.id !== 'pip').map((k) => k.wage)) / 2);
  });
});

describe('coaching', () => {
  it('is for a beginner who is free, one coach each', () => {
    const g = inBed(inBed(start(), 'torra', 3), 'cael', 2);
    expect(infirmary(g.house, g.duties).map((p) => [p.knight.id, p.weeks, p.pupils.map((k) => k.id)])).toEqual([['torra', 2, ['pip']], ['cael', 2, ['pip']]]);
    expect(refused(g, 'torra', { job: 'coach', pupil: 'aldous' })).toContain('learnt all');
    const elder = { ...g, house: { ...g.house, knights: g.house.knights.map((k) => (k.id === 'aldous' ? { ...k, age: 20 } : k)) } };
    expect(refused(elder, 'torra', { job: 'coach', pupil: 'aldous' })).toContain('too good');
    expect(refused(g, 'torra', { job: 'coach', pupil: 'cael' })).toContain('free');
    expect(refused(g, 'torra', { job: 'coach', pupil: 'torra' })).toContain('free');
    const taught = ask(g, 'torra', coachPip);
    expect(refused(taught, 'cael', coachPip)).toContain('already has a coach');
    expect(ask(taught, 'torra', coachPip).duties).toEqual(taught.duties);
    expect(infirmary(taught.house, taught.duties).map((p) => [p.duty, p.pupils.length])).toEqual([[coachPip, 1], [null, 0]]);
  });

  it('waits until the wages are paid', () => {
    const g = inBed(start(), 'torra'), broke = { ...g, house: { ...g.house, owed: 10 } };
    expect(refused(broke, 'torra', coachPip)).toContain('paid');
    expect(infirmary(broke.house, broke.duties)[0]!.pupils).toEqual([]);
    ask(broke, 'torra', { job: 'tavern' });
  });

  it('comes to nothing if the pupil rides out or leaves, and says so', () => {
    const g = ask(inBed(start(), 'torra'), 'torra', coachPip);
    const away = send(g.house, ['pip'], { kind: 'quest', id: 'geese', title: 'Geese' }), gone = letGo(g.house, 'pip');
    if (!away.ok || !gone.ok) throw new Error('Pip would not go');
    const busy = nextWeek({ ...g, house: away.house }).house;
    expect(points(busy, 'pip')).toBe(points(g.house, 'pip'));
    expect(busy.lastWeek!.lines.map((l) => l.text).join()).toContain('coach Pip, who had other plans');
    expect(nextWeek({ ...g, house: gone.house }).house.lastWeek!.lines.map((l) => l.text).join()).toContain('since left');
  });
});

describe('the save', () => {
  it('keeps the jobs, and the week plays out the same after a reload', () => {
    let g = inBed(inBed(start(), 'torra', 3), 'cael', 2);
    g = ask(ask(g, 'cael', { job: 'memoirs' }), 'torra', { job: 'tavern' });
    const back = gameFrom(JSON.parse(JSON.stringify(saveOf(g).sections)) as Record<string, unknown>)!;
    expect(back).toEqual(g);
    // Asked in the other order, the same week.
    const other: Game = { ...g, duties: { jobs: { torra: { job: 'tavern' }, cael: { job: 'memoirs' } } } };
    expect(nextWeek(back)).toEqual(nextWeek(g));
    expect(nextWeek(other)).toEqual(nextWeek(g));
  });

  it('refuses a job it does not know', () => {
    for (const job of DUTY_IDS) expect(CHECKS.duties!({ jobs: { torra: { job, pupil: 'pip' } } })).toBeNull();
    for (const bad of [{ job: 'juggling' }, { job: 'coach' }, null]) expect(CHECKS.duties!({ jobs: { torra: bad } })).not.toBeNull();
  });
});

describe('the infirmary screen', () => {
  it('has a button only while somebody is in bed', () => {
    const def = SCREENS.find((s) => s.id === 'infirmary')!, g = inBed(start(), 'torra', 1);
    expect(def).toMatchObject({ place: 'home', at: 'infirmary' });
    expect([def.when!(start()), def.when!(g), def.when!(nextWeek(g))]).toEqual([false, true, false]);
  });

  it('says why there is nobody to coach', () => {
    const why = (g: Game): string | null => noPupils(g, infirmary(g.house, g.duties).find((p) => p.knight.id === 'torra')!), g = inBed(start(), 'torra');
    expect(why(g)).toBeNull();
    expect(why({ ...g, house: { ...g.house, owed: 10 } })).toContain('wages');
    expect(why(inBed(g, 'pip', 1))).toBe('No beginner free to coach');
  });

  it('keeps the phone comfort rules', () => expect(comfortProblems(INFIRMARY_CSS)).toEqual([]));
});
