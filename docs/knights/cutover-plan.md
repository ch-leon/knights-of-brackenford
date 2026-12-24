# From rugby club to house of knights: the cut-over plan

**Status: agreed, 23 December 2026.** Leon approved decisions 1 to 3 in
[section 6](#6-decisions-for-leon), and added one: there will be many types of competition, not
one tourney a month. Decisions 4 to 6 are still open and hold up only later steps. Line counts are rounded, count code and
comments, and were taken from this repo on that date.

## The short version

1. **Build the house game beside the rugby game, then switch the front door.** Don't
   convert the rugby club file by file.
2. **The first playable version is small:** one house, four knights, a village, a week that
   passes, and a tourney of eight riders every fourth week.
3. **Then delete rugby,** and bring NRL Sim's management systems across one at a time, each
   when Knights uses it.
4. **Skip the full merge of `nrl/main`.** It would mostly bring in rugby we then delete.

**Why not convert in place, as the basketball plan does?** Basketball is still two teams
playing a fixture. A tourney isn't. The rugby club is also one knot: loading any one of its
core files (the state, the week, the save, the economy, training, contracts) loads the same
251 files and 48,000 lines, rugby match included. Converting that means a long stretch where
nothing plays properly and only one session can work at a time.

**The cost:** systems we bring across later become Knights' own copies. NRL Sim fixes to them
will need redoing by hand. Renaming the stats would cause that anyway: 104 files use the
rugby ones.

New code goes in `src/knights/`, the folder the living village session has already started.

## 1. Every system and screen

- **Keep:** use it where it is.
- **Rename:** same rules, new words and data. Copied across when its turn comes.
- **Rebuild:** same job, new rules.
- **Remove:** delete it after the switch.

"First" means the smallest playable version needs it.

### The base

| System | Mark | In Knights | Main files | Lines | First? |
|---|---|---|---|---:|---|
| Screen parts, pop-ups, navigation, text size, landscape prompt | Keep | The same | `src/ui/dom.ts`, `src/ui/tokens.ts`, `src/ui/nav.ts`, `src/ui/toasts.ts`, `src/ui/back.ts`, `src/ui/orientation.ts` | 4,000 | Yes |
| Save storage (slots, two-tab lock, phone backup) | Keep | The same, under new keys | `src/core/storage/` | 1,400 | Yes |
| Dice, money and number helpers | Keep | The same | `src/utils/` | 240 | Yes |
| Save contents, and upgrades up to version 65 | Rebuild | A small house save, version 1 | `src/core/save.ts`, `src/core/saveValidation.ts` | 3,300 | Yes |
| Game state | Rebuild | House, knights, village, circuit | `src/core/state.ts` | 870 | Yes |
| Week loop | Rebuild | A short list of steps per week | `src/core/time.ts`, `src/core/advance.ts`, `src/core/advanceRules.ts` | 1,400 | Yes |
| Boot | Rebuild | Opens the house game | `src/main.ts` | 680 | Yes |
| Title and new game | Rebuild | Name the house, choose its colours | `src/ui/title.ts` | 1,300 | Yes |
| Top bar and week summary | Rebuild | Week, coins, renown, next tourney | `src/ui/hud.ts`, `src/ui/weekSummary.ts`, `src/ui/weekStart.ts`, `src/ui/inbox.ts` | 1,900 | Yes |
| Sound | Rebuild | Hooves, lances, crowd. Keep the mixer, drop the rugby sounds | `src/fx/audio.ts` | 1,400 | No |
| Tutorial, guide, what's new | Rebuild | Written last, once the game settles | `src/ui/tutorial.ts`, `src/ui/guide/` | 2,100 | No |
| Analytics | Keep | New event names and its own project | `src/analytics/` | 940 | No |
| Android and iOS apps | Rename | New ids, name and icon. Drop the match ticker | `src/native/`, `capacitor.config.ts`, `android/`, `ios/` | 740 | No |

### The club

| System | Mark | In Knights | Main files | Lines | First? |
|---|---|---|---|---:|---|
| Grounds and building | Rebuild | The village | `src/scenes/GroundsScene.ts`, `src/world/placement.ts`, `src/ui/screens/build.ts`, `src/data/facility.ts` | 5,600 | Yes, from the village session |
| Camera, tile maths, path finding | Keep | The same | `src/world/camera.ts`, `src/world/iso.ts`, `src/world/path.ts` | 690 | Yes |
| Rugby grounds art | Remove | Village art exists | `src/art/grounds/` (keep `iso3d.ts`, `palette.ts`, `parts.ts` and `tiles.ts`) | 2,100 | – |
| Squad and player screens | Rebuild | Your knights | `src/ui/screens/squad.ts`, `src/ui/screens/player.ts`, `src/data/player.ts` | 2,000 | Yes, one simple list |
| Career statistics | Rebuild | Jousts ridden, won and unhorsings | `src/systems/stats.ts`, `src/systems/playerCareer.ts` | 630 | Wins and losses only |
| Training and XP | Rename | Six knight stats | `src/systems/training.ts`, `src/systems/potential.ts` | 570 | Yes, cut down |
| Injuries and medical bay | Rename | The infirmary | `src/systems/playerAvailability.ts`, part of `src/systems/training.ts` | 80 | Yes, cut down. Quests use it later |
| Money and accounts | Rebuild | Coins, wages, prizes | `src/systems/economy.ts`, `src/data/financeRules.ts`, `src/ui/screens/finance.ts` | 1,700 | Yes, cut down |
| Club currencies (snags, electrolytes, smarts) | Remove | Coins and renown are enough to start | `src/systems/clubLoop.ts`, `src/ui/clubLoop.ts`, `src/ui/resourceStrip.ts` | 390 | – |
| Unlocks | Rebuild | Buildings and screens open as renown grows | `src/systems/unlocks.ts`, `src/systems/screenUnlocks.ts` | 190 | No |
| Undo, rename, career score | Rename | The same, small | `src/systems/undo.ts`, `src/systems/rename.ts`, `src/systems/careerScore.ts` | 420 | No |
| Drills | Rebuild | Knights train by using buildings | `src/systems/drills.ts`, `src/ui/screens/drills.ts` | 1,200 | No |
| Contracts | Rename | Oaths of service | `src/systems/contracts.ts`, `src/ui/screens/contracts.ts` | 730 | No |
| Recruiting | Rename | Hiring knights | `src/systems/freeagency.ts`, `src/ui/screens/recruit.ts` | 1,600 | No |
| Ageing, youth, morale | Rename | Ageing, pages, spirits | `src/systems/aging.ts`, `src/systems/youth.ts`, `src/systems/morale.ts` | 280 | No |
| Traits | Rebuild | Knightly traits the joust reads | `src/data/traits.ts` | 210 | No |
| Staff | Rename | Household officers | `src/systems/staff.ts` | 180 | No |
| Board | Rename | Your liege lord | `src/systems/board.ts`, `src/ui/screens/board.ts` | 980 | No |
| Sponsors | Rename | Patrons | `src/systems/sponsors.ts`, `src/ui/screens/sponsors.ts` | 1,700 | No |
| Supporters and outreach | Rename | Renown and feast days | `src/systems/supporters.ts`, `src/systems/outreach.ts` | 770 | A renown number only |
| Missions | Rebuild | Quests. NRL Sim's missions always pay and never hurt anyone, so failure is new: home hurt and empty-handed | `src/systems/missions.ts`, `src/ui/screens/missions.ts` | 1,700 | No |
| Gear | Rename | Arms, armour and horses | `src/systems/gear.ts`, `src/ui/screens/kitBag.ts` | 580 | No |
| Event cards | Rename | Village and court events, all new writing | `src/systems/events.ts`, `src/data/events.ts`, `src/ui/decisions.ts` | 2,400 | No |
| Rival clubs | Rebuild | Rival houses with a few named knights | `src/systems/rivals.ts`, `src/ui/screens/rivalSquad.ts` | 1,100 | Yes, a data file |
| History and season review | Rename | The house chronicle | `src/ui/screens/history.ts`, `src/ui/screens/seasonReview.ts` | 900 | No |
| Kit screen | Rebuild | Heraldry | `src/ui/screens/kit.ts` | 340 | Colours only |
| Salary cap | Remove | A house of 12 is limited by beds and wages. A cap is a league rule | `src/systems/cap.ts`, `src/systems/capUpgrade.ts` | 460 | – |
| Player assignments and camps | Remove | Quests do this job | `src/systems/playerAssignments.ts`, `src/ui/screens/playerAssignments.ts` | 1,400 | – |

### The match and the season

| System | Mark | In Knights | Main files | Lines | First? |
|---|---|---|---|---:|---|
| Rugby match, its view, lab and balance tools | Remove | The joust | `src/match/league/`, `src/match/view/`, `src/match/lab/`, `src/match/balance/` | 26,300 | – |
| Rugby match art | Remove | Knight art exists | `src/art/match/`, `src/art/prototype/` | 5,900 | – |
| Matchday, live record, workers | Rebuild | The tourney ([section 3](#3-the-joust-as-the-match)) | `src/systems/matchday.ts`, `src/systems/liveMatchRecord.ts`, `src/systems/matchJobs.ts`, `src/systems/rivalRound.ts` | 1,900 | Yes |
| Match screens and report | Rebuild | Bracket, joust, result | `src/scenes/MatchScene.ts`, `src/ui/screens/matchOverlay.ts`, `src/ui/screens/matchReport.ts` | 7,200 | Yes |
| Lineup and game plan | Rebuild | Choose who enters | `src/systems/lineup.ts`, `src/ui/screens/lineup.ts` | 1,600 | Yes, one tap |
| Fixtures and ladder | Rebuild | The circuit and its table | `src/systems/fixtures.ts`, `src/systems/league.ts`, `src/ui/screens/fixtures.ts` | 3,100 | Yes, a short list |
| Plays and coach calls | Remove | Each pass already has a call | `src/systems/playbook.ts`, `src/data/plays.ts`, `src/ui/screens/coachCalls.ts` | 960 | – |
| Leagues and divisions | Remove | One circuit. Bigger tourneys can come later | `src/systems/leagueCareer.ts`, `src/data/divisions.ts`, `src/ui/screens/leagueSelection.ts` | 2,900 | – |

### Side modes: remove them all

| System | Why | Main files | Lines |
|---|---|---|---:|
| Card Week | A second way to play the week, competing with the village | `src/systems/cardWeek.ts`, `src/data/cards.ts`, `src/ui/cardWeek.ts` | 5,500 |
| Roguelite | Short runs work against "short sessions, long career" | `src/data/roguelite.ts`, `src/core/rogueliteProfile.ts`, `src/ui/screens/rogueliteOpening.ts` | 830 |
| BIFF (here still its older form, Handbags) | A rugby punch-up. The melee will be Knights' fight | `src/ui/handbags.ts`, `src/match/league/scuffle.ts`, `src/art/match/handbags.ts` | 420 |
| Grand Final Week demo | Sells a rugby story | `src/prologue/`, `src/ui/prologue/` | 1,800 |
| UK pack, and the Australian one | Real-world rugby names and places | `src/content/uk.ts`, `src/content/au.ts`, `src/content/career/` | 2,200 |
| Mini missions | Reward rugby statistics. Quests replace them | `src/systems/miniMissions/`, `src/data/miniMissions.ts` | 4,000 |
| Individual challenges | Rugby skill contests. Archery fills the gap | `src/systems/individualChallenges.ts`, `src/scenes/IndividualChallengeScene.ts` | 3,500 |
| Open Cup, Champions Series, league rewards | Every Knights event is already a cup | `src/systems/openCup.ts`, `src/systems/championsSeries.ts` | 1,800 |
| Paywall and entitlements | Nothing to sell yet. Return to it before launch | `src/commercial/`, `src/ui/screens/paywall.ts` | 1,100 |
| Play-testing bots | They only know rugby. Write small ones for the house | `src/qa/` | 6,900 |
| Rugby art lab | Not our art | `src/labs/art/` (move the `ink.ts`, `paint.ts` and `scale.ts` that knight art uses) | 6,400 |

## 2. The smallest version worth playing

**What you do:** name your house and pick its colours. You have four knights, a keep, a few
buildings and some coins. Place a building, watch your knights use it, and press Next week.
Every fourth week is a tourney: enter a knight, make the calls, win or lose, get paid.
Close the game and it is all there when you return.

| Part | First version |
|---|---|
| House | A name and one of the 12 colour sets already drawn |
| Knights | Four of the eight drawn knights, to keep the first build small. The full house is about 12, once hiring and more knight art exist |
| Village | The living village rules now being built: place buildings, knights use them, stats and coins go up |
| Week | Village time, healing, wages, tourney if due, summary, save |
| Tourney | Eight riders, three rounds, one of yours |
| Rewards | Coins and renown by how far you got |
| Goal | A 12-week season with three tourneys. The third is the Grand Tourney |
| Hurt | A fall can put a knight in the infirmary for a week or two |
| Save | Automatic, three slots |

**Existing systems it needs:** the "Keep" rows in section 1 (not analytics), the joust rules
in `src/match/joust/`, the joust view in `src/knights/joust/`, and the knight and village
art in `src/art/knights/`. I followed their imports: none of them load the rugby knot.

**What waits:** everything marked "No" above. The first four to add after it, in order:
hiring, quests, gear and horses, then the liege lord.

### Sized for about 12 knights

Leon has decided on about 12 knights in a house, not NRL Sim's 30. The other numbers here are
first proposals to tune in play.

| | NRL Sim | Knights |
|---|---|---|
| Most you can have | 30 | 12 to begin with. More beds in the barracks could raise it later |
| Fewest you need | 13 | One fit knight to enter a tourney. With none, you miss it and nothing worse |
| Wages | Spread over 30, under a cap | Each wage is a real choice. One good tourney run should pay a full house for about a month |
| Recruiting | Fill gaps in a squad | One or two hires a season, each a named person. Few enough that every knight matters |
| Away or hurt | Hidden by the bench | Felt at once. Allow about three knights on quests at a time, so a tourney always has a choice of riders |
| Rivals | Full squads | Seven rival houses with two or three named riders each. Nobody needs 12 rivals per house |
| Unwatched fixtures | Every club, every week | Four to six jousts per tourney, all instant |

**A failed quest** sends the knight home hurt and empty-handed (decided). It uses the same
infirmary as a tourney fall, so there is one kind of hurt, one healing rule and one screen.
The house loses the reward and the knight's time, never the knight.

## 3. The joust as the match

This is the biggest risk. The rules are sound, but the club was built around a different
kind of match, and one measurement below needs fixing before launch.

### What the week expects today, and what replaces it

| The rugby week expects | Where | With jousts |
|---|---|---|
| One fixture a week, home v away | `src/systems/matchday.ts` | A tourney every fourth week, with eight riders from several houses |
| Two team sheets: nine starters, a bench, six rugby stats, tactics | `src/sim/events.ts` | One rider each: name, house, five stats. `Jouster` in `src/match/joust/types.ts` already has it |
| Fixed squad rules: 9 on the field, 4 on the bench, 13 to 30 in the squad | `src/systems/competitionCalendar.ts` | None. One fit knight is enough. With none fit, you miss the tourney |
| A score, which can be a draw | `src/systems/league.ts` | Always a winner, by unhorsing, points, sudden death or the judges |
| Match events: tries, tackles, kicks | `src/sim/events.ts` | Passes: the two calls, what each lance did, and why. Enough for the report and the sound |
| Experience for starters, bench and try scorers | `src/systems/training.ts` | Experience for each joust ridden, more for a win or an unhorsing |
| Injuries decided inside the match | `src/systems/matchday.ts` | The joust has none. The tourney rolls for a hurt after a fall, using its own dice |
| Gate money, frozen before kick-off | `src/systems/matchIncome.ts` | An entry fee and a prize list, fixed when the tourney opens |
| Rival games, about 300 ms each, in a background worker | `src/systems/rivalRound.ts` | **0.04 ms each.** All seven jousts run instantly with the real rules. No worker, no cheap stand-in |
| A match record, saved every two seconds, to resume after a crash | `src/systems/liveMatchRecord.ts` | The dice seed and the calls so far, a few words inside the normal save |
| About 20 files listening for the final whistle | `src/core/events.ts` | One function applies the tourney result once, then the screens redraw |

### The tourney

**Added by Leon, 23 December 2026:** a lot of different types of tourneys and competitions to
enter ([bible section 9](bible.md)). What follows is the main one. A2 builds the rules so that
each competition is a row of data (its shape, who may enter, what it pays), with several to choose
from across the season. The house rules, the save and the screens must expect more than one
competition in a week.

Eight riders, three rounds, seven jousts. You watch your own, at most three. Rivals' jousts
play instantly and fill in the bracket.

A joust takes about 15 to 20 seconds of action plus your calls. A full tourney run should take
two or three minutes, which suits a bus ride.

I looked at house against house, best of three jousts, because it fits the old ladder. It
feels like a league, needs three fit knights every time, and gives no bracket to climb.

**The tourney's shape in code** (all new, in `src/knights/tourney/`):

- **Goes in:** a seed, eight riders, which are yours, and the prize list.
- **Is kept while it runs:** finished jousts, plus the current one's calls.
- **Comes out:** placings, coins, renown, experience, hurts and a line or two for the report.

**Two rules that prevent bugs and cheating:**

- Save each call *before* the pass plays. Reloading then replays the same pass, because each
  pass takes its dice from the seed and pass number.
- Apply the result once, and mark it applied in the same save.

### What a better knight is worth

Measured over 20,000 jousts for each gap, with both riders choosing their own calls and all
five stats moved together:

| Better by | Wins a joust | Wins three in a row, against equal rivals |
|---:|---:|---:|
| 0 | 50% | 13% |
| 5 | 57% | 18% |
| 10 | 63% | 25% |
| 20 | 75% | 42% |
| 30 | 84% | 59% |

That is a good curve for a management game. Training clearly pays, and favourites still lose.

### Problems to fix

1. **Fixed (A4): your calls barely mattered.** Whatever you called, you won 46% to 52% against
   your equal. Now the rival gives something away before each pass: a levelled lance (aiming
   high), a low hunched seat (setting the shield) or a horse pawing the turf (spurring on). It
   is right about three times in four, less often for a rider with a cool nerve. Over 24,000
   jousts between equals, someone who answers the tell wins 60%, random calls win 50%, and no
   single call wins more than 50%. A bluff is always bait: the call that beats what it shows
   loses to what they really do, so it pays to doubt a tell that doesn't suit a rider who
   bluffs a lot. The table above still holds.
   The rules are in `src/match/joust/tells.ts` and the numbers in `src/match/joust/tuning.ts`.
2. **Fixed: nothing carried between rounds.** Cracked shields and tired horses now ride into the
   next joust, with time for one job in between ([the tent](competitions.md#the-tent-between-rounds)).
3. **Horses and gear do nothing yet.** Traits do: a rider can now bring effects that bend the joust's
   rules, and a starting condition ([how](competitions.md#traits-in-the-joust)). Horses and gear can use the same way in.
4. **Archery does nothing in a joust.** Say so on the knight's screen until archery exists.
5. **Any knight can be drawn.** Hired knights and rivals have their own faces, portraits and
   sprites, side-on and isometric, riding and falling ([Knights for hire](recruits.md)). The
   joust screen takes any of them.
6. **The knights aren't even.** On stats alone, Pip wins 27% of jousts and Iri 59%. With traits that is 38%
   and 55%. Pip's and Iri's stats are
   still drafts. Pip makes a good beginner, but it should be on purpose.
7. **Fixed (A5): the joust view was a test lab.** It is now a game screen, `src/knights/joust/`,
   that takes any two riders. The lab opens that same screen ([The joust screen](joust-screen.md)).

## 4. The pull requests

Every step leaves the rugby game or the house game running. Only PRs marked **serial** touch
`src/main.ts`, because every new screen route goes through it.

### Stage A: build the house game (at `#house`, rugby still at the front)

| PR | What it does | Files | When |
|---|---|---|---|
| A0 | The living village and the new joust camera land | `src/knights/village/`, `src/labs/knights/`, `src/art/knights/` | Done |
| A1 | House rules: knights, wages, healing, the week, the 12-week season | `src/knights/house/` (new) | **Together** |
| A2 | Competition rules: many types from one set of data, the season's calendar, entry rules, prizes, hurts, resume | `src/knights/tourney/` (new) | **Together** |
| A3 | House save, version 1, with its own `brackenford-` keys | `src/knights/save/` (new) | **Together** |
| A4 | Make the calls matter: a readable tell, measured | `src/match/joust/`, `tests/knights/joust.test.ts` | Done |
| A5 | Joust view as a game screen, isometric (Leon, 23 December 2026): takes any two riders, each with a look and colours, and reports each call | `src/knights/joust/` (new), `src/labs/knights/joust/` | Done |
| A6 | Screens: new house, village, knights, bracket, result, week summary. Built from the shared parts in `src/knights/ui/` ([phone comfort rules](phone-comfort.md)). Adds the `#house` route. How to add a screen: [house-game.md](house-game.md) | `src/knights/ui/` (new), `src/main.ts` | Done |

**A6 is the first playable build. Leon plays it before stage B.**

Each PR puts its tests in a matching folder under `tests/knights/`. A2 takes riders as plain
data and A3 stores whatever it is given, so A1, A2 and A3 don't wait for each other.

### Stage B: switch and rename

| PR | What it does | Files | When |
|---|---|---|---|
| B1 | The house game opens at the front and rugby moves to `#rugby`. The browser checks for rugby are replaced by checks for the house | `src/main.ts`, `scripts/e2e-webkit.mjs`, `scripts/e2e-webkit/`, `.github/workflows/ci.yml` | Serial, first |
| B2 | Name and web page | `src/brand.ts`, `src/brandBuild.ts`, `index.html`, `tests/brand.test.ts`, `tests/brandGuard.test.ts`, `tests/brandRename.test.ts` | **Together**, after B1 |
| B3 | App ids, app names and icon. Drops the iOS match widget | `capacitor.config.ts`, `src/art/appIcon.ts`, `scripts/gen-icons.mjs`, `android/`, `ios/`, `scripts/ios/`, `tests/iosProject.test.ts`, `tests/core/nativeMirror.test.ts`, `tests/fx/nativeUpdates.test.ts`, `.github/workflows/android-launch.yml` | **Together**, after B1 |
| B4 | Analytics: house events and a `brackenford` label. Stays off until it has its own key | `src/analytics/`, `tests/analytics/`, `src/knights/ui/` | **Together**, after B1 |

B1 has to change the browser checks in the same PR. They all play the rugby game at the front
page, so CI would fail otherwise.

### Stage C: delete rugby

After C0 these mostly delete, so they are large but quick to review. They run in order, because each
removes what the next one's files depend on.

| PR | What goes | Main files |
|---|---|---|
| C0 | Nothing yet. Cuts the last links from shared files into the folders about to go, and moves the three drawing files knight art borrows | `src/ui/nav.ts`, `src/ui/toasts.ts`, `src/ui/textSize.ts`, `src/fx/pwa.ts`, `src/world/path.ts`, `src/analytics/`, `src/art/knights/`, `src/labs/art/chibi/` |
| C1 | The `#rugby` route and everything only it reaches: scenes, screens, systems, side modes | `src/main.ts`, `src/scenes/`, `src/systems/`, `src/ui/screens/`, `src/prologue/`, `src/commercial/`, `src/content/`, `src/data/`, `src/qa/`, `.github/workflows/ci.yml` and their tests |
| C2 | The rugby match, labs, art and balance tools | `src/match/` except `src/match/joust/`, `src/labs/art/`, `src/art/match/`, `src/art/prototype/`, `balance/`, `.github/workflows/balance.yml`, `.github/workflows/ci.yml` |
| C3 | Old saves and keys: every save upgrade up to version 65, 20 MB of test saves, every `nrl-` key and the `nrl1` replay code | `src/core/save.ts`, `src/core/storageKeys.ts`, `src/core/storage/`, `tests/fixtures/saves/`, `tests/core/` |
| C4 | Docs: README, agent notes, architecture. Rugby specs move to an archive | `README.md`, `CLAUDE.md`, `AGENTS.md`, `docs/` |

If C1 proves too big to review, split it by folder, starting with the side modes.

### Stage D: bring the management game across

One PR each. Copy the file from `nrl/main`, cut the rugby, connect it to the house.

| Order | System | Can run beside |
|---|---|---|
| D1 | Hiring and oaths up to 12 knights, with more knight looks | D2 |
| D2 | Quests, including failure: home hurt and empty-handed | D1 |
| D3 | Arms, armour and horses, read by the joust | D4 |
| D4 | Liege lord and season goals. His [decrees](liege.md) have joined the house game, with a lab at `#liegelab`; the goals are not built | D3 |
| D5 | Patrons, renown and feast days | D6 |
| D6 | Household officers and event cards | D5 |
| D7 | Tutorial, guide and the rest of the [sound](sound.md) (the joust's is built early) | On its own, last |

Each system gets its own folder in `src/knights/`. A6 should set up one list where systems
register their week step, save section and screen. That list is the only file a pair shares,
so the second PR to land adds its line after the first.

### The identity changes

| Item | Today | Becomes | PR |
|---|---|---|---|
| Game name | Big Coach | Knights of Brackenford | B2 |
| Android app id | `au.straightcooked.bigrugbycoach` | `au.straightcooked.brackenford` | B3 |
| iOS app id | `au.com.supercooked.bigrugbycoach.dev` | `au.straightcooked.brackenford` | B3 |
| Save keys | `nrl-sim-…`, `nrl-live-match-…`, `nrlsim.…` | `brackenford-…` | A3 for the house, C3 removes the rest |
| Save version | 65 | 1. Rugby saves are never read | A3 |
| Analytics | Off: no key is used here | Its own PostHog project, still off until launch | B4 |

The new keys must be in place before any public build. On a shared web address, two games with
the same keys would overwrite each other's saves.

## 5. The full merge of `nrl/main`

**Recommendation: don't take it.**

- NRL Sim has moved on by 163 commits and 53,000 added lines since the fork. Most of it is
  Card Week, Roguelite, BIFF and match art, all on the remove list.
- It merges without conflicts today, so conflicts aren't the reason. The reason is that we
  would review it, then delete it.
- The first version needs none of it. The base files it uses work as they are.

**Instead:**

- **Before A6,** compare the shared screen parts (`src/ui/dom.ts`, `src/ui/nav.ts`,
  `src/ui/toasts.ts`, `src/ui/back.ts`, `src/ui/orientation.ts`) with NRL Sim and take only
  fixes Knights needs.
- **In stage D,** copy each system from the newest `nrl/main`, so it arrives up to date.
- **Build tool upgrades** come across as their own small PR when wanted.

If Leon prefers converting in place, the answer flips: take the merge first, before any edits.

The bible still lists the merge as a draft idea in section 5. If Leon agrees, that line goes.

## 6. Decisions for Leon

| # | Decision | Recommendation |
|---|---|---|
| 1 | Build the house game beside rugby and switch, or convert the rugby club in place? | **Beside, then switch.** Playable sooner, and sessions can share the work |
| 2 | What is a tourney? | **Eight riders, knockout, every fourth week,** ending the season with the Grand Tourney |
| 3 | Can knights die? | **No,** in tourneys or on quests. The infirmary only. Leon, 24 December 2026: later, rarely, in wars, plots and dungeons ([bible](bible.md), section 7) |
| 4 | Remove everything on the remove list, including the salary cap and paywall? | **Yes.** It all stays in NRL Sim if we want it back |
| 5 | Skip the full `nrl/main` merge? | **Yes** |
| 6 | Name and app id? | **Knights of Brackenford, `au.straightcooked.brackenford`.** The id can't change once the app is in a store |

Only 1, 2 and 3 hold up stage A. Decision 6 is needed by B2, 4 by C1, and 5 by stage D.

## How the numbers were made

- Line counts are `wc -l` over each system's files. A system's row covers its helper files
  too, not only the main ones named.
- The 251-file figure follows every import from `src/core/state.ts`.
- Joust figures come from running `simulateJoust` in a temporary test, not kept.
- Not checked: how any of this looks or feels on a phone.
