# Travelling supporters pilot for #230

Run on this branch with the measurement changes from #228.

```bash
node --test tests/knights/travellingSupporters.fixture.mjs
SUPPORT_HOUSES=2 SUPPORT_FROM=0 SUPPORT_DETAIL=1 SUPPORT_PLANS=sensible,ignores,neglects,fedNeglect npx vite-node tests/knights/supporterPilot.ts > supporters.jsonl
```

The test hook runs after successful entry and before the first bout. It verifies the event stats against fatigue, archery help and the current decree. Only the selected entrant gets relief. The original rider stays tired. The default game and other bots receive no bonus.

Each seed and plan gets five careers. Compare declining, helping immediately and saving the trip for a hard draw, with two or four points of relief. A hard draw here means the rider’s adjusted rating is at or below the advertised level. Quarter-Day, Grand and home events are excluded. Each trip requires four available Settled or Devoted families.

An opportunity is an entered event where the house can still spend its trip. Earlier use reduces later opportunities. The pilot measures actual Grand starts, which can differ from qualifications. It cannot yet measure changes in scheduling from seeing a preview. Test combined difficulty, UI and real save boundaries separately before considering player-facing changes.
