// src/knights/game/matters/knights.ts — what your own knights come to court about. Most of it is something you did,
// read from the long memory, and all of it goes back in.
import { feelingBetween, settled, tiesAmong } from '../../bonds';
import { taughtBy } from '../../captain';
import { atHome, giveXp, knightIn, overallOf, SEASON, turnOf, wageBill, type HouseKnight, type HouseState } from '../../house';
import { strength, why, type Fact } from '../../memory';
import { COMPETITIONS, type CompetitionId } from '../../tourney';
import { learns } from '../../people';
import { CONTRACT_WORDS, CONTRACTS } from '../../contracts';
import { saidSo } from '../ageing';
import { askOf, contractsEnding, lengthsOf, signed, termsFor } from '../contracts';
import { legsIn } from '../legs';
import type { Game } from '../systems';
import { doneTo, ignored, isFresh, lastCame, no, oneOf, PRICES, sided, TEMPER, the, wages, yes, type Answer, type Caller, type Matter } from './matter';

const home = (game: Game): HouseKnight[] => atHome(game.house);
const weigh = (game: Game, facts: readonly Fact[]): number => facts.reduce((n, f) => n + strength(f, turnOf(game.house)), 0);
const others = (game: Game, id: string): string[] => game.house.knights.filter((k) => k.id !== id).map((k) => k.id);
const titleOf = (id: string | undefined): string => (COMPETITIONS[id as CompetitionId]?.title ?? 'the tourney').replace(/^The /, 'the ');

/** The last main event they sat out, if they haven't been about it. */
const missed = (game: Game, id: string): Fact | undefined => [...doneTo(game, 'leftAtHome', id, 'leftOut')].reverse().find((f) => isFresh(game, f));
export const leftAtHome: Matter = {
  id: 'leftAtHome',
  callers: (game) => home(game).flatMap((k): Caller[] => {
    const f = missed(game, k.id), went = f?.other?.people.find((id) => knightIn(game.house, id));
    return f ? [{ who: k.id, pull: weigh(game, [f]), about: went ? [went] : [] }] : [];
  }),
  scene(game, { who, about: [went] }) {
    const k = the(game, who), rival = went === undefined ? null : the(game, went), event = titleOf(doneTo({ ...game, court: { ...game.court, came: {} } }, 'leftAtHome', who, 'leftOut').pop()?.about);
    const lesson: Answer = {
      say: 'Take a week with the best teacher I can find.', more: 'Learns a lot', away: { who: [who], title: 'A week of lessons' }, marks: [yes(who)],
      also: (g) => ({ ...g, house: giveXp(g.house, who, PRICES.teaching, 'a week of lessons', 'court') }), then: `${k.name} is packed before you finish the sentence. The teacher has asked for danger money.`,
    };
    return {
      says: rival ? oneOf(game, `You sent ${rival.name} to ${event}, and I stayed at home. I polished things. I have run out of things.`,
        `I heard about ${event} from ${rival.name}. All of it. Twice. I\u2019d have liked to be there myself.`) : `Nobody rode for us at ${event}. I was ready. I had my good boots on. I slept in them.`,
      answers: [
        ...(rival ? [{ say: `You\u2019re right. It should have been you, not ${rival.name}.`, marks: sided(who, went!), then: `${k.name} walks out taller. ${rival.name} was behind the door, which is thin.` },
          { say: `${rival.name} was the better choice.`, marks: sided(went!, who), then: `${k.name} nods for slightly too long, and goes to polish something that is already clean.` }]
          : [{ say: 'I had my reasons.', marks: [no(who)], then: `${k.name} waits to hear them. You both listen to the rain for a bit.` },
            { say: 'I got it wrong. Have this.', crowns: -wages(k, PRICES.sorry), marks: [yes(who)], then: `${k.name} counts it, twice, and forgives you about once.` }]),
        // Nobody learns anything new once they are past it (docs/knights/house.md).
        ...(learns(k.age) ? [lesson] : []),
      ],
      never: { warning: `${k.name} will take it as a no.`, then: `${k.name} stopped waiting for an answer about ${event}.`, marks: [ignored(who)] },
    };
  },
};

