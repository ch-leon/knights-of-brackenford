// src/knights/ui/screens/quests.ts — the quest board: who is home and what they brought, what is on offer
// and who should go, and who is still out there. One list on the left, the chosen one on the right.
import { postcardAlt, sceneFor, type Ending } from '../../../art/knights/quests';
import { showPostcard } from '../showPostcard';
import { el, hintScroll } from '../../../ui/dom';
import { alreadyHas, asSeen, candidates, homeThisWeek, legsIn, mail, mostFor, outing, QUESTING, questOffer, questWords, reply, sendParty, whyNotSend, wouldBreak, type Desk, type Game, type Homecoming, type Mail, type OpenScreen, type Outing } from '../../game';
import { bondReasons, bondText } from '../../bonds';
import { theFind, type Thing } from '../../armoury';
import { knightIn, turnOf, whereabouts, type HouseKnight } from '../../house';
import { afterBaths, type Keep } from '../../keep';
import { KIND_NAMES, nameList, partNumber, payFor, questDef, rewardFor, SOURCE_NAMES, type Expedition, type Fit, type Offer, type QuestId, type RewardItem, type RoadAnswer } from '../../quests';
import { questPostcard } from '../../postcard';
import { crowns, face } from '../faces';
import { button, screen, toned } from '../parts';
import { percent, plural } from '../words';

export const QUESTS_CSS = `
.kn .qs { display: grid; grid-template-columns: 248px minmax(0, 1fr); gap: 14px; height: 100%; }
.kn .qs-list, .kn .qs-one { min-height: 0; overflow: hidden auto; overscroll-behavior: contain; display: grid; align-content: start; gap: var(--kn-size-gap); padding: 2px 2px 8px; }
.kn .qs-one { gap: 6px; padding-bottom: 4px; }
.kn .qs > .nrl-scroll-more { -webkit-mask-image: linear-gradient(#000 calc(100% - 28px), transparent); mask-image: linear-gradient(#000 calc(100% - 28px), transparent); }
.kn .qs-list h2 { color: var(--kn-soft); }
.kn .qs-list .kn-btn { width: 100%; align-items: flex-start; text-align: left; padding: 7px 12px 7px 16px; box-shadow: inset 6px 0 0 var(--qs-kind); }
.kn .qs-list b { font: 400 var(--kn-text-name)/.95 var(--kn-pixel); }
.kn .qs-list .kn-btn[aria-pressed] { background: var(--kn-panel); color: var(--kn-text); } .kn .qs-list .kn-btn[aria-pressed="true"] { background: var(--kn-raised); border: 2px solid var(--kn-gold); }
.kn [data-kind="search"] { --qs-kind: #7cc4e8; } .kn [data-kind="war"] { --qs-kind: #ee7d62; } .kn [data-kind="court"] { --qs-kind: #f0a3c6; } .kn [data-kind="monster"] { --qs-kind: #9bd36a; }
.kn .qs-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; } .kn .qs-head h2 { font-size: var(--kn-text-title); }
.kn .qs-recall { color: var(--kn-soft); } .kn .qs-recall b, .kn .qs-more { color: var(--kn-gold); font-weight: 600; }
.kn .qs-facts { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 2px 12px; } .kn .qs-facts dt { color: var(--kn-soft); }
.kn .qs-party { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 6px; }
.kn .qs-party .kn-btn { display: grid; grid-template-columns: 40px minmax(0, 1fr); align-content: center; justify-items: start; gap: 2px 6px; padding: 3px 4px; text-align: left; } .kn .qs-party .kh-face { grid-row: span 2; } .kn .qs-party b { align-self: end; }
.kn .qs-party b { font: 400 var(--kn-text-name)/1 var(--kn-pixel); } .kn .qs-party .kn-btn[aria-pressed="true"] :is(small, [data-tone]) { color: inherit; }
.kn .qs-party .kn-btn[aria-disabled="true"] .kh-face { filter: grayscale(1) brightness(.6); }
.kn .qs-odds { display: flex; align-items: center; gap: 14px; min-height: var(--kn-size-thumb); max-width: 560px; } .kn .qs-odds .kn-big { min-width: 66px; text-align: center; } .kn .qs-odds > div { display: grid; gap: 2px; }
.kn .qs-card canvas { display: block; width: min(100%, 384px); aspect-ratio: 256 / 160; image-rendering: pixelated; border: 4px solid #f4ead2; border-radius: 3px; }
.kn .qs-tale { display: grid; grid-template-columns: minmax(0, 300px) minmax(0, 1fr); gap: 14px; align-items: start; } .kn .qs-tale > div { display: grid; gap: 8px; }
.kn .qs-letter { display: grid; gap: 6px; } .kn .qs-letter small { color: var(--kn-soft); }
.kn .qs-spoils { display: flex; flex-wrap: wrap; gap: 4px 14px; font-weight: 600; }
@media (max-width: 700px) { .kn .qs { grid-template-columns: minmax(0, 1fr); height: auto; } .kn .qs-list, .kn .qs-one { overflow: visible; } .kn .qs-tale { grid-template-columns: minmax(0, 1fr); } }
`;
const STYLE_ID = 'kn-quest-styles';
/** What scrolls: the two columns, or the whole body on a narrow phone, where one is under the other. */
const SCROLLERS = ['.kn-body', '.qs-list', '.qs-one'] as const;

