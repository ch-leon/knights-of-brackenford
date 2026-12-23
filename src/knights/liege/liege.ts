// src/knights/liege/liege.ts — the liege: a decree each season, your answer, his visits, and his favour.
// Pure: every function takes a state and gives back a new one, and the same seed always has the same moods.
import { atHome, change, giveXp, note, send, spend, wageBill, WAGES, type HouseState, type WeekStep } from '../house';
import { diceFor } from '../quests/dice';
import { questDef, type QuestState } from '../quests';
import { BANDS, DECREE_IDS, DECREES, WORDS, type Band, type DecreeId } from './content';
import { rulesFor, rulesNow } from './rules';
import { FAVOUR } from './tuning';
import type { Answer, HasLiege, LiegeState, Standing } from './types';

export const bandOf = (favour: number): Band => [...BANDS].reverse().find((b) => favour >= FAVOUR.bands[b])!;

/** Every decree once, in this house's own order, before any comes round again. */
function decreeFor(seed: number, season: number): DecreeId {
  const round = Math.floor((season - 1) / DECREE_IDS.length), at = (season - 1) % DECREE_IDS.length;
  const order = (n: number): DecreeId[] => diceFor(seed, n, 'decrees').shuffle([...DECREE_IDS]);
  const now = order(round), before = round > 0 ? order(round - 1) : [];
  // The last of one round is never the first of the next. The last place never moves, so this holds all the way along.
  if (before[before.length - 1] === now[0]) [now[0], now[1]] = [now[1]!, now[0]!];
  return now[at]!;
}
const proclaim = (seed: number, season: number, favour: number, from = 1): Standing =>
  ({ id: decreeFor(seed, season), season, from, visitChance: FAVOUR.visits[bandOf(favour)], answer: null, visited: null });

/** For a new house, and for one that was going before he turned up, which hears from him at once. `from` is the week of the first decree. */
export const startLiege = (house: Pick<HouseState, 'seed' | 'season' | 'week'>, from = Math.max(house.week, house.season === 1 ? FAVOUR.firstWeek : 1)): LiegeState =>
  ({ favour: FAVOUR.start, decree: proclaim(house.seed, house.season, FAVOUR.start, from), past: [] });

/** Whether this season's decree has been read out yet. */
export const isOut = ({ house, liege: { decree } }: HasLiege): boolean => decree.season === house.season && house.week >= decree.from;

/** Move his favour, inside its limits. `by` is what really moved, for the line that says so. */
export function please(liege: LiegeState, points: number): { liege: LiegeState; by: number } {
  const favour = Math.max(0, Math.min(FAVOUR.most, liege.favour + points));
  return { liege: { ...liege, favour }, by: favour - liege.favour };
}

/** Obey or ignore this season's decree. Once said, it stands for the season. Ignoring is free unless he visits. */
export function answerDecree<G extends HasLiege>(game: G, answer: Answer): { ok: true; game: G } | { ok: false; message: string } {
  const { house, liege } = game, { id } = liege.decree, { title } = DECREES[id];
  if (!isOut(game)) return { ok: false, message: WORDS.no.none };
  if (liege.decree.answer) return { ok: false, message: WORDS.no.answered };
  const paid = spend(house, answer === 'obey' ? rulesFor(id).once : 0, WORDS.cost(title));
  if (!paid.ok) return paid;
  const said = note(paid.house, { what: 'news', text: answer === 'obey' ? WORDS.obeyed(title) : WORDS.ignored(title) });
  return { ok: true, game: { ...game, house: said, liege: { ...liege, decree: { ...liege.decree, answer } } } };
}

// ── The week ───────────────────────────────────────────────────────────────

/** Whether he comes this season, and when. Nothing shows this to the player until he is at the gate. */
function visitWeek(seed: number, d: Standing): number | null {
  const dice = diceFor(seed, d.season, 'visit'), [first, last] = FAVOUR.visitWeeks, soonest = Math.max(first, d.from + 1);
  return dice.next() < d.visitChance && soonest <= last ? dice.int(soonest, last) : null;
}

function visit<G extends HasLiege>(game: G, week: number): G {
  const { house, liege } = game, d = liege.decree;
  if (d.visited || visitWeek(house.seed, d) !== week) return game;
  const good = d.answer === 'obey', now = please({ ...liege, decree: { ...d, visited: week } }, good ? FAVOUR.seen : FAVOUR.caught), text = DECREES[d.id];
  return { ...game, liege: now.liege, house: note(house, { what: 'news', text: `Your liege came to visit. ${good ? text.obeyed : text.caught}${WORDS.favour(now.by)}` }) };
}

