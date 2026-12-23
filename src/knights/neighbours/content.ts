// src/knights/neighbours/content.ts — the seven neighbours, and every letter they send.
//
// Each neighbour has one strong opinion, and it is the clue to answering them: side with it and they warm
// to you. A letter can use {knight} and {rider} (yours and theirs, in the joust it is about), {title} (the
// competition) and, in an offer, {knight} and {price}. Every letter has one answer that costs nothing.
import type { Feeling, Letter } from './types';

export const NEIGHBOURS = {
  soup: { name: 'Lady Ottoline Marrowfat', opinion: 'There is no trouble that soup can\'t fix.' },
  hedge: { name: 'Lord Hubert Grubb', opinion: 'Every hedge in the valley is his, including yours.' },
  cows: { name: 'Lady Prudence Catchpole', opinion: 'Cows beat horses at everything, jousting included.' },
  noon: { name: 'Lord Fabian Lull', opinion: 'Nothing good has ever happened before noon.' },
  bills: { name: 'Lady Wilhelmina Strake', opinion: 'Everything should be counted, written down and sent as a bill.' },
  moon: { name: 'Lord Barnaby Oddwick', opinion: 'The moon is up to something.' },
  blunt: { name: 'Lady Euphemia Blunt', opinion: 'Politeness is lying with a hat on.' },
} as const satisfies Record<string, { name: string; opinion: string }>;
export type NeighbourId = keyof typeof NEIGHBOURS;
export const NEIGHBOUR_IDS = Object.keys(NEIGHBOURS) as NeighbourId[];

export const FEELING_NAMES: Readonly<Record<Feeling, string>> = { feud: 'Feud', frosty: 'Frosty', civil: 'Civil', friendly: 'Friendly', friend: 'Friend' };

