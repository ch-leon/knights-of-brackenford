// src/knights/ui/screens/contest.ts — the competition you are in: where it has got to, your jousts, and the
// prize-giving. It works everything out from the saved competition, so closing the game anywhere picks up here.
import { el } from '../../../ui/dom';
import { tellOf } from '../../../match/joust';
import { finish, isOver, leaveThemToIt, nextJoust, playIn, rideCall, riderIn, toMine, type Desk, type Game, type OpenScreen, type Rider } from '../../game';
import { knightIn } from '../../house';
import { openJoust, type Speed } from '../../joust';
import { openMelee } from '../../melee/screen';
import { COMPETITION_NUMBERS, COMPETITIONS, currentJoust, currentMelee, type Bout, type Competition, type CompetitionResult } from '../../tourney';
import { crowns, face } from '../faces';
import { button, change, iconButton, screen, toned } from '../parts';
import { houseAudio } from '../settings';
import { ORDINAL, plural } from '../words';

/** Kept from one joust to the next. */
let speed: Speed = 1;

export function open(desk: Desk<Game>): OpenScreen {
  const node = el('div', { class: 'kh-fill' });
  /** The joust or the melee being shown, over everything else. */
  let playing: { close(): void } | null = null;
  const putAway = (): void => { playing?.close(); playing = null; };
  const running = (): Competition => desk.game().competitions.running!;
  const rider = (c: Competition, id: string): Rider => riderIn(desk.game(), c, id);
  const name = (c: Competition, id: string): HTMLElement => {
    const r = rider(c, id), mine = c.mine.includes(id);
    return el('span', { class: `kh-rider${mine ? ' is-mine' : ''}` }, face(r, r.house, 32), el('span', { text: r.name }), ...(mine ? [el('small', { text: 'yours' })] : []));
  };

  /** Every joust so far, a column for each round. */
  function board(c: Competition): HTMLElement {
    const rounds = new Map<string, Bout[]>(), single = COMPETITION_NUMBERS[c.offer.competition].shape !== 'knockout';
    for (const b of c.bouts) { const at = single ? 'So far' : b.label; rounds.set(at, [...(rounds.get(at) ?? []), b]); }
    const next = nextJoust(c);
    return el('div', { class: 'kh-board' }, ...[...rounds].map(([label, bouts]) => el('section', {}, el('h3', { text: label }), ...bouts.map((b) => el('div', { class: 'kh-bout' },
      ...([[b.left, b.score.left], [b.right, b.score.right]] as const).map(([id, score]) => el('p', { class: b.winner === id ? 'is-through' : 'is-out' }, name(c, id), el('b', { text: b.fallen === id ? 'Fell off' : String(score) }), el('span', { class: 'kn-spoken', text: b.winner === id ? 'won' : 'lost' }))))))),
    ...(next ? [el('section', {}, el('h3', { text: single ? 'Next' : next.label }), el('div', { class: 'kh-bout is-next' }, el('p', {}, name(c, next.left)), el('p', {}, name(c, next.right))))] : []));
  }

  function ride(): void {
    const c = running(), m = currentJoust(c), next = nextJoust(c);
    if (!m || !next) { show(); return; }
    let bluffed = false;
    playing = openJoust(node, {
      joust: m, figures: { left: rider(c, next.left), right: rider(c, next.right) }, occasion: COMPETITION_NUMBERS[c.offer.competition].shape === 'duel' ? COMPETITIONS[c.offer.competition].title : next.label, speed, onSpeed: (s) => { speed = s; }, audio: houseAudio(),
      tools: { start: [iconButton('‹', 'Back to the village', () => desk.home())] },
      onCall: (call, before) => {
        const old = desk.game(), sign = tellOf(before, 'right'), { game, joust: after } = rideCall(old, call), pass = after.passes[after.passes.length - 1]!;
        desk.keep(game);
        // Not saved, not ridden: otherwise closing the game would be a second go.
        if (!desk.saveNow()) { desk.keep(old); return null; }
        bluffed ||= sign !== null && sign.suggests !== pass.calls.right;
        return after;
      },
      endings: [{ label: 'Carry on', act: () => { putAway(); if (bluffed) desk.tell('bluff'); show(); } }],
    });
    desk.tell('tell');
  }

  function fight(): void {
    const c = running();
    playing = openMelee(node, {
      muster: currentMelee(c)!, figures: Object.fromEntries(c.entrants.map((e) => [e.id, rider(c, e.id)])), occasion: COMPETITIONS[c.offer.competition].title, speed, onSpeed: (s) => { speed = s; },
      tools: { start: [iconButton('‹', 'Back to the village', () => desk.home())] },
      onCall: (call) => {
        const old = desk.game();
        desk.keep(playIn(old, call));
        if (!desk.saveNow()) { desk.keep(old); return null; }
        return currentMelee(running());
      },
      endings: [{ label: 'Carry on', act: () => { putAway(); show(); } }],
    });
  }

  function show(): void {
    if (!isOver(running())) desk.set(toMine(desk.game()));
    const c = running();
    if (isOver(c)) { result(c); return; }
    if (currentMelee(c)) { fight(); return; }
    const { title } = COMPETITIONS[c.offer.competition], next = nextJoust(c)!, them = rider(c, next.right);
    node.replaceChildren(screen({
      title, back: { name: 'Back to the village', go: () => desk.home() }, status: [el('span', { text: next.label })],
      body: [board(c)],
      left: [button('Let them ride without me', () => { desk.set(leaveThemToIt(desk.game())); show(); }).node],
      right: [button('Ride', ride, { kind: 'main', note: `against ${them.name}` }).node],
    }));
  }

  function result(c: Competition): void {
    const { game, result: r } = finish(desk.game()), { title } = COMPETITIONS[c.offer.competition];
    desk.set(game); desk.saveNow();
    node.replaceChildren(screen({ title, body: [prizes(game, c, r), ...(c.bouts.length > 1 ? [board(c)] : [])], right: [button('Home', () => desk.home(), { kind: 'main' }).node] }));
    if (c.offer.competition === 'goose') desk.tell(r.finishes[0]?.place === 1 ? 'gooseWon' : 'gooseLost');
  }

  /** What they did there, in a sentence. */
  function deeds(c: Competition, r: CompetitionResult, id: string): string {
    const fought = currentMelee(c)?.melee?.men.find((k) => k.who.id === id), rode = r.record[id]!;
    if (fought) return `Floored ${plural(fought.floored, 'rival')}${fought.tended ? `, picked up ${plural(fought.tended, 'friend')}` : ''}, and ended ${fought.wind > 0 ? 'on their feet' : 'on the floor'}.`;
    return `Won ${rode.won} of ${plural(rode.ridden, 'joust')}${rode.unhorsings ? `, and put ${rode.unhorsings} on the ground` : ''}.`;
  }

  function prizes({ house }: Game, c: Competition, r: CompetitionResult): HTMLElement {
    const best = r.finishes[0]!, team = COMPETITION_NUMBERS[r.competition].asHouse;
    return el('section', { class: `kn-card kn-paper kh-result${best.place === 1 ? ' is-won' : ''}` },
      ...(team ? [el('h2', { text: best.for })] : []),
      ...r.finishes.map((f) => {
        const k = knightIn(house, f.knightId)!, hurt = r.hurts.find((h) => h.knightId === k.id);
        return el('div', { class: 'kh-who' }, face(k, house.colours, 72), el('div', {}, el('h2', { text: team ? k.name : `${k.name}: ${f.for}` }),
          el('p', { text: `${team || !ORDINAL[f.place] ? '' : `${ORDINAL[f.place]} place. `}${deeds(c, r, k.id)}` }),
          el('p', {}, ...(r.xp[k.id] ? [change(r.xp[k.id]!, 'experience')] : [])), ...(hurt ? [toned('bad', `Hurt for ${plural(hurt.weeks, 'week')}`)] : [])));
      }),
      el('p', { class: 'kn-big kh-winnings' }, crowns(r.crowns), el('span', { text: `${r.renown} renown` })));
  }

  if (!desk.game().competitions.running) throw new Error('Nobody is competing');
  const c = running();
  // One joust needs no bracket: straight to the lists. Unless it was already won or lost when the game closed.
  if (COMPETITION_NUMBERS[c.offer.competition].shape === 'duel' && !isOver(c)) ride(); else show();
  return { node, close: putAway };
}