export const backPay: Matter = {
  id: 'backPay',
  // One of them speaks for everybody: whoever costs the most, so they have the most to say.
  callers(game) {
    const [k] = [...home(game)].sort((a, b) => b.wage - a.wage), facts = k ? doneTo(game, 'backPay', k.id, 'unpaid').filter((f) => isFresh(game, f)) : [];
    return k && facts.length && !game.house.knights.some((o) => o.id !== k.id && lastCame(game, 'backPay', o.id) > facts[facts.length - 1]!.turn) ? [{ who: k.id, pull: weigh(game, facts) }] : [];
  },
  scene(game, { who }) {
    const k = the(game, who), all = [who, ...others(game, who)];
    return {
      says: 'I speak for everybody. We weren\u2019t paid. Pudding was a drawing of a pudding. We would like to know what you mean to do about it.',
      answers: [
        { say: 'A bit extra for everybody, to say sorry.', crowns: -Math.max(8, Math.round(wageBill(game.house) * PRICES.share)), marks: [yes(...all)], then: 'There is cheering in the hall. Somebody has bought a real pudding and is showing people.' },
        { say: 'I\u2019ll sell the good candlesticks.', renown: -PRICES.silver, marks: [yes(...all)], then: 'Everybody gets a coin. The whole village has seen you at the market with a candlestick up each sleeve.' },
        { say: 'The purse was empty. That\u2019s all there is to it.', marks: [no(...all)], then: `${k.name} goes back to tell the others. You can hear them being told.` },
      ],
      never: { warning: 'Everybody will take it as a no.', then: `${k.name} told the others you had nothing to say about the wages.`, marks: [ignored(...all)] },
    };
  },
};

export const quarrel: Matter = {
  id: 'quarrel',
  callers: (game) => tiesAmong(home(game)).flatMap(({ a, b, feeling }): Caller[] =>
    (feeling === 'notSpeaking' && Math.max(lastCame(game, 'quarrel', a.id), lastCame(game, 'quarrel', b.id)) <= a.bond!.since ? [{ who: a.id, about: [b.id], pull: 1.5 }] : [])),
  scene(game, { who, about: [other] }) {
    const a = the(game, who), b = the(game, other), still = feelingBetween(a, b) === 'notSpeaking';
    return {
      says: still ? `Tell ${b.name} to pass the salt. I can\u2019t, we\u2019re Not Speaking. And tell ${b.name} that I\u2019m right. You don\u2019t need to know what about.`
        : `${b.name} and I are speaking again. We would still both like it settled that I was right.`,
      answers: [
        { say: `You\u2019re right, and I\u2019ll tell ${b.name} so.`, marks: sided(who, b.id), then: `${a.name} is delighted. ${b.name} passes the salt, a grain at a time.` },
        { say: `${b.name} is right.`, marks: sided(b.id, who), then: `${a.name} says that is fine. ${a.name} says it four more times on the way out.` },
        { say: 'Clear the big ditch together. Talk or don\u2019t.', ...(still ? { more: 'Ends the quarrel' } : {}), renown: PRICES.ditch, away: { who: [who, b.id], title: 'Clearing the big ditch' }, also: (g) => ({ ...g, house: { ...g.house, knights: settled(g.house.knights, who, b.id) } }),
          then: 'By noon they have agreed on one thing, and it is you. The ditch has never looked better.' },
      ],
      never: { warning: `${a.name} will take it as a no.`, then: `${a.name} is now Not Speaking to you either, but quietly.`, marks: [ignored(who)] },
    };
  },
};

