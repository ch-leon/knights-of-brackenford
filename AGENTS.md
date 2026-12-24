# Knights of Brackenford

Start with the [game bible](docs/knights/bible.md) for what the game is, and the
[cut-over plan](docs/knights/cutover-plan.md) for what's next. The repository is the source
of truth for design, decisions and delivery evidence. GitHub issues and pull requests in
this repository track live work.

This file covers how work moves through the repo. [CLAUDE.md](CLAUDE.md) covers what goes in
which folder, the conventions, and where decisions live: read it too, whichever tool you are.
The cloud setup below is the full version; `CLAUDE.md` only points here.

The repo is a fork of NRL Sim, and the rugby game still has to run until stage C of the plan.
NRL Sim's own issues, sites and releases are not part of this project.

## Development process

1. **Issues.** Work comes in as GitHub issues, each with a plain "done when" line, or as a
   step in the cut-over plan. Leon sometimes opens issues himself straight from a Claude
   planning session. Treat those like any other issue and pick them up from the issue list.
   Look at the open pull requests before you start: someone may already be on it.
2. **Build.** Any of Cursor cloud agents, Claude Code or Codex, whichever has usage
   left (the split shifts with usage). One change per PR. Big refactors run alone.
   Several sessions work side by side, so keep to your own folders (`CLAUDE.md`,
   **Where things go**).
3. **Check.** Always a different tool from the one that built it. The checker
   reviews against the issue's "done when" line and the diff, and lists problems
   rather than rewriting.
4. **Prove.** CI must be green: the `check` and `webkit` results on the PR (Knights-only PRs
   get a shorter run, see **Checks**). Nothing is
   done on an agent's say-so. The browser checks play the rugby game until plan step B1, so
   for Knights work also open the lab or screen at phone size (844×390) and say in the PR
   what you tried and what you didn't. Screenshots go in the PR or the CI artifact, never
   in a commit (`CLAUDE.md`, **Screenshots**).
5. **Play-test.** `main` publishes itself to https://ch-leon.github.io/knights-of-brackenford/,
   which opens straight on the house game. Once your change is there, give Leon that link and
   one line on what to try. Before that, the address after `npm run dev` is
   `http://localhost:5173/#house`. Bugs he finds are batched into one fix-up PR.
6. **Merge.** Merge a PR once its checks pass, without waiting for Leon (his decision,
   24 December 2026). Tell him only if a merge breaks something. Before you merge:
   - Go by a finished, successful `check` on the newest commit. `webkit` must have passed too,
     or show as skipped, which is normal on a Knights-only PR. "No conflicts" alone can mean
     that no checks have started.
   - Read the PR's description for anything it has to wait for, and leave it if Leon has asked
     to look first.
   - Use a merge commit, not a squash, so PRs stacked on it stay clean.
   - A merge goes live within minutes, whether or not `main`'s own checks pass. If it breaks
     something, fix or revert it straight away.

   This covers merging only. Something the bible marks Decided still needs Leon's say-so to change.
7. **Release.** Knights has no releases yet. Of the workflows that came with the fork, only CI
   and the GitHub Pages one (`pages.yml`) are on. Leave the others off and never push a `vX.Y.Z`
   tag: the rest of `docs/deployment.md` is about NRL Sim's sites.

In every PR that changes the game, update the `docs/knights/` page for that system, and the
cut-over plan when a step is finished or changes. A new product decision goes in the
[bible](docs/knights/bible.md) and its decision log, with its date and who made it. Only Leon
decides; anything else is marked Draft or Open. Keep open questions visible there.

Save playtest findings and delivery evidence in the PR.

## Checks

```bash
npx vitest run tests/knights             # Knights tests, as you work
npx tsc --noEmit -p tsconfig.tools.json
npx vitest run                           # every unit test, rugby included
npm run build                            # checks the game and tests before bundling
```

A PR that only changes Knights code skips the rugby unit tests and WebKit. It runs the build and
`npx vitest run $(node scripts/ci-scope.mjs --tests)`. The rule is in `scripts/ci-scope.mjs`. Anything
else gets the full checks: rugby or shared code, `src/main.ts`, or Knights code the rugby game loads.

## Cursor Cloud specific instructions

`scripts/cloud-setup.sh` installs Node 22 if the image does not already have it,
runs `npm ci` when `node_modules` is missing or stale, and links a Chromium that
matches `playwright-core` at `/opt/pw-browsers/chromium`.

- Cursor cloud agents run it from `.cursor/environment.json` (`install`) when the
  environment is built.
- Claude Code on the web runs it from the SessionStart hook in `.claude/settings.json`,
  only when `CLAUDE_CODE_REMOTE=true`. A failure is logged and the session continues.
- If the network blocks the Chromium download, `npm ci` has usually finished already. Use a
  browser the image has, such as `/usr/bin/google-chrome`.

`npm run e2e:season` and `npm run e2e:perf` play the rugby game in that Chromium
(`CHROMIUM_PATH` overrides the path). `npm run e2e:webkit` needs WebKit, which setup does
not install:

```bash
npx playwright-core install --with-deps webkit
```
