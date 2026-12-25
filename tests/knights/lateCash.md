# Late-career ledger for #231

The survey uses #228’s strictFamily plan and opening balances. Run in a checkout with dependencies installed.

```bash
node --test tests/knights/lateCash.fixture.mjs
LEDGER_HOUSES=4 LEDGER_FROM=0 npx vite-node tests/knights/lateCashBots.ts > cash.jsonl
```

Compare full seasons before and after filling the keep. Separate the construction season, houses finishing in the final season and those still building. Group the rows by plan and seed before comparing houses. Board hires are a career total repeated on each row. Each year records cash, wages owed, household expenses and prizes. Expenses identified by diary text are gross costs. Check for changed wording and unexplained balances before drawing conclusions.

The cash effect uses the previous payroll. The payroll effect applies the change in wages to closing cash. Together they explain the change in weeks saved. Treat undefined ratios separately. The debt recovery start includes an opening loss already debited by the setup. The first row identifies that setup amount and excludes it from operating cash flow.

Run the same seeds against #229 before considering a new spending option. No exhibitions, mandatory charges or gameplay changes are included.
