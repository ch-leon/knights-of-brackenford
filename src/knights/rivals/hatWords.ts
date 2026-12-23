// src/knights/rivals/hatWords.ts — every word about riding for hats. No numbers: those are in tuning.ts.
//
// Writing one: {knight} is yours, {rival} is theirs, and both are "they". {hat} is the hat's name with no
// "a" or "the". In `theirs` and `yours` it may belong to a friend from the same house, so don't say whose.
import type { Headgear } from '../../art/knights/people/face';
import type { HatNews, HatTalk } from './hats';

export const HAT_NAMES: Readonly<Record<Exclude<Headgear, 'none'>, string>> = {
  hood: 'hood', cap: 'feathered cap', coif: 'mail hood', kettle: 'kettle hat', nasal: 'nose-guard helmet', sallet: 'pointy helmet', crested: 'crested helmet', horned: 'horned helmet',
  antlers: 'antler hat', winglet: 'winged helmet', circlet: 'gold circlet', chaplet: 'flower crown', wrap: 'headscarf', pot: 'saucepan', greathelm: 'great helm', bascinet: 'plumed helmet',
};

export const HAT_TALK: Readonly<Record<HatTalk['kind'], readonly string[]>> = {
  dare: [
    '{rival} taps their {hat}. “Yours against mine. Loser goes home with cold ears.”',
    '{rival} says {knight} hasn’t the head for a {hat} like this. Would {knight} care to prove it?',
    '{rival} will put their {hat} on this one, if {knight} puts up theirs. The crowd goes “ooh”.',
    '{rival} has been admiring what {knight} has on their head, and has already cleared a shelf.',
  ],
  theirs: [
    '{rival} is staring at the {hat} on {knight}’s head. They would like it back.',
    'That {hat} on {knight} looks familiar to {rival}. Lose this one and it goes home.',
    '{rival} has come for the {hat}. They have brought a box for it.',
  ],
  yours: [
    '{rival} has turned up in your {hat}. It doesn’t even suit them.',
    '{rival} tips your {hat} to the crowd. Win this and it comes home.',
    '{rival} has done something to your {hat}. There is a ribbon on it now. Get it back.',
  ],
};

export const HAT_NEWS: Readonly<Record<HatNews['kind'], readonly string[]>> = {
  won: [
    '{knight} won {rival}’s {hat}, and has worn it through two meals and a bath.',
    '{knight} is wearing {rival}’s {hat}. It is still warm.',
    '{knight} took {rival}’s {hat} fair and square, and has asked for a bigger mirror.',
  ],
  lost: [
    '{knight} lost their {hat} to {rival}, and says the breeze is actually very nice.',
    '{rival} rode off in {knight}’s {hat}, waving with it.',
    '{knight} came home without their {hat}. Nobody is to mention it. Everybody has.',
  ],
  home: [
    '{knight} won the {hat} back from {rival}. It has been washed twice, to be safe.',
    'The {hat} is home. {knight} carried it through the gate on a cushion.',
    '{knight} beat {rival} and got the {hat} back. It smells of somebody else’s horse.',
  ],
  returned: [
    '{rival} beat {knight} and took the {hat} home. It was starting to feel like one of ours.',
    'The {hat} has gone back with {rival}. {knight} had only just got it comfortable.',
    '{rival} got the {hat} back from {knight}, and checked inside it for crumbs.',
  ],
};