export const LETTERS = {
  // ── Lady Ottoline Marrowfat, who believes in soup ────────────────────────
  'soup-sample': { from: 'soup', on: 'quiet',
    text: 'I hear your roof leaks, your purse is thin and one of your knights has a cough. I enclose soup. Kindly tell me which of the three it fixed.',
    answers: [
      { say: 'All three. We poured some on the roof.', then: 'She has written "ROOFS" in her recipe book and underlined it twice.', feeling: 2 },
      { say: 'The cough. The roof is still a roof.', then: 'She is sending a thicker one for the roof.', feeling: 1 },
      { say: 'It arrived as a wet envelope.', then: 'She blames the envelope. She also blames you.', feeling: -1 },
    ] },
  'soup-judge': { from: 'soup', on: 'quiet', after: 'soup-sample',
    text: 'I am holding a soup contest and need a judge of good character. Failing that, you. There is one entrant. It is me. The prize fund wants 20 crowns.',
    answers: [
      { say: 'I\'ll judge, and I\'ll put in the 20.', then: 'She won. She cried. Your name is on a very small plaque.', feeling: 2, crowns: -20, renown: 3 },
      { say: 'I\'ll judge for nothing.', then: 'She won, narrowly.', feeling: 1 },
      { say: 'Is stew allowed?', then: 'She read the word aloud to her whole hall. There was a gasp.', feeling: -2 },
    ] },
  'soup-gloat': { from: 'soup', on: 'gloat',
    text: '{title}. My {rider} had two bowls beforehand. Your {knight}, I am told, had toast. I don\'t gloat. I simply enclose the recipe, and a drawing of {knight} on the ground.',
    answers: [
      { say: 'It was the toast. We see that now.', then: 'She has forgiven you, and has not forgiven the toast.', feeling: 2 },
      { say: 'It was the lance, mainly.', then: 'She finds this a narrow way to see the world.', feeling: -1 },
    ] },
  'soup-sulk': { from: 'soup', on: 'sulk',
    text: 'Your {knight} beat my {rider} and I have been to the kitchen to find out why. It was the leeks. I hope you are proud of yourself, winning against a knight full of bad leeks.',
    answers: [
      { say: 'Have some of our leeks. No hard feelings.', then: 'The leeks were good. She is furious, but warmly.', feeling: 2, crowns: -10 },
      { say: 'A fair win. Better leeks next time.', then: 'She has sacked the leeks.', feeling: 0 },
      { say: '{knight} doesn\'t even like soup.', then: 'You could hear the ladle hit the floor from here.', feeling: -2 },
    ] },
  'soup-feud': { from: 'soup', on: 'feud',
    text: 'I have told every inn on the north road that your house eats cold gravy with a fork. I will take it back when you eat a bowl of my soup, in public, and make the noise.',
    answers: [
      { say: 'Fine. Mmm. There.', then: 'Forty people came to watch. It was, annoyingly, delicious.', feeling: 3, renown: -2 },
      { say: 'It was one time, and it was a spoon.', then: 'The inns enjoyed the correction even more than the rumour.', feeling: 0, renown: -4 },
    ] },
  'soup-friend': { from: 'soup', on: 'friend',
    text: 'I have made too much. This has never happened before and I don\'t wish to discuss it. A cart is on its way with forty jars. Eat them or sell them. I will know which.',
    answers: [
      { say: 'We\'ll eat every jar.', then: 'You did. The village talks of little else, mostly from lying down.', feeling: 1, renown: 5 },
      { say: 'We\'ll sell them and say they\'re yours.', then: 'They sold by lunch. She wants to know who bought two.', feeling: 0, crowns: 35 },
    ] },

  // ── Lord Hubert Grubb, who owns the hedges ───────────────────────────────
  'hedge-ladder': { from: 'hedge', on: 'quiet',
    text: 'I need to borrow a ladder. I can\'t tell you why, but if you were to look over your east hedge on Thursday, I\'d be grateful if you didn\'t.',
    answers: [
      { say: 'Take the ladder. We\'ll look west.', then: 'Your east hedge is now a foot shorter and has his initials in it.', feeling: 2 },
      { say: 'Ladders are 10 crowns a day.', then: 'He paid, in very small coins, slowly, while looking at your hedge.', feeling: -1, crowns: 10 },
      { say: 'It\'s our hedge, Hubert.', then: 'He says the hedge would tell a different story.', feeling: -2 },
    ] },
  'hedge-return': { from: 'hedge', on: 'quiet', after: 'hedge-ladder',
    text: 'About the ladder. I have lent it to a man who has lent it to a bishop. I can give you a different ladder, which is shorter, or a goose, which is not a ladder.',
    answers: [
      { say: 'The short one will do.', then: 'It has three rungs. One of them is an apology.', feeling: 1 },
      { say: 'The goose, please.', then: 'You sold the goose. You have been asked not to say who bought it. It was the bishop.', feeling: 0, crowns: 15 },
      { say: 'Keep it. A ladder needs a hedge.', then: 'He read that twice, and had to sit down in a hedge.', feeling: 2, crowns: -10 },
    ] },
  'hedge-gloat': { from: 'hedge', on: 'gloat',
    text: '{title}. {rider} put {knight} straight through a hedge. One of mine, as it happens. I\'d call it a perfect day. There is also the matter of the hole.',
    answers: [
      { say: 'We\'ll pay for the hole.', then: 'He has named the hole after {knight}. It is meant kindly.', feeling: 2, crowns: -15 },
      { say: 'Well ridden. Sorry about the hedge.', then: 'The hedge accepts. He passed it on himself.', feeling: 1 },
      { say: 'There wasn\'t a hedge.', then: 'There is now. He put one up overnight.', feeling: -1 },
    ] },
  'hedge-sulk': { from: 'hedge', on: 'sulk',
    text: 'Your {knight} beat my {rider}, and then waved. The wave went over the boundary. I have checked the maps. I want it back.',
    answers: [
      { say: 'Please find one wave enclosed.', then: 'He opened it, nodded, and has filed it under Waves.', feeling: 2 },
      { say: 'Keep the wave. Call it a gift.', then: 'He doesn\'t like gifts. He likes boundaries.', feeling: 0 },
      { say: '{knight} was waving at the hedge.', then: 'He has moved the hedge somewhere it feels safe.', feeling: -2 },
    ] },
  'hedge-feud': { from: 'hedge', on: 'feud',
    text: 'You will have noticed that your left gatepost is missing. I have it. It is well. It says it prefers it here. You may have it back when you admit whose hedge that is.',
    answers: [
      { say: 'It\'s your hedge. Post the post.', then: 'It came home with a ribbon on, and a slightly better attitude.', feeling: 3, renown: -2 },
      { say: 'We\'ll buy a new gatepost.', then: 'He has sent the old one a picture of the new one.', feeling: 0, crowns: -25 },
      { say: 'Have the right one too, for company.', then: 'He took it. Your gate now lies down when it\'s closed.', feeling: 1, crowns: -20 },
    ] },
  'hedge-friend': { from: 'hedge', on: 'friend',
    text: 'I have been through the old maps and it turns out a small corner of my hedge is yours. I was sick about it for a week. Here is the rent I owe you.',
    answers: [
      { say: 'Thank you. That took courage.', then: 'He says the corner asks after you.', feeling: 0, crowns: 40 },
      { say: 'Keep the corner, and the rent.', then: 'He told everybody. He told the hedge first.', feeling: 1, renown: 6 },
    ] },

  // ── Lady Prudence Catchpole, who rides a cow ─────────────────────────────
  'cows-swap': { from: 'cows', on: 'quiet',
    text: 'I see you are still using horses. It\'s none of my business. A cow stands still, gives milk and has never once thrown a bishop. I can let you have one for 25 crowns.',
    answers: [
      { say: 'One cow, please.', then: 'She is called Lance. She does nothing, magnificently, and people come to look.', feeling: 2, crowns: -25, renown: 4 },
      { say: 'We\'ll think about it.', then: 'She will be thinking about you thinking about it.', feeling: 0 },
      { say: 'Can a cow charge?', then: 'She says a cow could charge if you gave it a good enough reason, and that you aren\'t one.', feeling: -1 },
    ] },
  'cows-race': { from: 'cows', on: 'quiet',
    text: 'I raced my best cow against a horse on Sunday. The horse got there first, but the cow got there better. Would you sign something to say so?',
    answers: [
      { say: 'Signed. It was plain to see.', then: 'Your signature hangs in the barn, at cow height.', feeling: 2, renown: -1 },
      { say: 'I\'ll sign for "got there".', then: 'She has filled in the rest herself.', feeling: 1 },
      { say: 'I\'ll sign for the horse.', then: 'The horse was touched. She was not.', feeling: -2 },
    ] },
  'cows-gloat': { from: 'cows', on: 'gloat',
    text: '{title}. I notice {knight} fell short, and was on a horse at the time. {rider} was on a horse too, but thinking about a cow. The difference was clear to anybody.',
    answers: [
      { say: 'What was the cow\'s name?', then: 'Four pages. There is a portrait on the last one.', feeling: 2 },
      { say: 'Next time {knight} will think about a cow.', then: 'She says you can\'t force it, but it\'s a start.', feeling: 1 },
      { say: 'It was a very good horse.', then: 'She has written "horse" on a turnip and thrown it in a pond.', feeling: -1 },
    ] },
  'cows-sulk': { from: 'cows', on: 'sulk',
    text: '{rider} lost to your {knight}. I said to use the cow. I said it at breakfast and I said it at the gate. Nobody listens to me except the cows, and you may draw your own conclusions.',
    answers: [
      { say: 'We were worried you\'d bring the cow.', then: 'She read this out to the cow. The cow is bearing it well.', feeling: 2 },
      { say: 'Bad luck. A close thing.', then: 'She thanks you, stiffly, on behalf of the herd.', feeling: 1 },
      { say: 'The cow would have lost too.', then: 'She covered the cow\'s ears. It took two people.', feeling: -2 },
    ] },
  'cows-feud': { from: 'cows', on: 'feud',
    text: 'There are nineteen cows in your orchard. They are not lost. They are making a point. They will leave when you say something nice about them, by name.',
    answers: [
      { say: 'Buttercup, you have lovely eyes.', then: 'It took all afternoon. They left in order of praise.', feeling: 3 },
      { say: 'We\'ve hired a man with a gate.', then: 'The cows are gone. So are the apples. So is the gate.', feeling: -1, crowns: -20 },
    ] },
  'cows-friend': { from: 'cows', on: 'friend',
    text: 'It\'s calving season and I\'d like to name one after your house. It is the small loud one. In return I\'ll send butter, or tell people you\'re sound. I can\'t do both. There is only so much of me.',
    answers: [
      { say: 'The butter, please.', then: 'It is enormous. You sold most of it, and the shape of it.', feeling: 0, crowns: 35 },
      { say: 'Tell people we\'re sound.', then: 'She told three fairs and a wedding. Nobody asked, which makes it count more.', feeling: 1, renown: 6 },
    ] },

  // ── Lord Fabian Lull, who has never seen a sunrise ───────────────────────
  'noon-bell': { from: 'noon', on: 'quiet',
    text: 'There is a bell in your village. It rings in the morning. I have lain here and thought about it, and I believe you should be told that people can hear it.',
    answers: [
      { say: 'We\'ll ring it at noon from now on.', then: 'Everyone in the village is late, and he has never been happier.', feeling: 2, crowns: -10 },
      { say: 'We\'ll put a sock on it.', then: 'It goes "fump" now. He says he can live with "fump".', feeling: 1 },
      { say: 'That\'s what a bell is for.', then: 'He wrote back at once, which for him was Thursday.', feeling: -2 },
    ] },
  'noon-duel': { from: 'noon', on: 'quiet',
    text: 'A man has challenged me to a duel at dawn. I have never been to dawn. Is it far? Could one of yours go instead, and say they are me? There is 20 crowns in it.',
    answers: [
      { say: 'We\'ll send someone in a dressing gown.', then: 'The other fellow overslept. You are both owed an apology.', feeling: 1, crowns: 20 },
      { say: 'Tell them you only duel after lunch.', then: 'He did. They had lunch. There was no duel, just pudding.', feeling: 2 },
      { say: 'Get up, Fabian.', then: 'He has had your letter read to him twice, in case that was a joke.', feeling: -2 },
    ] },
  'noon-gloat': { from: 'noon', on: 'gloat',
    text: 'I\'m told {rider} beat {knight}. {title}, I think it was. I slept through it, and I\'ve still had a better day than you. I did want to say that while I\'m up.',
    answers: [
      { say: '{knight} was up early. That\'ll be it.', then: 'He has never felt so understood.', feeling: 2 },
      { say: 'Congratulations. Go back to bed.', then: 'He already had.', feeling: 1 },
      { say: 'Your own knight says you missed it.', then: 'He says that\'s what he just told you, and now he\'s awake about it.', feeling: -1 },
    ] },
  'noon-sulk': { from: 'noon', on: 'sulk',
    text: 'I was woken to be told that {rider} had lost to your {knight}. I want to be clear that I don\'t mind the losing. I mind the waking.',
    answers: [
      { say: 'Next time we\'ll win quietly.', then: 'He has framed it and hung it over the bed, facing the bed.', feeling: 2 },
      { say: 'Good news can wait. So can bad.', then: 'He has made this a rule of the house.', feeling: 1 },
      { say: 'We\'ll send a trumpeter next time.', then: 'He has bricked up a window.', feeling: -2 },
    ] },
  'noon-feud': { from: 'noon', on: 'feud',
    text: 'I have bought eleven cockerels and pointed them at your house. I don\'t like doing this. I have had to be told about it, by someone who was awake.',
    answers: [
      { say: 'Truce. What time suits you?', then: 'Half past two. You signed it lying down, as is his custom.', feeling: 3 },
      { say: 'We\'ll buy the cockerels off you.', then: 'He\'s sorry to see them go. He isn\'t, he never saw them.', feeling: 1, crowns: -25 },
      { say: 'We\'re up anyway.', then: 'He finds this the most upsetting letter he has ever had.', feeling: -1, renown: -2 },
    ] },
  'noon-friend': { from: 'noon', on: 'friend',
    text: 'I found a purse down the side of the bed. I don\'t remember it, and I\'d have to get up to spend it. Would you? Otherwise I\'ll put in a word for you with the Duke. He naps too.',
    answers: [
      { say: 'We\'ll take the purse off your hands.', then: 'It was still warm.', feeling: 0, crowns: 40 },
      { say: 'A word with the Duke, please.', then: 'They both dozed off half way, but he says the first half was glowing.', feeling: 1, renown: 6 },
    ] },

  // ── Lady Wilhelmina Strake, who sends bills ──────────────────────────────
  'bills-shade': { from: 'bills', on: 'quiet',
    text: 'To: shade. Your tallest tree has shaded my wall for eleven afternoons. I make that 12 crowns. I have allowed for clouds. A receipt is enclosed, for the paper of which, 1 crown.',
    answers: [
      { say: 'Paid in full, with thanks for the receipt.', then: 'She has sent a receipt for your thanks. There is no charge.', feeling: 2, crowns: -13 },
      { say: 'We make it ten afternoons. See the table.', then: 'She checked the table. She blushed. It was ten.', feeling: 2 },
      { say: 'You can\'t bill us for a shadow.', then: 'To: one unkind remark, 4 crowns.', feeling: -2 },
    ] },
  'bills-buy': { from: 'bills', on: 'quiet', offer: true,
    text: 'I have valued your knights over the wall. {knight} comes out best, at {price} crowns. That is my offer. I would take good care of them. I would number them.',
    answers: [
      { say: 'Done. Mind how you number them.', then: '{knight} is Number Four. They have their own shelf and write often.', feeling: 1, sell: true },
      { say: 'Not for sale, but a fair valuation.', then: 'She has put "fair" in the ledger, in the good ink.', feeling: 1 },
      { say: '{knight} isn\'t a chair, Wilhelmina.', then: 'She has looked it up. She agrees, but she didn\'t like how you said it.', feeling: -1 },
    ] },
  'bills-gloat': { from: 'bills', on: 'gloat',
    text: 'For your records. {title}: {rider}, one win. {knight}, one loss. Please sign both copies and return the pink one. I have drawn a small smile on mine. It is not part of the record.',
    answers: [
      { say: 'Signed, dated, and the pink one returned.', then: 'Nobody has ever returned the pink one. She keeps it by the bed.', feeling: 2 },
      { say: 'We\'d like to query the smile.', then: 'There is a form for that. She was delighted to send it.', feeling: 1 },
      { say: 'We lost the pink one.', then: 'She has written to the pink one\'s family.', feeling: -2 },
    ] },
  'bills-sulk': { from: 'bills', on: 'sulk',
    text: 'I have found a mistake. It says here that {knight} beat {rider}. I have added it up three times, once with beans. Kindly confirm, so that I can be cross in the correct column.',
    answers: [
      { say: 'Confirmed, with the beans enclosed.', then: 'The beans agree. She has thanked you, and the beans.', feeling: 2 },
      { say: 'It\'s right. Sorry about the beans.', then: 'She is cross, but tidily.', feeling: 0 },
      { say: 'Count it again, we enjoyed it.', then: 'She did. It cost her a Sunday, and will cost you one too.', feeling: -2 },
    ] },
  'bills-feud': { from: 'bills', on: 'feud',
    text: 'FINAL NOTICE. You owe: for looking at my tower, 6 crowns. For your tone, 9. For weather that came from your side, 15. If it isn\'t settled, I\'ll read the whole list out at the fair.',
    answers: [
      { say: 'Paid, with the weather itemised.', then: 'She stamped it PAID so hard that the table is also paid.', feeling: 3, crowns: -30 },
      { say: 'Read it out, then.', then: 'It took two hours. People brought chairs. You come out of it as "damp".', feeling: 0, renown: -4 },
    ] },
  'bills-friend': { from: 'bills', on: 'friend',
    text: 'I have been over the books and it seems I have overcharged you since spring. I have had to lie down. You may have it in crowns, or I can publish the correction, with your name in capitals.',
    answers: [
      { say: 'Crowns, please. Exact change.', then: 'It was exact. She walked it over herself, counting.', feeling: 0, crowns: 38 },
      { say: 'Publish it. Capitals are fine.', then: 'It is the most exciting thing she has ever printed.', feeling: 1, renown: 6 },
    ] },

  // ── Lord Barnaby Oddwick, who is watching the moon ───────────────────────
  'moon-follow': { from: 'moon', on: 'quiet',
    text: 'A quick question between neighbours. When you walk home at night, does the moon follow you? It follows me. I stopped on Tuesday, and so did it. Answer in daylight.',
    answers: [
      { say: 'Yes. We thought it was just us.', then: 'He wept with relief. He has sent a hat with a brim.', feeling: 2 },
      { say: 'We\'ll set somebody to watch it.', then: 'They watched it all night. It watched back. He says that\'s how it starts.', feeling: 1 },
      { say: 'It\'s the moon, Barnaby.', then: 'He says that\'s exactly what it wants you to think.', feeling: -1 },
    ] },
  'moon-gone': { from: 'moon', on: 'quiet', after: 'moon-follow',
    text: 'It has been getting thinner all week and nobody is saying anything. I\'m raising a fund to find out who has the rest of it. Fifteen crowns buys you a lookout\'s badge.',
    answers: [
      { say: 'Fifteen crowns, and one badge please.', then: 'It came back two weeks later. He gives you all the credit, loudly.', feeling: 2, crowns: -15, renown: 3 },
      { say: 'No crowns, but we\'ll check our cellar.', then: 'It wasn\'t there. He was glad somebody looked.', feeling: 1 },
      { say: 'It does this every month.', then: '"Every month," he wrote back. "And you did NOTHING?"', feeling: -2 },
    ] },
  'moon-gloat': { from: 'moon', on: 'gloat',
    text: '{title}. {rider} won and your {knight} did not. I would enjoy it more if I were sure who arranged it. It was up, you know. At two in the afternoon. Pale as you like, just looking.',
    answers: [
      { say: '{knight} saw it too. Froze solid.', then: 'He believes {knight}. He has asked for a sworn statement and a sketch.', feeling: 2 },
      { say: 'No, that was all {rider}. Well ridden.', then: 'He\'ll pass it on, once he\'s sure it\'s safe to.', feeling: 1 },
      { say: 'Have you tried winning without it?', then: 'He has drawn his curtains, and then you, behind the moon.', feeling: -1 },
    ] },
  'moon-sulk': { from: 'moon', on: 'sulk',
    text: 'So. {knight} beats {rider}, and that same night there\'s a full moon. I only want to know what you promised it.',
    answers: [
      { say: 'Nothing. It approached us.', then: 'He knew it. He\'s on your side now, in a cupboard, with a lamp.', feeling: 2 },
      { say: 'It was a fair joust, honestly.', then: 'He wants to believe you. He has made a note of "honestly".', feeling: 0 },
      { say: 'Cheese.', then: 'He has not slept. He has crossed the road from every dairy since.', feeling: -2 },
    ] },
  'moon-feud': { from: 'moon', on: 'feud',
    text: 'I know what you are now. I have painted a warning on my barn, facing the road: THEY WORK FOR THE MOON. If you want it gone, tell me something the moon wouldn\'t want me to know.',
    answers: [
      { say: 'It\'s flat at the back.', then: 'The barn is repainted by morning. He writes to you as "Agent" now.', feeling: 3 },
      { say: 'We\'ll pay for the paint.', then: 'It now says THEY PAID FOR THIS PAINT, which is somehow worse.', feeling: 1, crowns: -15, renown: -1 },
      { say: 'Leave it. It\'s quite well lettered.', then: 'Pilgrims have started to arrive. They are very disappointed in you.', feeling: 0, renown: -3 },
    ] },
  'moon-friend': { from: 'moon', on: 'friend',
    text: 'I trust you, so I\'ll be brief. I\'ve been digging, for moon reasons, and I found a pot of old silver. Silver is ITS colour. Take it away, or stand next to me at the fair while I hand it in.',
    answers: [
      { say: 'We\'ll take it somewhere dark.', then: 'You took it to a silversmith. He was in a cellar, so it counts.', feeling: 0, crowns: 42 },
      { say: 'We\'ll stand with you.', then: 'The crowd clapped. He bowed to everyone except up.', feeling: 1, renown: 6 },
    ] },

  // ── Lady Euphemia Blunt, who can't stand manners ─────────────────────────
  'blunt-hello': { from: 'blunt', on: 'quiet',
    text: 'New banner, I see. It looks like a tablecloth that lost an argument. I\'m Euphemia. I live over the hill. Write back, and don\'t be nice about it.',
    answers: [
      { say: 'Your hill looks like it gave up half way.', then: 'She laughed so hard that a servant came. She has told the hill.', feeling: 2 },
      { say: 'It IS a tablecloth. We needed a banner.', then: 'She respects that more than she can politely say, and won\'t try.', feeling: 1 },
      { say: 'How kind of you to write!', then: 'She has put your letter outside.', feeling: -2 },
    ] },
  'blunt-portrait': { from: 'blunt', on: 'quiet', after: 'blunt-hello',
    text: 'I\'ve had my portrait done. Everyone here says it\'s lovely, so it must be awful. I\'m sending it round. Tell me the truth, or I\'ll know, and I\'ll send the bigger one.',
    answers: [
      { say: 'You look like a surprised ham.', then: '"THANK you," she wrote. She has hung it in the larder.', feeling: 2 },
      { say: 'The frame is good.', then: 'She says that\'s the kindest true thing anybody has managed.', feeling: 1 },
      { say: 'Radiant. Simply radiant.', then: 'The bigger one is here. It doesn\'t fit through the gate, so it lives in the gate.', feeling: -2 },
    ] },
  'blunt-gloat': { from: 'blunt', on: 'gloat',
    text: '{rider} beat {knight}. You\'ll have had letters saying it was close. It wasn\'t. I\'ve seen washing put up more of a fight. Better luck next time, and I do mean luck.',
    answers: [
      { say: 'The washing would have beaten {rider} too.', then: 'She read it to {rider}, twice, with actions.', feeling: 2 },
      { say: 'Yes, we were terrible.', then: 'Honest. She has put you down as "not hopeless".', feeling: 1 },
      { say: 'A gracious win. Our compliments.', then: 'Your compliments came back, with a boot print.', feeling: -2 },
    ] },
  'blunt-sulk': { from: 'blunt', on: 'sulk',
    text: 'Your {knight} beat my {rider}. I\'m not going to say "well ridden". {rider} rode like a wardrobe, and {knight} only had to be there. Go on, then. Say it.',
    answers: [
      { say: 'We won and you\'re cross.', then: 'She is! She\'s so pleased that someone noticed.', feeling: 2 },
      { say: 'Wardrobes are harder to knock over.', then: '{rider} has been called Wardrobe ever since. It\'s on the shield.', feeling: 1 },
      { say: '{rider} was very unlucky.', then: 'She says luck has done nothing wrong and you should apologise to it.', feeling: -1 },
    ] },
  'blunt-feud': { from: 'blunt', on: 'feud',
    text: 'I\'ve been polite to you for a month, and I hope it hurt. I shall go on being charming until you say what you really think of me. Warmest wishes. Lovely weather. How are your mother\'s knees?',
    answers: [
      { say: 'You\'re a rude old trout. Please stop.', then: '"There you are," she said. All is well. The trout is on her seal now.', feeling: 3 },
      { say: 'Her knees are well, thank you.', then: 'She has sent the knees a fruit basket. It never ends. People have begun to pity you.', feeling: -1, renown: -3 },
    ] },
  'blunt-friend': { from: 'blunt', on: 'friend',
    text: 'I like you. Don\'t make a face. I\'ve sold that awful portrait to a man who was buying in the dark, and half is yours for the ham remark. Or I can go to the fair and insult your enemies. I\'d do it for nothing.',
    answers: [
      { say: 'Half the portrait money, you old goat.', then: 'She kissed the letter. She\'d deny it.', feeling: 1, crowns: 32 },
      { say: 'Insult everyone. Start with Hubert.', then: 'It took her a day and a half. There was applause.', feeling: 1, renown: 6 },
    ] },
} as const satisfies Record<string, Letter>;

export type LetterId = keyof typeof LETTERS;
export const LETTER_IDS = Object.keys(LETTERS) as LetterId[];