export const tiredLegs: Matter = {
  id: 'tiredLegs', again: TEMPER.legsAgain,
  callers: (game) => home(game).flatMap((k): Caller[] => { const legs = legsIn(game, k.id); return legs === 'spent' || (legs === 'tired' && turnOf(game.house) - lastCame(game, 'tiredLegs', k.id) > TEMPER.fresh * 2) ? [{ who: k.id, pull: legs === 'spent' ? 1.6 : 0.8 }] : []; }),
  scene(game, { who }) {
    const k = the(game, who);
    return {
      says: oneOf(game, 'I can\u2019t feel my legs. I asked the horse, and the horse can\u2019t feel them either. Could we both have a week off?',
        'I fell asleep in the saddle, and nobody noticed until the horse went home. Could I have a week off?', 'My knees make a noise now. Two noises, and they don\u2019t agree. I\u2019d like a week off, please.'),
      answers: [
        { say: 'Go and lie down. Both of you.', away: { who: [who], title: 'A week off' }, marks: [yes(who)], then: `${k.name} is asleep before the door shuts. So is the horse, in the wrong bed.` },
        { say: 'Have a hot bath, on the house.', crowns: -wages(k, PRICES.bath), more: 'Less tired', marks: [yes(who)],
          also: (g) => ({ ...g, legs: { tiredness: { ...g.legs.tiredness, [who]: Math.max(0, (g.legs.tiredness[who] ?? 0) - PRICES.rest) } } }), then: `${k.name} comes out pink, wrinkled and nearly able to bend. The bath will need a rest.` },
        { say: 'I might still need you this week.', marks: [no(who)], then: `${k.name} salutes, and has to be helped to put the arm down again.` },
      ],
      never: { warning: `${k.name} will take it as a no.`, then: `${k.name} is still waiting to hear about that week off, standing up, to make a point.`, marks: [ignored(who)] },
    };
  },
};

export const plaque: Matter = {
  id: 'plaque',
  callers: (game) => home(game).flatMap((k): Caller[] => {
    const f = [...game.memory.facts].reverse().find((o) => o.what === 'won' && o.by.people.includes(k.id));
    return f && isFresh(game, f) && f.turn >= lastCame(game, 'plaque', k.id) ? [{ who: k.id, pull: weigh(game, [f]) / 2 }] : [];
  }),
  scene(game, { who }) {
    const k = the(game, who), rest = others(game, who);
    return {
      says: 'I\u2019ve been trying to be modest about winning. It isn\u2019t going well. I wondered if there could be a small plaque. With a light on it.',
      answers: [
        { say: 'You\u2019ve earned a plaque.', crowns: -wages(k, PRICES.plaque), renown: PRICES.plaqueRenown, marks: [yes(who)], then: `${k.name} stands beside it all day, in case anybody has questions.` },
        { say: 'Go and tell them all about it at the tavern.', renown: PRICES.tavernRenown, away: { who: [who], title: 'Telling the tavern about it' }, marks: [yes(who)], then: `${k.name} is on the third day of telling it. The horse has a speaking part now.` },
        ...(rest.length ? [{ say: 'We all won it. Everybody helped.', marks: [no(who), yes(...rest)], then: `The others cheer. ${k.name} claps too, very slowly, looking at you.` }] : [{ say: 'Winning is its own plaque.', marks: [no(who)], then: `${k.name} looks at the wall where it would have gone.` }]),
      ],
      never: { warning: `${k.name} will take it as a no.`, then: `${k.name} has made a plaque out of a plate. It is spelt wrong.`, marks: [ignored(who)] },
    };
  },
};

/** Every no, and every silence, since they last had it out with you. */
const noes = (game: Game, id: string): Fact[] => doneTo(game, 'enough', id, 'refused', 'unanswered');
export const enough: Matter = {
  id: 'enough',
  callers: (game) => home(game).flatMap((k): Caller[] => {
    const facts = noes(game, k.id), since = doneTo(game, 'enough', k.id, 'granted'), left = weigh(game, facts) - weigh(game, since);
    return facts.length >= TEMPER.enough && left >= TEMPER.enoughWeighs * 0.75 ? [{ who: k.id, pull: 2 + left }] : [];
  }),
  scene(game, { who }) {
    const k = the(game, who), friend = game.house.knights.find((o) => feelingBetween(k, o) === 'friends');
    const kept = why({ ...game.memory, facts: game.memory.facts.filter((f) => f.weight < 0) }, who, { house: game.house.colours }, turnOf(game.house), game.house.colours);
    return {
      says: `I\u2019ve kept a list. ${kept[0] ?? ''} That\u2019s only the top one. I\u2019m not angry. I\u2019m just reading it out.`,
      answers: [
        { say: 'You\u2019ve been badly treated. Let me put it right.', crowns: -wages(k, PRICES.amends), marks: [{ ...yes(who), weight: 2 }], then: `${k.name} tears up the list. There was a second copy, and that goes too.` },
        { say: 'I\u2019ll say sorry in front of the whole village.', renown: -PRICES.apology, marks: [{ ...yes(who), weight: 2 }], then: `You say it from the well. It echoes. ${k.name} asks you to do the last bit again.` },
        { say: 'It\u2019s my house, and those were my decisions.', marks: [{ ...no(who), weight: -2 }, ...(friend ? [no(friend.id)] : [])], then: `${k.name} writes that down too.${friend ? ` ${friend.name} was holding the pencil.` : ''}` },
      ],
      never: { warning: `${k.name} will add it to the list, twice.`, then: `${k.name}\u2019s list has gone on to a second page.`, marks: [{ ...ignored(who), weight: -2 }] },
    };
  },
};