/** The season is over: he remembers who obeyed, sends his gifts, forgets a little, and has a new idea. */
function newSeason<G extends HasLiege>(game: G): G {
  const d = game.liege.decree, { title } = DECREES[d.id], kept = d.answer === 'obey';
  const end = please(game.liege, kept ? FAVOUR.kept : 0), gift = FAVOUR.gift[bandOf(end.liege.favour)];
  let house = game.house;
  if (kept || !d.visited) house = note(house, { what: 'news', text: `${kept ? WORDS.kept(title) : WORDS.gotAway(title)}${WORDS.favour(end.by)}` });
  if (gift) house = change(house, { crowns: gift }, WORDS.gift);
  const faded = Math.round(end.liege.favour + (FAVOUR.start - end.liege.favour) * FAVOUR.fade), decree = proclaim(house.seed, house.season + 1, faded), next = DECREES[decree.id];
  house = note(house, { what: 'news', text: WORDS.proclaimed(next.title, next.law) });
  return { ...game, house, liege: { favour: faded, decree, past: [...game.liege.past, { ...d, favour: end.liege.favour }] } };
}

/** Hand these to endWeek(). A game with quests adds liegeQuestsStep() after questsStep(). */
export function liegeSteps<G extends HasLiege>(): WeekStep<G>[] {
  const title = (g: G): string => DECREES[g.liege.decree.id].title;
  return [
    { id: 'decree-duty', when: 'village', run: (g, at) => {
      const { answer, id } = g.liege.decree;
      if (!isOut(g)) return g;
      if (!answer) return { ...g, liege: { ...g.liege, decree: { ...g.liege.decree, answer: 'ignore' } }, house: note(g.house, { what: 'news', text: WORDS.silence(title(g)) }) };
      let house = g.house;
      const errand = WORDS.dutyTitle[id] ?? title(g);
      for (const k of at.dice.shuffle(atHome(house)).slice(0, rulesNow(g.liege).duty)) {
        const sent = send(house, [k.id], { kind: 'duty', id, title: errand });
        if (sent.ok) house = note(sent.house, { what: 'news', knightId: k.id, text: WORDS.duty(k.name, errand) });
      }
      return { ...g, house };
    } },
    { id: 'decree-lesson', when: 'training', run: (g) => {
      const { lesson } = rulesNow(g.liege);
      // As with all training, not while they are owed wages.
      return !lesson || g.house.owed > 0 ? g : { ...g, house: atHome(g.house).reduce((h, k) => giveXp(h, k.id, lesson, WORDS.lesson, 'decree'), g.house) };
    } },
    { id: 'decree-costs', when: 'wages', run: (g) => {
      const { perKnight, wages, grumble } = rulesNow(g.liege);
      let house = g.house;
      // Turnips only stand in for wages that were really paid.
      if (wages < 1 && !house.owed) house = change(house, { crowns: wageBill(house) * (1 - wages) }, WORDS.turnips, 'wages');
      const levy = Math.max(0, Math.min(perKnight * house.knights.length, house.crowns - WAGES.leave));
      if (levy) house = change(house, { crowns: -levy }, WORDS.cost(title(g)));
      return { ...g, house: grumble && house.renown ? change(house, { renown: -grumble }, WORDS.grumble(title(g))) : house };
    } },
    { id: 'decree-season', when: 'season', run: (g, at) => {
      const { decree } = g.liege, seen = visit(g, at.week), text = DECREES[decree.id];
      if (at.lastOfSeason) return newSeason(seen);
      return at.week === decree.from - 1 ? { ...seen, house: note(seen.house, { what: 'news', text: WORDS.proclaimed(text.title, text.law) }) } : seen;
    } },
  ];
}

/** His own quests: doing one pleases him, trying counts, and leaving it on the board does not go unnoticed. */
export function liegeQuestsStep<G extends HasLiege & { quests: QuestState }>(): WeekStep<G> {
  return { id: 'liege-quests', when: 'quests', run: (game) => {
    let { house, liege } = game;
    for (const n of game.quests.news) {
      if (n.kind === 'tourney' || n.kind === 'arrived') continue;
      const { source, title } = questDef(n.questId);
      if (source !== 'liege') continue;
      const [points, text] = n.kind !== 'returned' ? [FAVOUR.questDeclined, WORDS.asked.declined(title)] : n.success ? [FAVOUR.questDone, WORDS.asked.done] : [FAVOUR.questTried, WORDS.asked.tried];
      const now = please(liege, points);
      liege = now.liege; house = note(house, { what: 'news', text: text + WORDS.favour(now.by) });
    }
    return { ...game, house, liege };
  } };
}
