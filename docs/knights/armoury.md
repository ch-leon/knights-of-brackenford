# The armoury

What the whole thing is meant to be, and at the end what is built. Rules: `src/knights/armoury/`, numbers in `tuning.ts` there, words in
`content.ts`. In the house game: `src/knights/game/armoury.ts`. What gear does in a joust: `src/match/joust/kit.ts`, numbers in `kitTuning.ts`.
**Built:** all eight pieces, but for weapons and carts, which wait for an event that uses them (see [What is built](#what-is-built)). The bots have [checked the prices](balance.md#after-the-armoury).

Your house owns horses, armour, shields, weapons, saddles and carts, and every event draws on them. You buy them, upgrade them, break them and mend them.

What has been tested is under “The numbers”. Everything else is design.

## What the house owns

**Everything belongs to the house.** A knight who leaves takes nothing, and a knight who joins brings nothing. Prices are in crowns.

| Thing | Kinds | Price | Used in |
|---|---|---|---|
| Horse | Fast, steady, heavy | 130 to 230 | Joust, chariot race |
| Armour | Padded coat, mail, plate | 15, 40, 90 | Joust, foot fights |
| Shield | Big, curved, small | 25 | Joust, foot fights, and the big one in chariots |
| Saddle | Low, high, straps | 15 to 40 | Joust |
| Weapon | Sword, great axe, spear, mace, pole, net | 5 to 60 | Foot fights, chariot race |
| Cart | Light, racer, war cart | 90 | Chariot race |
| Cart part | Ram, spiked hubs, high sides, wide axle | 30 | Chariot race |
| Lances | Long ones are free. Oak and hollow are 3 each | 3 | Joust |

Each kind helps with one thing and costs you another. No kind is better than another, but any of them can be upgraded.

### The old set

The house always has an old set for anybody who needs it: a steady horse borrowed from the village, a padded coat, a big shield, a low saddle, long lances and a plain sword.

- **It never runs out and never breaks,** so a broke house can enter anything except the chariot race, which needs a cart.
- **It can’t be sold or upgraded.** Hiring somebody and sending them away never gets you free gear.

A new house also starts with two real horses, Bramble and Pudding, who belong to your first knights today.

### Room for it

- **Horses:** three, or six once you have the stables.
- **Everything else:** eight things, or 24 once you have the armoury. Lances don’t count.
- **Selling** pays back half of what you’ve put in, upgrades included. A horse is worth less each year.

## Upgrades

Everything you own is Plain, Fine or Master, and everything can be upgraded.

|  | Costs | Takes | Needs |
|---|---|---|---|
| Plain to Fine | Half its price again. A horse is 45. | One week | The smithy, or the stables for a horse |
| Fine to Master | Its full price again. A horse is 90. | Three weeks | The same |

- **An upgrade makes a thing better at what it’s good at.** Its weakness stays. A Master war horse hits harder and is still easy to hit, so you still choose for the rival in front of you.
- **Horses are trained, not forged,** but it works the same way.
- **Lances** are upgraded once for the whole house, at the fletcher: 30 for Fine, then 60 for Master.
- **One at a time.** The smithy does one upgrade at a time, and so do the stables. A thing being upgraded can’t be used, so you pick your moment.
- **A broken upgrade drops one step.** When a Master shield splits, it comes back as a Fine one. Only Plain things are lost for good.
- **You can see it.** Fine things have a trim in your colours, and Master things have metalwork that catches the light.

## Horses

A horse is somebody, not a number.

- **It has a name, an age and one habit.** One hates drums, and one bites whoever saddles it. Habits are small and mostly for character.
- **It gets tired,** with the same four words knights have. A Tired horse starts a joust as if it had already spurred once. You can’t send out a Spent one.
- **It goes lame.** About one joust in 25 costs a horse three weeks.
- **It grows old.** After about six seasons it retires to the field by the village, where you can still see it.
- **It knows its rider.** After six outings together, the horse’s weak side matters a quarter less for that knight. Give it to somebody else and they start from nothing.

The horse dealer brings three horses every four weeks, and you see their ages and habits. Everything else is always for sale.

### Horses can die

It’s rare. Expect one or two in ten seasons, and most of the risk is your choice.

| When | Chance |
|---|---|
| A joust on a rested horse | 1 in 400 |
| A joust on a Tired horse | 1 in 100 |
| An old horse, in its last season | Twice as likely |
| Your cart is wrecked | 1 in 12 that one of the two dies |

- **You’re warned first.** The entry desk marks a Tired or old horse as a risk before you send it.
- **The event stops for it.** The crowd goes quiet, and nobody makes a joke.
- **It costs you.** The horse and its training are gone. A rider who knew it loses 6 loyalty, or 12 if you sent it out Tired or old.
- **It’s remembered.** It goes in the paper and the long memory, and a stone goes up in the field. If a rival’s horse dies against you, that house remembers it too.
- **The borrowed village horse** only ever goes lame, and the village lends another.

Knights still never die in sport.

## Getting ready for an event

1. You see who’s coming and what they usually bring, so there is something to answer.
2. You choose who goes. Each knight is already wearing what they last used.
3. You change what you want. Anything in use elsewhere, broken, lame or being upgraded is greyed out, with the reason.
4. Each rider can also **pack one spare thing**, and swap it in between jousts.

“Get them ready” fills in a sensible set with one tap. It’s meant to be decent, not the best answer.

The one spare is there because a cup has three rivals in a row. Swapping one thing wins nearly as much as changing everything, with far less tapping.

**One use a week.** A horse, a cart or a suit of armour goes to one event a week, with one knight. That’s what makes you choose between the joust and the chariot race.

### Checking the mounted art

In development, try `#joustlab?left=r1z-solid-Archer&right=iri&seed=2&gear=heavy.plate2.tower2.long2.high~steady.plate.tower.oak2.high`.
The hire wears named plate and carries a named tower shield and long lance. Iri has an oak lance.
Both sit high. Swap the sets around the `~` to check the same faces with different equipment.
The renderer uses the figure returned by `dressed`. Changing a pose grants no gear or upgrades.

## Breaking and mending

| What happens | What it costs |
|---|---|
| A shield cracks once | 5 to mend |
| A shield cracks twice | It drops a step, or is lost if it’s Plain |
| A high saddle stops a fall | 6 to mend |
| Armour takes a bad hit | 5 for mail, 6 for plate |
| A cart is damaged | About 14 to mend |
| A cart is wrecked | The cart and its part each drop a step, or are lost if they’re Plain |
| An oak or hollow lance | 3 each, used up |

- **Mending takes a week.** The village can mend one thing a week, or three once you have the smithy.
- **The smithy earns less while it works.** Each thing mended or upgraded takes about 10 crowns off what it makes that week.
- **You choose what goes first.** If you don’t, the smith starts with whatever you used last.
- **Each horse eats** 3 crowns a week, whether it works or not.
- **Every event ends with the bill,** so you see what winning cost.

## Things from quests

A find used to add 3 to a knight’s stat and be forgotten. New finds are real things in the armoury ([how](#finds)).

- **Each has a name and one odd rule.** For example, a shield that never cracks on the first pass, or a horn that only works when you’re losing.
- **There’s only one of each.** It can’t be bought, but it can be upgraded like anything else. If it breaks it takes three weeks to mend, and it’s never lost for good unless you sell it.
- **Finds already in a save keep their 3 points.** Nobody loses anything.

## Your knights care

| What you do | What it does |
|---|---|
| Give somebody the horse they know | They ride it better |
| Give their horse to somebody else that week | They lose 3 loyalty, unless the two are friends |
| Sell a horse somebody knows | They lose 8 loyalty |
| Send them out in worse than a teammate at the same event | Rivals mind and friends don’t |

It reaches you through the morning court:

- Bram wants the grey horse for the Grand, and so does Hesper.
- The smith has two broken things and time for one before Quarterday.
- Lady Strake offers 260 for a horse you bought at 150. Somebody has ridden it for three years.
- The old steady horse is slowing down. One last season, or out to grass?

## The seven houses

Rivals must play by the same rules, or this only makes you stronger.

- **They own things and upgrade them.** Each lord or lady buys to their taste, from the purse they already have.
- **You can hurt them.** Wreck Lady Blunt’s war cart and she brings something worse until she can pay for another.
- **They learn.** Bring the same set twice in a row and rivals who saw it bring the answer to it. A house going for glory learns fastest.
- **You see last time, not this time.** The entry desk shows what each rival brought last time, and says if they’ve bought or upgraded something since.
- **Lord Grubb copies you,** and Lord Oddwick still can’t be predicted.

## Whether you call the joust or not

The armoury works the same either way, so you can decide later. You choose the set, then either tell your rider what to do or call each pass.

It does change how strong you are. With Plain gear on both sides, the right set wins 66% against six made-up rivals. The right set and the right call every pass wins 72%. If the calls stay, the rivals have to learn faster.

## The numbers

### What is each step worth?

A knight picks the best answer to each of six made-up rivals, with equal riders. This was measured on a model of the joust, before any of it was built.

| They can choose from | They win |
|---|---|
| The old set | 56% |
| And one bought thing | 58% |
| And three | 61% |
| And five | 64% |
| Every kind, Plain | 66% |
| Every kind, Fine | 70% |
| Every kind, Master | 75% |
| Every kind, Master, against Master rivals | 69% |

- **Upgrades are worth having.** With random sets, all Fine beats all Plain 54% of the time, and all Master beats it 58%. One Master thing on its own adds one to three points.
- **There’s still no best set.** When everybody has Master gear, the best of 729 sets wins 60%. With Plain gear it was 58%.
- **One spare is enough.** In a cup against three rivals with Plain gear, one set for all of them wins 61%. One swap wins 65%, and changing everything wins 66%.

### What does it do to ten seasons?

Practice houses played ten seasons with these prices, 48 of each kind. “Keep up” is how much of your advantage the rivals cancel by buying, upgrading and learning.

| A sensible house | First places, season ten | First places, career | Weeks of wages saved | Rooms built | Knights lost |
|---|---|---|---|---|---|
| Today, no armoury | 49% | 44% | 5.2 | 1.8 | 2.5 |
| Rivals never keep up | 59% | 52% | 5.1 | 1.2 | 1.8 |
| Rivals half keep up | 53% | 46% | 4.6 | 0.7 | 3.2 |
| Rivals keep up three quarters | 49% | 42% | 4.4 | 0.4 | 4.2 |

- **Rivals have to keep up at least three quarters.** Upgrades make this matter more than before. The target for season ten is 35% to 45%.
- **It takes too much from rooms in the keep.** Rooms 30% cheaper only bring it back to 0.8, so piece 7 has to go further.
- **Big houses upgrade slowly.** With twelve knights to pay, a sensible house makes 20 to 45 upgrades in ten seasons. A small one makes 50 to 75, which gives small houses a strength of their own.
- **It helps with the house that never hires,** which has nothing to spend on. Its savings fall from 14 weeks to about 7 if rivals keep up three quarters.
- **Horse deaths came to one or two** in ten seasons.
- **Debt stays rare,** at about 1% of weeks.
- **Two of the first prices were halved:** repairs, and then upgrades, because a big house could hardly afford any.

This test is rough. It counts good gear as extra skill in every event, and doesn’t play out real choices, storage for small things, or time lost to mending. Piece 7 has to repeat it properly.

## On screen

- **The Armoury page** opens from the armoury, the stables or a button beside the village. Racks, stalls and a workbench show what you own.
- **Each thing has a short history:** who used it, what it won, and what broke it.
- **It shows on your knights.** Plate, shields, horses and saddles look the same in the village, at the entry desk and in the match.
- **It opens in week 4 of a new house,** the week of the first Quarterday, with the old set, two horses and the smith’s shop. The horse dealer first comes in week 7.

## How it fits the code

- **A new system,** `armoury`, with one line in `src/knights/game/systems.ts`. Its save section, weekly step and screen follow from that. Rules go in `src/knights/armoury/`, with every number in its own `tuning.ts`.
- **Old saves:** up to three horses that already have names, from the knights at home, become the house’s, with their kind taken from their coat. Everybody else rides a borrowed one. A knight’s `mount` stays as a picture only.
- **In the joust,** a rider carries their gear and its steps on `Jouster`, and `odds.ts` adds its terms. With no gear the odds are exactly today’s, so old jousts replay the same. Odd rules on finds use `effects.ts`, which already exists.
- **What each rider took** is saved with the competition, like the calls are, so a reload gives the same result. The tent gains one job: swap the spare.
- **Wear and deaths are worked out once,** as the competition finishes, from what happened in it and its own dice.
- **Rivals’ things** go in `houses.books`, beside the purse.
- **Loyalty** moves only through new facts in the long memory, as everything else does.
- **Chariots and foot fights** read the same things once they’re built. Until then the shop doesn’t sell carts, poles or nets.

## It’s done when

1. No joust set wins more than 61% with equal knights and equal steps, and no single kind averages outside 46% to 54%.
2. All Master beats all Plain between 55% and 60% of the time.
3. A sensible house wins no more in season ten than it does today, and moving towards 45%.
4. It owes wages in fewer than 2% of weeks, and still builds at least one room in ten seasons.
5. A house that never hires saves no more than 9 weeks of wages.
6. The bots change what a rider wears in at least half of their events.
7. A house with no crowns can enter a joust and a foot fight, and hiring and releasing knights never adds a thing to the armoury.
8. A house loses between one and three horses in ten seasons, and never one it wasn’t warned about, unless the horse was rested.
9. An old save opens, keeps its finds’ points, and has its named horses.
10. Closing the game mid-event and coming back gives the same result and the same bill.
11. Getting three riders ready with “Get them ready” takes no more than three taps.

## Pieces to build

1. **Things and sets:** what everything is, its step, the old set, the save, and old saves.
2. **The joust reads them:** the odds with all three steps, the wear, the bill, and the tests.
3. **Getting ready:** choosing sets at the entry desk, packing a spare, and “Get them ready”.
4. **The Armoury page:** the shop, the horse dealer, storage, mending and upgrades.
5. **Horses as animals:** tired, lame, old, dying, and knowing a rider.
6. **The rivals’ things:** buying, upgrading, breaking and learning.
7. **Money:** the bots buy, upgrade and choose, the ten seasons are measured again, and room prices are set.
8. **Knights and quests:** loyalty, court visits and named finds.

Once 1 and 2 are in the game, 3, 4, 5 and 6 can be built side by side. Then 7 needs all four, and 8 needs 3, 4 and 5. Piece 6 has to land before anybody judges how hard the game is.

## Not in the first version

Making your own gear, painting it, breeding horses, horses dying on quests, stealing from rivals, and staking a horse or armour on a match.

## What is built

Pieces 1 to 3: the things, the old set, the save, a joust that reads them, and choosing who wears what. Piece 4: [the Armoury page](#the-armoury-page). Piece 5: [horses as animals](#horses-as-animals). Piece 6: [the rivals' things](#the-rivals-things). Piece 7: [money](#money). Piece 8: [finds](#finds) and [knights who mind](#knights-who-mind).
A new house has Bramble, Pudding and the old set.

- **The save:** `game.armoury` has every `things[]`, how good the house's `lances` are, and what each knight was last `wearing`. A thing
  can be waiting for the smith (`mend`, in crowns), `away` until a turn, and already `used` this turn. `whyNotUse()` says which, in words.
- **The only way in is `add()`.** Nothing about hiring calls it.
- **What a coat means:** grey, white and chestnut are fast, dun, roan and palomino are steady, bay and black are heavy. The village only lends steady ones.
- **Who wears what:** `setsFor(game, ids, asked)`. Everybody puts on what they last had, each thing goes to one rider, and the old set fills
  the gaps. Pass `asked` to `enterCompetition` or `chances` to choose for them. Being lame for a week doesn't make anybody forget their horse.
- **On the day:** each `Entrant` has a `kit`, kept with the competition. Gear counts only when both riders have some, so a joust from an older save goes the way it always would have.
- **Rivals** bring a Plain set each, to their lord or lady's taste two times in three (`tastes.ts`). From there each house buys, breaks and learns for itself: [the rivals' things](#the-rivals-things).
- **Wear:** each finished `Bout` keeps its `toll`. `afterEvent()` turns the tolls into a bill and applies it once. Lances are paid for out of
  the prize. The rest is left on each thing as `mend`. A crack put right in the tent costs nothing, and a split shield that drops a step still needs mending.
- **What you see:** padded coat, mail or plate, the shield, the lance, the saddle and the horse are drawn on the rider (`dress.ts`). A split
  shield is gone for the next pass. Fine is trimmed in the house's colours and Master in gold.
- **What you're told:** each pass is ridden again without each thing, on the same dice (`kitCredit.ts`). Whatever changed it most is named under its rider, green if it helped them and red if it didn't, and the end of the joust says what mattered over all of it.
- **To try any two sets:** `#joustlab?gear=heavy.plate2.tower.oak1.low~fast.light.small.long.high`, in the order horse, armour, shield, lance, saddle. The number is the step.

### Getting ready

From week 4 (`ARMOURY_TUNING.opens`), the entry desk's gold button is **Get ready** before any joust. The rules are in
`src/knights/game/ready.ts` and the page is `src/knights/ui/ready.ts`.

- **Everybody starts in what they last wore.** Tap a thing to change it. Whatever can't go is greyed out with the reason: a teammate has it, it's
  been out this week, it needs mending, or it's away. `choicesFor()` has the list and `notesOn()` has anything to know about a thing first.
- **`putOn()` gives back `asked`,** which goes to `enterCompetition` and `chances`. It only has riders somebody changed, so nobody forgets a horse that is lame today.
- **"Get them ready"** is one tap for every rider, by rule of thumb (`ARMOURY_TUNING.squire`): the better steps, plate, a high saddle, their own
  horse, and a second shield if there is one. Whoever was picked first chooses first. It never looks at who is coming, so a player who does can beat it.
- **One spare each,** wherever a rider could joust twice. It goes in `Entrant.spare`, and **swapping it in is a fifth job in the tent**, so it costs the mend or
  the rest. It stays on until it's swapped back. Each shield keeps its own cracks and each horse its own tiredness. Anything packed has had its use for the week.
- **`entrant.kit` is only what they arrived in.** Ask `kitOn(competition, id, bout)` what they had on in a joust. The bill does.
- **The rivals are shown as you last saw them.** `armoury.seen` keeps what each named rival had on, whenever one of yours was there. Before that you see what their
  lord or lady likes (`TASTES`), which is right about two times in three. The odds at the entry desk go by the same guess (`asKnown()`), and only the day itself uses what they really bring.
- **Not built:** anything for foot fights or carts, since no event reads them yet.

### The Armoury page

`src/knights/ui/screens/armoury.ts`, from week 4: a button beside the village, and one in the panels of the armoury, stables, smithy and fletcher.
Go to a thing with `desk.go('armoury', id)`, or to `lances`, `shop` or `dealer`.

- **The rules** are `shop.ts` and `dealer.ts` in `src/knights/armoury/`: `buy`, `improve`, `mend`, `sell` and `workDone` take any armoury, so a rival's
  can use them too. What stands in your house's way (crowns, buildings, room, a job already on) is `src/knights/game/smith.ts`.
- **A step goes up as the work starts,** and `away` keeps the thing out of use until it's done. Lances are the exception: everybody
  uses the old ones until `fletching`, the turn the better ones are ready.
- **A Fine upgrade or a mend started after an event is back for the next week's.** Master takes a thing away for two whole weeks after this one.
- **The smith works by himself.** As each week ends he mends whatever nobody sent, last used first, as many as he has places for. He is paid after
  the wages and never out of the last 60 crowns. "Mend it now" only changes the order.
- **The smithy's lost earnings** are never more than the village made that week.
- **Horses eat** from week 4, also after the wages and never out of the last 60 crowns.
- **A sale** pays half of what went in, less what mending it would cost. A horse loses a sixth of that for each season. Bramble and Pudding were
  never paid for, so only their training is worth anything.
- **The dealer** comes in week 7 and every four weeks after, with one fast, one steady and one heavy horse, and stays two weeks. They're the same
  three until he goes. Each may have up to three seasons behind it, and he asks a sixth less for each. A button on the village's notice says he's here until you've looked.
- **Weapons and carts aren't in the shop yet,** because no event uses them. Add their slot to `FOR_SALE` with the first one that does.
- **The pictures** are `gearArt()` and `stallArt()` in `src/art/knights/armoury.ts`.

**Feeding, on its own, changes little.** Measured before the bots could shop. 16 houses of each kind, ten seasons, before and after: a sensible house's first
places stay at 43% over a career, and 51% goes to 48% in season ten, which is within the noise. A house that never hires saves 13 weeks of wages, down from 16.

### Horses as animals

Rules in `armoury/horses.ts`, words in `horseWords.ts`, numbers in `HORSE_TUNING`, and the game's side in `game/horses.ts`. A horse's own
details are in `thing.horse`: who it knows (`together`), how `tired` it is, its `habit`, and `since`, the turn it was first ridden, which can be before the game began.

- **Tired** uses the riders' own four words and numbers. A Tired horse stays at home and its rider takes the village's, unless you ask for it by name. A Spent one can't go.
- **Lame** is three whole weeks away. A village horse can go lame too, which costs nothing.
- **Habits** are ten, and most are only words. Five do something small: hates drums (tires more at the big events), sleeps well (rests faster), watches its feet (half as often lame), and quick or slow to take to people.
- **Old:** five to seven seasons, fixed by the horse. You're told as the season before its last one ends. Then it goes to the field west of the village.
- **Knowing a rider** takes six events. Bramble and Pudding already know whoever they came with.
- **Dying** is rolled for each joust and shown after that rider's last one, so nobody rides a horse that isn't there. The dice are the event's
  own seed and the rider, so a reload changes nothing, and neither does picking another horse.
- **When one dies:** a page of its own before the prizes, no parade, the top story in the Crier, a stone in the field, and everybody it knew remembers (`horseDied`, or `horseRisked` if it went out Tired or old).

| Call | For |
|---|---|
| `rollHorse(dice, turn, taken)`, `horseWords(horse, turn)` | A new horse for the dealer or a rival, and its age and habit in words |
| `horseNotes(thing, rider, turn)`, `horseWarnings(game, ids, asked)` | What to say before somebody takes it out. Any new way of sending a horse has to show these |
| `horsesAfter(armoury, competition, …)`, `horsesWeek(armoury, …)` | What an event and a week do to any armoury's horses, yours or a rival's |
| `rivalHorsesDied(game, competition, news)` | A rival's horse died against you, and that house remembers. |

**Measured** with `releaseBots.ts`, 24 houses for ten seasons each, before the bots could buy horses. The two full stables were given new ones as they needed them:

| House | Horses that died | Retired | First places, season ten | First places, career |
|---|---:|---:|---:|---:|
| Sensible, with only its first two horses | 0.3 | 1.8 | 52% | 44% |
| A full stable, resting them | 1.1 | 9.7 | 51% | 45% |
| A full stable, riding them Tired | 1.3 | 9.6 | 53% | 45% |

### The rivals' things

Each of the seven houses has an armoury of its own in `houses.books[house].gear`, the same type as yours, and pays for it from its purse. The rules are in
`src/knights/houses/gear.ts`, every number in `HOUSES_TUNING.gear`, and the house game's side in `src/knights/game/rivalGear.ts`. The numbers are drafts.

- **They start** with the Plain set their riders were always seen in, and the horses they came on. An older save gets the same.
- **Their week** comes after wages: horses rest and eat, the smith mends up to three things, then a house may buy one thing and have one made
  better. It pays your prices, waits as long as you do, and has the same room. The best rider dresses first.
- **They keep wages back.** A house buys only with what it has beyond one to five weeks of wages, by its plan, and never if that would
  leave it unable to carry its riders for ten weeks. For a horse it goes down to one week.
- **What breaks is gone or worse.** The same breakages as yours, on the same dice. Until the smith is paid, that rider has the old one.
- **Their horses** tire, go lame, grow old and die by your rules. A Tired one stays at home. A house remembers one that died against you.
- **They learn only from events their own riders were at.** The same set is any with three of its five kinds unchanged. A house after glory has
  the answer the next time, and the others after seeing it twice running. They forget after a season.
- **Lord Grubb** wears what he last saw you in. **Lord Oddwick** decides again every week.
- **What you see:** "New at Silverwind since: fine low saddle" under a rider you have met, when choosing gear. Their page under Your rivals has the latest things they got.

| Call | For |
|---|---|
| `rivalsGeared(game, houses)` | What everybody rides out in this week |
| `afterThem(game, competition)` | An event is over: breakages, horses, lances and lessons for every house that was there |
| `gotSince(game, rider, turn)` | What that rider's house has bought or improved since |
| `edgeOf(mine, theirs)` | How often one set beats another between equal riders, worked out without riding. Close to what real jousts give (correlation 0.92) |
| `bestAgainst(choices, foes, from)` | The best set to be had against those |

**Measured** with `ARM_HOUSES=96 npx vite-node tests/knights/armBots.ts`, ten seasons each. The house spends sensibly, and dresses for what each rival wore last time.
The gear columns are how often its set would beat its rival's with equal riders, so 50% means the gear cancels out.

| Your house and the rivals | Gear alone, seasons 1 to 3 | 4 to 7 | 8 to 10 | Career | First places, season ten | First places, career |
|---|---:|---:|---:|---:|---:|---:|
| The old set, against rivals who never buy | 50% | 49% | 49% | 49% | 40% | 38% |
| Gear, against rivals who never buy | 53% | 58% | 61% | 58% | 46% | 42% |
| Gear, against these rivals | 50% | 51% | 53% | 51% | 41% | 36% |
| The old set, against these rivals | 46% | 43% | 42% | 43% | 34% | 33% |

- **Rivals cancel 76% of what gear gives you** over ten seasons: 77% in seasons 4 to 7, and 66% in the last three. Counting jousts won, they cancel 94% of it in
  those last three, because gear also takes crowns from your house's rooms.
- **Going without is worse than it was.** The old set wins 43% against rivals who have upgraded.
- **These figures are from piece 7,** with bots who dress for what they last saw, share out finds, and buy from the dealer when he is here. Places count jousts only.
- **Strangers passing through** still ride in Plain gear, and they are now the easiest to beat: 58% in a smaller run of 8 houses. Lord Oddwick was next (56%), since a whim is rarely an answer.
- **Nobody goes broke from gear.** Houses sell somebody for want of money 1.4 times a season between them, about as they did before they bought anything.
  An income of 84 crowns couldn't stand it: the purse now gets 112.

### Money

What everything costs, and the full tables, are in [balance.md](balance.md#after-the-armoury). In short, after ten seasons a sensible house has built 1.8 rooms,
owes wages in 1% of weeks and changes what a rider wears in nine events out of ten. A house that never hires has 8 weeks of wages saved, down from 13.

- **Rooms in the keep are half price,** because gear comes out of the same purse. No price in the shop moved.
- **To change a price,** change it in `ARMOURY_TUNING`, `ROOM_COSTS` or `HOUSES_TUNING.gear`, then run `RELEASE_HOUSES=48 npx vite-node tests/knights/releaseBots.ts`
  (about ten minutes on four cores) for the houses, and `armBots.ts` for the rivals.
- **Anything that brings a house more crowns,** or makes mending or horses cheaper, needs both again.

### Finds

There are nine, one for each quest that pays gear. Rules and words are in `src/knights/armoury/finds.ts`, and bringing one home is `src/knights/game/finds.ts`.
Two are shields. The other seven go in a place of their own, "For luck", so a rider has one treasure at most and it never replaces armour.

| Find | Its odd rule when Plain | Plain | Fine | Master |
|---|---|---:|---:|---:|
| Griffin-feather helm | Spurring never tires the horse, and once at each event a miss on a spur scrapes instead | +2.3 | +2.4 | +2.4 |
| Second-best sword | Against somebody better, a tenth of the difference stops mattering | +1.1 | +2.1 | +3.3 |
| Spare chalice | Once at each event, a miss in the last pass scrapes instead | +2.3 | +2.4 | +2.4 |
| Opinionated key | They can't brace. Out-calling somebody is worth a quarter more | +0.9 | +1.5 | +2.8 |
| Horn that waits its turn | Once at each event, while they're behind, a scrape breaks the lance | +1.1 | +1.2 | +1.2 |
| Hat nobody will own up to | Being out-called matters a tenth less | +0.7 | +1.4 | +2.2 |
| Griffin's claw | Once at each event, a lance that breaks in the last pass cracks their shield as well | +2.1 | +2.3 | +2.3 |
| Shield under the X | Curved, and never cracks on the first pass | +3.2 | +3.3 | +3.2 |
| Eggshell shield | Small. Once at each event, while they're ahead, a lance that should break on it slides off | +1.3 | +1.4 | +1.4 |

The numbers are more wins in a hundred jousts between equal knights, against the same set without the rule. The sword's are against a rival 8 points better.
`npx vite-node tests/knights/findBots.ts` measures them, and has to be run again if a rule changes. About 3 is the most any may add.

- **The rules are effects** ([how they work](competitions.md#traits-in-the-joust)), so the caller says so when one decides something. A better step makes the rule happen more often, or matter more.
- **Only one of each.** `bringIn()` is the only way in. Find one you own and it was a copy: it pays half the find's price, and the quest board says so before you send anybody. Sell yours, and the quest can bring it home again.
- **Never lost.** A Plain one that breaks is mended, not gone. A treasure breaks when its rider falls. Mending takes three weeks, doesn't use one of the smith's places, and costs 8 crowns for a treasure.
- **A find from before** keeps its 3 points, still goes with its knight, and is never turned into a thing. No new one adds to a stat.
- **What one is worth,** 40 crowns, was looked at with every other price in piece 7 and kept. That is what upgrades and sales are reckoned from.

### Knights who mind

`src/knights/game/minds.ts`. Each of these is one fact in the [long memory](memory.md), so it shows under "Why?", and each is written on the page before you do it.

| What you do | Fact | Loyalty |
|---|---|---:|
| Send somebody else out on a horse they know, or one you promised them | `horseGiven` | −3 |
| Sell a horse they know | `horseSold` | −8 |
| Send them out in a set at least three points worse than a rival's, at the same event | `worseGear` | −2 |

- **Nobody minds a friend having it,** or somebody the horse knows as well, unless you promised it to them.
- **They mind once,** when the horse changes hands, and not again each week it stays with the same rider.
- **A set's points** are one for each thing the house owns and one for each step (`finery()`).
- **"Get them ready" never lends a horse** that knows somebody.
- **Four matters at the [morning court](court.md)** are about the armoury: two knights who want one horse, a smith with time for one job, an offer for a horse somebody knows, and an old horse's last season.
  Say whose a horse is there and it is a promise until the season ends (`horse.promised`).

**Measured** with `releaseBots.ts`, 32 houses for ten seasons, before and after: a sensible house's first places go from 44% to 43% over a career and stay at 40% in
season ten, and its knights' loyalty from 75 to 74. That was before the bots dressed anybody by hand. Now they do, it is still 74.

### Measured in the game's own joust

Equal knights making their own calls, or told to lean on one. `npx vite-node` with `rankSets` and `stepAgainst` from `tests/knights/gearBots.ts`.

| | Measured | Should be |
|---|---|---|
| Best set and call when everybody is Plain / Master | 58% / 60% | 61% at most |
| Any single kind, everything else random | 47% (hollow lances) to 53% (long lances) | 46% to 54% |
| All Fine / all Master against all Plain | 54% / 58% | Master 55% to 60% |

**Three slim, clever things together are a bad idea:** a steady horse, a padded coat and a small shield win about one in three.

**Whole seasons are where they were.** 48 houses of each kind for ten seasons (`releaseBots.ts`), before and after piece 2: a sensible house's first
places go from 44% to 45% over a career, and from 49% to 52% in season ten. The other five kinds move by two or three points over a career. That
is with the old set against rivals in Plain gear, and nothing to buy yet.
