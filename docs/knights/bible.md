# Knights of Brackenford: game bible

**Living document.** Leon and Claude write this together. Each section is marked:

- **Decided:** Leon has agreed it. Change it only with his say-so, and log the change at the bottom.
- **Draft:** Claude's proposal. Read it, then keep it, change it or cut it.
- **Open:** a question that needs Leon's answer.

Last updated 23 December 2026.

---

## 1. The pitch

**Decided.** A pixel-art management sim for phones where you run a house of knights.
You hire and train knights, build up the village around your keep, and send your
knights to tourneys. You watch the jousts and melees play out and step in with live
calls.

It is NRL Sim's game in armour. The club, the week loop, recruiting, contracts,
facilities, missions and sponsors all come across. On top of that it gets the living
village of Kairosoft's Dungeon Village 2 and Ninja Village.

## 2. Pillars

**Draft.** Every feature should serve at least one of these.

1. **A village you can watch.** The town is busy. Knights walk to the buildings and use
   them, numbers pop up as they train, and the place grows denser every season.
2. **Decide before the fight, nudge during it.** As in Kairosoft games, most of a
   tourney is won before it starts, through training, gear, who you enter and what you
   build. Live calls give you a few big moments to step in.
3. **Your knights are people.** Each has a name, a class, a story and stats you can
   see change. The game remembers their wins, injuries and rivalries.
4. **Short sessions, long career.** One tourney week fits on a bus ride. The house
   grows over many seasons.
5. **Fair, never paid luck.** No paid random rewards, as in NRL Sim's
   [tone guide](../hub/tone.md).

## 3. References

**Decided.** What each one is for, and the line we don't cross.

