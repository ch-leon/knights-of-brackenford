// src/knights/people/earned.ts — names a knight earns by what they do, and what they have to do for each.
//
// The house keeps a count of each knight's deeds and offers a name when there are enough. The player says
// whether it sticks. To add one, add a row: any of its `deeds` counts towards `times`.
//
// Writing one: a name follows "Torra" or "Dame Torra Flint", so it starts with "the" or "of". `because` is
// said on the day they earn it: `{name}` is the knight, call them "they", and it has to be fair for anybody.
// Losing isn't always falling off, so don't say it was. Tone: docs/hub/tone.md, in armour.
import type { QuestId } from '../quests/content';
import type { CompetitionId } from '../tourney/content';

/** Something worth counting. `lost` is finishing anywhere but first. The three about jousts come from the knight's record. */
export type Deed =
  | `won:${CompetitionId}` | `lost:${CompetitionId}` | `did:${QuestId}` | `failed:${QuestId}`
  | 'hurt' | 'unpaid' | 'failed-quest' | 'oath-kept' | 'oath-broken' | 'joust-won' | 'joust-lost' | 'unhorsing';
/** How often a knight has done each. Anything missing is never. */
export type Deeds = Readonly<Partial<Record<Deed, number>>>;

export interface EarnedName { id: string; name: string; deeds: readonly Deed[]; times: number; because: string }

