// src/knights/ui/settings.ts — what this device remembers for every house: the text size, for now.
import { browserStorage } from '../../core/storage/local';
import type { TextSize } from '../../core/state';
import { applyTextSize, textSizeOf } from '../../ui/textSize';

const KEY = 'brackenford-settings';
export interface Settings { textSize: TextSize }

export function settings(): Settings {
  try { return { textSize: textSizeOf((JSON.parse(browserStorage()?.getItem(KEY) ?? '{}') as Partial<Settings> | null)?.textSize) }; } catch { return { textSize: 'normal' }; }
}
export function setTextSize(textSize: TextSize): void {
  applyTextSize(textSize);
  try { browserStorage()?.setItem(KEY, JSON.stringify({ ...settings(), textSize })); } catch { /* It still holds until the page closes. */ }
}
