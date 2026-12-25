# Optional exhibition trial for #231

First run the [late-career ledger](lateCash.md) under the capped competition trial. Proceed only if the matched houses still show a material surplus after filling the keep. The survey flag records that decision. A large balance in weeks of wages alone is insufficient.

The tests run on this branch independently of #229. For the survey, set `competition` to a checkout of #229 with its installer. Use a disposable copy of this branch with the #228 measurements and adapter. The exhibition installer edits just the Good Company check in that copy. Keep the temporary copy out of Git.

```bash
npx vitest run tests/knights/exhibitions.test.ts
trial=$(mktemp -d)
git archive HEAD | tar -x -C "$trial"
ln -s "$PWD/node_modules" "$trial/node_modules"
node tests/knights/applyExhibition.mjs "$trial"
node "$competition/tests/knights/applyDifficulty.mjs" "$trial"
(cd "$trial" && EXHIBITION_OVERLAY=1 ./node_modules/.bin/vitest run tests/knights/exhibitions.test.ts)
(cd "$trial" && CAPPED_SURPLUS_CONFIRMED=1 DIFFICULTY_ARM=both DIFFICULTY_CURVE=capped EXHIBITION_FROM=0 EXHIBITION_HOUSES=1 ./node_modules/.bin/vite-node tests/knights/exhibitionPilot.ts) > exhibitions.jsonl
```

Each index gets ten seasons of `family` and `strictFamily` under three policies. Saving always declines. The 150 and 300 crown policies consider one outing in weeks 6–11 of seasons that began with four rooms. They look for the least used available knight below the current roster's mean starts this season. Both friends must be home, Fresh or Fine, and at least one must want company. The bot pays only if wages are current and its normal payroll reserve remains intact.

Both riders spend one week on duty and incur joust fatigue. The usual wish check sees the friends at week-end. The display has no bouts, prizes, qualification points, experience awards, injuries or equipment wear. It never adds a scored competition or quest. Time and fatigue may change later starts.

Compare the same plan and seed across all three careers. `exhibition.full`, `pairs`, `wanted` and `affordable150/300` list seasons reaching each condition. Use the saving career to measure opportunities without purchases cutting the search short. `outings` gives each fee, both participants and who actually received the wish. Compare annual fees, closing cash, income, arrears and scored results with saving. Include unfinished houses. Bot uptake reflects the stated policy and cannot establish player demand.
