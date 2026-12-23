// src/knights/tourney/content.ts — what each competition is called and how it is sold. The numbers are in tuning.ts.
export interface CompetitionText { title: string; pitch: string }

export const COMPETITIONS = {
  quarterday: { title: 'The Quarter-Day Tourney', pitch: 'Eight riders, one cup, and a pie stall that runs out by noon. The one everybody turns up for.' },
  grand: { title: 'The Grand Tourney', pitch: 'The best eight riders in the land. Win this and strangers will name their goats after you.' },
  novices: { title: 'The Squeaky Boots Cup', pitch: 'For riders who still check which end of the lance is which. Parents, please stay behind the rope.' },
  heavies: { title: 'The Immovable Cup', pitch: 'Crusaders, Templars and Berserkers only. The horses have asked for a word with the organisers.' },
  pigfair: { title: 'The Pig Fair Tilt', pitch: 'Four riders and a field that was, until this morning, full of pigs. Mind where you fall.' },
  grudge: { title: 'A Matter of Honour', pitch: 'Someone from another house said something about your hat. No prize money, just the last word.' },
  stranger: { title: 'The Masked Stranger', pitch: 'No name, no banner, very good at this. Almost certainly not the baker.' },
  goose: { title: 'Trial by Joust', pitch: 'Two farmers, one goose. The magistrate wants his lunch, so you ride for whoever pays.' },
  neighbours: { title: 'A Neighbourly Disagreement', pitch: 'Three of yours against three of theirs, over a hedge. It was never about the hedge.' },
  banners: { title: 'The Clash of Banners', pitch: 'House against house, three a side, in front of people who matter. Iron your banner.' },
  cheese: { title: 'The Cheese Round', pitch: 'Four riders, everyone rides everyone, and the winner takes home a cheese the size of a squire.' },
  garden: { title: "The Duke's Garden Party", pitch: 'Paladins, Clerics and Commanders only. Joust politely, and do not fall on the roses.' },
  bridge: { title: 'Hold the Bridge', pitch: 'One knight, one bridge, five challengers. Stay on your horse until everybody has gone home.' },
  ogre: { title: "The Ogre's Toll Bridge", pitch: 'The ogre is on holiday and needs someone to mind the bridge. Six riders object to the toll.' },
  pies: { title: 'The Great Pie-Off', pitch: 'Five riders, five pies, one bucket. Armour is optional and, by the third pie, impossible.' },
  dragons: { title: 'The Dragon Dash', pitch: 'Four laps on a borrowed dragon. Please return it with the same number of legs.' },
  poetry: { title: 'The Poetry Slam', pitch: 'Four verses, one tent, no mercy. The vegetables on sale outside are not for eating.' },
  hats: { title: 'The Hat Shoot', pitch: 'Shoot the hats off the scarecrows. If one of them says "ow", that was the verger.' },
  popinjay: { title: 'The Popinjay', pitch: 'Six archers, one wooden parrot on a very tall pole. Last feather wins. The parrot has done nothing.' },
  melee: { title: 'The Great Muddy Melee', pitch: 'Four of yours, four of theirs, two banners and one field. Mud is provided. Laundry is not.' },
  castle: { title: 'The Wooden Castle', pitch: 'Five of yours, one castle, and five of theirs inside with the vegetables. Be home by the supper bell.' },
} as const satisfies Record<string, CompetitionText>;

export type CompetitionId = keyof typeof COMPETITIONS;
export const COMPETITION_IDS = Object.keys(COMPETITIONS) as CompetitionId[];

export const SHAPE_NAMES = {
  knockout: 'Knockout', duel: 'Single joust', house: 'House against house', table: 'Everyone rides everyone', bridge: 'Hold the bridge', contest: 'Odd contest',
} as const;
