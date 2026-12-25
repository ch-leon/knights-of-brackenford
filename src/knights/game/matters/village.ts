// src/knights/game/matters/village.ts — small matters from the village. Nobody will ever call them important, but one of
// your knights is always in the middle of it, and they remember who you backed.
import type { VillagerId } from '../../court';
import { isFamilyId } from '../../families';
import { rating } from '../../tourney';
import { atHome } from '../../house';
import { ignored, no, pickHome, PRICES, sided, the, yes, type Mark, type Matter } from './matter';

/** One of yours has done something. Pay for it, make them put it right, or stand by them. */
interface Complaint {
  id: 'turnip' | 'snoring' | 'bellRope'; who: VillagerId; crowns: number;
  says(knight: string): string;
  pay: readonly [say: string, then: (knight: string) => string];
  mend: readonly [say: (knight: string) => string, title: string, then: (knight: string) => string];
  back: readonly [say: (knight: string) => string, then: (knight: string) => string];
  never: string;
}
const complaint = (c: Complaint): Matter => ({
  id: c.id, silly: true,
  callers: (game) => { const about = pickHome(game, c.id, 1); return about.length ? [{ who: c.who, about }] : []; },
  scene(game, { about: [id] }) {
    // Farmer Hobb is one of the families, and remembers it as they do.
    const { name } = the(game, id), farmer = (how: (...who: string[]) => Mark): Mark[] => (isFamilyId(c.who) ? [how(c.who)] : []);
    return {
      says: c.says(name),
      answers: [
        { say: c.pay[0], crowns: -c.crowns, then: c.pay[1](name) },
        { say: c.mend[0](name), renown: PRICES.mended, away: { who: [id!], title: c.mend[1] }, marks: [no(id!), ...farmer(yes)], then: c.mend[2](name) },
        { say: c.back[0](name), renown: -PRICES.backed, marks: [yes(id!), ...farmer(no)], then: c.back[1](name) },
      ],
      never: { warning: 'The village will think less of you.', then: c.never, renown: -PRICES.backed },
    };
  },
});

export const turnip = complaint({
  id: 'turnip', who: 'hobb', crowns: PRICES.turnip,
  says: (k) => `${k} jousted my turnip. The big one. I had been growing it for the fair. It had a name, and I\u2019m not ready to say it.`,
  pay: ['Here\u2019s the price of a turnip. A big one.', () => 'Farmer Hobb takes the money and a moment. Then he takes the turnip home, in a very small cart.'],
  mend: [(k) => `${k} will dig you a new bed for it.`, 'Digging for turnips', (k) => `${k} digs all week, and says nothing, loudly.`],
  back: [(k) => `If ${k} says it moved, it moved.`, (k) => `${k} is touched. Farmer Hobb tells everybody at market, and some of them grow turnips too.`],
  never: 'Farmer Hobb waited all week with half a turnip, then told the whole market about it.',
});
export const snoring = complaint({
  id: 'snoring', who: 'maud', crowns: PRICES.shutters,
  says: (k) => `It\u2019s ${k}\u2019s snoring. I live across the green. My hens have started laying in time with it.`,
  pay: ['I\u2019ll buy you some thicker shutters.', (k) => `Maud sleeps for the first time since ${k} moved in. So do the hens, which is a problem of its own.`],
  mend: [(k) => `${k} can do night watch this week, on the far hill.`, 'Night watch on the far hill', (k) => `It is quiet on the green. The far hill has complained about ${k}.`],
  back: [(k) => `That isn\u2019t snoring. ${k} is guarding you.`, (k) => `${k} is very moved, and sleeps like a baby. A large one, with a cold.`],
  never: 'Maud gave up waiting and wrote a song about the snoring. It is catchy.',
});
export const bellRope = complaint({
  id: 'bellRope', who: 'agnes', crowns: PRICES.rope,
  says: (k) => `${k} has hung wet washing on the bell rope again. On Sunday I rang for prayers and got a sock in the eye.`,
  pay: ['Let me buy the chapel a new rope.', () => 'Sister Agnes hangs the new rope. The old one is a washing line now, and everybody pretends that it always was.'],
  mend: [(k) => `${k} can ring the bell by hand this week.`, 'Ringing the chapel bell', (k) => `${k} rings it every hour. By Thursday ${k} answers every question with "What?"`],
  back: [(k) => `${k} has very clean socks. That\u2019s close to holy.`, (k) => `${k} hangs up a second sock, to celebrate. Sister Agnes is praying for you, by name, quite hard.`],
  never: 'Sister Agnes read out the names of everybody who hadn\u2019t answered her. It was just you.',
});

