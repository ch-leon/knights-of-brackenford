// Postcards to send: which moments get one, what goes on it, and how it leaves the game.
import { describe, expect, it } from 'vitest';
import { HOUSE_IDS, KNIGHTS } from '../../src/art/knights';
import { LANDINGS, momentArt, type Picture, type Player } from '../../src/art/knights/moments';
import { CARD } from '../../src/art/knights/quests';
import { canEnter, enterCompetition, finish, homeThisWeek, isOver, latest, leaveThemToIt, newGame, nextWeek, onThisWeek, questOffer, sendParty, strangerFigure, whyNotSend, type Game } from '../../src/knights/game';
import { competitionMoment, questMoment, type Moment } from '../../src/knights/postcard/moments';
import { postFor } from '../../src/knights/postcard/send';
import { fit, wrap, type Measure } from '../../src/knights/postcard/text';
import { POSTCARD_CSS } from '../../src/knights/postcard/page';
import { fileName } from '../../src/knights/postcard/words';
import { firstPick } from '../../src/knights/ui/screens/entry';
import { comfortProblems } from '../../src/knights/ui/rules';
import type { Competition } from '../../src/knights/tourney';

const p = (id: keyof typeof KNIGHTS, house: Player['house']): Player => ({ look: KNIGHTS[id].look, mount: KNIGHTS[id].mount, house });
const print = (picture: Picture): string => Buffer.from(momentArt(picture).data).toString('base64');

describe('the painted moments', () => {
  const me = p('torra', 'lastlight-teal'), them = p('bram', 'dragon');
  it('fills the card, the same every time, and differently for each place to land', () => {
    const all = LANDINGS.map((into): Picture => ({ what: 'fall', rider: me, faller: them, into }));
    for (const a of all) { const b = momentArt(a); expect([b.w, b.h]).toEqual([CARD.w, CARD.h]); expect(b.opaqueCount()).toBe(CARD.w * CARD.h); }
    expect(new Set(all.map(print)).size).toBe(LANDINGS.length);
    expect(print(all[0]!)).toBe(print(all[0]!));
  });
  it('shows who it was, and which of them fell', () => {
    const fall = (rider: Player, faller: Player): string => print({ what: 'fall', rider, faller, into: 'grass' });
    expect(new Set([fall(me, them), fall(them, me), fall(me, p('iri', 'dragon')), fall(me, { ...them, house: 'emerald' })]).size).toBe(4);
  });
  it('has room for one to four with the cup, and for somebody else on the top step', () => {
    const four = [me, p('cael', 'lastlight-teal'), p('pip', 'lastlight-teal'), p('iri', 'lastlight-teal')];
    expect(new Set([...four.map((_, i) => print({ what: 'podium', winners: four.slice(0, i + 1) })), print({ what: 'podium', winners: [me], above: them })]).size).toBe(5);
  });
});

/** Two seasons of a house that enters everything and sends whoever it can on quests. */
function career(seed: number): { game: Game; ridden: { game: Game; c: Competition }[]; quests: Moment[]; foretold: number } {
  let game = newGame({ seed, name: 'House Test', colours: HOUSE_IDS[seed % HOUSE_IDS.length]! });
  const ridden: { game: Game; c: Competition }[] = [], quests: Moment[] = [];
  let foretold = 0;
  for (let week = 0; week < 24; week++) {
    for (const offer of onThisWeek(game)) {
      if (!canEnter(game, offer)) continue;
      const into = enterCompetition(game, offer.id, firstPick(game, offer));
      if (!into.ok) continue;
      game = into.game;
      while (!isOver(game.competitions.running!)) game = leaveThemToIt(game);
      const c = game.competitions.running!;
      game = finish(game).game; ridden.push({ game, c });
    }
    for (const { id } of game.quests.offers) for (const k of game.house.knights) {
      if (questOffer(game, id) && whyNotSend(game, id, [k.id]) === null) { const sent = sendParty(game, id, [k.id]); if (sent.ok) game = sent.game; }
    }
    const [only, ...more] = ridden.filter((r) => r.game.house.season === game.house.season && r.game.house.week === game.house.week);
    game = nextWeek(game);
    // With one competition that week, the card says what the paper goes on to say.
    if (only && !more.length && competitionMoment(only.game, only.c)?.headline === latest(game)!.lead.headline) foretold++;
    for (const n of homeThisWeek(game)) quests.push(questMoment(game, n));
  }
  return { game, ridden, quests, foretold };
}

