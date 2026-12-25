# Travelling supporters pilot for #230

Use the measurement branch from #228, including its trial adapter. The game has no supporter bonus. The bot chooses after entry succeeds and before the first bout.

```bash
npx vitest run tests/knights/travellingSupporters.test.ts
node --test tests/knights/travellingSupporters.fixture.mjs
SUPPORT_HOUSES=2 SUPPORT_FROM=0 SUPPORT_DETAIL=1 SUPPORT_PLANS=sensible,ignores,neglects,fedNeglect npx vite-node tests/knights/supporterPilot.ts > supporters.jsonl
```

For a combined comparison, install the #229 overlay in a disposable copy as described in `difficultyPilot.md`. From that copy, run the same seeds and plans with the chosen field.

```bash
DIFFICULTY_ARM=both DIFFICULTY_CURVE=capped SUPPORT_HOUSES=2 SUPPORT_FROM=0 SUPPORT_DETAIL=1 SUPPORT_PLANS=sensible,ignores,neglects,fedNeglect npx vite-node tests/knights/supporterPilot.ts > combined.jsonl
```

The default arm is `control`. Each plan and seed gets five careers per arm. Declining in the default arm is the unchanged control. Declining in the combined arm measures difficulty alone. The other policies spend the first chance or wait for a hard draw, with two or four points of relief. Hard means the actual entrant's rating before relief is at or below the field level for this trial. That rating includes fatigue, the decree and any archery help. The first suitable Tired rider in the house's selection order gets relief for this event alone. The house's fatigue record and injury rules stay intact.

## Reading the counts

Both `career` and `end` (the last season) include the following.

- `eligible` counts entered ordinary events with a Tired rider and at least four available Settled or Devoted families, even if the trip has already gone. Quarter-Day, Grand and home events are excluded.
- `opportunities` counts those events while the trip is still available, including declined offers. Spending early reduces this count. For quarterly uptake, divide `uses` by `eligibleQuarters`, the number of distinct three-week quarters with an eligible event. Leave uptake undefined when there were none.
- `grandQualifications` counts riders who earned a place in the final standings at the start of week 12, even if they stayed home. `grandEntries` counts actual starts, including any local hero.
- `entries`, `firsts`, `tired` and `spent` count riders. `events` and `wins` count distinct competitions. `riders` counts different riders. Compare these with `busiest`, the most starts for any one rider each season. Set `SUPPORT_DETAIL=1` for trips and individual starts.

The hook cannot measure a change in scheduling from seeing a preview. The JSON check exercises the trip record alone. The player choice, real saves and phone layout remain separate work.
