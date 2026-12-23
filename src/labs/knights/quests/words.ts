// src/labs/knights/quests/words.ts — the lab's own small sentences: rewards, weeks and where everyone is.
import { type Fit, type News, type RewardItem, type Whereabouts, QUESTS } from '../../../knights/quests';

export const weeks = (n: number): string => `${n} week${n === 1 ? '' : 's'}`;
export function rewardText(r: RewardItem): string {
  switch (r.kind) {
    case 'coins': return `${r.amount} coins`;
    case 'renown': return `${r.amount} renown`;
    case 'land': return r.amount === 1 ? '1 field' : `${r.amount} fields`;
    case 'knight': return r.amount === 1 ? 'a new knight' : `${r.amount} new knights`;
    case 'gear': return r.gear.name;
    case 'patron': return `a patron: ${r.patron}`;
  }
}
export const FIT_NAMES: Readonly<Record<Fit, string>> = { ideal: 'Ideal', good: 'Good', fair: 'Fair', poor: 'Poor' };
/** Under a portrait, where there is only room for `Away 5w`, and in full for a screen reader. */
export const whereText = (w: Whereabouts, full = false): string => (w.at === 'home' ? 'Home' : `${w.at === 'away' ? 'Away' : 'Hurt'} ${full ? `for ${weeks(w.weeks)}` : `${w.weeks}w`}`);
export function partyText([fewest, most]: readonly [number, number]): string {
  return fewest === most ? (most === 1 ? '1 knight' : `${most} knights`) : `${fewest} to ${most} knights`;
}
/** What changed on the board as the week turned. Titles can have commas in them, so they are kept apart by dots. */
export function boardNews(news: readonly News[]): string {
  const titles = (kind: 'arrived' | 'lapsed'): string[] => news.flatMap((n) => (n.kind === kind ? [QUESTS[n.questId].title] : []));
  const fresh = titles('arrived'), gone = titles('lapsed');
  return [fresh.length ? `New: ${fresh.join(' · ')}.` : '', gone.length ? `Too late for: ${gone.join(' · ')}.` : ''].filter(Boolean).join(' ') || 'Nothing new on the board this week.';
}

/** "Hurt for 3 weeks", or a line each when their traits make it differ. */
export function hurtLines(party: readonly { name: string; hurtWeeks?: number }[], usual: number): string[] {
  const each = party.map((k) => k.hurtWeeks ?? usual);
  return new Set(each).size === 1 ? [`Hurt for ${weeks(each[0]!)}`] : party.map((k, i) => `${k.name} hurt for ${weeks(each[i]!)}`);
}