describe('which moments get one', () => {
  const lives = [3, 12, 21].map(career), cards = lives.flatMap((l) => l.ridden.map((r) => ({ ...r, m: competitionMoment(r.game, r.c) })));
  it('every win, and nothing you would rather forget', () => {
    let won = 0, none = 0;
    for (const { game, c, m } of cards) {
      const best = game.competitions.finished.find((f) => f.id === c.offer.id)!.finishes[0]!;
      if (best.place === 1) { won++; expect(m, c.offer.competition).not.toBeNull(); }
      if (!m) { none++; expect(best.place).toBeGreaterThan(1); }
    }
    expect(won).toBeGreaterThan(10); expect(none).toBeGreaterThan(0);
  });
  it('says something, with nothing left to fill in', () => {
    const all = [...cards.flatMap(({ m }) => (m ? [m] : [])), ...lives.flatMap((l) => l.quests)];
    expect(lives.flatMap((l) => l.quests).length).toBeGreaterThan(5);
    for (const m of all) for (const words of [m.headline, m.under, m.alt, m.occasion]) { expect(words.length).toBeGreaterThan(3); expect(words).not.toMatch(/[{}]|undefined/); }
  });
  it('shows your own knight in the air when that was the story, and the rival when it was theirs', () => {
    const falls = cards.flatMap(({ c, m }) => (m?.art.kind === 'moment' && m.art.picture.what === 'fall' ? [{ c, m }] : []));
    expect(falls.length).toBeGreaterThan(5);
    for (const { c, m } of falls) {
      const names = c.entrants.filter((e) => m.alt.includes(e.name)); expect(names.length, m.alt).toBeGreaterThanOrEqual(2);
      expect(names.some((e) => c.mine.includes(e.id))).toBe(true);
    }
  });
  it('says what the paper will say', () => { for (const l of lives) expect(l.foretold).toBeGreaterThan(3); });
  it('is the same card every time it is asked for', () => {
    const { game, c } = cards[0]!; expect(competitionMoment(game, c)).toEqual(competitionMoment(game, c));
  });
  it('never takes the mask off the Masked Stranger', () => {
    const who = strangerFigure(lives[0]!.game), { keepsHat: _, ...look } = who.look, anybody = { ...who, look };
    const fall = (faller: typeof who, masked: boolean): string => print({ what: 'fall', rider: p('torra', 'emerald'), faller: { ...faller, house: 'shadow', masked }, into: 'grass' });
    // Anybody else in that helm loses it. The Stranger doesn't, whether or not the card remembers to ask.
    expect(fall(anybody, true)).not.toBe(fall(anybody, false));
    expect(fall(who, false)).toBe(fall(who, true));
    expect(fall(who, false)).not.toBe(fall(anybody, false));
    const met = lives.flatMap((l) => l.ridden).filter(({ c }) => c.offer.competition === 'stranger');
    for (const { game, c } of met) {
      const m = competitionMoment(game, c), pic = m?.art.kind === 'moment' ? m.art.picture : null;
      if (pic?.what === 'fall') expect(pic.faller.masked).toBe(!c.mine.includes(c.bouts.find((b) => b.fallen)!.fallen!));
    }
  });
});

describe('fitting the words', () => {
  const measure: Measure = (t, size) => [...t].length * size;
  it('breaks between words, and shrinks before it gives up', () => {
    expect(wrap('one two three', 7, 1, measure)).toEqual(['one two', 'three']);
    expect(fit('one two three', 26, 2, [4, 2, 1], measure)).toEqual({ size: 2, lines: ['one two three'] });
  });
  it('never runs over the edge, whatever the house is called', () => {
    for (const text of ['Wwwwwwwwwwwwwwwwwwwwwwwwwwww', 'a b c d e f g h i j k l m n o p', 'House of the Very Long Name Indeed']) {
      const { size, lines } = fit(text, 10, 2, [2, 1], measure);
      expect(lines.length).toBeLessThanOrEqual(2);
      for (const l of lines) expect(measure(l, size), l).toBeLessThanOrEqual(10);
    }
  });
});

describe('sending it', () => {
  const file = new File(['x'], fileName(1, 4), { type: 'image/png' });
  const nav = (share: () => Promise<void>, can = true): Pick<Navigator, 'canShare' | 'share'> => ({ share, canShare: () => can });
  const no = (name: string) => (): Promise<void> => Promise.reject(Object.assign(new Error(name), { name }));
  it('says nothing about the player in the file name', () => expect(file.name).toBe('brackenford-postcard-s1-w4.png'));
  it('offers to save it when the browser has no share sheet, or one that won\'t take pictures', () => {
    for (const n of [{} as Navigator, nav(() => Promise.resolve(), false)]) { const post = postFor(file, n, false); expect(post.share).toBeUndefined(); expect(post.save).toBeDefined(); }
  });
  it('shares the picture and nothing else', async () => {
    const sent: unknown[] = [], post = postFor(file, { canShare: () => true, share: (d) => { sent.push(d); return Promise.resolve(); } }, false);
    expect(await post.share!(file)).toBe('shared'); expect(sent).toEqual([{ files: [file] }]);
  });
  it('knows a change of mind from a failure', async () => {
    expect(await postFor(file, nav(no('AbortError')), false).share!(file)).toBe('cancelled');
    expect(await postFor(file, nav(no('NotAllowedError')), false).share!(file)).toBe('failed');
  });
  it('leaves saving to the share sheet in the apps, which can\'t download', () => {
    const post = postFor(file, {} as Navigator, true); expect(post.save).toBeUndefined(); expect(post.share).toBeDefined();
  });
});

describe('the page', () => { it('keeps the phone comfort rules', () => expect(comfortProblems(POSTCARD_CSS)).toEqual([])); });
