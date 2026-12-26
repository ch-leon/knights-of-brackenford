// src/knights/ui/screens/hiring.ts — knights for hire: who is at the gate down the left, one in full on the right.
import { STAT_NAMES } from '../../../art/knights';
import { el, hintScroll } from '../../../ui/dom';
import { afterHiring, asksFor, givePromise, hasSaid, hireSworn, isOpen, promisesFor, promiseTerms, refusesOath, takeOn, takesPlaceOf, wearing, type Desk, type Game, type OpenScreen } from '../../game';
import { CONTRACT_WORDS, CONTRACTS, feeFor, LENGTHS, type Length } from '../../contracts';
import { hire, HOUSE, knightIn, overallOf, type HouseState } from '../../house';
import { keyStats, learns, OATHS, type Candidate, type Recruit } from '../../people';
import { crowns, face } from '../faces';
import { hiringPreview } from '../hiringPreview';
import { CALM_QUERY } from '../motion';
import { button, picker, screen, toned } from '../parts';
import { oathWords, promiseWords, statList, traitList, yearsText } from '../people';
import { list, plural } from '../words';

/** Where they would come among your own. */
export function standing(h: HouseState, r: Pick<Recruit, 'overall'>): string {
  const better = h.knights.filter((k) => overallOf(k) >= r.overall).length, all = h.knights.length;
  return better === 0 ? 'Would be the best knight you have.' : better === all ? 'Nobody here is worse, yet.' : `Better than ${all - better} of your ${plural(all, 'knight')}.`;
}
export const staying = (c: Pick<Candidate, 'weeksLeft'>): string => (c.weeksLeft <= 1 ? 'Leaves at the end of this week' : `Here for ${plural(c.weeksLeft - 1, 'more week')} after this one`);

