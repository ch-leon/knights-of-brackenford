# The seven houses

Today the rival houses are worked out fresh from the game's seed every season: the same 21 riders, slightly better each year. This makes them real. Each has a purse, a squad that changes, and a lord who wants something.

## What each house has

- **Two to five riders,** starting with the three they have today, so the balance starts where it is now.
- **A purse,** filled by prizes and a steady income, and emptied by wages and fees.
- **A plan for the season:** build, go for glory, sell up, or start again. It comes from their squad's age, their purse and last season.
- **How they feel about you,** which is the feeling letters and feasts already move. Deals now move it too. Winning and losing still don't.

## Seven lords, seven ways to do business

The personalities exist already. Now they decide how each house trades, so knowing them pays.

| Lord or lady | How they run their house |
| --- | --- |
| Lady Ottoline Marrowfat (soup) | Never sells a favourite. Her riders stay for years |
| Lord Hubert Grubb (hedges) | Hoards. Buys more than he needs, and hates to pay full price |
| Lady Prudence Catchpole (cows) | Buys the strongest, whatever their age |
| Lord Fabian Lull (mornings) | Does everything late. Bargains to be had, and panic buys at the end |
| Lady Wilhelmina Strake (bills) | Buys young, sells at the top, always for a profit |
| Lord Barnaby Oddwick (the moon) | Buys for reasons nobody follows. Likes odd traits |
| Lady Euphemia Blunt (rudeness) | One honest offer. Haggle and she walks away |

## Their week

Each house does at most one thing a week, after yours, with its own dice: bid, sell, hire, renew, or nothing. At the season's end their riders age, retire and sign again by the same rules as yours.

The Crier gets a short column, "Comings and goings", with one or two lines about other houses. That is how you know the world moves without you.

## Buying and selling

**When:** two fairs a season, in weeks 1 to 3 and weeks 7 to 10. Outside them, only knights without a contract can move.

**What a knight is worth** depends on quality, room to grow, age, seasons left on the contract (one season left is half price) and how much the seller likes you.

**When they want yours:**

1. The bid comes to court, with the price and what the knight thinks of it.
2. You can accept, ask for more once, refuse, or refuse and promise the knight something.
3. If the knight has a release price and it is met, you can only try to talk them round.

**When you want theirs:**

1. Open the rider on the Rivals page and press **Ask about them**.
2. You see a rough price, and whether the rider would come. They care about wage, your captain, who they would ride with, and their ambition.
3. The answer comes at the next court: yes, a price, or no and why.

**Friends and enemies:** a house that is a friend sells to you for a fifth less and asks you first. A house at feud charges a third more, and tries to poach.

## Poaching

A house can talk to a Restless knight behind your back, at any time. So can you.

- **You may find out.** The captain, or anyone who looks up to that knight, tells you if they are Loyal or better.
- **Then you choose:** offer them more, confront them, sell them now, or pretend not to know.
- **If you don't find out,** they go at the end of the season without a renewal talk. The village notice still says their contract is ending.
- **If you poach,** it costs less than a bid. That lord never forgets it, and it goes in the memory as a scar.

## Meeting the one who left

- They keep their name, face, traits, record, byname and any hat they won.
- The talk before the joust uses what happened: sold, let go, broken promise, or left as friends.
- **They know how you ride.** The game counts the calls you make. A former knight leans towards the call that beats your favourite, so you have to change your habits to beat them.
- **You know them too.** What they give away before a pass is more honest to you than to anybody else.
- Beating someone you wronged settles nothing. Beating someone who walked out on you pays extra renown, once.
- They can come back. A knight who left on good terms will ask to, near the end.

The joust already has rules for a rider who leans towards a call and for honest tells, so its own code shouldn't need to change.

## Keeping it fair

- **Nobody's stats are bent to match yours.** Rivals get better by buying, teaching and hiring, as you do.
- **One safety rail:** if the seven houses drift more than 5 points from where they should be on average, the strangers who turn up for hire are a little better or worse. It never touches a rider who already exists.
- **No house can run out.** Below two riders, they hire a village volunteer. A broke house must sell its best, which is your chance.
- **No house bids for more than one of yours in a season,** and you never get more than two bids at once.

## What has to change underneath

- Riders and houses move into the save. Today they are made again from the seed by `rivalHouses()` in `src/knights/tourney/field.ts`.
- A rider's id stays theirs for life. Today it holds their house, and `isRival()`, the feud records, hats, the race and the letters read the house out of it. They need to look it up instead.
- Houses saved before this keep their riders, ids and feuds.

## Done when

- **First step changes nothing:** with houses saved but no trading, the bots' results are the same as before.
- In ten seasons, at least five of the seven houses have the best squad at some point, and none has it more than five times.
- At least 60% of houses have met a former knight by the end of season three.
- No house has fewer than two riders or a purse below nothing, over 128 games.
- A full week for all seven houses takes under 50 milliseconds on a mid-range phone.
