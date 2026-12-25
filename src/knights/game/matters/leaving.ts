// src/knights/game/matters/leaving.ts — a furious family comes to say so before they go. Nobody leaves over their mood without it.
import { DUES, ESTATE_WORDS, LEAVING } from '../../estate';
import { FAMILIES, FAMILY_WORDS, isFamilyId, type FamilyId } from '../../families';
import { SEASON, turnOf } from '../../house';
import { fedUp, hearThem, setDues, whyNotDues } from '../estate';
import { minds, settlerIn, turnAway, wouldTake } from '../families';
import { moodOf } from '../moods';
import type { Game } from '../systems';
import { ignored, yes, type Answer, type Matter } from './matter';

/** The worst of it, as they would put it themselves. */
function worst(game: Game, id: FamilyId): string {
  const [first] = moodOf(game, id).reasons.filter((r) => r.points < 0), text = first?.text ?? '';
  if (text.includes('heavy dues')) return 'It\u2019s the dues. We\u2019ve counted it every way there is, and there\u2019s nothing left over.';
  if (text.includes('hungry')) return 'There was nothing in the bowls this winter. You had horses eating better.';
  if (text.includes('barn')) return 'It\u2019s a barn. We\u2019ve been very polite about it being a barn.';
  if (text.includes('can\u2019t stand')) return 'It\u2019s the neighbours. We won\u2019t say which. You know which.';
  return 'We asked, and we were told no, and we have good memories.';
}

export const askLeave: Matter = {
  id: 'askLeave',
  // One a morning. They only come once, so they don't wait for a quiet week.
  callers: (game) => fedUp(game).slice(0, 1).map((who) => ({ who, ends: true })),
  stands: (game, { who }) => isFamilyId(who) && !!settlerIn(game, who) && game.estate.warned[who] === undefined,
  scene(game, { who }) {
    if (!isFamilyId(who)) throw new Error(`No family called ${who}`);
    const f = FAMILIES[who], { dues } = game.estate, less = dues === 'heavy' ? 'fair' : 'light', lord = wouldTake(game, who)?.lord ?? null, felt = minds(game, who), goes = [ESTATE_WORDS.goesTo(lord), ...FAMILY_WORDS.minds(felt.badly.map((o) => FAMILIES[o]), felt.gladly.map((o) => FAMILIES[o]))].join('. '), turn = turnOf(game.house);
    const last = Math.ceil((turn + LEAVING.notice) / SEASON.weeks) === game.house.season ? 'this season' : 'next season';
    const lower: Answer[] = dues !== 'light' && who !== 'hobb' && whyNotDues(game) === null && settlerIn(game, who)!.plot
      ? [{ say: `Then everybody pays less. ${less === 'fair' ? 'Fair' : 'Light'} dues, from today.`, more: `${DUES.rate[less]} crowns a plot instead of ${DUES.rate[dues]}, for every family`, marks: [yes(who)], also: (g) => { const done = setDues(hearThem(g, who), less); return done.ok ? done.game : g; }, then: 'They go home to tell the others, and by supper everybody has heard. Two of them wave.' }] : [];
    return {
      says: `${worst(game, who)} We\u2019ll see ${last} out. Then we\u2019re off, unless something changes.`,
      answers: [
        ...lower,
        { say: 'Let me put it right.', crowns: -LEAVING.amends, marks: [{ ...yes(who), weight: 3 }], also: (g) => hearThem(g, who), then: 'They count it twice, in front of you. Then somebody goes to unpack the good pan.' },
        { say: 'Then go. The road\u2019s that way.', more: goes, also: (g) => turnAway(g, who, 'unhappy'), then: 'The cart was already packed. They had only come in to be polite.' },
      ],
      never: { warning: ESTATE_WORDS.packing(f.name, last), then: `${f.name[0]!.toUpperCase()}${f.name.slice(1)} came to say they are leaving when ${last} ends, and nobody was there to hear it.`, marks: [ignored(who)], also: (g) => hearThem(g, who) },
    };
  },
};
