// src/labs/knights/quests/postcards.ts — `#questlab?view=postcards`: every quest's picture, with anyone
// in it. The same pictures turn up in the quest lab itself when knights are away and when they come home.
import { HOUSE_IDS, HOUSES, KNIGHTS, type Figure, type HouseId, type KnightId } from '../../../art/knights';
import { CARD, ENDINGS, MOST, postcardAlt, postcardArt, sceneFor, type Ending } from '../../../art/knights/quests';
import { showPostcard } from '../../../knights/ui/showPostcard';
import { makeHousehold } from '../../../knights/people';
import { KIND_NAMES, nameList, QUEST_IDS, questDef, type QuestId } from '../../../knights/quests';
import { makeRng } from '../../../utils/rng';
import { toCanvas } from '../canvas';
import { button, choice, h, reloadOnHop } from '../controls';
import { QUEST_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { POSTCARDS_CSS } from './postcardsStyle';

export const POSTCARDS_HASH = `${QUEST_LAB_HASH}?view=postcards`;
export const postcardsRequested = (hash: string): boolean => new URLSearchParams(hash.split('?')[1] ?? '').get('view') === 'postcards';

export const ENDING_NAMES: Readonly<Record<Ending, string>> = { away: 'Out there', won: 'It went well', lost: 'It did not' };
/** The colours the lab's house rides in. The real one will bring its own. */
const LAB_HOUSE: HouseId = 'lastlight-teal';

function painted(id: QuestId, ending: Ending, house: HouseId, party: readonly (Figure & { name: string })[]): HTMLCanvasElement {
  const { kind } = questDef(id), scene = sceneFor({ id, kind }), canvas = toCanvas(postcardArt({ scene, ending, house, who: party }));
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', postcardAlt(scene, ending, nameList(party.map((k) => k.name))));
  return canvas;
}

const kept = new Map<string, HTMLCanvasElement>();
/** The picture for a quest in the lab's game. Kept, so tapping about doesn't paint it again. */
export function postcardPicture(id: QuestId, ending: Ending, party: readonly string[]): HTMLCanvasElement {
  const key = `${id}/${ending}/${party.join()}`, had = kept.get(key);
  if (had) return had;
  const made = painted(id, ending, LAB_HOUSE, party.map((k) => KNIGHTS[k as KnightId]));
  if (kept.size >= 24) kept.delete(kept.keys().next().value!);
  kept.set(key, made);
  return made;
}

export function bootPostcards(): { root: HTMLElement; stop(): void } {
  document.title = 'Quest postcards · Knights of Brackenford';
  let id: QuestId = QUEST_IDS[0]!, ending: Ending = 'away', house: HouseId = LAB_HOUSE, count = 2, seed = 0;
  const party = (): (Figure & { name: string })[] => (seed ? makeHousehold(makeRng(seed), MOST) : [KNIGHTS.torra, KNIGHTS.osric, KNIGHTS.pip, KNIGHTS.bram]).slice(0, count);

  const board = h('div', { class: 'pc-board' }), words = h('p', { class: 'pc-words', attrs: { 'aria-live': 'polite' } });
  const quests = choice('Quest', QUEST_IDS, (q) => ({ face: questDef(q).title, label: `${KIND_NAMES[questDef(q).kind]}: ${questDef(q).title}` }), (q) => {
    // Never show a crowd on a quest that only takes one.
    const [fewest, most] = questDef(q).party; id = q; count = Math.min(most, Math.max(fewest, count)); show();
  }, 'pc-quests');
  const endings = choice('How it went', ENDINGS, (e) => ({ face: ENDING_NAMES[e], label: ENDING_NAMES[e] }), (e) => { ending = e; show(); }, 'pc-row');
  const counts = choice('How many went', Array.from({ length: MOST }, (_, i) => i + 1), (n) => ({ face: String(n), label: `${n} went` }), (n) => { count = n; show(); }, 'pc-row');
  const colours = button('', () => { house = HOUSE_IDS[(HOUSE_IDS.indexOf(house) + 1) % HOUSE_IDS.length]!; show(); });
  const strangers = button('Hire strangers', () => { seed += 1; show(); }), regulars = button('The regulars', () => { seed = 0; show(); });

  let picture: ReturnType<typeof showPostcard> | undefined;
  function show(): void {
    picture?.stop();
    const went = party(), { party: [fewest, most], kind } = questDef(id), scene = sceneFor({ id, kind });
    picture = showPostcard({ scene, ending, house, who: went }, postcardAlt(scene, ending, nameList(went.map((k) => k.name))));
    const { canvas } = picture;
    board.replaceChildren(canvas); words.textContent = canvas.getAttribute('aria-label')!;
    quests.show(id); endings.show(ending); counts.show(count); colours.textContent = HOUSES[house].name; regulars.disabled = seed === 0;
    counts.node.querySelectorAll('button').forEach((b, i) => { b.disabled = i + 1 < fewest || i + 1 > most; });
  }
  const back = button('Quest lab', () => { location.hash = QUEST_LAB_HASH; location.reload(); }, { attrs: { 'aria-label': 'Back to the quest lab' } });
  const root = h('main', { class: 'kl pc', attrs: { style: `--ratio: ${CARD.w} / ${CARD.h}` } },
    h('nav', { class: 'pc-left' }, back, quests.node), h('section', { class: 'pc-main' }, board, words),
    h('aside', { class: 'pc-side' }, endings.node, counts.node, colours, strangers, regulars));
  const style = h('style', { text: KNIGHTS_LAB_CSS + POSTCARDS_CSS });
  document.head.append(style); document.body.append(root);
  const unhop = reloadOnHop(QUEST_LAB_HASH);
  show();
  return { root, stop: () => { picture?.stop(); unhop(); root.remove(); style.remove(); } };
}