export const portrait: Matter = {
  id: 'portrait', silly: true,
  callers(game) { const best = [...atHome(game.house)].sort((a, b) => rating(b) - rating(a)).slice(0, 2).map((k) => k.id); return best.length === 2 ? [{ who: 'quill', about: best }] : []; },
  scene(game, { about: [one, two] }) {
    const a = the(game, one), b = the(game, two), paint = (k: typeof a, o: typeof a) => ({
      say: `Paint ${k.name}.`, crowns: -PRICES.portrait, renown: PRICES.portraitRenown, marks: sided(k.id, o.id), then: `It has ${k.name}\u2019s hat and somebody else\u2019s face. ${k.name} loves it. ${o.name} has asked what the leftover paint is for.`,
    });
    return {
      says: `I paint heroes. I have room on the canvas for one, and paint for most of one. ${a.name} or ${b.name}? They are both outside, standing in profile.`,
      answers: [paint(a, b), paint(b, a), { say: 'No heroes today, thank you.', marks: [no(a.id, b.id)], then: 'Master Quill paints the wall on his way out. Outside, two people slowly stop standing in profile.' }],
      never: { warning: `${a.name} and ${b.name} will both take it as a no.`, then: `Master Quill got tired of waiting and painted the goose. ${a.name} and ${b.name} went to look at it, together, in silence.`, marks: [ignored(a.id, b.id)] },
    };
  },
};

export const wedding: Matter = {
  id: 'wedding', silly: true,
  callers: (game) => { const about = pickHome(game, 'wedding', 1); return about.length ? [{ who: 'joan', about }] : []; },
  scene(game, { about: [id] }) {
    const { name } = the(game, id);
    return {
      says: `My niece is getting married, and she wants a knight there, to look nice by the cake. She has asked for ${name}. I said I\u2019d try.`,
      answers: [
        { say: `${name} would be honoured.`, renown: PRICES.wedding, away: { who: [id!], title: 'Looking nice at a wedding' }, marks: [yes(id!)], then: `${name} looks nice by the cake, cries at the vows, and is asked back for the christening.` },
        { say: 'Send her a cheese from all of us.', crowns: -PRICES.cheese, then: 'The cheese is given a chair. Everybody agrees that it behaved better than the uncles.' },
        { say: `I can\u2019t spare ${name}, or a cheese.`, renown: -PRICES.mended, marks: [no(id!)], then: `${name} had already ironed a shirt. Supper is soup tonight. It is mostly soup.` },
      ],
      never: { warning: 'The kitchen will take it as a no.', then: 'Joan stopped waiting to hear about the wedding. Supper has been turnip ever since.', renown: -PRICES.mended },
    };
  },
};

export const gooseBed: Matter = {
  id: 'gooseBed', silly: true,
  callers(game) { const [who, about] = pickHome(game, 'gooseBed', 2); return who && about ? [{ who, about: [about] }] : []; },
  scene(game, { who, about: [other] }) {
    const a = the(game, who), b = the(game, other);
    return {
      says: `A goose has moved in under my bed. I\u2019d like to keep her. ${b.name} sleeps in the next one, and has been bitten twice, and is being very unfair about it.`,
      answers: [
        { say: 'The goose stays.', marks: sided(who, b.id), then: `${a.name} has knitted her a hat. ${b.name} sleeps on top of the wardrobe.` },
        { say: 'The goose goes.', marks: sided(b.id, who), then: `${a.name} walks her to the pond, and walks back alone, the long way, in the rain.` },
        { say: 'I\u2019ll have a little house built for her.', crowns: -PRICES.gooseHouse, marks: [yes(who)], then: 'She has a door, a roof and a bell. She rings it for service.' },
      ],
      never: { warning: `${a.name} will take it as a no.`, then: `Nobody decided about the goose, so the goose did. She has ${b.name}\u2019s bed now.`, marks: [ignored(who, b.id)] },
    };
  },
};