export const thanks: Matter = {
  id: 'thanks',
  callers: (game) => home(game).flatMap((k): Caller[] => {
    const good = doneTo(game, 'thanks', k.id, 'granted'), bad = doneTo(game, 'thanks', k.id, 'refused', 'unanswered', 'leftOut', 'unpaid');
    return good.length >= TEMPER.thanks && weigh(game, good) > weigh(game, bad) && game.house.knights.length > 1 ? [{ who: k.id, pull: 1, about: learner(game, k.id) }] : [];
  }),
  scene(game, { who, about: [pupil] }) {
    const k = the(game, who), p = pupil === undefined ? null : the(game, pupil);
    return {
      says: oneOf(game, 'You\u2019ve been good to me, and it\u2019s making me uncomfortable. Is there something I could do for you?', 'I was brought up to pay people back. Mostly for hitting me, but I think it works for this as well.'),
      answers: [
        ...(p ? [{ say: `Teach ${p.name} everything you know.`, more: `${p.name} learns a lot, and will look up to ${k.name}`, away: { who: [who], title: `Teaching ${p.name}` }, marks: [yes(p.id)], also: (g: Game) => ({ ...g, house: lesson(g.house, p.id, k) }), then: `It takes ${k.name} a week. ${p.name} says it could have been a day without the stories.` }] : []),
        { say: 'Mind the stall on market day.', crowns: wages(k, PRICES.market), away: { who: [who], title: 'Minding the stall' }, then: `${k.name} sells everything, including the stall.` },
        { say: 'You owe me nothing.', marks: [yes(who)], then: `${k.name} goes a bit red, and has to go and look at a horse.` },
      ],
      never: { warning: `${k.name} will stop asking.`, then: `${k.name} was going to offer to do something nice, and has gone fishing instead.` },
    };
  },
};

/** They have told everybody this is their last season. They go when it ends whatever you say, so this is only about how. */
export const lastSeason: Matter = {
  id: 'lastSeason',
  callers: (game) => saidSo(game).filter((k) => home(game).includes(k)).map((k): Caller => ({ who: k.id, ends: true, about: learner(game, k.id) })),
  scene(game, { who, about: [pupil] }) {
    const k = the(game, who), p = pupil === undefined ? null : the(game, pupil);
    return {
      // Two can say so on one morning, and they shouldn't both have bought a chair.
      says: saidSo(game)[0]?.id === who ? 'One more season, and then I\u2019m stopping. I\u2019ve bought a chair. I wanted you to hear it from me, and not from the chair.'
        : 'This is my last season. My knees voted, and it wasn\u2019t close. I wanted to tell you myself.',
      answers: [
        { say: 'We\u2019ll see you off properly. Cake and everything.', crowns: -wages(k, PRICES.farewell), renown: PRICES.farewellRenown, marks: [yes(who)], then: `${k.name} says there\u2019s no need for a fuss, and hands you a list of what sort of fuss.` },
        ...(p ? [{ say: `Teach ${p.name} what you know, while we have you.`, more: `${p.name} learns a lot, and will look up to ${k.name}`, away: { who: [who], title: `Teaching ${p.name}` }, marks: [yes(p.id)],
          also: (g: Game) => ({ ...g, house: lesson(g.house, p.id, k) }), then: `${k.name} starts with how to fall off. ${p.name} turns out to know that part.` }] : []),
        { say: 'I\u2019m telling the whole county. They\u2019ll come to see you.', renown: PRICES.countyRenown, marks: [no(who)], then: `There are posters. ${k.name} asked for a quiet word, and has got a parade.` },
      ],
      never: { warning: `${k.name} will ride out the season and go, all the same.`, then: `${k.name} told the horse instead. The horse took it well.` },
    };
  },
};
/** A week of teaching. Whoever was taught looks up to their teacher from now on. */
function lesson(h: HouseState, pupil: string, { id, name }: HouseKnight): HouseState {
  const taught = giveXp(h, pupil, PRICES.lesson, `taught by ${name}`, 'court');
  return { ...taught, knights: taughtBy(taught.knights, pupil, id, turnOf(h)) };
}

