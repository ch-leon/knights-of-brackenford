// What a house's riding style is worth to somebody who knows it. Used by styles.test.ts; for the table, run:
//   STYLE_SURVEY=6000 npx vite-node tests/knights/styleBots.ts
import { BEATS, CALLS, counterTo, honesty, jouster, leanings, simulateJoust, tellOf, type Call, type CallPlan, type Jouster } from '../../src/match/joust';
import { KNIGHT_IDS } from '../../src/art/knights/roster';
import { expects, STYLE_IDS, styleEffects, type StyleId } from '../../src/knights/rivals/styles';

/** Answers the tell, whoever is giving it. */
export const reads: CallPlan = (m) => counterTo(tellOf(m, 'right')!.suggests);
/** Knows the habit and never looks at the rider. Rides as they like when it has nothing to say. */
export const knows = (id: StyleId): CallPlan => (m) => {
  if (id === 'cows') return 'high'; // Beats a set shield and draws with a high lance: only a spur would hurt.
  const call = expects(id, m, 'right');
  return call ? counterTo(call) : undefined;
};
/** Does both: answers the tell, unless it is the bluff that would hide the call they expect. */
export const both = (id: StyleId): CallPlan => (m) => {
  const told = tellOf(m, 'right')!.suggests, call: Call | null = expects(id, m, 'right');
  // A bluff shows the call that beats the real one, so a spur from a house that never spurs is hiding a high lance.
  if (id === 'cows') return told === 'spur' ? counterTo('high') : counterTo(told);
  // The same, for a call this house drops once it has worked: what it hides is the one that call beats.
  const last = m.passes[m.passes.length - 1];
  if (id === 'moon' && last?.edge === 'right' && told === last.calls.right) return counterTo(BEATS[told]);
  return counterTo(call && told === counterTo(call) ? call : told);
};

/** As well as anybody could: every lean and the tell, weighed up exactly. No person can do this. */
export const perfect: CallPlan = (m) => {
  const told = tellOf(m, 'right')!.suggests, lean = leanings(m, 'right'), honest = honesty(m.riders.right);
  const odds = (c: Call): number => lean[c] * (c === told ? honest : counterTo(c) === told ? 1 - honest : 0);
  return counterTo(CALLS.reduce((a, b) => (odds(b) > odds(a) ? b : a)));
};

/** The share of jousts won against a rider just as good, who has the style. Every named knight takes a turn. */
export function wins(plan: CallPlan | undefined, id: StyleId | undefined, each: number): number {
  let won = 0;
  KNIGHT_IDS.forEach((k, i) => {
    const me = jouster(k), them: Jouster = { ...me, effects: styleEffects(id) };
    for (let s = 1; s <= each; s++) if (simulateJoust({ seed: s * 7919 + i * 1000003, left: me, right: them }, plan ? { left: plan } : {}).verdict!.winner === 'left') won++;
  });
  return won / (KNIGHT_IDS.length * each);
}

const asked = Number(process.env['STYLE_SURVEY'] ?? 0);
if (asked) {
  const show = (n: number): string => `${(n * 100).toFixed(1)}%`.padStart(9);
  console.log(`${'style'.padEnd(8)}  neither    knows    reads     both  perfect`);
  console.log(`${'none'.padEnd(8)}${show(wins(undefined, undefined, asked))}${''.padStart(9)}${show(wins(reads, undefined, asked))}${''.padStart(9)}${show(wins(perfect, undefined, asked))}`);
  for (const id of STYLE_IDS) console.log(`${id.padEnd(8)}${[undefined, knows(id), reads, both(id), perfect].map((p) => show(wins(p, id, asked))).join('')}`);
}
