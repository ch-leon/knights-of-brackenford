# Late-career ledger for #231

Use a checkout containing #228’s measurements and trial adapter. Start with the unmodified control. The Node fixture uses Node 24.

```bash
node --test tests/knights/lateCash.fixture.mjs
npx vitest run tests/knights/lateCash.test.ts
LEDGER_HOUSES=4 LEDGER_FROM=0 npx vite-node tests/knights/lateCashBots.ts > cash-control.jsonl
```

For a matched comparison, use a disposable tree containing the ledger and the installed #229 overlay. From the ledger checkout, point `competition` to a checkout of #229 that includes its installer. The installer patches the temporary tree only.

```bash
trial=$(mktemp -d)
git archive HEAD | tar -x -C "$trial"
ln -s "$PWD/node_modules" "$trial/node_modules"
node "$competition/tests/knights/applyDifficulty.mjs" "$trial"
(cd "$trial" && DIFFICULTY_ARM=both DIFFICULTY_CURVE=capped LEDGER_HOUSES=4 LEDGER_FROM=0 ./node_modules/.bin/vite-node tests/knights/lateCashBots.ts) > cash-capped.jsonl
```

The default arm is `control`. The base adapter rejects an experimental arm until the overlay is installed. Match plan, index, seed and season across arms. Keep the ten rows for one career together. The board hire count is a career total repeated on each row. Retain unfinished houses and separate the construction season from full seasons before and after it. A house finishing in season ten has no full season after completion.

The debt case uses the sensible plan. The setup reduces 400 starting crowns by 340 and adds 172 crowns in unpaid wages. The first season therefore opens with 60 crowns and 172 owed. Its diary includes the loss, and the ledger removes that setup line once when reconciling operating cash flow. `owingWeeks` counts weekly closing balances above zero. The opening debt is a starting condition.

Gross prizes and entry fees are separate from hosting charges and gate receipts. Expense categories use diary wording. Check these labels when the game text changes. The runner checks cash, net prizes and arrears against #228. The cash effect holds the previous payroll fixed. The payroll effect applies the new wage bill to closing cash. Together they explain the change in weeks saved when both payrolls are positive. Exclude undefined ratios and report how many were missing.

Check whether any surplus persists under the competition candidate before considering exhibition spending. The pilot leaves gameplay unchanged.
