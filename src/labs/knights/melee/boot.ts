// src/labs/knights/melee/boot.ts — `/#meleelab`: the melee screen with nobody's house at stake.
//
// Saves nothing. The address carries the teams, where yours stand and the seed, so a good one can be
// sent to someone: #meleelab?team=torra,cael,pip,osric&place=fbsf&seed=12
import { KNIGHT_IDS, KNIGHTS, PORTRAITS, STAT_IDS, type KnightId } from '../../../art/knights';
import { musterCall, TEAM, type Muster } from '../../../knights/melee';
import { openMelee, type Phase } from '../../../knights/melee/screen';
import { button, h, labLink, picture, reloadOnHop } from '../controls';
import { KNIGHTS_LAB_HASH, MELEE_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { boutFromHash, hashFor, musterFor, nextSeed, rivalsOf, suggested, type Bout } from './state';
import { MELEE_LAB_CSS } from './style';

export interface MeleeLab { root: HTMLElement; muster(): Muster; phase(): Phase; stop(): void }

const STAT_SHORT = { strength: 'Str', speed: 'Spd', defense: 'Def', melee: 'Mel', archery: 'Arc', piety: 'Pie' } as const;

export function bootMeleeLab(): MeleeLab {
  document.title = 'Melee lab · Knights of Brackenford';
  let bout: Bout = boutFromHash(location.hash, nextSeed(Date.now() % 99999)), draft: KnightId[] = [...bout.team];
  const share = (): void => history.replaceState(null, '', location.pathname + location.search + hashFor(bout));
  const occasion = (b: Bout): string => `Seed ${b.seed}`;
  const teamsButton = button('Teams', () => showPanel(panel.hidden), { attrs: { 'aria-expanded': 'false', 'aria-controls': 'ml-panel' } });

  // ── Whose side everyone is on ────────────────────────────────────────────
  const count = h('span', { class: 'ml-count' });
  const picks = KNIGHT_IDS.map((id) => {
    const k = KNIGHTS[id], stats = STAT_IDS.map((s) => `${STAT_SHORT[s]} ${k.stats[s]}`).join(' · ');
    const b = button(picture(PORTRAITS[id]), () => { draft = draft.includes(id) ? draft.filter((x) => x !== id) : draft.length < TEAM ? [...draft, id] : draft; showDraft(); }, { class: 'ml-pick', attrs: { 'aria-pressed': 'false', 'aria-label': `${k.name}, ${k.order}. ${stats}` } });
    b.append(h('span', {}, h('b', { text: k.name }), h('small', { text: k.order })), h('small', { class: 'ml-stats', text: stats }));
    return { id, b };
  });
  const useTeam = button('Use this team', () => { showPanel(false); rebook({ ...bout, team: draft, placing: suggested(draft) }); }, { class: 'ml-go' });
  const panel = h('section', { class: 'ml-panel', attrs: { id: 'ml-panel', role: 'dialog', 'aria-label': 'Choose your four', tabindex: '-1' } },
    h('h2', { text: 'Choose your four. The rest are against you.' }), h('div', { class: 'ml-pool' }, ...picks.map((p) => p.b)),
    h('div', { class: 'ml-foot' }, count, button('New seed', () => { showPanel(false); rebook({ ...bout, seed: nextSeed(bout.seed) }); }), button('Close', () => showPanel(false)), useTeam));
  panel.hidden = true;
  function showDraft(): void {
    for (const { id, b } of picks) { b.setAttribute('aria-pressed', String(draft.includes(id))); b.disabled = !draft.includes(id) && draft.length >= TEAM; }
    count.textContent = draft.length === TEAM ? `Against ${rivalsOf(draft).map((id) => KNIGHTS[id].name).join(', ')}` : `Choose ${TEAM - draft.length} more`;
    useTeam.disabled = draft.length !== TEAM;
  }
  function showPanel(open: boolean): void {
    if (open) { draft = [...bout.team]; showDraft(); }
    const had = panel.contains(document.activeElement);
    panel.hidden = !open; teamsButton.setAttribute('aria-expanded', String(open)); screen.pause(open);
    if (open) panel.focus({ preventScroll: true }); else if (had) teamsButton.focus({ preventScroll: true });
  }

  // ── The melee ────────────────────────────────────────────────────────────
  // Ahead of the screen's own stylesheet, which has the last word on anything they share.
  const style = h('style', { text: KNIGHTS_LAB_CSS + MELEE_LAB_CSS });
  document.head.append(style);
  const screen = openMelee(document.body, {
    muster: musterFor(bout), figures: KNIGHTS, occasion: occasion(bout), placing: bout.placing,
    onCall: (call, m) => musterCall(m, call),
    onPlacing: (placing) => { bout = { ...bout, placing }; share(); },
    endings: [{ label: 'Same again', act: () => rebook(bout) }, { label: 'New fight', act: () => rebook({ ...bout, seed: nextSeed(bout.seed) }) }],
    tools: { start: [labLink('Art lab', KNIGHTS_LAB_HASH, 'Go to the art lab')], end: [teamsButton] },
  });
  screen.root.classList.add('kl'); screen.root.append(panel);
  function rebook(to: Bout): void { bout = to; share(); screen.load(musterFor(to), KNIGHTS, occasion(to), to.placing); }

  const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape' && !panel.hidden) showPanel(false); };
  window.addEventListener('keydown', onKey);
  const unhop = reloadOnHop(MELEE_LAB_HASH);
  share();
  return { root: screen.root, muster: screen.muster, phase: screen.phase, stop: () => {
    window.removeEventListener('keydown', onKey); unhop(); screen.close(); style.remove();
  } };
}
