// src/knights/ui/screens/contest.ts — the competition you are in: where it has got to, your jousts, and the
// prize-giving. It works everything out from the saved competition, so closing the game anywhere picks up here.
import { withReaction } from '../../../art/knights/reaction';
import { el } from '../../../ui/dom';
import { tellOf, withAsk } from '../../../match/joust';
import { asSeen, callIn, doJob, finish, isOver, leaveThemToIt, nextJoust, riderIn, sportFor, tentIn, toMine, type Desk, type Game, type OpenScreen, type Rider } from '../../game';
import { openContest } from '../../contest/screen';
import { knightIn, weeksHurt } from '../../house';
import { billTotal, costText, DEATH, dueNow, horseText, WHY, type Bill, type HorseNews } from '../../armoury';
import { learns } from '../../people';
import { afterBaths } from '../../keep';
import type { RivalNews } from '../../rivals';
import { openJoust, type Speed } from '../../joust';
import { openMelee } from '../../melee/screen';
import { JOB_INFO } from '../../siege';
import { openSiege } from '../../siege/screen';
import { openPopinjay } from '../../popinjay';
import { competitionPostcard } from '../../postcard';
import { COMPETITION_NUMBERS, currentContest, currentJoust, currentMelee, currentPopinjay, currentStorm, kitOn, type Bout, type Competition, type CompetitionResult, type LiveBout, type SportId, textOf } from '../../tourney';
import { face } from '../faces';
import { drawHorse } from '../horses';
import { hatPage, hatStory } from '../hatDare';
import { talkCard } from '../rivalTalk';
import { button, change, iconButton, screen, toned } from '../parts';
import { houseAudio, wordyTells } from '../settings';
import { tentScreen } from '../tent';
import { winnings } from '../winnings';
import { ORDINAL, plural } from '../words';
import { caseButton } from './stranger';

/** Kept from one joust to the next. */
let speed: Speed = 1;

/** What a sport's screen is given to play on. */
export interface Floor {
  /** Where the screen goes. */
  host: HTMLElement;
  /** The competition as it stands. */
  competition(): Competition;
  /** Anyone in it, with all it takes to draw them. */
  rider(id: string): Rider;
  /** Make your call and save it. Null if it could not be saved: then nothing has happened, so ask again. */
  call(call: string): LiveBout | null;
  /** The speed button remembers its setting from one contest to the next. */
  speed: Speed;
  onSpeed(speed: Speed): void;
  /** For the top bar: the way out. */
  back: HTMLElement;
  /** The player has seen how it ended. */
  after(): void;
}
/** Opens a sport's screen part way or fresh, but never once it is over. */
export type Opener = (floor: Floor) => { close(): void };
/** Pies, dragons, poetry and hats share a screen: everybody at once, a move each round. */
const odd: Opener = ({ host, competition, rider, call, back, after }) => {
  const c = competition(), figures = Object.fromEntries(c.entrants.map((e) => [e.id, rider(e.id)]));
  return openContest(host, {
    contest: currentContest(c)!, figures, occasion: `Week ${c.offer.week}`, tools: { start: [back] },
    onCall: (move) => {
      const bout = call(move);
      return bout && bout.sport !== 'joust' && bout.sport !== 'popinjay' && bout.sport !== 'melee' && bout.sport !== 'castle' ? bout.match : null;
    },
    endings: [{ label: 'Carry on', act: after }],
  });
};
const popinjay: Opener = ({ host, competition, rider, call, speed: at, onSpeed, back, after }) => {
  const c = competition(), { me, game } = currentPopinjay(c)!;
  return openPopinjay(host, {
    game, me, figures: Object.fromEntries(c.entrants.map((e) => [e.id, rider(e.id)])), occasion: `Week ${c.offer.week}`, speed: at, onSpeed, tools: { start: [back] },
    onCall: (stand) => { const bout = call(stand); return bout?.sport === 'popinjay' ? bout.match.game : null; },
    endings: [{ label: 'Carry on', act: after }],
  });
};
const melee: Opener = ({ host, competition, rider, call, speed: at, onSpeed, back, after }) => {
  const c = competition();
  return openMelee(host, {
    muster: currentMelee(c)!, figures: Object.fromEntries(c.entrants.map((e) => [e.id, rider(e.id)])), occasion: textOf(c.offer).title, speed: at, onSpeed, tools: { start: [back] },
    onCall: (order) => { const bout = call(order); return bout?.sport === 'melee' ? bout.match : null; },
    endings: [{ label: 'Carry on', act: after }],
  });
};
const castle: Opener = ({ host, competition, rider, call, speed: at, onSpeed, back, after }) => {
  const c = competition();
  return openSiege(host, {
    storm: currentStorm(c)!, figures: Object.fromEntries(c.entrants.map((e) => [e.id, rider(e.id)])), occasion: textOf(c.offer).title, speed: at, onSpeed, tools: { start: [back] },
    onCall: (order) => { const bout = call(order); return bout?.sport === 'castle' ? bout.match : null; },
    endings: [{ label: 'Carry on', act: after }],
  });
};
/** One for each sport that isn't a joust and is `playable()` (src/knights/game/competitions.ts). */
export const OPENERS: Partial<Record<SportId, Opener>> = { popinjay, melee, castle, pies: odd, dragons: odd, poetry: odd, hats: odd };

