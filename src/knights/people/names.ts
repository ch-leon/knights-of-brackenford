// src/knights/people/names.ts — what knights for hire are called, and what people call them.
//
// Made up for Brackenford. No real nobles and nobody from another game: check both before adding.
// The eight named knights' names are kept out by a test.

/** Given names. `sir` go with Sir and Brother, `dame` with Dame and Sister, `any` with anything. */
export const GIVEN = {
  sir: [
    'Adbert', 'Aldwick', 'Anselmo', 'Bardo', 'Bertolt', 'Borrin', 'Cuthwin', 'Corbert', 'Dunstable', 'Droben', 'Edwick', 'Egbert', 'Emeric',
    'Fulbert', 'Folkard', 'Gosbert', 'Gundry', 'Grimwald', 'Hamo', 'Hodge', 'Humfrid', 'Ingram', 'Isembard', 'Jankin', 'Jocelot', 'Kenrick',
    'Lambkin', 'Leofwick', 'Mabbot', 'Mauger', 'Norbert', 'Odger', 'Osbert', 'Pagan', 'Perkin', 'Quillam', 'Radulf', 'Rumbold', 'Sigbert',
    'Swithun', 'Tancel', 'Thurstan', 'Tobit', 'Ulfric', 'Umfrey', 'Wendel', 'Wilkin', 'Wymond', 'Yorrel', 'Zeb',
  ],
  dame: [
    'Adelind', 'Aldith', 'Amabel', 'Avice', 'Beatrix', 'Berta', 'Clemence', 'Cwenna', 'Damaris', 'Dowsabel', 'Edony', 'Elfreda', 'Ermengild',
    'Fenella', 'Frideswyn', 'Gisla', 'Godeline', 'Gunnild', 'Hawise', 'Hildreth', 'Idony', 'Isolda', 'Jacomine', 'Jennet', 'Kinborough',
    'Lettice', 'Linnet', 'Mabel', 'Maudlin', 'Merewyn', 'Nesta', 'Nicola', 'Odelina', 'Orabel', 'Pernel', 'Philippa', 'Quenell', 'Rohese',
    'Rosamund', 'Sabeline', 'Sidony', 'Tamsin', 'Thomasine', 'Tilda', 'Ursel', 'Vivian', 'Wenna', 'Winifred', 'Ysolt', 'Zelda-May',
  ],
  any: [
    'Alder', 'Ames', 'Birch', 'Bracken', 'Corin', 'Clove', 'Dale', 'Darnel', 'Ellis', 'Ember', 'Fennel', 'Finch', 'Garnet', 'Gale', 'Hale',
    'Hollis', 'Indigo', 'Ivo', 'Jessamy', 'Jory', 'Kestrel', 'Kit', 'Lark', 'Lovage', 'Marlow', 'Merle', 'Nettle', 'Noll', 'Oakley', 'Onyx',
    'Perrick', 'Piers', 'Quill', 'Quince', 'Robin', 'Rowan', 'Sage', 'Sorrel', 'Teasel', 'Thistle', 'Umber', 'Vesper', 'Wick', 'Wren', 'Yarrow',
  ],
} as const;

export const SURNAMES = [
  'Addlethorpe', 'Appleyard', 'Arkwright', 'Badgerley', 'Bagshot', 'Barleycorn', 'Beckwith', 'Bellwether', 'Birdwhistle', 'Blackpudding', 'Bogbottom',
  'Bonecastle', 'Bottlebrook', 'Brambleby', 'Brindlecow', 'Broadbeam', 'Buttercross', 'Cabbagewell', 'Candlewick', 'Cartwheel', 'Cheeseman', 'Clatterbridge',
  'Cobblestone', 'Coldbath', 'Copplestone', 'Cowbell', 'Crabtree', 'Crumpet', 'Dampier-Moss', 'Dibble', 'Dockleaf', 'Doorstep', 'Drizzlecombe', 'Duckworth', 'Dumpling',
  'Eavesdrop', 'Eelpie', 'Elderbush', 'Farthingale', 'Featherstone', 'Fernyhough', 'Fiddlewood', 'Figgis', 'Flagstone', 'Foxglove', 'Frogmarch', 'Gallowglass', 'Garlick',
  'Gathercole', 'Goosegrass', 'Gravelly', 'Greengage', 'Grimshaw', 'Gumboil', 'Haddock', 'Halfpenny', 'Hardcastle', 'Hayseed', 'Hedgerow', 'Hogsback', 'Honeychurch', 'Huckaback',
  'Inkpen', 'Ironmonger', 'Jellicoat', 'Jugg', 'Kettlewell', 'Kindling', 'Kneebone', 'Ladlewright', 'Larkrise', 'Leatherbarrow', 'Longbottle', 'Loosemore', 'Lungwort',
  'Mallowfield', 'Marrowby', 'Merripen', 'Mickleburgh', 'Millrace', 'Mouldwarp', 'Muckle', 'Mudge', 'Mugwort', 'Nethersole', 'Nightjar', 'Noakes', 'Nutbrown', 'Oatcake',
  'Oldacre', 'Onionby', 'Orchardson', 'Overcote', 'Paddock', 'Parsnip', 'Peascod', 'Pennyfeather', 'Peppercorn', 'Pickersgill', 'Pigeon', 'Pobble', 'Puddlefoot', 'Pumphrey',
  'Quickbread', 'Quiggin', 'Ragwort', 'Rainbird', 'Ramsbottom', 'Rattlebone', 'Roughshod', 'Rumbelow', 'Rushlight', 'Saddler', 'Saltmarsh', 'Scattergood', 'Shufflebottom',
  'Silverside', 'Skillet', 'Snodgrass', 'Sowerbutts', 'Spindle', 'Stickleback', 'Stoutfellow', 'Swallowfield', 'Sweetapple', 'Tallboys', 'Tanglewood', 'Thatcher', 'Thimble',
  'Threadgold', 'Tipperling', 'Toadstone', 'Trundle', 'Turnbuckle', 'Turnipseed', 'Twelvetrees', 'Underhay', 'Upjohn', 'Vinegar-Mudd', 'Waddle', 'Wagstaff', 'Wainscot',
  'Weathercock', 'Whippletree', 'Whistlecraft', 'Wigglesworth', 'Winterbottom', 'Woodlouse', 'Woolgather', 'Wormwood', 'Yardley-Peck', 'Yellowhammer',
] as const;

