// Measurements from the completed competition. Do not reroll a draw to estimate who was actually there.
import { enter, fieldFor, isPassing, isStranger, numbersOf, rivalHouses, suitability, type Competition, type Offer } from '../../src/knights/tourney';
import { SEASON } from '../../src/knights/house';
import { runTrial } from './difficultyRun';
import type { Gone } from './gameBots';

const empty = () => ({ riders: 0, named: 0, wanderers: 0, masked: 0, ratingSum: 0 });
type Counts = ReturnType<typeof empty>;

/** Count each distinct rival once per event, even when two of ours meet the same rider. */
export function opposition({ offer, entrants, mine, bouts }: Pick<Competition, 'offer' | 'entrants' | 'mine' | 'bouts'>) {
  const numbers = numbersOf(offer), met = new Set<string>(), drawn = empty(), faced = empty();
  for (const { left, right } of bouts) {
    if (mine.includes(left)) met.add(right);
    if (mine.includes(right)) met.add(left);
  }
  for (const e of entrants) {
    if (mine.includes(e.id)) continue;
    const rating = suitability(numbers, e);
    // A field contest has a single simultaneous round and no pairwise bout records.
    const played = numbers.shape === 'contest' || met.has(e.id);
    for (const row of played ? [drawn, faced] : [drawn]) {
      row.riders++;
      row.ratingSum += rating;
      if (isStranger(e)) row.masked++;
      else if (isPassing(e)) row.wanderers++;
      else row.named++;
    }
  }
  return { drawn, faced };
}

export function totalOpponents(rows: readonly Counts[]): Counts {
  const out = empty();
  for (const row of rows) for (const key of Object.keys(out) as (keyof Counts)[]) out[key] += row[key];
  return out;
}

/** The first Monday precedes play. The very last settlement is in the returning game. */
export function debtAndLosses(mondays: readonly number[], closing: number, gone: readonly Gone[]) {
  const days = SEASON.weeks;
  if (!mondays.length || mondays.length % days) throw Error('Expected complete seasons of payroll observations');
  const settled = [...mondays.slice(1), closing];
  let lostToDate = 0, owingWeeksToDate = 0;
  return Array.from({ length: settled.length / days }, (_, i) => {
    const season = i + 1, end = season * days;
    const owingWeeks = settled.slice(end - days, end).filter(n => n > 0).length;
    const lost = gone.filter(g => g.lost && g.season === season).length;
    lostToDate += lost;
    owingWeeksToDate += owingWeeks;
    return { lost, lostToDate, owed: settled[end - 1]!, owingWeeks, owingWeeksToDate, owingToDate: owingWeeksToDate / end };
  });
}

/** A known draw changes at +4.5 for both named riders and stand-ins. Compare with a fixed target outside the trial. */
export function verifyFieldOverlay() {
  const house = 'lastlight-teal', houses = rivalHouses(1, 1, house);
  const offer: Offer = { season: 10, week: 4, competition: 'quarterday', seed: 1, id: 'probe' };
  const { level, riders } = numbersOf(offer), places = riders - 1;
  const mine = { ...houses[0]!.riders[0]!, id: 'mine', house } as const;
  for (const rivals of [houses, []]) {
    const base = fieldFor(offer, rivals, places, house);
    const raised = fieldFor({ ...offer, hosted: { level: level + 4.5, title: '', pitch: '', prizes: [] } }, rivals, places, house);
    if (JSON.stringify(base) === JSON.stringify(raised)) throw Error('Choose a probe seed that changes the field');
    for (const arm of ['control', 'field', 'selection', 'both'] as const) {
      const expected = arm === 'field' || arm === 'both' ? raised : base;
      runTrial({ curve: 'capped', arm }, () => {
        const preview = fieldFor(offer, rivals, places, house);
        if (JSON.stringify(preview) !== JSON.stringify(expected)) throw Error('Check the difficulty overlay for ' + arm);
        const actual = enter(offer, { house, crowns: 1000, renown: 100 }, [mine], rivals);
        if (!actual.ok) throw Error(actual.message);
        const drawn = actual.competition.entrants.filter(e => e.id !== mine.id);
        if (drawn.length !== preview.length || !preview.every(e => drawn.some(r => r.id === e.id && r.name === e.name))) {
          throw Error('Preview disagrees with entry for ' + arm);
        }
      });
    }
  }
}
