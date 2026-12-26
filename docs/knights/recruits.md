# Knights for hire

How new knights are made, and where to change them. Lab: `/#recruitlab`. In the house game
the board is `src/knights/game/hiring.ts` and its screen is `src/knights/ui/screens/hiring.ts`.

| To change | Edit |
|---|---|
| Any number: class shapes, ages, fees, wages, board mix | `src/knights/people/tuning.ts` |
| Names, bynames, horses, villages | `src/knights/people/names.ts` |
| Traits and what they say | `src/knights/people/traits.ts` |
| What a contest trait does in a joust | `src/knights/people/joustTraits.ts` |
| Oaths: what each says, what breaks it and who asks for it | `src/knights/people/oaths.ts` (numbers: `OATHS` in `tuning.ts`) |
| One-line backgrounds | `src/knights/people/backgrounds.ts` |
| What each class tends to wear | `src/knights/people/looks.ts` |
| How a rival's mood shows: bandages, steam, rosettes | `src/art/knights/people/temper.ts` (when: `src/knights/rivals/temper.ts`) |
| Which traits you can see, and what gives each away | `src/art/knights/people/telltales.ts` (small pixels in `telltalesSmall.ts`, paintings in `telltalesLarge.ts`) |
| How faces, hair and hats are drawn | `src/art/knights/people/` (`head.ts` for sprites, `back.ts` for the same heads from behind, `portrait.ts` and `hats.ts` for portraits) |

## In the house game

- **Five people at the gate, from week 6.** Open it from the barracks, or from Your knights. Some leave each week and
  others turn up, so a place you hire from stays empty until next week.
- **You choose how long they sign for,** one to three seasons ([contracts](contracts.md)). Longer costs a bigger fee.
- **It costs a fee now and a wage every week.** The screen says what the wage bill becomes and how many weeks of it are
  left in the purse, before you choose. The house refuses if the purse is short, wages are owed or all 12 beds are taken.
- **Nobody at the gate shares a name with anybody you have.** `openBoard` and `nextWeek` take the people the house knows.
- **Knights a quest promised** are listed under the board while they wait for a bed. They have no fee, and move in at the end of
  the week if there is one. The screen warns you before you hire into the bed they were promised.
- **Sending a knight away** is on Your knights. It says what it saves, and why not if they are hurt or busy.

## At the practice green

In `#house`, open **Knights → Hire a knight** from week six. The list shows arrivals
in their own colours. Only the selected portrait and the figure beside it try on your
colours, badge and pattern. **Mount** shows the horse from the recruit’s picture.
**On foot** returns them to the ground. The hire buys no equipment. In competition,
a new knight rides the village loan horse until you give them one in the armoury.