| Reference | What we take | What we never copy |
|---|---|---|
| **NRL Sim** (this repo's parent) | The whole management structure: week loop, economy, squad, recruiting, contracts, facilities, staff, board, missions, sponsors, saves, Android build | Its rugby rules, which get replaced |
| **Dungeon Village 2** (Kairosoft) | A dense, busy town; units that walk around and use buildings; quests outside the main competition; stat pop-ups | Names, art, monsters, levels, UI art |
| **Ninja Village** (Kairosoft) | Rewards for placing buildings next to each other; a village economy that feeds the fighters; battles you prepare for more than play | Names, art, levels, UI art |
| **"Knight Sim: Chibi Order Assets"** sheet ([image](chibi-order-sheet.jpg)) | The look of the knights: chibi bodies, order classes, heraldry, the six stats | n/a: this is our own art direction |

The research behind this (17 December 2026): NRL Sim's own notes call its grounds thin
next to the village games, and say it lacks a quest loop. The Kairosoft games are
mostly won before the fight, and their units are controlled indirectly.

## 4. Platform and presentation

- **Decided:** a mobile game, phone first.
- **Decided:** **landscape**. Dungeon Village 2 is portrait on phones, but Leon
  prefers landscape here. That matches NRL Sim, whose grounds and match are already
  landscape.
- **Decided:** pixel art in the style of the chibi sheet.
- **Draft:** the same stack as NRL Sim: Phaser 3 for the village and the tourney, DOM
  menus over the top, and Capacitor for the Android (and later iOS) builds.

## 5. How this repo works

**Decided** (17 December 2026). This repo is a fork of
[nrl-sim](https://github.com/ch-leon/nrl-sim), set up the way NRL Sim's
[basketball fork plan](../plans/2026-12-basketball-fork.md) describes.

- NRL Sim is the `nrl` git remote. Bring its work across **only when Knights will use
  it** (Leon, 23 December 2026), never on a schedule. Take a single fix by cherry-pick.
- **Draft:** take one full merge of `nrl/main` just before the cut-over (build order
  step 2), when Knights starts using the club shell. After that, cherry-pick only.
- Until the club shell is cut over, new Knights code goes in new folders. Existing NRL
  files are edited only where we have to, to keep those merges easy.
- Only CI runs here. The deploy, Android and QA workflows were switched off on
  GitHub when the fork was made.
- The first standalone prototype is archived at
  [knights-of-brackenford-standalone](https://github.com/ch-leon/knights-of-brackenford-standalone).
  It is kept for reference only.

**Draft: build order.**

1. **The joust.** Build it beside the rugby match, in `src/match/joust/`, and play it
   in the match lab. Leon watches it and signs it off. The match is the biggest unknown,
   so it comes first, as with basketball.
2. **The cut-over.** Reskin the club shell to the house (section 6), in landscape.
3. **The village.** Add the Kairosoft layer (section 8).
4. **Melee, then archery.**

## 6. From club to house

**Draft.** How each NRL Sim system maps across. Names are placeholders.

| NRL Sim | Knights | Notes |
|---|---|---|
| Club | The house | The banner, colours and heraldry you choose at the start |
| Grounds | The village around your keep | Becomes the Kairosoft town (section 8) |
| Squad (cap 30) | Your knights and squires | About 12 to start with (section 7) |
| Positions (9 in 4 groups) | Order classes (Paladin, Squire, Archer, Templar, Crusader, Berserker, Cleric, Commander) | From the chibi sheet |
| Six stats | Speed, Strength, Defense, Melee, Archery, Piety | From the chibi sheet |
| Traits | Knightly traits ("Iron Seat", "Hothead") | The pop-ups stay |
| Lineup and plan | Who you enter in each event, and how they ride or fight | |
| Nines match and coach calls | Joust, melee and archery, with live calls | Section 9 |
| Ladder and finals | The tourney circuit, ending in a Grand Tourney | |
| Board | Your liege lord | Sets your goals each season; can strip you of the house? |
| Sponsors | Patrons | |
| Supporters | Renown | |
| Academy | Pages | Young recruits each season |
| Missions | Quests | Grows into Dungeon Village 2's quests (section 8) |
| Gear | Arms, armour and horses | |
| Staff | Household officers (master-at-arms, herald, chaplain, steward) | |
| Events cards | Village and court events | |

## 7. Knights

**Decided** (23 December 2026): a house has **about 12 knights** as its starting point,
not NRL Sim's 30, so each one matters.

**Open.** To write together:

- Does every class see all six stats, or (as in NRL Sim) only the four that matter for its role?
- Do knights change class as they level, like Dungeon Village 2's jobs?
- Do horses matter? Are they gear, or a second character with stats?
- Can knights be badly hurt or killed, or is it always "carried to the infirmary"?

## 8. The village (the Kairosoft layer)

**Decided** (17 December 2026): we want all of this.

- A dense town of many building types that fills up over the seasons.
- Knights walk to buildings and use them, with pop-ups like "Strength +1".
- Rewards for placing buildings next to each other, as in Ninja Village.
- Quests outside the tourney, as in Dungeon Village 2.

**Draft: building types.**

- Training: tiltyard, sparring ring, archery butts, pell yard
- Living: barracks, chapel, infirmary, mess hall
- Making: smithy, armoury, stables, fletcher
- Earning: fields, market stalls, tavern, mill
- Fine things: gardens, statues and banners that lift the buildings next to them

**Decided** (18 December 2026): quests can be anything: a search for something
lost, a war, a wedding. A knight on a quest is away, so they miss tourneys while
they are gone, as NRL Sim's missions take players out of matches.

**Decided** (23 December 2026): a knight who fails a quest comes home **hurt and
empty-handed**.

**Draft: quest kinds.** Each picks the knights it suits and pays in its own way.

- **Searches and finds:** a relic, a lost heir, a runaway griffin. These suit
  Speed and Piety, and pay in treasure, gear and renown.
- **Wars:** your liege calls the banners. Several knights go for weeks, it is
  dangerous, and it pays in land, titles and the lord's favour.
- **Weddings and court:** a knight escorts a bride, stands as champion or courts a
  match. These pay in patrons and alliances, and sometimes in a new knight.
- **Monsters:** something has moved into the woods. This is the light fantasy at
  work (section 10).

**Open.** To write together:

- Who offers quests: the liege, villagers, a quest board, events?
- Do villagers live there too, or only your household?
- Does the village grow in land (Ninja Village's land deeds) as well as in buildings?

## 9. The tourney

**Draft.**

- **The joust:** two riders, three passes. Built first.
- **The melee:** teams on foot. This is closest to NRL Sim's match.
- **Archery:** a target contest.

**Open.**

- What can you do live in a joust? A lance aim, a shield set, a spur?
- Is a season one circuit of tourneys, or tourneys mixed with quests and court events?

## 10. World and tone

**Decided** (18 December 2026): **light fantasy**. Dragons, magic and odd creatures
are part of the world, because it leaves more room for creativity. The base is
still a medieval house of knights; the fantasy shows up in quests, events,
buildings and gear.

**Decided** (23 December 2026): the tone is **cheeky**, like NRL Sim's. Knights, lords
and monsters are fair game for a joke, and the limits in NRL Sim's
[tone guide](../hub/tone.md) still apply.

**Open.**

- Where is Brackenford, and who rules it?
- How much magic do knights themselves use? The chibi sheet's Cleric and Piety stat hint at some.

## 11. Never

**Draft.**

- No paid random rewards.
- No copied names, art or levels from Kairosoft or any other game.
- No real people or real noble houses.

---

## Decision log

| Date | Decision | Who |
|---|---|---|
| 2026-12-16 | Pixel-art knights-house management sim; hire, train, compete, watch and influence jousts and melees | Leon |
| 2026-12-16 | References: Dungeon Village 2, Ninja Village, the chibi order sheet | Leon |
| 2026-12-17 | It is a mobile game with NRL Sim's concept, loops and features, reskinned to knights | Leon |
| 2026-12-17 | Landscape, not portrait | Leon |
| 2026-12-17 | Add the Kairosoft village layer: busy town, knights using buildings, adjacency, quests | Leon |
| 2026-12-17 | Start again as a fork of NRL Sim; archive the standalone prototype | Leon |
| 2026-12-18 | Light fantasy: dragons, magic and odd creatures, for more creativity | Leon |
| 2026-12-18 | Quests can be anything (searches, wars, weddings) and take knights away from tourneys | Leon |
| 2026-12-23 | Bring NRL Sim work across only when Knights will use it, not on a schedule | Leon |
| 2026-12-23 | A house has about 12 knights to start with | Leon |
| 2026-12-23 | A failed quest sends the knight home hurt and empty-handed | Leon |
| 2026-12-23 | The tone is cheeky | Leon |