export function open(desk: Desk<Game>): OpenScreen {
  const node = el('div', { class: 'kh-fill' });
  let playing: { close(): void } | null = null;
  /** What became of anybody's hat since the last page. */
  let hats: string[] = [];
  const running = (): Competition => desk.game().competitions.running!;
  const rider = (c: Competition, id: string): Rider => riderIn(desk.game(), c, id);
  const name = (c: Competition, id: string, winner?: string): HTMLElement => {
    const r = rider(c, id), mine = c.mine.includes(id);
    return el('span', { class: `kh-rider${mine ? ' is-mine' : ''}` }, face(withReaction(r, winner === undefined ? undefined : winner === id ? 'victory' : 'defeat'), r.house, 32), el('span', { text: r.name }), ...(mine ? [el('small', { text: 'yours' })] : []));
  };

  /** Every joust so far, a column for each round. */
  function board(c: Competition): HTMLElement {
    const rounds = new Map<string, Bout[]>(), single = COMPETITION_NUMBERS[c.offer.competition].shape !== 'knockout';
    for (const b of c.bouts) { const at = single ? 'So far' : b.label; rounds.set(at, [...(rounds.get(at) ?? []), b]); }
    const next = nextJoust(c);
    return el('div', { class: 'kh-board' }, ...[...rounds].map(([label, bouts]) => el('section', {}, el('h3', { text: label }), ...bouts.map((b) => el('div', { class: 'kh-bout' },
      ...([[b.left, b.score.left], [b.right, b.score.right]] as const).map(([id, score]) => el('p', { class: b.winner === id ? 'is-through' : 'is-out' }, name(c, id, b.winner), el('b', { text: b.fallen === id ? 'Fell off' : String(score) }), el('span', { class: 'kn-spoken', text: b.winner === id ? 'won' : 'lost' }))))))),
    ...(next ? [el('section', {}, el('h3', { text: single ? 'Next' : next.label }), el('div', { class: 'kh-bout is-next' }, el('p', {}, name(c, next.left)), el('p', {}, name(c, next.right))))] : []));
  }

  /** Make a call and save it. */
  function call(choice: string): LiveBout | null {
    const old = desk.game(), { game, bout } = callIn(old, choice);
    desk.keep(game);
    // Not saved, not played: otherwise closing the game would be a second go.
    if (!desk.saveNow()) { desk.keep(old); return null; }
    hats.push(...hatStory(old, game));
    return bout;
  }
  const back = (): HTMLElement => iconButton('‹', 'Back to the village', () => desk.home());
  const after = (): void => { playing?.close(); playing = null; show(); };
  const remember = (s: Speed): void => { speed = s; };

  /** Everyone in one contest: no board to look at, so it goes straight there. */
  function play(c: Competition): void {
    const opener = OPENERS[sportFor(c.offer.competition)];
    if (!opener) throw new Error(`No screen for ${c.offer.competition}`);
    node.replaceChildren();
    playing = opener({ host: node, competition: running, rider: (id) => rider(running(), id), call, speed, onSpeed: remember, back: back(), after });
  }

  /** Between jousts there is time for one job. The first of the day has no tent, so it goes straight to the lists. */
  function getReady(): void {
    const tent = tentIn(desk.game());
    if (!tent) { toLists(); return; }
    node.replaceChildren(tentScreen({
      tent, kits: () => { const c = running(); return { knight: kitOn(c, tent.knight.id), rival: kitOn(c, tent.rival.id) }; }, back: { name: 'Back to the results', go: show }, onRide: toLists,
      onJob: (job) => {
        const old = desk.game();
        desk.keep(doJob(old, job));
        if (desk.saveNow()) return tentIn(desk.game());
        desk.keep(old);
        return null;
      },
    }));
  }

  const hatNews = (): HTMLElement[] => { const told = hats.map((text) => el('p', { class: 'kn-card kn-paper kh-hat-news', text })); hats = []; return told; };

  /** Ride, once anything about hats has been said. */
  function toLists(): void { const page = hatPage(desk, ride); if (page) node.replaceChildren(page); else ride(); }
  function ride(): void {
    // Ride is still there underneath, and a key can press it again.
    if (playing) return;
    const c = running(), m = currentJoust(c), next = nextJoust(c);
    if (!m || !next) { show(); return; }
    let bluffed = false;
    playing = openJoust(node, {
      joust: m, figures: { left: rider(c, next.left), right: rider(c, next.right) }, occasion: COMPETITION_NUMBERS[c.offer.competition].shape === 'duel' ? textOf(c.offer).title : next.label, field: c.offer.competition, speed, onSpeed: remember, audio: houseAudio(), words: wordyTells(),
      tools: { start: [back()] },
      onCall: (choice, before, move) => {
        const sign = tellOf(before, 'right'), bout = call(withAsk(choice, move));
        if (bout?.sport !== 'joust') return null;
        const pass = bout.match.passes[bout.match.passes.length - 1]!;
        bluffed ||= sign !== null && sign.suggests !== pass.calls.right;
        return bout.match;
      },
      endings: [{ label: 'Carry on', act: () => { if (bluffed) desk.tell('bluff'); after(); } }],
    });
    desk.tell('tell');
  }

  function show(): void {
    if (!isOver(running())) desk.set(toMine(desk.game()));
    const c = running();
    if (isOver(c)) { result(c); return; }
    if (COMPETITION_NUMBERS[c.offer.competition].shape === 'contest') { play(c); return; }
    const { title } = textOf(c.offer), next = nextJoust(c)!, them = rider(c, next.right), tent = tentIn(desk.game()) !== null, talk = talkCard(desk.game());
    node.replaceChildren(screen({
      title, back: { name: 'Back to the village', go: () => desk.home() }, status: [el('span', { text: next.label })],
      body: [...hatNews(), ...(talk ? [talk] : []), board(c)],
      left: [button('Let them ride without me', () => { const old = desk.game(); desk.set(leaveThemToIt(old)); hats.push(...hatStory(old, desk.game())); show(); }).node],
      right: [button(tent ? 'To the tent' : 'Ride', getReady, { kind: 'main', note: `${tent ? 'before' : 'against'} ${them.name}` }).node],
    }));
  }

  function result(c: Competition): void {
    const { game, result: r, news, bill, horses } = finish(desk.game()), { title } = textOf(c.offer), hatsToo = hatNews();
    desk.set(game); desk.saveNow();
    // The event stops for a horse. Prizes can wait.
    const died = horses.filter((h) => h.what === 'died'), page = (): void => {
      const lost = died.shift();
      if (lost) { node.replaceChildren(farewell(lost, title, page)); return; }
      prizeGiving();
    };
    const prizeGiving = (): void => node.replaceChildren(screen({ title, body: [...hatsToo, prizes(game, c, r, news), ...stable(horses), ...bills(bill), ...(c.bouts.length > 1 ? [board(c)] : [])],
      left: c.offer.competition === 'stranger' ? [caseButton(desk)] : [], right: [...competitionPostcard(game, c), c.offer.hosted ? button('Count the takings', () => desk.go('hosting'), { kind: 'main' }).node : button('Home', () => desk.home(), { kind: 'main' }).node] }));
    page();
    if (c.offer.competition === 'goose' && !horses.some((h) => h.what === 'died')) desk.tell(r.finishes[0]?.place === 1 ? 'gooseWon' : 'gooseLost');
  }

  /** A horse who died: who it was, and nothing else on the page. */
  function farewell({ horse, coat, rider, risked }: HorseNews, title: string, go: () => void): HTMLElement {
    const { house } = desk.game(), k = knightIn(house, rider!.id), art = el('canvas', { attrs: { 'aria-hidden': 'true' } });
    drawHorse(art, coat!);
    return screen({ title, body: [el('section', { class: 'kn-card kn-paper kh-farewell' }, art, el('div', {}, el('h2', { text: DEATH.title(horse) }), el('p', { text: DEATH.how(horse, k?.name ?? rider!.name) }), el('p', { text: DEATH.crowd }), ...(risked ? [toned('bad', DEATH.risked(horse, WHY[risked]))] : []), el('p', { class: 'kn-soft', text: DEATH.stone })))],
      left: [], right: [button(DEATH.go, go, { kind: 'main' }).node] });
  }

  /** What else became of the horses. */
  function stable(horses: readonly HorseNews[]): HTMLElement[] {
    return horses.length ? [el('section', { class: 'kn-card kn-paper kh-bill' }, el('h2', { text: 'The horses' }), ...horses.map((h) => toned(h.what === 'knows' ? 'good' : 'bad', `${horseText(h)}.`)))] : [];
  }

  /** What it broke. Lances are paid for already; the rest is waiting for the smith. */
  function bills(bill: Bill): HTMLElement[] {
    if (!bill.length) return [];
    const total = billTotal(bill), paid = dueNow(bill);
    return [el('section', { class: 'kn-card kn-paper kh-bill' }, el('h2', { text: 'The bill' }), el('ul', {}, ...bill.map((x) => el('li', {}, el('span', { text: costText(x) }), x.crowns ? el('b', { text: `${x.crowns}` }) : el('b', { text: 'Gone' })))),
      el('p', {}, `${plural(total, 'crown')} in all.${total > paid ? ` ${paid ? `${total - paid} of that is` : 'All of that is'} for the smith.` : ''}`))];
  }

  /** What one of yours did in the melee, or at the castle. */
  function fought(c: Competition, id: string): string | null {
    const stormer = currentStorm(c)?.siege?.men.find((k) => k.who.id === id);
    if (stormer?.camp === 'storm') return `${JOB_INFO[stormer.job].name}. Put ${plural(stormer.floored, 'rival')} out of it${stormer.tended ? `, got ${plural(stormer.tended, 'friend')} back up` : ''}, and ended ${stormer.wind > 0 ? 'on their feet' : 'sat on the grass'}.`;
    const man = currentMelee(c)?.melee?.men.find((k) => k.who.id === id);
    return man ? `Floored ${plural(man.floored, 'rival')}${man.tended ? `, picked up ${plural(man.tended, 'friend')}` : ''}, and ended ${man.wind > 0 ? 'on their feet' : 'on the floor'}.` : null;
  }

  function prizes(game: Game, c: Competition, r: CompetitionResult, talk: readonly RivalNews[]): HTMLElement {
    const { house } = game, best = r.finishes[0]!, { asHouse: team, riders } = COMPETITION_NUMBERS[r.competition], jousting = sportFor(r.competition) === 'joust';
    return el('section', { class: `kn-card kn-paper kh-result${best.place === 1 ? ' is-won' : ''}` },
      ...(team ? [el('h2', { text: best.for })] : []),
      ...r.finishes.map((f) => {
        const k = knightIn(house, f.knightId)!, rode = r.record[k.id]!, hurt = afterBaths(game.keep, weeksHurt(house.diary.lines, [k.id]));
        return el('div', { class: 'kh-who' }, face(withReaction(asSeen(game, k), f.place === 1 ? 'victory' : 'defeat'), house.colours, 72), el('div', {}, el('h2', { text: team ? k.name : `${k.name}: ${f.for}` }),
          el('p', { text: fought(c, k.id) ?? (!jousting ? `${ORDINAL[f.place]} of ${riders}.` : `${team || !ORDINAL[f.place] ? '' : `${ORDINAL[f.place]} place. `}Won ${rode.won} of ${plural(rode.ridden, 'joust')}${rode.unhorsings ? `, and put ${rode.unhorsings} on the ground` : ''}.`) }),
          el('p', {}, ...(r.xp[k.id] && learns(k.age) ? [change(r.xp[k.id]!, 'experience')] : [])), ...(hurt ? [toned('bad', `Hurt for ${plural(hurt, 'week')}`)] : [])));
      }),
      // What the rivals make of it, or what the Stranger gave away.
      ...talk.map((n) => el('p', {}, el('span', { text: n.line }), ...(n.renown ? [document.createTextNode(' '), change(n.renown, 'renown')] : []))),
      el('p', { class: 'kn-big kh-winnings' }, ...winnings(r.crowns, r.renown)));
  }

  if (!desk.game().competitions.running) throw new Error('Nobody is competing');
  const c = running();
  // One joust needs no bracket: straight to the lists. Unless it was already won or lost when the game closed, or they have something to say.
  if (COMPETITION_NUMBERS[c.offer.competition].shape === 'duel' && !isOver(c) && !talkCard(desk.game())) toLists(); else show();
  return { node, close: () => { playing?.close(); playing = null; } };
}
