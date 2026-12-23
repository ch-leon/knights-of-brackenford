// src/labs/knights/quests/boot.ts — `/#questlab`: a quest board, a house of eight, and a Next week button.
//
// Saves nothing. The address carries the seed, so a good run can be sent to someone: #questlab?seed=12
// To see how a story goes on, name a quest and its ending: #questlab?seed=12&after=siege-failure
import { GEAR_ICONS, KNIGHTS, PORTRAITS, type KnightId } from '../../../art/knights';
import {
  atHome, costOfAbsence, endWeek, fitOf, isTourneyWeek, KIND_NAMES, nameList, nextTourney, partNumber, pitchFor, previewQuest, questDef, reasonFor, recallFor, rewardFor, sendQuest, SOURCE_NAMES, whereabouts,
  type Expedition, type News, type Offer, type QuestState,
} from '../../../knights/quests';
import { bondText } from '../../../knights/bonds';
import { button, h, labLink, picture, reloadOnHop } from '../controls';
import { KNIGHTS_LAB_HASH, QUEST_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { bootPostcards, postcardPicture, postcardsRequested, POSTCARDS_HASH } from './postcards';
import { hashFor, HOUSE, nextSeed, openingFrom, seedFromHash, togglePick, turnBonds } from './state';
import { QUEST_LAB_CSS } from './style';
import { boardNews, FIT_NAMES, hurtLines, partyText, rewardText, weeks, whereText } from './words';

type Tab = 'board' | 'away';
/** News big enough to stop for. */
type Tale = Extract<News, { kind: 'returned' | 'tourney' }> | { kind: 'bonds'; lines: readonly string[] };
export interface QuestLab { root: HTMLElement; state?(): QuestState; stop(): void }

const FIRST = 'Pick a quest, then pick who goes.';
const portrait = (id: string, alt = ''): HTMLImageElement => picture(PORTRAITS[id as KnightId], alt);

export function bootQuestLab(): QuestLab {
  if (postcardsRequested(location.hash)) return bootPostcards();
  document.title = 'Quest lab · Knights of Brackenford';
  let state = openingFrom(location.hash, seedFromHash(location.hash, nextSeed(Date.now() % 99_991)));
  /** The eight of them, and who is speaking to whom. */
  let house = HOUSE;
  let tab: Tab = 'board', chosen: string | null = null, picked: string[] = [], lastTapped: string | null = null, tales: Tale[] = [], told = 0;
  /** The last thing that happened, said under the knights until one of them is tapped. */
  let note = '';
  /** Why the last tap did nothing. */
  let nudge = '';

  // ── Top: the week, the takings, Next week ────────────────────────────────
  const week = h('h1'), tourney = h('span');
  const purse = h('ul', { class: 'ql-purse', attrs: { 'aria-label': 'What the house has earned' } });
  const next = button('Next week', () => turn(), { class: 'ql-go' });
  const top = h('header', { class: 'ql-top' }, labLink('Art lab', KNIGHTS_LAB_HASH, 'Go to the art lab'), h('div', { class: 'ql-when' }, week, tourney), purse,
    button('Postcards', () => { location.hash = POSTCARDS_HASH; location.reload(); }), button('New game', () => begin(nextSeed(state.seed))), next);

  // ── Left: the board, or who is away ──────────────────────────────────────
  const tabs = (['board', 'away'] as const).map((t) => button('', () => { tab = t; chosen = null; settle(); }, { attrs: { 'data-key': `tab-${t}` } }));
  const list = h('div', { class: 'ql-list', attrs: { role: 'group' } });
  const left = h('section', { class: 'ql-left' }, h('div', { class: 'ql-tabs', attrs: { role: 'group', 'aria-label': 'Board or away' } }, ...tabs), list);

  // ── Right: the quest, the house, and Send ────────────────────────────────
  const quest = h('div', { class: 'ql-quest', attrs: { tabindex: '-1' } });
  const tiles = HOUSE.map((k) => {
    const small = h('small'), b = button(h('span', { attrs: { style: 'display:contents' } }, portrait(k.id), h('b', { text: k.name }), small), () => tap(k.id), { class: 'ql-knight', attrs: { 'data-knight': k.id } });
    return { k, b, small };
  });
  const chance = h('div', { class: 'ql-chance' }), why = h('div', { class: 'ql-why', attrs: { 'aria-live': 'polite' } }), go = button('Send', () => depart(), { class: 'ql-go' });
  const main = h('section', { class: 'ql-main' }, quest, h('div', { class: 'ql-house', attrs: { role: 'group', 'aria-label': 'Your knights' } }, ...tiles.map((t) => t.b)), h('div', { class: 'ql-foot' }, chance, why, go));

  const veil = h('div', { class: 'ql-veil' });
  const root = h('main', { class: 'kl ql' }, top, left, main, veil), style = h('style', { text: KNIGHTS_LAB_CSS + QUEST_LAB_CSS });
  document.head.append(style); document.body.append(root);

  // ── What the buttons do ──────────────────────────────────────────────────
  const offerNow = (): Offer | undefined => (tab === 'board' ? state.offers.find((o) => o.id === chosen) : undefined);
  const tripNow = (): Expedition | undefined => (tab === 'away' ? state.out.find((e) => e.offer.id === chosen) : undefined);
  function begin(seed: number, hash = hashFor(seed)): void {
    state = openingFrom(hash, seed); house = HOUSE; tab = 'board'; chosen = null; tales = []; told = 0;
    note = FIRST;
    history.replaceState(null, '', location.pathname + location.search + hash);
    settle();
  }
  /** Land on something worth reading whenever the choice has gone. */
  function settle(): void {
    const ids = tab === 'board' ? state.offers.map((o) => o.id) : state.out.map((e) => e.offer.id);
    if (!chosen || !ids.includes(chosen)) choose(ids[0] ?? null); else sync();
  }
  function choose(id: string | null): void { chosen = id; picked = []; lastTapped = null; nudge = ''; quest.scrollTop = 0; sync(); }
  function tap(id: string): void {
    const offer = offerNow();
    if (!offer) return;
    const most = questDef(offer.questId).party[1], had = picked.includes(id);
    picked = togglePick(picked, id, most); lastTapped = id;
    nudge = had || picked.includes(id) ? '' : `No more than ${most} on this one. Tap somebody to leave them behind.`;
    sync();
  }
  function depart(): void {
    const offer = offerNow(), sent = offer && sendQuest(state, house, offer.id, picked);
    if (!sent?.ok) return;
    const trip = sent.state.out[sent.state.out.length - 1]!, names = nameList(trip.party.map((k) => k.name));
    state = sent.state; note = `${names} ${trip.party.length > 1 ? 'are' : 'is'} off. Back in week ${trip.backWeek}.`;
    chosen = null; settle();
  }
  function turn(): void {
    if (tales.length) return;
    state = endWeek(state, house);
    const bonds = turnBonds(house, state); house = bonds.house;
    tales = [...state.news.filter((n) => n.kind === 'returned' || n.kind === 'tourney'), ...(bonds.lines.length ? [{ kind: 'bonds' as const, lines: bonds.lines }] : [])]; told = 0; note = boardNews(state.news); lastTapped = null; nudge = '';
    settle();
    if (tales.length) veil.querySelector<HTMLElement>('.ql-tale')?.focus({ preventScroll: true });
  }
  function onward(): void {
    if (++told >= tales.length) { tales = []; told = 0; }
    sync();
    (veil.querySelector<HTMLElement>('.ql-tale') ?? next).focus({ preventScroll: true });
  }

  // ── What the screen says ─────────────────────────────────────────────────
  function card(id: string, questId: Offer['questId'], line: string, last: boolean): HTMLButtonElement {
    const def = questDef(questId);
    return button(h('span', { attrs: { style: 'display:contents' } }, h('b', { text: def.title }), h('small', { ...(last ? { class: 'is-last' } : {}), text: line })), () => choose(id),
      { class: 'ql-card', attrs: { 'data-kind': def.kind, 'data-key': id, 'aria-pressed': String(id === chosen) } });
  }
  function showList(): void {
    const key = list.contains(document.activeElement) ? document.activeElement!.getAttribute('data-key') : null;
    tabs[0]!.textContent = `Board (${state.offers.length})`; tabs[1]!.textContent = `Away (${state.out.length})`;
    tabs.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 0) === (tab === 'board'))));
    list.setAttribute('aria-label', tab === 'board' ? 'Quests on the board' : 'Quests under way');
    const cards = tab === 'board'
      ? state.offers.map((o) => { const left = o.lastWeek - state.week; return card(o.id, o.questId, `${KIND_NAMES[questDef(o.questId).kind]}${partNumber(o.questId) > 1 ? ` · Part ${partNumber(o.questId)}` : ''} · ${left === 0 ? 'last week to answer' : `${weeks(left + 1)} to answer`}`, left === 0); })
      : state.out.map((e) => card(e.offer.id, e.offer.questId, `Back in ${weeks(e.backWeek - state.week)} · ${nameList(e.party.map((k) => k.name))}`, false));
    list.replaceChildren(...(cards.length ? cards : [h('p', { class: 'ql-empty', text: tab === 'board' ? 'The board is bare. Turn the week and see who needs something.' : 'Everybody\'s home. Enjoy the quiet, or pick a quest.' })]));
    if (key) (cards.find((c) => c.getAttribute('data-key') === key) ?? tabs[tab === 'board' ? 0 : 1]!).focus({ preventScroll: true });
  }
  function showQuest(): void {
    const offer = offerNow(), trip = tripNow(), questId = offer?.questId ?? trip?.offer.questId;
    if (!questId) { quest.replaceChildren(h('p', { class: 'ql-pitch', text: tab === 'board' ? 'Nothing waiting for an answer.' : 'Nobody is out on a quest.' })); return; }
    const picks = offer && previewQuest(state, house, offer.id, picked);
    // Whoever is picked: what their ties do to this quest or, if the other one isn't going, only that they have one.
    const ties = picks?.ok ? picks.preview.bonds : [], alone = house.filter((k) => picked.includes(k.id) && !ties.some((t) => t.between.includes(k.id)));
    const company = [...ties.map((t) => t.text), ...alone.flatMap((k) => { const tie = bondText(k, house); return tie ? [`${k.name}: ${tie}`] : []; })];
    const def = questDef(questId), part = partNumber(questId), recall = recallFor(state, questId), fact = (name: string, text: string): HTMLElement[] => [h('dt', { text: name }), h('dd', { text })];
    quest.replaceChildren(
      ...(trip ? [h('div', { class: 'ql-card-away' }, postcardPicture(questId, 'away', trip.party.map((k) => k.id)))] : []),
      h('div', { class: 'ql-head', attrs: { 'data-kind': def.kind } }, h('span', { class: 'ql-tag', text: KIND_NAMES[def.kind] }), ...(part > 1 ? [h('span', { class: 'ql-tag is-part', text: `Part ${part}` })] : []), h('h2', { text: def.title }), h('span', { class: 'ql-from', text: SOURCE_NAMES[def.source] })),
      // The picture says the rest once they have gone.
      ...(trip ? [] : [h('p', { class: 'ql-pitch', text: pitchFor(state, questId) })]),
      ...(recall ? [h('p', { class: 'ql-recall' }, h('b', { text: 'Last time: ' }), h('span', { text: recall }))] : []),
      h('dl', { class: 'ql-facts' },
        ...(trip ? fact('Gone', `${nameList(trip.party.map((k) => k.name))}. Back in week ${trip.backWeek}.`) : fact('Takes', `${partyText(def.party)}, away for ${weeks(picks?.ok ? picks.preview.weeksAway.length : def.weeks)}`)),
        ...fact('Pays', (picks?.ok ? picks.preview.reward : rewardFor(questId, trip?.extraCoins)).map(rewardText).join(', ')), ...fact('Or else', `Home hurt for ${weeks(picks?.ok ? picks.preview.hurtWeeks : trip ? Math.max(...trip.party.map((k) => k.hurtWeeks ?? def.hurt)) : def.hurt)}, with nothing`), ...(company.length ? fact('Company', company.join(' ')) : [])));
  }
  function showHouse(): void {
    const offer = offerNow();
    for (const { k, b, small } of tiles) {
      const where = whereabouts(state, k.id), fit = offer && where.at === 'home' ? fitOf(offer.questId, k) : null;
      small.textContent = fit ? FIT_NAMES[fit] : whereText(where);
      b.setAttribute('aria-pressed', String(picked.includes(k.id))); b.setAttribute('data-at', where.at); b.setAttribute('data-fit', fit ?? 'none');
      b.setAttribute('aria-label', `${KNIGHTS[k.id as KnightId].title}. ${fit ? `${FIT_NAMES[fit]} for this quest` : whereText(where, true)}.`);
      b.disabled = !offer || where.at !== 'home';
    }
  }
  function showFoot(): void {
    const offer = offerNow(), trip = tripNow(), seen = offer && previewQuest(state, house, offer.id, picked);
    const odds = seen?.ok ? seen.preview.chance : trip?.chance;
    chance.replaceChildren(odds === undefined ? '–' : `${Math.round(odds * 100)}%`, h('small', { text: 'chance' }));
    const lines: HTMLElement[] = [];
    const say = (text: string, cls?: string): void => { lines.push(h('span', { text, ...(cls ? { class: cls } : {}) })); };
    if (offer) {
      const about = house.find((k) => k.id === lastTapped);
      if (nudge) say(nudge); else if (about) say(`${about.name}: ${reasonFor(offer.questId, about).text}`); else say(note);
      if (seen?.ok) {
        const { party, weeksAway } = seen.preview, cost = costOfAbsence(party, weeksAway);
        if (cost.tourneys.length) say(`Misses ${cost.tourneys.length === 1 ? 'a tourney' : `${cost.tourneys.length} tourneys`} worth ${cost.coins} coins, ${cost.renown} renown.`, 'is-cost'); else say('Back before the next tourney.');
      } else if (seen && (about || note !== FIRST)) say(seen.message);
    } else if (trip) say('They left with these odds. Nothing to do now but wait.');
    else { if (note) say(note); say(`${atHome(state, house).length} of ${house.length} knights are home.`); }
    why.replaceChildren(...lines);
    go.disabled = !seen?.ok; go.hidden = tab === 'away';
    go.textContent = picked.length > 1 ? `Send ${picked.length}` : 'Send';
  }
  function showTale(): void {
    const tale = tales[told];
    veil.hidden = !tale;
    for (const part of [top, left, main]) part.inert = !!tale;
    if (!tale) { veil.replaceChildren(); return; }
    const foot = h('footer', {}, h('span', { text: tales.length > 1 ? `${told + 1} of ${tales.length}` : '' }), button(told + 1 < tales.length ? 'Next' : 'Right then', onward, { class: 'ql-go' }));
    const box = (attrs: Record<string, string>, label: string, ...inside: HTMLElement[]): HTMLElement => h('article', { class: 'ql-tale', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-label': label, tabindex: '-1', ...attrs } }, ...inside, foot);
    if (tale.kind === 'bonds') {
      veil.replaceChildren(box({}, 'Among the knights', h('header', {}, h('div', {}, h('h2', { text: 'Among the knights' }))), ...tale.lines.map((text) => h('p', { text }))));
      return;
    }
    if (tale.kind === 'tourney') {
      const text = tale.rode.length ? `${nameList(tale.rode)} rode for the house.` : 'Nobody rode for the house. The herald read out an empty list, slowly.';
      veil.replaceChildren(box({}, 'The tourney', h('header', {}, h('div', {}, h('h2', { text: `The week ${tale.week} tourney` }), h('p', { text: 'A stand-in until the real one is plugged in' }))),
        h('p', { text: tale.missed.length ? `${text} ${nameList(tale.missed)} missed it.` : text }), h('ul', { class: 'ql-spoils' }, h('li', { text: `${tale.coins} coins` }), h('li', { text: `${tale.renown} renown` }))));
      return;
    }
    const def = questDef(tale.questId), names = nameList(tale.party.map((k) => k.name)), title = tale.success ? `${names} did it` : `${names} came home hurt`;
    const spoils = tale.success ? tale.reward.map((r) => h('li', {}, ...(r.kind === 'gear' ? [picture(GEAR_ICONS[r.gear.like])] : []), h('span', { text: rewardText(r) }))) : [...hurtLines(tale.party, tale.hurtWeeks).map((text) => h('li', { class: 'is-hurt', text })), h('li', { text: 'Nothing to show for it' })];
    veil.replaceChildren(box({ 'data-won': String(tale.success), 'data-kind': def.kind }, title, h('div', { class: 'ql-postcard' }, postcardPicture(tale.questId, tale.success ? 'won' : 'lost', tale.party.map((k) => k.id))), h('header', {}, h('div', { class: 'ql-faces' }, ...tale.party.map((k) => portrait(k.id, k.name))), h('div', {}, h('h2', { text: title }), h('p', { text: `${def.title} · ${Math.round(tale.chance * 100)}% chance` }))),
      h('p', { text: tale.story }), h('ul', { class: 'ql-spoils', attrs: { 'aria-label': tale.success ? 'Rewards' : 'The damage' } }, ...spoils),
      ...(tale.more ? [h('p', { class: 'ql-more', text: 'You haven\'t heard the last of this.' })] : [])));
  }
  function sync(): void {
    const { coins, renown, land, gear, patrons, knights } = state.purse, due = nextTourney(state.week) - state.week;
    week.textContent = `Week ${state.week}`;
    tourney.textContent = isTourneyWeek(state.week) ? 'Tourney this week' : `Tourney in ${weeks(due)}`; tourney.classList.toggle('is-on', due === 0);
    purse.replaceChildren(...([['Coins', coins], ['Renown', renown], ['Land', land], ['Gear', gear.length], ['Patrons', patrons.length], ['Recruits', knights]] as const).map(([name, n]) => h('li', {}, h('b', { text: String(n) }), name)));
    showList(); showQuest(); showHouse(); showFoot(); showTale();
  }

  const unhop = reloadOnHop(QUEST_LAB_HASH);
  // Keep an `after` in the address, so a reload opens the same story.
  begin(state.seed, /[?&]after=/.test(location.hash) && seedFromHash(location.hash, -1) === state.seed ? location.hash : undefined);
  return { root, state: () => state, stop: () => { unhop(); root.remove(); style.remove(); } };
}