/**
 * Their contract ends this season and nobody has signed another. Each comes once while the talks are open, and whoever hasn't by the
 * last week gets in then. Every length, and leaving the release price out, is on their own page.
 */
export const contract: Matter = {
  id: 'contract', again: 0,
  callers: (game) => contractsEnding(game).filter((k) => home(game).includes(k) && turnOf(game.house) - lastCame(game, 'contract', k.id) >= SEASON.weeks - CONTRACTS.talks + 1)
    .map((k): Caller => ({ who: k.id, pull: 3 + overallOf(k) / 100, ...(game.house.week === SEASON.weeks ? { ends: true } : {}) })),
  scene(game, { who }) {
    const k = the(game, who), ask = askOf(game, k), owing = game.house.owed > 0;
    if (!ask) {
      return {
        says: 'My contract ends with the season, and I won\u2019t be signing another. I thought you should hear it from me. I did practise saying it nicely.',
        answers: [
          { say: 'You\u2019ve been badly treated. Let me put it right.', crowns: -wages(k, PRICES.amends), marks: [{ ...yes(who), weight: 2 }], then: `${k.name} looks at the purse, and then at you, and says they\u2019ll think about it. Ask again before the season ends.` },
          { say: 'I\u2019ll say sorry in front of the whole village.', renown: -PRICES.apology, marks: [{ ...yes(who), weight: 2 }], then: `You say it from the well. ${k.name} listens from an upstairs window, with the bag half unpacked.` },
          { say: 'Then I hope they feed you.', marks: [no(who)], then: `${k.name} hopes so too. They have already asked about the pies.` },
        ],
        never: { warning: `${k.name} will go all the same.`, then: `${k.name} never got to tell you why, and has told everybody else.`, marks: [ignored(who)] },
      };
    }
    // Longest first. A house that owes wages can only talk.
    const offers = owing ? [] : [...new Set([Math.min(2, Math.max(...lengthsOf(k))) as 1 | 2, 1 as const])].map((n): Answer => {
      const t = termsFor(game, k, n, true)!;
      return { say: n === 1 ? 'Stay one more season.' : 'Stay two more seasons.', crowns: -t.fee, more: `${t.wage} crowns a week, ${t.wage === k.wage ? 'the same as now' : `now ${k.wage}`}. Release price ${t.contract.release}`, also: (g) => signed(g, the(g, who), t),
        then: `${k.name} signs with a flourish, and then has to ask for another page, because of the flourish. ${CONTRACT_WORDS.seasons(n)} at ${t.wage} crowns a week.` };
    });
    return {
      says: oneOf(game, 'My contract ends with the season. I\u2019d like to know if I should be buying curtains.', 'I\u2019ve read my contract. All of it. It stops at the end of this season, quite suddenly, in the middle of a word.',
        `When this season ends I can go where I like. ${ask.houses ? `${ask.houses === 1 ? 'One house has' : `${ask.houses} houses have`} been asking how I take my porridge.` : 'Nobody has asked me anywhere, but I could go and stand about.'}`),
      answers: [...offers, { say: 'I haven\u2019t made up my mind about you.', marks: [no(who)], then: `${k.name} nods, and goes to stand somewhere you can see them. You have until the season ends.` },
        ...(offers.length ? [] : [{ say: 'I\u2019ll pay everybody first, and then we\u2019ll talk.', renown: -PRICES.mended, then: `${k.name} says that is a good order to do it in.` }])],
      never: { warning: `${k.name} will take it as a no. The contract still ends with the season.`, then: `${k.name} is still waiting to hear about a new contract.`, marks: [ignored(who)] },
    };
  },
};

/** Whoever is worst and can still learn, if anybody can. */
const learner = (game: Game, than: string): string[] => game.house.knights.filter((k) => k.id !== than && learns(k.age)).sort((a, b) => overallOf(a) - overallOf(b)).slice(0, 1).map((k) => k.id);
