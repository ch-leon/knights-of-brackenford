// src/knights/ui/settings.ts — what this device remembers for every house: the text size, the sound, and whether tells are put in words.
import { browserStorage } from '../../core/storage/local';
import type { TextSize } from '../../core/state';
import { applyTextSize, textSizeOf } from '../../ui/textSize';
import { tellsInWords } from '../joust/tells'; // Not the index: that would load the whole joust with the village.
import { openKnightsAudio, type KnightsAudio } from '../sound';

const KEY = 'brackenford-settings', VOLUME = 0.8;
export interface Settings {
  textSize: TextSize;
  muted: boolean;
  /** Print a rival's tell as well as showing it. Unset until the player picks, and until then it follows the text size. */
  tellWords?: boolean;
}

function read(): Settings {
  let kept: Partial<Settings> | null = null;
  try { kept = JSON.parse(browserStorage()?.getItem(KEY) ?? '{}') as Partial<Settings> | null; } catch { /* Start from the usual ones. */ }
  return { textSize: textSizeOf(kept?.textSize), muted: kept?.muted === true, ...(typeof kept?.tellWords === 'boolean' ? { tellWords: kept.tellWords } : {}) };
}
let now: Settings | null = null, sound: KnightsAudio | null = null;
export const settings = (): Settings => now ??= read();

export function changeSettings(change: Partial<Settings>): void {
  now = { ...settings(), ...change };
  applyTextSize(now.textSize); sound?.applyMasterGain();
  try { browserStorage()?.setItem(KEY, JSON.stringify(now)); } catch { /* It still holds until the page closes. */ }
}

/** Whether the joust prints tells: the player's choice, or on for bigger text. */
export const wordyTells = (): boolean => tellsInWords(settings().tellWords, settings().textSize);

/** The house's one lot of sound. Ask for it early: phones only let it start on a tap. */
export const houseAudio = (): KnightsAudio => sound ??= openKnightsAudio(() => ({ muted: settings().muted, volume: VOLUME })).audio;
