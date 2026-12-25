// src/labs/knights/joust/state.ts — who is riding, on which seed, and how fast it plays. No DOM.
import { isKnightId, KNIGHT_IDS } from '../../../art/knights';
import { COMPETITION_IDS, type CompetitionId } from '../../../knights/tourney/content';
import { DEFAULT_VIEW, SPEEDS, VIEWS, type Speed, type ViewId } from '../../../knights/joust';
import { awayColours, GEAR, SLOTS, startJoust, type Kit, type Jouster, type JoustMatch } from '../../../match/joust';
import { NAMED_TRAITS } from '../../../knights/house';
import { JOUST_TRAITS, joustEffects, moveEffects, moveOf, trait } from '../../../knights/people';
import { makeRng } from '../../../utils/rng';
import { personOf, type Person } from '../folk';
import { JOUST_LAB_HASH } from '../route';

/** Riders are ids that personOf() knows: a named knight's, or a hired one's. */
export interface Bout { left: string; right: string; seed: number; /** A signature move for the rider on the left, to try one out. */ move?: string; /** Gear for both, thing by thing, such as `heavy.plate2.tower.oak1.low~fast.light.small.long.high`. A number is its step. */ gear?: string }

const nextKnight = (id: string): string => (isKnightId(id) ? KNIGHT_IDS[(KNIGHT_IDS.indexOf(id) + 1) % KNIGHT_IDS.length]! : 'bram');

/** What the address holds: who rides on which seed, and how it is being watched. */
export interface Opening { bout: Bout; speed: Speed; view: ViewId; field: CompetitionId; /** Tells printed as well as shown. */ words: boolean }

/** Read `#joustlab?left=torra&right=bram&seed=12&speed=2&view=side`. Bad values are ignored. */
export function boutFromHash(hash: string, freshSeed: number): Opening {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), seed = q.get('seed') ?? '';
  const left = personOf(q.get('left'))?.id ?? 'torra', right = personOf(q.get('right'))?.id ?? 'bram';
  const move = moveOf(q.get('move') ?? undefined)?.id;
  const gear = q.get('gear') ?? '';
  return {
    bout: { ...(kitsFrom(gear) ? { gear } : {}), ...(move ? { move } : {}), left, right: right === left ? nextKnight(left) : right, seed: /^\d{1,9}$/.test(seed) ? Number(seed) : freshSeed },
    speed: SPEEDS.find((s) => String(s) === q.get('speed')) ?? 1,
    view: VIEWS.find((v) => v === q.get('view')) ?? DEFAULT_VIEW,
    field: COMPETITION_IDS.find((c) => c === q.get('field')) ?? 'quarterday',
    words: q.get('words') === '1',
  };
}

/** The usual view, speed and field are left out, which keeps the address short. */
export const hashFor = (b: Bout, speed: Speed, view: ViewId = DEFAULT_VIEW, field: CompetitionId = 'quarterday', words = false): string => `${JOUST_LAB_HASH}?left=${b.left}&right=${b.right}&seed=${b.seed}${b.move ? `&move=${b.move}` : ''}${b.gear ? `&gear=${b.gear}` : ''}${speed === 1 ? '' : `&speed=${speed}`}${view === DEFAULT_VIEW ? '' : `&view=${view}`}${field === 'quarterday' ? '' : `&field=${field}`}${words ? '&words=1' : ''}`;

/** Swap a rider in. Picking the knight on the other side trades places: nobody rides against themselves. */
export function seat(b: Bout, side: 'left' | 'right', id: string): Bout {
  const far = side === 'left' ? 'right' : 'left';
  return { ...b, [side]: id, [far]: b[far] === id ? b[side] : b[far] };
}

/** The next seed along: a short number, easy to read out. */
export const nextSeed = (seed: number): number => makeRng(seed + 1).int(1, 99999);

/** The traits of theirs that can matter in a joust. A named knight's are the ones they join the house with. */
const joustTraitsOf = ({ id, traits }: Person): string[] => (traits ?? (isKnightId(id) ? NAMED_TRAITS[id] : [])).filter((t) => JOUST_TRAITS.includes(t));
/** "Iron Seat: the first fall..." for each of those, or nothing. */
export const traitWords = (p: Person): string => joustTraitsOf(p).map((id) => ` ${trait(id).name}: ${trait(id).effect}`).join('');

/** Anyone as the joust knows them, with whatever their traits do. No week, so nobody has hay fever. */
export function riding(p: Person, house: Person['house']): Jouster {
  const { id, name, stats: s } = p, effects = joustEffects(joustTraitsOf(p));
  return { id, name, house, stats: { strength: s.strength, speed: s.speed, defense: s.defense, melee: s.melee, nerve: s.piety }, ...(effects.length ? { effects } : {}) };
}

/** Both riders' gear from the address, or null if any of it is no such thing. */
export function kitsFrom(gear: string | undefined): Record<'left' | 'right', Kit> | null {
  const kits = (gear ?? '').split('~').map((one) => {
    const all = one.split('.').map((w) => /^([a-z]+)([012]?)$/.exec(w)), ok = all.length === SLOTS.length && all.every((w, i) => w && (GEAR[SLOTS[i]!] as readonly string[]).includes(w[1]!));
    return ok ? (Object.fromEntries(all.map((w, i) => [SLOTS[i]!, { kind: w![1], step: Number(w![2] || 0) }])) as Kit) : null;
  });
  return kits.length === 2 && kits[0] && kits[1] ? { left: kits[0], right: kits[1] } : null;
}

export function matchFor(b: Bout): JoustMatch {
  const left = personOf(b.left)!, right = personOf(b.right)!;
  const yours = riding(left, left.house);
  const kits = kitsFrom(b.gear), on = (side: 'left' | 'right', j: Jouster): Jouster => (kits ? { ...j, kit: kits[side] } : j);
  return startJoust({ seed: b.seed, left: on('left', b.move ? { ...yours, effects: [...(yours.effects ?? []), ...moveEffects(b.move)] } : yours), right: on('right', riding(right, awayColours(right.house, left.house))) });
}