The 1.62 second performance in `src/art/knights/tryout.ts` starts at rest, holds
a class stance, then finishes in [their own flourish](#how-they-salute). Archers draw
an imaginary string, Berserkers square up, Clerics join their hands and Commanders
point the way. Crusaders guard the chin, Paladins tap their collar, Squires crouch
and Templars cross their wrists. **Replay** repeats this without touching the offer.
The [phone controls](phone-comfort.md#hiring-a-knight) also work in reduced motion.

## Oaths with small print

**Draft.** From week 14, the second of season two, three strangers in five want one thing in writing. Swear to it and 30% comes off the fee, or pay in full and promise
nothing. They are the [promises](promises.md) that strangers ask for. There are 15, such as "I will not ride for a goose". Rules: `src/knights/people/oaths.ts` says
what breaks each, and `src/knights/game/oaths.ts` does the hiring, the week and the arguments. Tests: `oaths.test.ts`.

- **The game checks it itself,** each week after the competitions and the wages. The week they join doesn't count.
- **You are warned first.** The entry page and the quest board say when a knight you picked would have their oath broken, and
  Knights has a dot when one is about to be. Their page on Your knights shows the oath and how it stands.
- **Breaking one** costs 3 renown, and they don't train for 3 weeks, or 2 with a friend at home to talk them round. If it was about another
  knight and neither has a tie, the two are Not Speaking. One war is one argument, but an Archer who stays is a new one after each sulk.
- **Paying the crowns you saved** ends the sulk and the oath, at any time.
- **Keeping one** to a season's end pays 5 renown, if it was sworn, or last broken, at least 8 weeks before.
- **Two earned names:** of the Small Print, for two seasons kept, and the Wronged, for three arguments.
- **Traits lean on who asks for what:** Works for Pie is five times as likely to want to be home for the Pie-Off. The offer comes from the
  recruit's own seed, so it is not saved with the board. A sworn one is saved on the knight (`oath`).
- **You can't swear what is already untrue,** such as no Archers in a house with Cael in it.

Open, for Leon: should your first four knights be able to ask for one too? Is a one-off saving enough, or should the wage be lower as well?

## How it works

- `makeRecruit(seed, { tier, order })` always gives the same knight for the same inputs. Each part
  (stats, name, look and so on) has its own dice, so adding a trait does not change anyone's face.
- `openBoard(seed)` and `nextWeek(board)` run the hiring board. `makeHousehold(rng, 12)` fills a house
  with twelve people you could not mix up.
- A recruit has the same `look` and `mount` as the eight named knights, plus a `face`.
  `figureFrame()` draws them on foot or mounted and `portraitArt()` paints the portrait.
- `knightFrame`, `isoKnightFrame`, `fallFrame` and `isoFallFrame` take a named knight's id or any
  figure, so a hired knight or a rival jousts, falls and walks the village as themselves. Cache their
  pictures by `spriteKey` or `isoKey`, which go by what is drawn, not by id.
- To see a town full of them, open `/#knightslab?view=village&folk=hired`. The eight named knights' names stay out of the hiring pool.

## Faces and expressions

The [character design bible](character-design.md#recruits) shows the five expressions on generated knights, both on foot and mounted.

A recruit's hairstyle and iris colour pick one of four jaw and nose shapes in
`src/art/knights/people/faceShape.ts`. The portrait and the moving figure share the same head drawing. The field version
leaves out the background, shoulders and weapons and looks towards the opponent.
A hat, a change of house, grey hair or a new result leaves it alone. Existing saves
already contain everything the painters need. No extra dice are rolled.

At rest, the five expressions and any current rivalry set the eyes, brows and mouth.
When the result is shown, the usual expression decides the reaction. A bright knight
laughs or tears up. A fierce knight roars or grits their teeth. A helmet stays shut,
with a glint through the visor. Rival bruises and the other signs of temper remain visible.

The eight named knights use three 72 × 72 portraits each from
`src/art/knights/assets/expressions/`. Run `node src/art/knights/tools/fieldHeads.mjs` with
`sharp` installed after changing these pictures. It removes the navy background and
packs the same pixels in `fieldHeads.json` so the game can draw them synchronously.
Each head turns about its own anchor on the neck, on foot and on horseback.
The original reference portraits stay in the
imported sheet gallery. Borrowed hats still use the generated painter.
`withReaction` makes a temporary figure for a result, homecoming or remembered story.
The normal roster and the save keep the original figure.

## Traits you can see

**Draft.** 27 of the 41 traits show as one small thing the knight carries: a chick for a Mother Hen, a goose keeping an eye on
someone Afraid of Geese, an arrow stuck in someone who Misses Barns.

- **Everywhere at once.** Anything drawn from a figure with `traits` shows them: portraits, the village, both joust views, falls,
  the melee, the odd contests and postcards. So keep `traits` when you copy a figure. Nothing is saved, so old saves have them too.
- **Rivals and people for hire too,** so you can read a rival before the lances drop. The Masked Stranger shows nothing.
- **Never on the head.** Hats, hair and moods have that. The first trait goes on the shoulder and the second at the belt; in a
  portrait, one on each shoulder. A smug rival's rosette takes the first shoulder, so only their first trait shows, on the other.
- **The trait list shows the same picture** beside each trait, which is how a player learns them.
- **The other 14 have nothing** because they are about how somebody rides or feels: `cool-head`, `fast-starter`, `poor-loser` and so on.
- **To add one:** a line in `telltales.ts`, at most 12 by 12 pixels in `telltalesSmall.ts` and a painting about 22 pixels across in
  `telltalesLarge.ts`. See them all at `/#recruitlab?view=gallery`.

## Traits you can watch

**Draft.** Six traits change what a knight does about the village. It is for show: the rules never ask, so nobody trains, earns
or arrives any differently, and nothing is saved.

| Trait | What you see |
|---|---|
| Afraid of Geese | A "!", then a long way round any goose. If you haven't won the goose, one waits at the crossroads |
| Carrot Pockets | Their horse follows them about, and waits outside |
| Mother Hen | Three chicks in a line behind them |
| Heavy Sleeper | Asleep on their feet for the first half of a visit to a yard. In the lists, asleep in the saddle |
| Always Whistling | Notes |
| Holds the Map Upside Down | On a long walk, sets off the wrong way, stops with a "?", then runs to catch up |

- **See them all** at `/#knightslab?view=village&town=full&folk=quirks`.
- **The code** is `src/labs/knights/villageHabits.ts`: `walk` bends where somebody is drawn, `followers` is who trails after them,
  and `marks` is the signs over their heads. The pictures are in `villageCritters.ts`.
- **Another goose** only needs `goose: true` on its critter for people to be afraid of it.

## Decided by Leon, 23 December 2026

These answer three of the open questions in section 7 of the [bible](bible.md).

- **All six stats are shown.** `keyStats(order)` gives the four that count most for a class, and the
  lab colours those red.
- **A knight can change class, at a price:** either crowns, or a special item you buy. Which of the
  two is still open, and it is not built. `overallAs(stats, order)` already rates anyone in any class,
  and room to grow is kept per stat. Nobody of 28 or more [learns any more](house.md#getting-older), so theirs is never used or paid for.
- **Horses have stats.** Not built: a horse is still only a coat and sometimes a name. Which stats,
  and what they do, is still open.
- **"Crowns" stays for now** as the stand-in name for money.

## Placeholders

- **Some traits are still only words:** the ones about the melee, archery, mood and gear. Fifteen work in the
  joust ([how](competitions.md#traits-in-the-joust)). The ones about training, mending, quests, renown and
  wages work at home, and their numbers are in `src/knights/people/habits.ts`.
- **Prices and how often a star turns up are first guesses.** Prices are set against each other, not against an economy.

## How they salute

In `#knightslab?view=roster&sheet=prepare`, choose **Prepare**, **Victory** or **Defeat**.
Switch between **On foot** and **Mounted** to see the eight champions with Rowan and
Marlow, two seeded recruits. Choose a knight and change house colours to check the same
gesture in a different coat. The [joust screen](joust-screen.md#using-it) uses these same
poses for its introductions and results.

| Rider | Preparation | Victory | Defeat |
|---|---|---|---|
| Torra | Nod and tap the visor hinge | Tip back and punch one fist high | Dip the head into a glove |
| Bram | Roll the shoulders up under the fur | Throw up both fists and roar | Spread both hands in disbelief |
| Cael | Reach back towards the fletching | Draw a pretend bow, near glove at the cheek | Lean away with the far hand low |
| Pip | Duck under the cap and straighten its brim | Shout and fling one arm back, hopping on foot | Pull the brim down over the eyes |
| Iri | Check the cloak clasp at the collar | Stretch both arms out like the wings of the helm | Fold the arms high under a bowed head |
| Hesper | Cover the sun on the surcoat | Bow from the waist, glove still at the chest | Lower both hands and hang the head |
| Osric | Tuck the hands into the opposite sleeves | Raise the far hand in blessing, near hand at the chin | Clasp the sleeves and look skyward |
| Aldous | Compose himself with both hands at the belt | Nod first and salute below the crown | Stand straight, hands down, chin tucked |

At normal speed the hands start at rest, draw back at 110 ms and rise at 210 and
310 ms. The defining pose holds from 430 to 720 ms. The hands ease back in three steps
at 720, 840 and 970 ms and stay there. Only the gallery repeats, every 1.6 seconds.
Reduced motion holds the defining pose. The horse stays at rest, with no hoof cue.

`src/art/knights/gesture.ts` uses the entrant’s ID for a named knight, including one
who changed houses or won a hat. For recruits, a furious rider takes Bram’s stance,
a smug one takes Aldous’s and a nervous or bruised one takes Hesper’s. Otherwise
expression, fur, quiver, robe, build and headgear guide the choice. Only the pose is
borrowed. The rider keeps their own face, trait tokens, hat, armour trim, mount, name
and title. Without a hat, the glove goes to hair or temple. Without a clasp, mantle,
quiver or sleeves, the same reach ends at the neck, shoulder or forearm. Both hands
are free throughout, with weapons and shield set aside in the salute.
