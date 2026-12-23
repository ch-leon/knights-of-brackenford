// src/labs/knights/siege/boot.ts — `/#siegelab`: the wooden castle's screen with nobody's house at stake.
//
// Saves nothing. The address carries the teams, what each does and the seed, so a good one can be
// sent to someone: #siegelab?team=torra,cael,pip,bram,aldous&jobs=rbfra&seed=12
import { KNIGHT_IDS, KNIGHTS, PORTRAITS, STAT_IDS, type KnightId } from '../../../art/knights';
import { stormCall, TEAM, type Storm } from '../../../knights/siege';
import { openSiege, type Phase } from '../../../knights/siege/screen';
import { button, h, labLink, picture, reloadOnHop } from '../controls';
import { KNIGHTS_LAB_HASH, SIEGE_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { MELEE_LAB_CSS } from '../melee/style';
import { figuresFor, hashFor, nextSeed, raidFromHash, rivalsOf, stormFor, suggested, type Raid } from './state';

export interface SiegeLab { root: HTMLElement; storm(): Storm; phase(): Phase; stop(): void }

const STAT_SHORT = { strength: 'Str', speed: 'Spd', defense: 'Def', melee: 'Mel', archery: 'Arc', piety: 'Pie' } as const;

export function bootSiegeLab(): SiegeLab {
  document.title = 'Siege lab · Knights of Brackenford';
  let raid: Raid = raidFromHash(location.hash, nextSeed(Date.now() % 99999)), draft: KnightId[] = [...raid.team];
  const share = (): void => history.replaceState(null, '', location.pathname + location.search + hashFor(raid));
  const occasion = (b: Raid): string => `Seed ${b.seed}`;
  const teamsButton = button('Teams', () => showPanel(panel.hidden), { attrs: { 'aria-expanded': 'false', 'aria-controls': 'ml-panel' } });

  // ── Whose side everyone is on ────────────────────────────────────────────
  const count = h('span', { class: 'ml-count' });
  const picks = KNIGHT_IDS.map((id) => {
    const k = KNIGHTS[id], stats = STAT_IDS.map((s) => `${STAT_SHORT[s]} ${k.stats[s]}`).join(' · ');
    const b = button(picture(PORTRAITS[id]), () => { draft = draft.includes(id) ? draft.filter((x) => x !== id) : draft.length < TEAM ? [...draft, id] : draft; showDraft(); }, { class: 'ml-pick', attrs: { 'aria-pressed': 'false', 'aria-label': `${k.name}, ${k.order}. ${stats}` } });
    b.append(h('span', {}, h('b', { text: k.name }), h('small', { text: k.order })), h('small', { class: 'ml-stats', text: stats }));
    return { id, b };
  });
  const useTeam = button('Use this team', () => { showPanel(false); rebook({ ...raid, team: draft, jobs: suggested(draft) }); }, { class: 'ml-go' });
  const panel = h('section', { class: 'ml-panel', attrs: { id: 'ml-panel', role: 'dialog', 'aria-label': 'Choose your five', tabindex: '-1' } },
    h('h2', { text: 'Choose your five. The rest are inside, with two hired hands.' }), h('div', { class: 'ml-pool' }, ...picks.map((p) => p.b)),
    h('div', { class: 'ml-foot' }, count, button('New seed', () => { showPanel(false); rebook({ ...raid, seed: nextSeed(raid.seed) }); }), button('Close', () => showPanel(false)), useTeam));
  panel.hidden = true;
  function showDraft(): void {
    for (const { id, b } of picks) { b.setAttribute('aria-pressed', String(draft.includes(id))); b.disabled = !draft.includes(id) && draft.length >= TEAM; }
    count.textContent = draft.length === TEAM ? `Against ${rivalsOf(draft).map((id) => KNIGHTS[id].name).join(', ')}` : `Choose ${TEAM - draft.length} more`;
    useTeam.disabled = draft.length !== TEAM;
  }
  function showPanel(open: boolean): void {
    if (open) { draft = [...raid.team]; showDraft(); }
    const had = panel.contains(document.activeElement);
    panel.hidden = !open; teamsButton.setAttribute('aria-expanded', String(open)); screen.pause(open);
    if (open) panel.focus({ preventScroll: true }); else if (had) teamsButton.focus({ preventScroll: true });
  }

  // ── The siege ────────────────────────────────────────────────────────────
  // Ahead of the screen's own stylesheet, which has the last word on anything they share.
  const style = h('style', { text: KNIGHTS_LAB_CSS + MELEE_LAB_CSS });
  document.head.append(style);
  const screen = openSiege(document.body, {
    storm: stormFor(raid), figures: figuresFor(raid), occasion: occasion(raid), jobs: raid.jobs,
    onCall: (call, m) => stormCall(m, call),
    onJobs: (jobs) => { raid = { ...raid, jobs }; share(); },
    endings: [{ label: 'Same again', act: () => rebook(raid) }, { label: 'New castle', act: () => rebook({ ...raid, seed: nextSeed(raid.seed) }) }],
    tools: { start: [labLink('Art lab', KNIGHTS_LAB_HASH, 'Go to the art lab')], end: [teamsButton] },
  });
  screen.root.classList.add('kl'); screen.root.append(panel);
  function rebook(to: Raid): void { raid = to; share(); screen.load(stormFor(to), figuresFor(to), occasion(to), to.jobs); }

  const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape' && !panel.hidden) showPanel(false); };
  window.addEventListener('keydown', onKey);
  const unhop = reloadOnHop(SIEGE_LAB_HASH);
  share();
  return { root: screen.root, storm: screen.storm, phase: screen.phase, stop: () => {
    window.removeEventListener('keydown', onKey); unhop(); screen.close(); style.remove();
  } };
}
