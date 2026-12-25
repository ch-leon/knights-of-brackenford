// src/knights/armoury/check.ts — whether a saved armoury makes sense.
import { GEAR } from '../../match/joust';
import { CART_KINDS, FOOT_KINDS, PART_KINDS } from './content';
import { FINDS, isFind, TREASURE_KINDS } from './finds';
import { COAT_KIND } from './tuning';
import type { ThingSlot } from './types';

const KINDS: Readonly<Record<ThingSlot, readonly string[]>> = { horse: GEAR.horse, armour: GEAR.armour, shield: GEAR.shield, saddle: GEAR.saddle, weapon: FOOT_KINDS, cart: CART_KINDS, part: PART_KINDS, treasure: TREASURE_KINDS };
const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStep = (v: unknown): boolean => v === 0 || v === 1 || v === 2;
const count = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 0;

const isHorse = (h: unknown): boolean => isRecord(h) && typeof h.name === 'string' && typeof h.coat === 'string' && h.coat in COAT_KIND && Number.isInteger(h.since)
  && (h.tired === undefined || count(h.tired)) && (h.together === undefined || (isRecord(h.together) && Object.values(h.together).every(count)));
const isAtGrass = (h: unknown): boolean => isRecord(h) && typeof h.name === 'string' && typeof h.coat === 'string' && h.coat in COAT_KIND && Number.isInteger(h.turn);
function isThing(t: unknown): boolean {
  if (!isRecord(t) || typeof t.id !== 'string' || typeof t.slot !== 'string' || !(t.slot in KINDS)) return false;
  return KINDS[t.slot as ThingSlot].includes(t.kind as string) && isStep(t.step) && count(t.paid) && Array.isArray(t.outings) && (t.slot === 'horse') === isHorse(t.horse)
    && (t.find === undefined ? t.slot !== 'treasure' : isFind(t.find) && FINDS[t.find].slot === t.slot && FINDS[t.find].kind === t.kind)
    && (t.mend === undefined || count(t.mend)) && (t.away === undefined || (isRecord(t.away) && Number.isInteger(t.away.until)));
}

const isSeen = (s: unknown): boolean => isRecord(s) && Number.isInteger(s.turn) && isRecord(s.kit);
export function checkArmoury(v: unknown): string | null {
  if (!isRecord(v)) return 'not an object';
  if (!Array.isArray(v.things) || !v.things.every(isThing)) return 'something in the armoury makes no sense';
  if (new Set(v.things.map((t) => (t as { id: string }).id)).size < v.things.length) return 'one thing is in there twice';
  const finds = v.things.flatMap((t) => (t as { find?: string }).find ?? []);
  if (new Set(finds).size < finds.length) return 'there are two of something there is only one of';
  if (v.field !== undefined && !(Array.isArray(v.field) && v.field.every(isAtGrass))) return 'something in the field makes no sense';
  if (v.seen !== undefined && !(isRecord(v.seen) && Object.values(v.seen).every(isSeen))) return 'what the rivals wore makes no sense';
  if (v.fletching !== undefined && !count(v.fletching)) return 'the fletcher has lost count';
  if (v.dealt !== undefined && !(isRecord(v.dealt) && count(v.dealt.visit) && Array.isArray(v.dealt.horses) && v.dealt.horses.every((o) => isRecord(o) && typeof o.id === 'string' && count(o.crowns) && KINDS.horse.includes(o.kind as string) && isHorse(o.horse)))) return 'the horse dealer makes no sense';
  return isStep(v.lances) && count(v.next) && isRecord(v.wearing) && Object.values(v.wearing).every(isRecord) ? null : 'nobody knows who was wearing what';
}