/** Rarest first: when a knight has earned several, the player is asked about the first. */
export const EARNED_NAMES = [
  // ── Competitions ─────────────────────────────────────────────────────────
  { id: 'goats', name: 'of the Many Goats', deeds: ['won:grand'], times: 1, because: '{name} won the Grand Tourney. There are already four goats called {name}, and one of them bites.' },
  { id: 'unmasker', name: 'the Unmasker', deeds: ['won:stranger'], times: 1, because: '{name} beat the Masked Stranger. Nobody is saying who was under the mask, but there will be no bread tomorrow.' },
  { id: 'toll', name: 'the Toll Collector', deeds: ['won:ogre'], times: 1, because: '{name} held the ogre\'s bridge against all comers. The ogre has written them a reference.' },
  { id: 'unbudged', name: 'the Unbudged', deeds: ['won:bridge'], times: 1, because: '{name} held the bridge against all five, then asked if that was everybody.' },
  { id: 'immovable', name: 'the Immovable', deeds: ['won:heavies'], times: 1, because: '{name} won the Immovable Cup. They have put it on a high shelf, and nobody can move that either.' },
  { id: 'roses', name: 'of the Unharmed Roses', deeds: ['won:garden'], times: 1, because: '{name} won the Duke\'s Garden Party without touching a petal. The head gardener wept.' },
  { id: 'ironed', name: 'the Well-Ironed', deeds: ['won:banners'], times: 2, because: '{name} has won the Clash of Banners twice. Their banner has never had a crease in it.' },
  { id: 'mantelpiece', name: 'of the Full Mantelpiece', deeds: ['won:quarterday'], times: 2, because: '{name} has won two Quarter-Day cups. One of them is holding the door open.' },
  { id: 'cheese', name: 'the Big Cheese', deeds: ['won:cheese'], times: 2, because: '{name} has won two cheeses the size of a squire. The squire has asked everyone to stop measuring.' },
  { id: 'last-word', name: 'the Last Word', deeds: ['won:grudge'], times: 2, because: '{name} has settled two matters of honour and had the last word both times. It was "hat".' },
  { id: 'advocate', name: 'the Goose\'s Advocate', deeds: ['won:goose'], times: 2, because: '{name} has won two trials by joust. The goose now asks for them by name.' },
  { id: 'hedge', name: 'of the Hedge', deeds: ['won:neighbours'], times: 2, because: '{name} has won the same argument about the same hedge twice. It is an ordinary hedge.' },
  { id: 'boots', name: 'the Former Beginner', deeds: ['won:novices'], times: 1, because: '{name} won the Squeaky Boots Cup, and has been asked to give the boots back.' },
  { id: 'nearly-grand', name: 'the Nearly Grand', deeds: ['lost:grand'], times: 2, because: '{name} has almost won the Grand Tourney twice. "Almost" is doing a lot of work there.' },
  { id: 'apprentice', name: 'the Baker\'s Apprentice', deeds: ['lost:stranger'], times: 2, because: '{name} lost to the Masked Stranger twice, and came home both times smelling of fresh bread.' },
  { id: 'hat', name: 'of the Terrible Hat', deeds: ['lost:grudge'], times: 2, because: '{name} has defended that hat twice and lost twice. It is now officially a terrible hat.' },
  { id: 'pigs', name: 'of the Pigs', deeds: ['lost:pigfair'], times: 3, because: '{name} has been beaten at the Pig Fair three times. The pigs have started saving them a place.' },
  { id: 'pie', name: 'the Bottomless', deeds: ['won:pies'], times: 1, because: '{name} won the Great Pie-Off. They have asked what is for supper.' },
  { id: 'dragon-dash', name: 'the Barely Aboard', deeds: ['won:dragons'], times: 1, because: '{name} won the Dragon Dash, mostly while sitting on the dragon.' },
  { id: 'verse', name: 'of the Ninth Verse', deeds: ['won:poetry'], times: 1, because: '{name} won the Poetry Slam. There were only meant to be four verses.' },
  { id: 'hat-shoot', name: 'the Milliner\'s Friend', deeds: ['won:hats'], times: 2, because: '{name} has won the Hat Shoot twice. Every hat shop in the county has sent flowers.' },
  { id: 'vegetables', name: 'of the Thrown Turnip', deeds: ['lost:poetry'], times: 2, because: '{name} has read their poems out loud twice. The second time, the crowd came with turnips.' },
  // ── Quests ───────────────────────────────────────────────────────────────
  { id: 'plus-one', name: 'the Dragon\'s Plus-One', deeds: ['did:dragonWedding'], times: 1, because: '{name} was such a good guest that the dragons have sent an invitation to the christening. It is still smoking.' },
  { id: 'napkin', name: 'of the Perfect Napkin', deeds: ['did:duchess'], times: 1, because: '{name} folded a napkin into a swan in front of four bishops. One of the bishops has kept it.' },
  { id: 'hat-finder', name: 'of the Rescued Hat', deeds: ['did:griffin'], times: 1, because: '{name} brought back the miller\'s hat. The miller tells everyone, and lifts the hat each time to prove it.' },
  { id: 'giant', name: 'the Giant\'s Alarm Clock', deeds: ['did:giant'], times: 1, because: '{name} woke the giant on the north road. It has asked for the same again next spring.' },
  { id: 'silly-wars', name: 'of the Silly Wars', deeds: ['did:geese', 'did:siege', 'did:trolls', 'did:duke', 'did:barrow', 'did:pies'], times: 3, because: '{name} has won three wars, and can\'t explain any of them to their mother.' },
  { id: 'wardrobe', name: 'the Wardrobed', deeds: ['failed:siege'], times: 1, because: '{name} was hit by a wardrobe during a siege. It was a good wardrobe. Everyone says so.' },
  { id: 'cake', name: 'of the Cake', deeds: ['failed:champion'], times: 1, because: '{name} went through a wedding cake in front of two families. Both said it was the best part.' },
  { id: 'goose-bitten', name: 'the Goose-Bitten', deeds: ['failed:geese'], times: 1, because: '{name} still won\'t say what happened at the ford. They have gone off feather pillows.' },
  { id: 'holes', name: 'of the Eleven Holes', deeds: ['failed:cheese'], times: 1, because: '{name} dug eleven holes looking for treasure. The village is thinking of planting trees in them.' },
  { id: 'scenic', name: 'the Scenic Route', deeds: ['failed-quest'], times: 5, because: '{name} has come home from five quests with nothing but a limp and some very nice views.' },
  // ── A life in the saddle, and out of it ──────────────────────────────────
  { id: 'tiresome', name: 'the Tiresome', deeds: ['joust-won'], times: 30, because: '{name} has won thirty jousts. The other riders have asked, quite politely, for a go.' },
  { id: 'unseater', name: 'the Unseater', deeds: ['unhorsing'], times: 12, because: '{name} has put twelve riders on the ground. The ground has started to expect it.' },
  { id: 'good-sport', name: 'the Good Sport', deeds: ['joust-lost'], times: 25, because: '{name} has lost twenty-five jousts and shaken hands after every one. They have a lovely handshake now.' },
  { id: 'regular', name: 'of the Usual Bed', deeds: ['hurt'], times: 5, because: '{name} has been hurt five times. The infirmary has put their name on a bed, and on a mug.' },
  { id: 'waiting', name: 'the Still Waiting', deeds: ['unpaid'], times: 4, because: '{name} has gone four weeks without their full wages. They aren\'t angry. They have just written it down.' },
  { id: 'small-print', name: 'of the Small Print', deeds: ['oath-kept'], times: 2, because: '{name} asked for one thing in writing, and has had it for two seasons. They read it out at breakfast.' },
  { id: 'wronged', name: 'the Wronged', deeds: ['oath-broken'], times: 3, because: '{name} has been let down three times, and has a list. You are all of it.' },
] as const satisfies readonly EarnedName[];

export type EarnedNameId = (typeof EARNED_NAMES)[number]['id'];

/** Every name these deeds have earned, rarest first. */
export const earnedBy = (deeds: Deeds): readonly (EarnedName & { id: EarnedNameId })[] =>
  EARNED_NAMES.filter((n) => (n.deeds as readonly Deed[]).reduce((sum, d) => sum + (deeds[d] ?? 0), 0) >= n.times);

/** "Torra the Unbudged". Just "Torra" for somebody who hasn't got a byname yet. */
export const knownAs = ({ name, byname }: { name: string; byname?: string }): string => (byname ? `${name} ${byname}` : name);
