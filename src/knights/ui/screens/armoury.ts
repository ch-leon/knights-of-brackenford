// src/knights/ui/screens/armoury.ts — the armoury: the stalls, the racks and the smith's bench, the shop, and the horse dealer when he's about.
// Pictures on the left, whatever you tapped in full on the right. `about` is a thing's id, `lances`, `shop` or `dealer`.
import { gearArt, stallArt, type Badge } from '../../../art/knights';
import { dressed as patterned } from '../../../art/knights/arms';
import { el, hintScroll } from '../../../ui/dom';
import { ARMOURY_TUNING as T, dealerBack, FOR_SALE, horseLegs, horseWords, KIND_TEXT, knowsRider, mendQueue, mendTakes, nameOf, OLD_SET, priceOf, roomFor, STEP_NAMES, textOf, thingIn, upgradeOf, whyNotUse, worth, type ForSale, type Outing, type Step, type Thing, type ThingSlot } from '../../armoury';
import { byPike, improveWeeks, mendPrice, atDealer, busyWith, buyHorse, buyThing, improveThing, isOut, mendedIn, mendThing, promisedTo, seeDealer, sellingText, sellThing, whyNotBuy, whyNotImprove, whyNotMend, whyNotSell, yardOf, type Desk, type Game, type OpenScreen } from '../../game';
import { BRINGS_WORDS } from '../../families';
import { SEASON, turnOf } from '../../house';
import { toCanvas } from '../../joust/canvas';
import { crowns } from '../faces';
import { isCalm } from '../motion';
import { button, picker, screen, toned } from '../parts';
import { list, plural } from '../words';

export const ARMOURY_CSS = `
.kn .ar { display: grid; grid-template-columns: minmax(0, 1fr) 296px; gap: 14px; align-items: start; }
.kn .ar-shelves { display: grid; gap: 14px; } .kn .ar-shelf > h3 { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 6px; } .kn .ar-shelf > h3 small { font-family: "Inter", system-ui, sans-serif; font-weight: 500; }
.kn .ar-stalls { display: grid; grid-template-columns: repeat(auto-fill, minmax(146px, 1fr)); gap: 8px; } .kn .ar-pegs { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 8px; }
.kn .ar canvas { display: block; image-rendering: pixelated; }
.kn .ar-spot { display: grid; grid-template: auto 1fr / minmax(0, 1fr); place-content: stretch; place-items: start stretch; gap: 0; padding: 0; overflow: hidden; text-align: left; border: 2px solid var(--kn-line); background: var(--kn-raised); }
.kn .ar-spot > canvas { width: 100%; height: auto; } .kn .ar-peg > canvas { width: 96px; margin: 0 auto; }
.kn .ar-stall { background: var(--kn-raised) !important; } .kn .ar-spot.ar-peg { background: linear-gradient(#6d4a35 0 92px, var(--kn-raised) 92px); } .kn .ar-spot.ar-peg.is-shop { background: linear-gradient(#37507c 0 92px, var(--kn-raised) 92px); }
.kn .ar-words { display: grid; align-content: start; gap: 1px; padding: 5px 8px 7px; font: 600 var(--kn-text-body)/1.2 "Inter", system-ui, sans-serif; color: var(--kn-text); overflow-wrap: anywhere; } .kn .ar-words small { font-weight: 500; }
.kn .ar-spot[aria-pressed="true"] { border-color: var(--kn-gold); box-shadow: 0 0 0 2px var(--kn-gold); }
.kn .ar-spot.is-away > canvas { opacity: .42; }
.kn .ar-spot.is-empty { border-style: dashed; } .kn .ar-spot.is-empty > canvas { opacity: .7; } .kn .ar-spot.is-empty .ar-words { color: var(--kn-soft); }
.kn .ar-bench { display: grid; gap: 6px; } .kn .ar-bench li { display: flex; align-items: center; gap: 10px; padding: 4px 12px 4px 4px; border: 1px solid var(--kn-line); border-radius: 10px; background: var(--kn-panel); } .kn .ar-bench canvas { flex: none; width: 48px; height: 44px; } .kn .ar-bench li > div { display: grid; min-width: 0; }
.kn .ar-card { position: sticky; top: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; max-height: calc(100dvh - 148px - env(safe-area-inset-bottom, 0px)); overflow: hidden auto; overscroll-behavior: contain; } .kn .ar-card.nrl-scroll-more { -webkit-mask-image: linear-gradient(#000 calc(100% - 28px), transparent); mask-image: linear-gradient(#000 calc(100% - 28px), transparent); }
.kn .ar-top { display: flex; align-items: center; gap: 12px; } .kn .ar-top > canvas { flex: none; width: 96px; height: 88px; border-radius: 8px; background: #6d4a35; } .kn .ar-top > div { display: grid; gap: 4px; min-width: 0; }
.kn .ar-steps { display: flex; flex-wrap: wrap; gap: 4px; font-size: var(--kn-text-small); } .kn .ar-steps span { padding: 2px 7px; border: 1px solid var(--kn-line); border-radius: 6px; color: var(--kn-soft); } .kn .ar-steps .is-got { border-color: var(--kn-gold); color: var(--kn-gold); } .kn .ar-steps .is-now { background: var(--kn-gold); color: var(--kn-onGold); font-weight: 600; }
.kn .ar-past { display: grid; gap: 4px; font-size: var(--kn-text-small); line-height: 1.3; }
@media (max-width: 760px) { .kn .ar { grid-template-columns: minmax(0, 1fr) 250px; } .kn .ar-top > canvas { width: 72px; height: 66px; } .kn .ar-stalls { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (orientation: portrait) and (max-width: 700px) { .kn .ar { grid-template-columns: minmax(0, 1fr); } .kn .ar-stalls { grid-template-columns: repeat(3, minmax(0, 1fr)); } .kn .ar-card { top: auto; bottom: -10px; order: 2; max-height: 44dvh; box-shadow: 0 -8px 16px rgb(20 26 44 / .7); } .kn-screen:has(.ar) > .kn-thumbs { flex-direction: column; align-items: stretch; gap: 8px; } }
`;
const STYLE_ID = 'kn-armoury-styles', FRAME_MS = 160;

