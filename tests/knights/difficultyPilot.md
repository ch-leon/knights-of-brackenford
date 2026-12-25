# Competition pilot for #229

Use a full checkout with dependencies installed and the #228 measurements. The first test runs on the unmodified checkout. The second verifies the installed trial in a disposable copy. The installer refuses Git checkouts and checks its edit locations before writing. Never publish the transformed tree.

```bash
npx vitest run tests/knights/competitionDifficulty.test.ts
trial=$(mktemp -d)
git archive HEAD | tar -x -C "$trial"
ln -s "$PWD/node_modules" "$trial/node_modules"
node tests/knights/applyDifficulty.mjs "$trial"
(cd "$trial" && DIFFICULTY_OVERLAY=1 ./node_modules/.bin/vitest run tests/knights/competitionDifficulty.test.ts)
(cd "$trial" && DIFFICULTY_DETAIL=1 DIFFICULTY_HOUSES=2 DIFFICULTY_OFFSET=0 DIFFICULTY_SEASONS=15 DIFFICULTY_CURVE=capped DIFFICULTY_PLANS=sensible DIFFICULTY_ARMS=control,field,selection,both ./node_modules/.bin/vite-node tests/knights/difficultyPilot.ts) > difficulty.jsonl
```

Repeat with `half` and `protectLocal` on matching indices. The half curve adds exactly 0.5 after each season. The capped curve stops at +4.5. These agree through season ten. The protectLocal version also leaves original levels below 45 unchanged. Hosted events and Novices are exempt throughout. Earlier experiments did not document every rounding and hosting choice. Keep indices 128–255 for confirmation.

The control keeps both levels fixed. The field arm changes which rivals turn up. The selection arm changes the bot’s threshold for entering. The both arm changes both. Before any career, the pilot checks preview and entry against fixed-level draws for named riders and stand-ins under all four arms. The game still chooses grudge opponents and Grand invitees as usual and scores qualification stars from the original competition. The pilot checks offer and eligibility totals against #228.

Each JSON line describes one house and trial. `DIFFICULTY_DETAIL=1` adds offers and rider results. For an entered offer, `visits[].drawn` counts all rival entrants and `visits[].faced` counts those who competed against the house. Both are null if the house sat out. Count a rider once per event. A rival eliminated in a different bracket or still queuing when a bridge falls only counts in the draw. In simultaneous contests everybody competes. The seasonal `opponents` field retains the original draw totals. Seasonal `faced` reports actual opposition. Each summary separates named riders, wandering stand-ins and the masked stranger. Divide the sum of `ratingSum` by the sum of `riders` in the same group for mean strength. Omit ratios with no riders.

Season rows record involuntary departures (`lost`), weeks in arrears (`owingWeeks`) and closing debt in crowns (`owed`). For cumulative targets compare `lostToDate` and `owingToDate` in seasons 10 and 15. The latter is the share of all settled weeks in arrears through that season. Sum annual income through the relevant horizon. Only the ten-season sum is comparable with the ten-season baseline. Keep the whole house together for paired comparisons.

Compare starts and eligible skips alongside firsts per rider, wins per distinct event and prizes after fees. A drop driven by sitting out needs investigation. Check rooms, wage cover and low-budget and specialist plans before recommending a change.

### Run the sibling surveys together

In a fresh disposable copy of the measurements branch, add the supporter and ledger files first, including the supporter entry hook. Then install this overlay. It replaces the survey adapter, checks that the preview agrees with actual entrants and activates one arm around each career. Keep the original checkout clean. Use singular `DIFFICULTY_ARM` for these two scripts. Unset both difficulty variables to use the control.

```bash
DIFFICULTY_ARM=both DIFFICULTY_CURVE=capped SUPPORT_HOUSES=128 SUPPORT_PLANS=sensible,ignores,neglects,fedNeglect npx vite-node tests/knights/supporterPilot.ts
DIFFICULTY_ARM=both DIFFICULTY_CURVE=capped LEDGER_HOUSES=128 npx vite-node tests/knights/lateCashBots.ts
```