const FITS: Readonly<Record<Fit, string>> = { ideal: 'Ideal', good: 'Good', fair: 'Fair', poor: 'Poor' };
const weeks = (n: number): string => plural(n, 'week');
/** What it pays, in words. With `copy`, you have that find already, and this is what comes instead. */
export function rewardWords(r: RewardItem, copy: number | null = null): string {
  switch (r.kind) {
    case 'coins': return `${r.amount} crowns`;
    case 'renown': return `${r.amount} renown`;
    case 'land': return r.amount === 1 ? '1 plot of land' : `${r.amount} plots of land`;
    case 'knight': return r.amount === 1 ? 'a new knight' : `${r.amount} new knights`;
    case 'gear': return copy === null ? r.gear.name : `${copy} more crowns, because you already have ${r.gear.name}`;
    case 'patron': return `a patron: ${r.patron}`;
  }
}
/** The same for what is still to come. */
const paysWords = (game: Game, pays: readonly RewardItem[]): string => pays.map((r) => rewardWords(r, r.kind === 'gear' ? alreadyHas(game, r.gear) : null)).join(', ');
const partyWords = ([fewest, most]: readonly [number, number]): string => (fewest === most ? (most === 1 ? '1 knight' : `${most} knights`) : `${fewest} to ${most} knights`);

type Pick = { what: 'home'; news: Homecoming } | { what: 'offer'; offer: Offer } | { what: 'out'; trip: Expedition };
const keyOf = (p: Pick): string => (p.what === 'home' ? `home-${p.news.questId}` : p.what === 'offer' ? p.offer.id : `out-${p.trip.offer.id}`);
const questOf = (p: Pick): QuestId => (p.what === 'home' ? p.news.questId : p.what === 'offer' ? p.offer.questId : p.trip.offer.questId);

/** "Hurt for 3 weeks", or how long for each of them when their traits make it differ. */
const hurtWords = (each: readonly { name: string; weeks: number }[]): string => (each.every((h) => h.weeks === each[0]!.weeks) ? `Hurt for ${weeks(each[0]!.weeks)}` : `Hurt: ${each.map((h) => `${h.name} for ${weeks(h.weeks)}`).join(', ')}`);

/** What this quest means for whoever is picked: some traits change the pay, the time away or how badly a knight is hurt. The quest's own terms until enough are picked. The baths have their say on every hurt. */
export function termsFor(questId: QuestId, seen: Outing | null, keep: Keep): { away: number; pays: readonly RewardItem[]; hurt: string } {
  const def = questDef(questId);
  return {
    away: seen?.weeksAway.length ?? def.weeks, pays: seen?.reward ?? rewardFor(questId),
    hurt: seen ? hurtWords(seen.hurts.map((h, i) => ({ name: seen.party[i]!.name, weeks: afterBaths(keep, h.weeks) }))) : `Hurt for ${weeks(afterBaths(keep, def.hurt))}`,
  };
}