export function open(desk: Desk<Game>): OpenScreen {
  let shown: string | null = desk.game().hiring.candidates[0]?.recruit.id ?? null, joined: Recruit | null = null, seasons: Length = CONTRACTS.usual;
  const rows = el('div', { class: 'kh-roster', attrs: { tabindex: '0', role: 'region', 'aria-label': 'At the gate' } }), card = el('section', { class: 'kn-card kh-knight', attrs: { tabindex: '0', 'aria-label': 'Recruit and terms', 'aria-live': 'polite' } }), purse = el('span'), beds = el('span'), right = el('div', { class: 'kh-row' });

  const preview = hiringPreview();
  const show = (r: Recruit) => preview.show(wearing(r, desk.game().banner.raised), desk.game().house.colours);

  function take(r: Recruit, sworn = false): void {
    const before = desk.game(), done = (sworn ? hireSworn : takeOn)(before, r.id, seasons);
    if (!done.ok) { desk.say(done.message); return; }
    joined = r; desk.set(done.game);
    // No fee is taken for somebody the save has never heard of.
    if (!desk.saveNow()) { joined = null; desk.set(before); }
    draw();
    // The news is at the top.
    card.scrollTop = 0;
  }

  /** Something to make them feel at home, on the day they join: one promise, or what you have just promised. */
  function welcomeWord(id: string): HTMLElement[] {
    const game = desk.game(), k = knightIn(game.house, id);
    if (!k || !isOpen(game, 'court')) return [];
    if (k.promise) return [el('h3', { text: 'You gave your word' }), promiseWords(promiseTerms(game, k, k.promise.id, k.promise.until))];
    const can = promisesFor(game, id);
    return can.length ? [el('h3', { text: 'Promise them something?' }), el('p', { class: 'kn-soft', text: `${k.name} will think more of you today. Break it, and everybody at home sees.` }), el('div', { class: 'kh-promises' }, ...can.map((p) => {
      const { says, rule } = promiseTerms(game, k, p);
      return button(says, () => { const done = givePromise(desk.game(), id, p); if (done.ok) desk.set(done.game); else desk.say(done.message); draw(); }, { note: rule }).node;
    }))] : [];
  }

  function draw(): void {
    const { house, hiring: { candidates } } = desk.game(), c = joined ? undefined : candidates.find((o) => o.recruit.id === shown) ?? candidates[0], free = HOUSE.most - house.knights.length;
    purse.replaceChildren(crowns(house.crowns)); beds.textContent = `${house.knights.length} of ${HOUSE.most} beds taken`;
    rows.replaceChildren(
      el('div', { class: 'kh-roster', attrs: { role: 'group', 'aria-label': 'Knights for hire' } }, ...candidates.map((o) => el('button', { class: 'kn-btn kn-plain kh-pick', attrs: { type: 'button', 'aria-pressed': String(o === c) }, onClick: () => { shown = o.recruit.id; joined = null; draw(); card.scrollTop = 0; } },
        face(o.recruit, o.recruit.house, 44), el('span', { class: 'kh-pick-words' }, el('span', { class: 'kn-label', text: o.recruit.name }), el('small', { text: `${o.recruit.order}, ${o.recruit.overall}` }), el('small', {}, crowns(o.recruit.fee)))))),
      ...(candidates.length ? [] : [el('p', { class: 'kn-soft', text: 'You have hired the lot. More will turn up next week.' })]),
      ...(house.waiting.length ? [el('h3', { text: 'Promised to you' }), ...house.waiting.map((w) => el('div', { class: 'kh-who' }, face(w, w.house, 44), el('div', {}, el('b', { text: w.name }), el('small', { text: `${w.order}, ${w.overall}. No fee` })))),
        el('p', { class: 'kn-soft', text: free > 0 ? 'Moving in at the end of the week.' : 'Waiting for a bed. Send somebody away and it’s theirs at the end of the week.' })] : []),
    );
    right.replaceChildren();
    if (joined) {
      const { id, title, name } = joined, oath = house.knights.find((k) => k.id === id)?.oath;
      card.replaceChildren(el('div', { class: 'kh-intro' }, show(joined), el('div', {}, el('h2', { text: `${title} has joined` }), el('p', { text: `${name} has picked a bed. The village lends a horse until you assign one.` }))), ...(oath ? [el('h3', { text: 'You gave your word' }), oathWords(oath.id)] : []), ...welcomeWord(id));
      right.append(button(`See ${name}`, () => desk.go('knights', id)).node);
      return;
    }
    if (!c) { preview.clear(); card.replaceChildren(el('p', { text: 'The gate is quiet. Somebody new turns up every week.' })); return; }
    const r: Recruit = { ...c.recruit, fee: feeFor(c.recruit.fee, seasons) }, asked = asksFor(desk.game(), c.recruit), oath = asked && { ...asked, fee: feeFor(asked.fee, seasons) }, may = hire(house, r), mayOath = oath && hire(house, { ...r, fee: oath.fee }), can = may.ok || mayOath?.ok, { bill, weeks } = afterHiring(house, may.ok || !oath ? r : { ...r, fee: oath.fee }), squeezed = house.waiting[0];
    const long = picker('How long', LENGTHS.map((n) => ({ id: String(n) as '1' | '2' | '3', label: CONTRACT_WORDS.seasons(n) })), (id) => { seasons = Number(id) as Length; draw(); });
    long.show(String(seasons) as '1' | '2' | '3');
    card.replaceChildren(
      el('div', { class: 'kh-intro' }, show(r), el('div', {}, el('h2', { text: r.title }), el('p', { text: `Known as ${r.name} ${r.byname}. ${r.order}` }), el('p', { text: yearsText(r.age) }), el('p', { text: `Rated ${r.overall}${learns(r.age) ? `, could reach ${r.potential}` : ''}. ${standing(house, r)}` }), el('p', { class: 'kn-soft', text: `${r.background} Pictured on ${r.mount.name ? `${r.mount.name}, a ${r.mount.coat}` : `a ${r.mount.coat}`} horse. The house supplies the horse and kit.` }))),
      ...(!may.ok ? [el('p', { text: `${r.fee} crowns now, ${r.wage} a week.` })] : []),
      el('div', { class: 'kh-row' }, el('span', {}, 'Wages go from ', crowns(bill.from), ' to ', crowns(bill.to), ' a week'),
        ...(can ? [weeks < 2 ? toned('bad', weeks ? 'That leaves only 1 week of wages in the purse' : 'That leaves less than a week of wages in the purse') : el('span', { text: `That leaves ${weeks} weeks of wages in the purse` })] : []), el('span', { class: 'kn-soft', text: `${staying(c)}.` })),
      el('div', { class: 'kh-row' }, long.node, el('span', { class: 'kn-soft', text: 'This season counts as one, unless it is nearly over. Longer costs more now, and keeps the wage where it is.' })),
      ...(can && squeezed && free <= house.waiting.length ? [toned('bad', `${squeezed.name} was promised a bed, and this could be it.`)] : []),
      ...takesPlaceOf(desk.game(), r).map((k) => toned('bad', `Breaks your word to ${k.name}: you said nobody would take their place.`)),
      ...(oath ? [el('h3', { text: `Will come for ${r.fee - oath.fee} crowns less, if you swear to this` }), oathWords(oath.id), el('p', { class: 'kn-soft', text: `Break it and they won’t train for ${OATHS.sulk} weeks, and the house loses ${OATHS.shame} renown.` })] : []),
      ...traitList(r.traits),
      statList(r),
      el('p', { class: 'kn-soft', text: `${r.order}s need these most: ${list(keyStats(r.order).slice(0, 3).map((s) => STAT_NAMES[s]))}. Archery makes no difference in a joust.` }),
    );
    const go = button(`Take on ${r.name}`, () => take(r), { kind: 'main', note: `${r.fee} crowns now, ${r.wage} a week` });
    go.block(may.ok ? null : may.message);
    if (oath) {
      const swear = button('Swear the oath', () => take(r, true), { note: `${oath.fee} crowns now, ${r.wage} a week` });
      swear.block(mayOath?.ok ? refusesOath(desk.game(), oath, r) : mayOath?.message ?? null);
      right.append(swear.node);
    }
    right.append(go.node);
  }
  draw();
  // On the very first visit he has something else to say.
  if (isOpen(desk.game(), 'oaths') && hasSaid(desk.game(), 'hiring')) desk.tell('oaths');
  const node = screen({ title: 'Knights for hire', back: { name: 'Back to the village', go: () => desk.home() }, status: [purse, beds], body: [el('div', { class: 'kh-split is-list kh-hiring' }, rows, card)], left: [button('Your knights', () => desk.go('knights')).node], right: [right] });
  const motion = typeof matchMedia === 'function' ? matchMedia(CALM_QUERY) : null;
  motion?.addEventListener?.('change', draw);
  const unwatchRows = hintScroll(rows), unwatchCard = hintScroll(card);
  return { node, changed: draw, close() { motion?.removeEventListener?.('change', draw); preview.clear(); unwatchRows(); unwatchCard(); } };
}
