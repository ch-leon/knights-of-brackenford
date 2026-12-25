# Competition pilot for #229

This experiment uses the bot measurements from #228. The trial separates which rivals turn up from the bot’s threshold for entering an event. It leaves normal game settings alone. The field change runs only in a disposable copy.

From this branch in a full checkout with dependencies installed, create a temporary tree from the committed files. Apply the experiment there and run all four comparisons.

```bash
trial=$(mktemp -d)
git archive HEAD | tar -x -C "$trial"
ln -s "$PWD/node_modules" "$trial/node_modules"
node tests/knights/applyDifficulty.mjs "$trial"
(cd "$trial" && DIFFICULTY_HOUSES=2 DIFFICULTY_SEASONS=15 DIFFICULTY_CURVE=capped DIFFICULTY_PLANS=sensible DIFFICULTY_ARMS=control,field,selection,both ./node_modules/.bin/vite-node tests/knights/difficultyPilot.ts) > difficulty.jsonl
```

The installer refuses Git checkouts and checks its edit locations before writing. Never publish the transformed tree. The same modified field logic covers previews, named riders and stand-ins. Qualification stars and the special invitation and grudge paths stay intact.

Each JSON line describes one house and trial. Use DIFFICULTY_DETAIL=1 to include individual offers and rides. DIFFICULTY_OFFSET is a zero-based starting index. The half curve adds an exact 0.5 after each season. The capped curve stops at +4.5. These agree until season 11. The protectLocal version also leaves levels under 45 unchanged. Hosted events and Novices are exempt throughout. Preserve each seed when comparing alternatives. Earlier experiments did not document every rounding and hosting choice.

Compare the actual rating sum divided by opponent count, eligible skips, rider firsts per entry, distinct wins per event entered, prizes after fees, gross income, room count, wage cover, departure and debt figures. Use season ten for the original targets and fifteen to detect drift. A fall in earnings caused only by fewer starts is a warning. Confirm on larger paired samples before recommending a default.