type Page = 'yours' | 'shop' | 'dealer';
type Horse = Pick<ForSale, 'kind' | 'horse'> & { step: Step };
const SHELVES: Readonly<Record<(typeof FOR_SALE)[number], string>> = { armour: 'Armour', shield: 'Shields', saddle: 'Saddles' };
const inWeeks = (n: number): string => (n === 1 ? 'next week' : `in ${n} weeks`);
const kindText = (slot: ThingSlot, kind: string): { name: string; about: string } => textOf({ slot, kind });
/** The house has one of these already, for nothing, however many it needs. */
const likeOld = (slot: ThingSlot, kind: string): boolean => (OLD_SET as Readonly<Record<string, { kind: string }>>)[slot]?.kind === kind;
const BROKE = { damaged: 'came home needing the smith', dropped: 'came home a step worse', lost: 'never came home' } as const;
export const pastText = ({ turn, rider, at, won, broke }: Outing, now: number): string => {
  const ago = now - turn, when = ago <= 0 ? 'This week' : ago === 1 ? 'Last week' : `${ago} weeks ago`;
  return `${when}: ${rider}, ${at}. ${won ? 'Won' : 'Didn’t win'}${broke ? `, and ${BROKE[broke]}` : ''}.`;
};

export function open(desk: Desk<Game>, about?: string): OpenScreen {
  if (!document.getElementById(STYLE_ID)) document.head.append(el('style', { text: ARMOURY_CSS, attrs: { id: STYLE_ID } }));
  const { house: { colours }, banner } = desk.game(), raised = banner.raised, livery = patterned(colours, raised?.pattern), badge: Badge = raised?.badge ?? 'cross';
  const purse = el('span'), room = el('span'), shelves = el('div', { class: 'ar-shelves' }), card = el('section', { class: 'kn-card ar-card', attrs: { 'aria-live': 'polite' } }), right = el('div', { class: 'kh-row' });
  let page: Page = about === 'shop' || about === 'dealer' ? about : 'yours', sure = false, moving: { horse: { coat: Horse['horse']['coat']; step: Step }; to: HTMLCanvasElement }[] = [], beat = 0;
  const shown: Record<Page, string | null> = { yours: page === 'yours' ? about ?? null : null, shop: null, dealer: null };
  const ways = picker<Page>('Where to look', [{ id: 'yours', label: 'Yours' }, { id: 'shop', label: 'Shop' }, { id: 'dealer', label: 'Dealer' }], (p) => turnTo(p));

  // ── Pictures ───────────────────────────────────────────────────────────
  const hush = (c: HTMLCanvasElement): HTMLCanvasElement => { c.setAttribute('aria-hidden', 'true'); return c; };
  const thingArt = (slot: string, kind: string, step: Step): HTMLCanvasElement => hush(toCanvas(gearArt(slot, kind, step, livery, badge)));
  const artOf = (t: Thing): HTMLCanvasElement => thingArt(t.slot, t.horse?.coat ?? t.find ?? t.kind, t.step);
  const frames = new Map<string, HTMLCanvasElement>();
  const stall = (horse: { coat: Horse['horse']['coat']; step: Step } | undefined, frame: number): HTMLCanvasElement => {
    const key = horse ? `${horse.coat}${horse.step}${frame}` : '', had = frames.get(key), made = had ?? toCanvas(stallArt(livery, horse, frame, badge));
    if (!had) frames.set(key, made);
    return made;
  };
  function stallOf(horse?: { coat: Horse['horse']['coat']; step: Step }): HTMLCanvasElement {
    const first = stall(horse, 0), c = hush(el('canvas', { attrs: { width: String(first.width), height: String(first.height) } }));
    c.getContext('2d')?.drawImage(first, 0, 0);
    if (horse) moving.push({ horse, to: c });
    return c;
  }
  /** Each a little out of step with the next, or it looks like a dance. */
  const paint = (): void => { beat++; moving.forEach(({ horse, to }, i) => to.getContext('2d')!.drawImage(stall(horse, (beat + i * 3) % 8), 0, 0)); };

  // ── The parts ──────────────────────────────────────────────────────────
  function spot(id: string, art: HTMLCanvasElement, name: string, small: (string | Node)[], more = ''): HTMLElement {
    return el('button', { class: `kn-btn ar-spot ${more}`, attrs: { type: 'button', 'aria-pressed': String(shown[page] === id), 'data-id': id }, onClick: () => { shown[page] = id; sure = false; draw(); } },
      art, el('span', { class: 'ar-words' }, el('span', { text: name }), ...small.map((s) => el('small', {}, s))));
  }
  const empty = (art: HTMLCanvasElement, words: string, more = ''): HTMLElement => el('div', { class: `kn-btn ar-spot is-empty ${more}` }, art, el('span', { class: 'ar-words' }, el('small', { text: words })));
  const shelf = (name: string, note: string | Node, ...inside: HTMLElement[]): HTMLElement => el('section', { class: 'ar-shelf' }, el('h3', {}, name, el('small', {}, note)), ...inside);
  const steps = (now: Step): HTMLElement => el('div', { class: 'ar-steps' }, ...([0, 1, 2] as const).map((s) => el('span', { class: s === now ? 'is-now' : s < now ? 'is-got' : '', text: STEP_NAMES[s], ...(s === now ? { attrs: { 'aria-current': 'step' } } : {}) })));
  const top = (art: HTMLCanvasElement, name: string, ...under: (Node | string)[]): HTMLElement => el('div', { class: 'ar-top' }, art, el('div', {}, el('h2', { text: name }), ...under));
  /** Why it isn't to be had, in a word or two, or null while it's on its peg. */
  function state(game: Game, t: Thing): string | null {
    if (isOut(game, t.id)) return 'Out at an event';
    return t.mend ? `Broken. Mended ${inWeeks(mendedIn(game, t.id))}` : whyNotUse(t, turnOf(game.house));
  }
  const tired = (t: Thing): boolean => !!t.horse && horseLegs(t) === 'tired';
  /** Its age and habit, in a sentence each. */
  const lifeOf = (horse: Horse['horse'], turn: number): HTMLElement => el('p', { text: horseWords(horse, turn).map((w) => w.replace(/\.?$/, '.')).join(' ') });
  const riderOf = ({ armoury, house }: Game, t: Thing): string[] => house.knights.filter((k) => Object.values(armoury.wearing[k.id] ?? {}).includes(t.id)).map((k) => k.name);

  function act(done: ReturnType<typeof improveThing>, said: string): boolean {
    sure = false;
    if (!done.ok) { desk.say(done.message); draw(); return false; }
    // Setting the game redraws this page.
    desk.set(done.game); desk.say(said);
    return true;
  }
  /** The next step up, with what it costs and what's in the way. */
  function better(game: Game, what: Thing | 'lances'): HTMLElement[] {
    const next = upgradeOf(what, game.armoury.lances);
    if (!next) return [];
    const weeks = improveWeeks(game, what), horse = what !== 'lances' && what.slot === 'horse', id = what === 'lances' ? what : what.id;
    const go = button(`${horse ? 'Train to' : 'Make it'} ${STEP_NAMES[next.step]}`, () => act(improveThing(desk.game(), id), `${horse ? 'Off to school' : 'Work has started'}. ${weeks ? `Ready ${inWeeks(weeks)}` : 'It was done by supper'}.`), { kind: 'main', note: `${next.crowns} crowns, ${weeks ? plural(weeks, 'week') : 'the same day'}` });
    go.block(whyNotImprove(game, what));
    return [...(weeks < next.weeks ? [el('small', { text: BRINGS_WORDS.brandt })] : []), go.node];
  }

  // ── Yours ──────────────────────────────────────────────────────────────
  function yours(game: Game): void {
    const { armoury: a, house } = game, yard = yardOf(game), turn = turnOf(house), horses = a.things.filter((t) => t.slot === 'horse'), rest = a.things.filter((t) => t.slot !== 'horse');
    const stalls = roomFor(a, 'horse', yard), pegs = roomFor(a, 'shield', yard), away = (t: Thing): string => (state(game, t) ? 'is-away' : '');
    const small = (t: Thing): (string | Node)[] => { const s = state(game, t), who = riderOf(game, t); return [...(t.horse && t.step ? [STEP_NAMES[t.step]] : []), ...(s ? [toned('bad', s)] : tired(t) ? [toned('bad', 'Tired')] : [who.length ? `${list(who)}’s` : t.horse ? kindText('horse', t.kind).name : 'On its peg'])]; };
    const jobs = (['smithy', 'stables', 'fletcher'] as const).flatMap((where) => { const b = busyWith(game, where); return b ? [{ where, ...b }] : []; }), mending = a.things.filter((t) => t.away?.why === 'mending' && t.away.until > turn), queue = mendQueue(a);
    const row = (art: HTMLCanvasElement, name: string, words: string): HTMLElement => el('li', {}, art, el('div', {}, el('b', { text: name }), el('small', { text: words })));
    const bench = [
      ...jobs.map(({ where, until }) => { const t = a.things.find((o) => o.away?.why === 'upgrading' && o.away.until === until && (o.slot === 'horse') === (where === 'stables')); return where === 'fletcher' || !t ? row(thingArt('lance', 'long', Math.min(2, a.lances + 1) as Step), 'Better lances', `At the fletcher’s, ready ${inWeeks(until - turn)}`) : row(artOf(t), nameOf(t), `${where === 'stables' ? 'Learning manners' : 'Being made better'}, back ${inWeeks(until - turn)}`); }),
      ...mending.map((t) => row(artOf(t), nameOf(t), `${t.find ? 'With somebody who knows about these things' : 'Being mended'}, back ${inWeeks(t.away!.until - turn)}`)),
      ...queue.map((t) => row(artOf(t), nameOf(t), `Waiting for the smith, back ${inWeeks(mendedIn(game, t.id))}`)),
    ];
    shelves.replaceChildren(
      shelf('Stalls', `${stalls.has} of ${stalls.most} taken`, el('div', { class: 'ar-stalls' }, ...horses.map((t) => spot(t.id, stallOf({ coat: t.horse!.coat, step: t.step }), nameOf(t), small(t), `ar-stall ${away(t)}`)), ...Array.from({ length: Math.max(0, stalls.most - stalls.has) }, () => empty(stallOf(), 'Just the bucket')))),
      shelf('Racks', `${pegs.has} of ${pegs.most} taken`, el('div', { class: 'ar-pegs' },
        spot('lances', thingArt('lance', 'long', a.lances), `${a.lances ? `${STEP_NAMES[a.lances]} lances` : 'Lances'}`, [a.fletching ? 'Better ones coming' : 'As many as you need'], 'ar-peg'),
        ...rest.map((t) => spot(t.id, artOf(t), nameOf(t), small(t), `ar-peg ${away(t)}`)),
        ...(pegs.has < pegs.most ? [empty(thingArt('shield', 'small', 0), `Room for ${pegs.most - pegs.has} more`, 'ar-peg')] : []))),
      shelf('Workbench', yard.smithy ? `${T.mends.withSmithy} mended a week` : 'The village mends one a week', bench.length ? el('ul', { class: 'ar-bench' }, ...bench) : el('p', { class: 'kn-soft', text: 'Nothing broken and nothing being made better. The smith is whistling.' })),
    );
    const t = thingIn(a, shown.yours ?? undefined);
    if (shown.yours === 'lances') { lancesCard(game); return; }
    if (!t) { card.replaceChildren(el('p', { text: 'All of this belongs to the house. Tap something to see it, mend it, or have it made better.' }), el('p', { class: 'kn-soft', text: 'Behind it all is the old set: a borrowed horse, a padded coat, a big shield and a low saddle. It’s free, there’s always enough of it, and it never breaks.' })); return; }
    const s = state(game, t), who = riderOf(game, t), knows = house.knights.filter((k) => knowsRider(t, k.id)).map((k) => k.name), gets = worth(t, turn), text = textOf(t), finer = textOf({ ...t, step: Math.min(2, t.step + 1) as Step }), past = [...t.outings].reverse(), broken = !!t.mend, word = promisedTo(game, t), felt = sellingText(game, t);
    card.replaceChildren(
      top(artOf(t), nameOf(t), ...(t.horse ? [el('small', { text: text.name })] : []), steps(t.step)),
      ...(s ? [toned('bad', `${s}.`)] : tired(t) ? [toned('bad', 'Tired. A week at home will do it good.')] : []), ...(t.horse ? [lifeOf(t.horse, turn)] : []), el('p', { text: text.about }),
      ...(knows.length ? [toned('good', `Knows ${list(knows)}.`)] : []),
      ...(who.length ? [el('p', { class: 'kn-soft', text: t.horse ? `${list(who)} usually rides this one.` : `${list(who)} usually takes it out.` })] : []),
      ...(broken && !whyNotMend(game, t) ? [el('p', { class: 'kn-soft', text: 'The smith starts with whatever was used last. Mend this now to put it first.' })] : []),
      ...(upgradeOf(t) ? [el('p', { class: 'kn-soft', text: `${text.about !== finer.about ? `${STEP_NAMES[(t.step + 1) as Step]}: ${finer.about}` : `${STEP_NAMES[(t.step + 1) as Step]} is better at what it’s good at. The weak side stays.`}${t.slot !== 'horse' && yard.smithy ? ` The smithy earns up to ${T.smithyLoses} less in each week it works on it.` : ''}` })] : []),
      ...(t.find ? [el('p', { class: 'kn-soft', text: `${t.found ? `${t.found.name} brought it home. ` : ''}There’s only one. It can’t be lost, but Wat won’t touch it: mending it takes ${plural(T.findWeeks, 'week')}.` })] : []),
      ...(word ? [el('p', { text: `You promised ${nameOf(t)} to ${word.name}, until the season ends.` })] : []), ...(sure && felt ? [toned('bad', `${felt}.`)] : []),
      el('h3', { text: 'What it has seen' }), past.length ? el('ul', { class: 'ar-past' }, ...past.map((o) => el('li', { text: pastText(o, turn) }))) : el('p', { class: 'kn-soft', text: t.horse ? 'Nothing yet, except the inside of a stall.' : 'Nothing yet. Not a scratch on it.' }),
    );
    // Nothing can be done with it until it's back, and the card has said when that is.
    if (isOut(game, t.id) || (t.away && t.away.until > turn)) return;
    const part = button(sure ? (gets ? `Sure? ${gets} crowns` : 'Sure? For nothing') : t.horse ? 'Find a new home' : 'Sell', () => { if (!sure) { sure = true; draw(); return; } shown.yours = null; act(sellThing(desk.game(), t.id), t.horse ? (felt ? `${t.horse.name} looked back, all the way down the road.` : `${t.horse.name} left without looking back.`) : gets ? `Sold for ${gets} crowns.` : 'Gone. Nobody would pay for it.'); }, { kind: 'careful', note: `${gets ? `Brings in ${gets}` : 'Brings in nothing'}${knows.length ? `. ${list(knows)} will mind` : ''}` });
    part.block(whyNotSell(game, t));
    right.append(part.node);
    if (broken) { const fix = button('Mend it now', () => act(mendThing(desk.game(), t.id), t.find ? `Sent away to be mended. Back ${inWeeks(mendTakes(t))}.` : byPike(game, t) ? 'Marta Pike handed it back over the fence.' : 'With the smith. Back next week.'), { kind: 'main', note: byPike(game, t) ? BRINGS_WORDS.pikeNote(mendPrice(game, t)) : `${t.mend} crowns` }); fix.block(whyNotMend(game, t)); right.append(fix.node); } else right.append(...better(game, t));
  }
  function lancesCard(game: Game): void {
    const { armoury: a, house } = game, next = upgradeOf('lances', a.lances);
    card.replaceChildren(top(thingArt('lance', 'oak', a.lances), 'Lances', steps(a.lances)),
      ...(a.fletching !== undefined ? [el('p', { text: `The fletcher has better ones ready ${inWeeks(a.fletching - turnOf(house))}. Everybody uses the old ones until then.` })] : []),
      ...(['long', 'oak', 'hollow'] as const).map((k) => el('p', {}, el('b', { text: `${KIND_TEXT.lance[k].name}. ` }), `${KIND_TEXT.lance[k].about} ${T.lance[k] ? `${T.lance[k]} crowns for each one broken.` : 'Free.'}`)),
      ...(next ? [el('p', { class: 'kn-soft', text: 'The fletcher does all of them at once, for the whole house.' })] : []));
    right.append(...better(game, 'lances'));
  }

  // ── The shop ───────────────────────────────────────────────────────────
  function shop(game: Game): void {
    const goods = FOR_SALE.flatMap((slot) => Object.keys(KIND_TEXT[slot]).map((kind) => ({ id: `${slot}.${kind}`, slot, kind }))), it = goods.find((g) => g.id === shown.shop) ?? goods.find((g) => !likeOld(g.slot, g.kind))!;
    shown.shop = it.id;
    const own = (slot: ThingSlot, kind: string): number => game.armoury.things.filter((t) => t.slot === slot && t.kind === kind).length;
    shelves.replaceChildren(...FOR_SALE.map((slot) => shelf(SHELVES[slot], '', el('div', { class: 'ar-pegs' }, ...goods.filter((g) => g.slot === slot).map((g) => spot(g.id, thingArt(slot, g.kind, 0), kindText(slot, g.kind).name, [crowns(priceOf(slot, g.kind)), ...(own(slot, g.kind) ? [`You have ${own(slot, g.kind)}`] : [])], 'ar-peg is-shop'))))),
      el('p', { class: 'kn-soft', text: 'Lances are on your own racks, and horses come with the dealer. Swords, axes and carts go on sale with the first event that uses them.' }));
    const { slot, kind } = it, text = kindText(slot, kind), price = priceOf(slot, kind), fine = upgradeOf({ slot, kind, step: 0 } as Thing)!, master = upgradeOf({ slot, kind, step: 1 } as Thing)!;
    card.replaceChildren(top(thingArt(slot, kind, 0), text.name, crowns(price)), el('p', { text: text.about }),
      ...(likeOld(slot, kind) ? [el('p', { class: 'kn-soft', text: 'No better than the old one you have for free, until you have it made better.' })] : []),
      el('div', { class: 'kh-row' }, thingArt(slot, kind, 1), thingArt(slot, kind, 2), el('small', { text: `Fine for ${fine.crowns} more, and Master for ${master.crowns} on top.` })));
    const go = button('Buy it', () => act(buyThing(desk.game(), slot, kind as never), `${text.name} bought. It’s on the rack.`), { kind: 'main', note: `${price} crowns` });
    go.block(whyNotBuy(game, slot, price)); right.append(go.node);
  }

  // ── The dealer ─────────────────────────────────────────────────────────
  function dealer(game: Game): void {
    const horses = atDealer(game), turn = turnOf(game.house), back = dealerBack(turn), week = ((back - 1) % SEASON.weeks) + 1;
    if (!horses?.length) {
      shelves.replaceChildren(shelf('Horse dealer', '', el('div', { class: 'ar-stalls' }, ...Array.from({ length: T.dealer.brings }, () => empty(stallOf(), horses ? 'Sold' : 'Nobody here')))));
      card.replaceChildren(el('h2', { text: horses ? 'He has sold the lot' : 'He isn’t here' }), el('p', { text: `The horse dealer is ${turn < T.dealer.from ? 'first ' : ''}expected ${inWeeks(back - turn)}, in week ${week}. He brings ${T.dealer.brings}, and stays for ${plural(T.dealer.stays, 'week')} or until somebody recognises one.` }));
      return;
    }
    const it = horses.find((h) => h.id === shown.dealer) ?? horses[0]!, text = kindText('horse', it.kind); shown.dealer = it.id;
    const last = (turn - T.dealer.from) % T.dealer.every === T.dealer.stays - 1;
    shelves.replaceChildren(shelf('Horse dealer', last ? 'Leaves at the end of this week' : 'Here next week too', el('div', { class: 'ar-stalls' }, ...horses.map((h) => spot(h.id, stallOf({ coat: h.horse.coat, step: 0 }), h.horse.name, [kindText('horse', h.kind).name, crowns(h.crowns)], 'ar-stall')))));
    card.replaceChildren(top(thingArt('horse', it.horse.coat, 0), it.horse.name, el('small', { text: `${text.name}, ${it.horse.coat}` }), crowns(it.crowns)), lifeOf(it.horse, turn), el('p', { text: text.about }),
      el('p', { class: 'kn-soft', text: `Eats ${T.eats} crowns a week. With stables, ${T.upgrade.horse * T.upgrade.share[0]} trains a horse to Fine, and ${T.upgrade.horse * T.upgrade.share[1]} more to Master.` }));
    const go = button(`Buy ${it.horse.name}`, () => { const done = buyHorse(desk.game(), it.id); if (done.ok) { page = 'yours'; shown.yours = done.game.armoury.things[done.game.armoury.things.length - 1]!.id; } act(done, `${it.horse.name} has moved in, and has eaten the welcome sign.`); }, { kind: 'main', note: `${it.crowns} crowns` });
    go.block(whyNotBuy(game, 'horse', it.crowns)); right.append(go.node);
  }

  function draw(): void {
    const game = desk.game(), held = (document.activeElement as HTMLElement | null)?.getAttribute?.('data-id'), yard = yardOf(game);
    purse.replaceChildren(crowns(game.house.crowns));
    const horses = roomFor(game.armoury, 'horse', yard), pegs = roomFor(game.armoury, 'shield', yard);
    room.textContent = page === 'dealer' ? `${horses.has} of ${horses.most} stalls taken` : page === 'shop' ? `${pegs.has} of ${pegs.most} pegs taken` : '';
    ways.show(page); right.replaceChildren(); moving = [];
    ({ yours, shop, dealer })[page](game);
    if (held) shelves.querySelector<HTMLElement>(`[data-id="${held}"]`)?.focus({ preventScroll: true });
  }
  function turnTo(p: Page): void {
    page = p; sure = false;
    if (p === 'dealer') { desk.keep(seeDealer(desk.game())); if (atDealer(desk.game())) desk.tell('dealer'); }
    draw(); for (const n of [shelves.closest('.kn-body'), card]) if (n) n.scrollTop = 0;
  }
  const node = screen({ title: 'The armoury', back: { name: 'Back to the village', go: () => desk.home() }, status: [room, purse], body: [el('div', { class: 'ar' }, shelves, card)], left: [ways.node], right: [right] });
  hintScroll(card); turnTo(page);
  const clock = isCalm() ? 0 : window.setInterval(paint, FRAME_MS);
  return { node, changed: draw, close: () => clearInterval(clock) };
}