/** What the knight's friends call them, when they are out of the room. Has to be fair for anybody. */
export const BYNAMES = [
  'the Mostly Brave', 'the Damp', 'the Nearly Famous', 'the Twice-Dropped', 'the Unasked', 'the Punctual', 'the Loud', 'the Reasonable', 'the Uninvited', 'the Overdressed',
  'the Well-Rested', 'the Sudden', 'the Politely Feared', 'the Third Choice', 'the Hungry', 'the Unfinished', 'the Often Right', 'the Slightly Taller', 'the Misquoted', 'the Late',
  'the Quite Good', 'the Unbothered', 'the Lost', 'the Found Again', 'the Muddy', 'the Tidy', 'the Impatient', 'the Stubborn', 'the Barely Singed', 'the Talkative',
  'the Unconvinced', 'the Optimist', 'the Smug', 'the Peckish', 'the Dramatic', 'the Available', 'the Thorough', 'the Easily Led', 'the Undefeated (Tuesdays)', 'the Underpaid',
  'the Good Listener', 'the Surprised', 'the Creaky', 'the Shortcut', 'the Extremely Sorry', 'the Second Opinion', 'the Draughty', 'the Ambitious', 'the Other One', 'the Forgiven',
  'the Blameless', 'the Usual Suspect', 'the Nosy', 'the Squeaky', 'the Heroic (Self-Declared)', 'the Bruised', 'the Splendid', 'the Sensible', 'the Wide Awake', 'the Borrower',
  'of the Long Lunch', 'of the Good Boots', 'of the Wrong Village', 'of the Small Hill', 'of the Lost Glove', 'of the Big Entrance', 'of the Quick Exit', 'of the Second Helping',
] as const;

/** A horse is named by whoever it stood on first. */
export const HORSES = [
  'Turnip', 'Gravy', 'Thunderbum', 'Biscuit', 'Lord Clops', 'Marmalade', 'Second Breakfast', 'Dumpling', 'Buttons', 'Old Regret', 'Nettle Soup', 'Bishop', 'Crumble', 'Sir Neigh',
  'Doorstop', 'Hazelnut', 'Duchess', 'Barrel', 'Whoops', 'Parsnip', 'Gerald', 'Wobble', 'Catapult', 'Mustard', 'Kevin', 'Tax Collector', 'Pickle', 'Sideways', 'Porridge', 'Bolt (Ironic)',
  'Trouble', 'Lightning Goose', 'Ham', 'Cobbler', 'Midnight Snack', 'Bitey', 'Not Mine', 'Plum', 'Rumble', 'Treacle', 'Haystack', 'Sorry', 'Chestnut Dave', 'Oatmeal', 'Bucket', 'Trifle',
] as const;

/** Places people are from, or have been asked to leave. */
export const PLACES = [
  'Lower Puddling', 'Muckle Ford', 'Loud Snoring', 'Nether Wick', 'Gosling Parva', 'Damp Bottom', 'Upper Clatter', 'Saint Nobody\'s', 'Hobbleton', 'Crook\'s End',
  'Witherby Moor', 'Little Grumble', 'Stony Butter', 'Mudford Regis', 'Three Geese', 'Long Fretting', 'Turnip Cross', 'Withering Heath', 'Cold Elbow', 'Much Moaning',
] as const;
