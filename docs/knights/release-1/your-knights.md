# Your knights

A knight stops being six numbers. Each has loyalty, an ambition, a contract, tired legs and a birthday.

## Loyalty

A number from 0 to 100, shown as one of five words. New hires start at 50, your first four at 60, and pages you raised at 70.

| Word | From | What it does |
| --- | --- | --- |
| Devoted | 80 | Signs again for 10% less. Turns down other houses without telling you |
| Loyal | 60 | Signs again at a fair wage |
| Content | 40 | Wants a fair wage, and listens to a much better offer |
| Restless | 20 | Trains a quarter slower. Wants 25% more to stay. Other houses may approach in secret |
| Leaving | 0 | Won't sign again. Asks you to sell them |

**What moves it:**

| What happened | Loyalty |
| --- | --- |
| You kept a promise | +12 |
| You broke a promise | −20 |
| Rode in the Grand Tourney | +5 |
| Left out of a main event they were good enough for | −6 |
| A week of unpaid wages | −5 |
| Sent out exhausted | −5 |
| You turned down a bid they wanted you to take | −8 |
| You turned down a bid, and they wanted to stay | +6 |
| Another season served | +4 |

Anything about their ambition counts double. "Good enough" means fit, at home, rested, and among your best three for that event.

## Ambition

Each knight wants one thing most. Their traits, age and class lean on which. You see it from the day they join.

| Ambition | What they want |
| --- | --- |
| Glory | To win the Grand Tourney |
| The captaincy | To lead your house |
| Money | To be your best paid |
| A name | To be in the paper, and earn a byname |
| A pupil | To teach a page who becomes good |
| Good company | To ride beside a friend |

When they get it they say so, gain 15 loyalty for life, and pick another.

## Promises

A promise is loyalty now, paid for later. You can make one at court, when hiring, or when renewing a contract.

| Promise | Kept when |
| --- | --- |
| "You'll ride in the Grand" | They ride in it this season |
| "You'll be captain" | They are, by the end of next season |
| "I won't sell you" | You haven't, by the end of their contract |
| "Nobody will take your place" | You hire nobody better of their class this season |
| "There's a raise coming" | Their wage goes up by a tenth at the season's end |
| "I'll find you a pupil" | They teach a page by the end of next season |

- Making one gives +4 at once.
- No more than one to each knight, and four in the whole house.
- You are warned before you do anything that breaks one, using the same warning oaths have now.
- If it was impossible because they were hurt, it costs 5, not 20.
- Everyone at home sees a broken promise. Those who look up to that knight lose loyalty too.
- Today's fifteen comic oaths stay, as promises that strangers ask for.

## Contracts

- One to three seasons, ending after week 12. Longer costs a bigger signing fee but fixes the wage.
- **A release price** can be written in. Any house that pays it can talk to them. Leaving it out costs 10% more wage.
- **Talks open in week 8** of the last season. The knights' page and the court both say so.
- They ask for a wage from their quality, their loyalty and what other houses would pay. You can offer a promise instead of part of it.
- **If it runs out,** they leave free, and usually join a rival within three weeks.
- Your first four start with: Cael one season, Torra and Aldous two, Pip three.
- The end-of-season raise goes. A wage only changes with a new contract or a promise.

## Tired legs

| Word | How it happens | What it does |
| --- | --- | --- |
| Fresh | Two weeks without riding | Nothing |
| Fine | Riding about every other week | Nothing |
| Tired | Riding two weeks running | 5 off every stat in competitions |
| Spent | Riding three or more weeks running | 15 off, and twice the chance of being hurt |

The spec first said 4 and 10. The bots still rode their best knight 8.6 times a season at that, so it is 5 and 15.

Behind the words is a number: a joust or melee costs 30, an odd contest 10, a quest 15 a week, and a week at home gives back 25. Knights over 35 get back 20. Rivals tire by the same rules.

## Age, coaches and pages

- **Everyone is a year older each season,** rivals too.
- **Under 28** they learn as now. **From 28 to 34** they hold. **From 35** they lose 1 to 3 points a season in Speed and Strength, and from 40 1 or 2 in the rest. Piety never fades, so old Clerics stay good.
- **Retiring** comes from 46, a likelier thing each year, or once they are 15 below their best. They tell you a season ahead, at court, so the last year means something.
- **A retired knight** goes home with a feast, or stays as your coach. You can have one coach, on half pay, who needs no bed and gives extra lessons in their best stat.
- **Pages:** one or two village children, 14 to 16, ask to join each season. You have beds for two. They can't ride until they are 16.
- **A page learns from one knight.** They train faster, look up to that knight, and have a 40% chance of picking up one of their traits, good or bad.
- The pages' loft, a room in the keep, gives you two more page beds instead of a free beginner.

## The captain, and who looks up to whom

- **You choose one captain.** Everyone feels a tenth of whatever moves the captain's loyalty. Changing captain hurts the old one badly.
- **Each knight may look up to one other:** whoever taught them, a friend, or the best of their class. Never the same person they are Not Speaking to.
- They feel a third of whatever moves that knight's loyalty. If their hero leaves, they lose 10, and may ask to follow.
- So one unhappy veteran with three admirers is a real problem, with no extra screen: the knights' page just says "Pip and Bram look up to Torra".

## Edge cases

- **You can always play.** If you ever have nobody left, two village volunteers join for a season.
- **A knight on a quest or hurt** when their contract ends finishes that first, then leaves.
- **At most two knights** can walk out at the end of any one season. The rest stay for one more, and grumble.
- **A house saved before this** gets contracts of one to three seasons spread evenly, loyalty of 55, and nobody retiring in the first season.

## Done when

- Every change in loyalty has a line under "Why?".
- No knight ever leaves without at least four weeks of visible warning, checked over 100 bot houses.
- The bots' busiest knight rides 8 times a season or fewer, down from about 12.
- A house that hires nobody and raises no pages is clearly weaker by season six.
- Never more than two walkouts in a season.
