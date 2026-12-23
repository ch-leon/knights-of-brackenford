// src/knights/liege/check.ts — what is wrong with a saved liege, or null.
import { DECREE_IDS, type DecreeId } from './content';
import { FAVOUR } from './tuning';

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const isDecree = (d: unknown): boolean => isRecord(d) && DECREE_IDS.includes(d.id as DecreeId) && Number.isInteger(d.season) && Number.isInteger(d.from)
  && Number.isFinite(d.visitChance) && [null, 'obey', 'ignore'].includes(d.answer as null) && (d.visited === null || Number.isInteger(d.visited));

export function checkLiege(v: unknown): string | null {
  if (!isRecord(v)) return 'not an object';
  if (!Number.isInteger(v.favour) || (v.favour as number) < 0 || (v.favour as number) > FAVOUR.most) return 'favour is not a number from 0 to 100';
  if (!isDecree(v.decree)) return 'the decree is broken, or one nobody made';
  return Array.isArray(v.past) && v.past.every((d) => isDecree(d) && Number.isInteger((d as Record<string, unknown>).favour)) ? null : 'the old decrees are broken';
}
