// src/labs/knights/folk.ts — anyone a lab can put on screen: the eight named knights by id, or a
// hired knight by an id that says how to make them, so an address can carry a stranger too.
import { figureKey, isKnightId, KNIGHTS, PORTRAITS, portraitArt, type Figure, type HouseId, type KnightId, type StatId } from '../../art/knights';
import { makeRecruit, ORDERS, TIERS, type Order, type Recruit, type Tier } from '../../knights/people';
import { toCanvas } from './canvas';

export interface Person extends Figure { id: string; name: string; title: string; order: string; stats: Readonly<Record<StatId, number>>; house: HouseId; traits?: readonly string[] }

/** "r1z-solid-Archer": the three things makeRecruit() needs to bring the same person back. */
export const hiredId = (r: Pick<Recruit, 'seed' | 'tier' | 'order'>): string => `r${r.seed.toString(36)}-${r.tier}-${r.order}`;

const met = new Map<string, Person>();
export function personOf(id: string | null): Person | undefined {
  if (id === null) return undefined;
  if (isKnightId(id)) return KNIGHTS[id];
  const known = met.get(id), [, seed, tier, order] = /^r([0-9a-z]{1,7})-([a-z]+)-([A-Za-z]+)$/.exec(id) ?? [];
  if (known || !seed) return known;
  const n = parseInt(seed, 36);
  if (n > 0xffffffff || !(TIERS as readonly string[]).includes(tier!) || !(ORDERS as readonly string[]).includes(order!)) return undefined;
  const r = makeRecruit(n, { tier: tier as Tier, order: order as Order }), person: Person = { ...r, id: hiredId(r) };
  met.set(id, person);
  return person;
}

const faces = new Map<string, string>();
/** Their portrait as a picture's address: the named knights' own, or one painted for a hired knight or anyone in a hat they won. */
export function faceOf(p: Person, house: HouseId = p.house): string {
  const { face } = p.look;
  if (!face) return PORTRAITS[p.id as KnightId];
  const key = `${house}/${figureKey(p)}`;
  let url = faces.get(key);
  if (!url) faces.set(key, url = toCanvas(portraitArt({ ...p.look, face }, house, p.traits)).toDataURL());
  return url;
}