/** Everything there is to look at, news first. */
export const questList = (game: Game): Pick[] => [
  ...homeThisWeek(game).map((news): Pick => ({ what: 'home', news })), ...game.quests.offers.map((offer): Pick => ({ what: 'offer', offer })), ...game.quests.out.map((trip): Pick => ({ what: 'out', trip })),
];

export function open(desk: Desk<Game>, about?: string): OpenScreen {
  if (!document.getElementById(STYLE_ID)) document.head.append(el('style', { text: QUESTS_CSS, attrs: { id: STYLE_ID } }));
  const node = el('div', { attrs: { style: 'display:contents' } });
  let picture: ReturnType<typeof showPostcard> | undefined, pictureKey = '';
  let sure = false, chosen = about ?? null, party: string[] = [], lastTapped: string | null = null, unhint: (() => void)[] = [];

  // Keep just the current card across redraws. A different party must get a fresh picture.
  function postcard(game: Game, id: QuestId, ending: Ending, who: readonly { id: string; name: string }[]): HTMLElement {
    const scene = sceneFor({ id, kind: questDef(id).kind });
    const there = who.map((k) => knightIn(game.house, k.id)).filter((k): k is HouseKnight => k !== undefined);
    const card = { scene, ending, house: game.house.colours, who: there.map((k) => asSeen(game, k)) };
    // Someone who has left is still named in the caption.
    const alt = postcardAlt(scene, ending, nameList(who.map((k) => k.name)));
    const key = JSON.stringify([card, alt]);
    if (!picture || pictureKey !== key) {
      picture?.stop();
      picture = showPostcard(card, alt);
      pictureKey = key;
    }
    return el('div', { class: 'qs-card' }, picture.canvas);
  }

  function choose(key: string): void { chosen = key; party = []; sure = false; lastTapped = null; draw();
    const one = node.querySelector<HTMLElement>('.qs-one')!, body = node.querySelector<HTMLElement>('.kn-body')!;
    one.scrollTo(0, 0);
    // One column: what you chose is under the list, so go down to it.
    if (one.offsetTop > node.querySelector<HTMLElement>('.qs-list')!.offsetTop) body.scrollTop += one.getBoundingClientRect().top - body.getBoundingClientRect().top - 8;
  }
  function tap(offer: Offer, id: string): void {
    const most = mostFor(desk.game(), offer);
    lastTapped = id;
    if (party.includes(id)) party = party.filter((p) => p !== id);
    else if (most === 1) party = [id];
    else if (party.length < most) party = [...party, id];
    else desk.say(`No more than ${most} can go. Tap somebody to leave them at home.`);
    draw(`[data-knight="${id}"]`);
  }
  function send(offer: Offer): void {
    const sent = sendParty(desk.game(), offer.id, party);
    if (!sent.ok) { desk.say(sent.message); return; }
    chosen = `out-${offer.id}`; party = []; lastTapped = null;
    // The picture of them setting out says the rest.
    desk.set(sent.game); draw();
  }

  function answer(m: Mail, how: RoadAnswer | 'home'): void {
    // Calling them off can't be undone, so it asks once.
    if (how === 'home' && !sure) { sure = true; draw(); return; }
    const told = reply(desk.game(), m.trip.offer.id, how);
    sure = false;
    if (told.ok) desk.set(told.game); else desk.say(told.message);
    draw();
  }

  // ── The list ─────────────────────────────────────────────────────────────
  function row(game: Game, p: Pick): HTMLElement {
    const { questId, title, kind } = { questId: questOf(p), ...questDef(questOf(p)) }, part = partNumber(questId), left = p.what === 'offer' ? p.offer.lastWeek - game.quests.week : 0;
    const line = p.what === 'home' ? toned(p.news.success ? 'good' : 'bad', p.news.success ? 'They did it' : 'It went badly')
      : el('span', { text: p.what === 'out' ? `${mail(game).some((m) => m.trip === p.trip) ? 'A letter! ' : ''}Back in ${weeks(p.trip.backWeek - game.quests.week)}` : `${KIND_NAMES[kind]}${part > 1 ? `, part ${part}` : ''} · ${left === 0 ? 'last week' : `${weeks(left + 1)} left`}` });
    return el('button', { class: 'kn-btn', onClick: () => choose(keyOf(p)), attrs: { type: 'button', 'data-kind': kind, 'data-key': keyOf(p), 'aria-pressed': String(keyOf(p) === chosen) } }, el('b', { text: title }), el('small', {}, line));
  }
  function list(game: Game, all: readonly Pick[]): HTMLElement {
    const group = (name: string, what: Pick['what'], none?: string): HTMLElement[] => {
      const some = all.filter((p) => p.what === what);
      return some.length || none ? [el('h2', { text: name }), ...some.map((p) => row(game, p)), ...(some.length ? [] : [el('small', { text: none! })])] : [];
    };
    return el('nav', { class: 'qs-list', attrs: { 'aria-label': 'Quests' } }, ...group('Home this week', 'home'), ...group('On the board', 'offer', 'Nobody needs anything. Suspicious.'), ...group('Still out there', 'out'));
  }

  // ── The one you chose ────────────────────────────────────────────────────
  const heading = (id: QuestId, ...more: (Node | string)[]): HTMLElement => { const { title, kind, source } = questDef(id), part = partNumber(id); return el('header', { class: 'qs-head' }, el('h2', { text: title }), el('small', { text: `${KIND_NAMES[kind]}${part > 1 ? `, part ${part}` : ''} · ${SOURCE_NAMES[source]}` }), ...more); };
  const facts = (...pairs: readonly (readonly [string, string])[]): HTMLElement => el('dl', { class: 'qs-facts' }, ...pairs.flatMap(([name, text]) => [el('dt', { text: name }), el('dd', { text })]));

  function offered(game: Game, offer: Offer): HTMLElement[] {
    const def = questDef(offer.questId), { pitch, recall } = questWords(game, offer), all = candidates(game, offer), terms = termsFor(offer.questId, outing(game, offer.id, party), game.keep);
    const tiles = all.map(({ knight: k, busy, fit }) => {
      const b = el('button', { class: 'kn-btn', attrs: { type: 'button', 'data-knight': k.id, 'aria-pressed': String(party.includes(k.id)), 'aria-label': `${k.name}. ${busy ?? `${FITS[fit]} for this quest`}`, ...(busy ? { 'aria-disabled': 'true' } : {}) }, onClick: () => { if (!busy) tap(offer, k.id); else desk.say(`${k.name}: ${busy.toLowerCase()} to go.`); } });
      b.append(face(k, game.house.colours, 40), el('b', { text: k.name }), el('small', {}, busy ?? toned(fit === 'poor' ? 'bad' : fit === 'fair' ? 'mixed' : 'good', FITS[fit])));
      return b;
    });
    return [
      heading(offer.questId), el('p', { text: pitch }),
      ...(recall ? [el('p', { class: 'qs-recall' }, el('b', { text: 'Last time: ' }), recall)] : []),
      facts(['Takes', `${partyWords(def.party)}, away for ${weeks(terms.away)}`], ['Pays', paysWords(game, terms.pays)], ['Or else', `${terms.hurt}. Nothing to show for it`]),
      el('div', { class: 'qs-party', attrs: { role: 'group', 'aria-label': 'Who goes' } }, ...tiles),
    ];
  }

  /** The friends, rivals and quarrels in the party, and what each does here. With none, whom the last knight tapped has strong feelings about. */
  function company(game: Game, offer: Offer, last?: HouseKnight): HTMLElement[] {
    const { knights } = game.house, pairs = bondReasons(questDef(offer.questId).kind, knights.filter((k) => party.includes(k.id)));
    if (pairs.length) return pairs.map((r) => toned(r.helps ? 'good' : 'bad', r.text));
    const text = last && bondText(last, knights);
    return text ? [el('small', { text })] : [];
  }

  /** Whoever in the party is Spent, who will hold it against you. Tiredness does nothing to a quest's chances, so nothing else here would say. */
  function weary(game: Game): HTMLElement[] {
    const who = party.filter((id) => legsIn(game, id) === 'spent').map((id) => knightIn(game.house, id)!.name);
    return who.length ? [toned('bad', `${nameList(who)} ${who.length === 1 ? 'is' : 'are'} spent. Being sent out like this costs loyalty.`)] : [];
  }

  /** Beside Send, where it is always in sight: the chance, and why the last knight you tapped suits it or doesn't. */
  function odds(game: Game, offer: Offer): HTMLElement {
    const seen = outing(game, offer.id, party), about = candidates(game, offer).find((c) => c.knight.id === lastTapped);
    return el('div', { class: 'qs-odds', attrs: { 'aria-live': 'polite' } }, el('span', { class: 'kn-big', text: seen ? percent(seen.chance) : '–' }),
      el('div', {}, el('span', { text: about ? `${about.knight.name}: ${about.reason}` : 'Pick who goes to see their chances.' }),
        ...weary(game),
        ...company(game, offer, about?.knight),
        ...party.flatMap((id) => { const rule = wouldBreak(game, id, { quest: offer.questId, weeks: seen?.weeksAway.length ?? questDef(offer.questId).weeks }); return rule ? [toned('bad', `Breaks your word to ${knightIn(game.house, id)!.name}: ${rule}`)] : []; }),
        ...(seen?.missesGrand ? [toned('bad', 'They would miss the Grand Tourney.')] : about ? [] : [el('small', { text: `No more than ${QUESTING.mostAway} can be away on quests at once.` })])));
  }

  /** What the pay comes to in crowns and renown, short enough for a button. */
  const inShort = (pays: readonly RewardItem[]): string => pays.filter((r) => r.kind === 'coins' || r.kind === 'renown').map((r) => rewardWords(r)).join(', ');

  function away(game: Game, trip: Expedition): HTMLElement[] {
    const m = mail(game).find((o) => o.trip === trip), how = trip.called ? 'Called home' : trip.answer ? (trip.answer === 'push' ? 'Told to push on' : 'Told to play it safe') : null;
    if (m) {
      return [heading(trip.offer.questId), el('div', { class: 'qs-tale' }, postcard(game, trip.offer.questId, 'away', trip.party),
        el('div', { class: 'kn-card kn-paper qs-letter' }, el('p', { text: m.letter.text }), el('p', { text: `Yours, ${nameList(trip.party.map((k) => k.name))}` }),
          el('small', { text: `Say nothing and they carry on: ${percent(trip.chance)} for ${inShort(payFor(trip.offer.questId, undefined, trip.extraCoins))}. Called home, they are back next week, unhurt, with nothing.` })))];
    }
    const { questId } = trip.offer, gone = game.quests.week - trip.leftWeek, all = trip.backWeek - trip.leftWeek;
    return [heading(questId), el('div', { class: 'qs-tale' }, postcard(game, questId, 'away', trip.party), el('div', {},
      facts(['Gone', nameList(trip.party.map((k) => k.name))], ['Back', `In ${weeks(trip.backWeek - game.quests.week)}${gone ? `, after ${gone} of ${all}` : ''}`], ...(trip.called ? [] : [['Chance', percent(trip.chance)] as const]), ...(how ? [['You said', how] as const] : []), ['Pays', trip.called ? 'Nothing' : paysWords(game, payFor(questId, trip.answer, trip.extraCoins))])))];
  }

  /** What they brought home for the armoury this time, if it is still there. */
  const foundOn = (game: Game, n: Homecoming): Thing | undefined => (n.success ? n.reward.flatMap((r) => (r.kind === 'gear' ? theFind(game.armoury, r.gear.find) ?? [] : [])).find((t) => t.found?.by === n.party[0]?.id && turnOf(game.house) - t.found!.turn <= 1) : undefined);
  function returned(game: Game, n: Homecoming): HTMLElement[] {
    const names = nameList(n.party.map((k) => k.name)), still = n.party.filter((k) => whereabouts(game.house, k.id).at === 'hurt');
    return [heading(n.questId), el('div', { class: 'qs-tale' }, postcard(game, n.questId, n.success ? 'won' : 'lost', n.party), el('div', {},
      el('h2', { text: n.success ? `${names} did it` : `${names} came home hurt` }), el('p', { text: n.story }),
      el('ul', { class: 'qs-spoils' }, ...(n.success ? n.reward.map((r) => el('li', {}, toned('good', rewardWords(r, r.kind === 'gear' && !foundOn(game, n) ? alreadyHas(game, r.gear) : null)))) : [el('li', {}, toned('bad', still.length ? hurtWords(still.map((k) => ({ name: k.name, weeks: afterBaths(game.keep, k.hurtWeeks ?? n.hurtWeeks) }))) : 'Hurt, and mended since')), el('li', { text: 'Nothing to show for it' })])),
      ...(n.more ? [el('p', { class: 'qs-more', text: 'You haven\'t heard the last of this.' })] : [])))];
  }

  function draw(focus?: string): void {
    const game = desk.game(), all = questList(game), scroll = SCROLLERS.map((s) => node.querySelector(s)?.scrollTop ?? 0);
    const back = { name: 'Back to the village', go: () => desk.home() };
    const now = all.find((p) => keyOf(p) === chosen) ?? all[0];
    if (now && keyOf(now) !== chosen) { chosen = keyOf(now); party = []; }
    if (!now || now.what === 'offer') { picture?.stop(); picture = undefined; }
    const one = el('article', { class: 'qs-one' }, ...(!now ? [el('p', { text: 'The board is bare. Turn the week and see who needs something.' })] : now.what === 'offer' ? offered(game, now.offer) : now.what === 'out' ? away(game, now.trip) : returned(game, now.news)));
    const left: Node[] = [], right: Node[] = [];
    if (now?.what === 'offer' && questOffer(game, now.offer.id)) {
      const go = button(party.length > 1 ? `Send ${party.length}` : 'Send', () => send(now.offer), { kind: 'main' });
      go.block(whyNotSend(game, now.offer.id, party)); right.push(go.node); left.push(odds(game, now.offer));
    }
    if (now?.what === 'home') {
      const find = foundOn(game, now.news);
      if (find) left.push(button('Look at it in the armoury', () => desk.go('armoury', find.id)).node);
      right.push(questPostcard(game, now.news));
    }
    const m = now?.what === 'out' ? mail(game).find((o) => o.trip === now.trip) : undefined;
    if (m) {
      left.push(button(sure ? 'Sure? No prize' : 'Call them home', () => answer(m, 'home'), { kind: 'careful' }).node);
      for (const how of ['safe', 'push'] as const) right.push(button(m.letter[how], () => answer(m, how), { note: `${percent(m.after[how].chance)} for ${inShort(m.after[how].pays)}` }).node);
    }
    node.replaceChildren(screen({ title: 'Quests', back, status: [crowns(game.house.crowns)], body: [el('div', { class: 'qs' }, list(game, all), one)], left, right }));
    unhint.forEach((off) => off());
    unhint = SCROLLERS.map((s, i) => { const box = node.querySelector<HTMLElement>(s)!; box.scrollTop = scroll[i]!; return hintScroll(box); });
    if (focus) node.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  }
  draw();
  return { node, changed: () => draw(), close: () => { picture?.stop(); unhint.forEach((off) => off()); } };
}
