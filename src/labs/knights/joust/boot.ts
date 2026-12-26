// src/labs/knights/joust/boot.ts — `/#joustlab`: the joust screen with nobody's house at stake.
//
// Saves nothing but the sound being on or off. The address carries the bout, so a good one can be sent to someone:
// #joustlab?left=torra&right=r1z-solid-Archer&seed=12 (a hired knight), &view=side for the side-on camera
// and &field=pigfair for the field of any competition. &words=1 prints the rival's
// tells as well as showing them, and &move=long-goodbye lends your rider a signature move.
import { isKnightId } from '../../../art/knights';
import { knownFor, openJoust, VIEWS, type Phase, type Speed, type ViewId } from '../../../knights/joust';
import { COMPETITION_IDS, COMPETITIONS } from '../../../knights/tourney/content';
import { makeRecruit } from '../../../knights/people';
import { changeSettings, houseAudio, settings } from '../../../knights/ui/settings';
import { ridePass, SIDES, withAsk, type JoustMatch, type Side } from '../../../match/joust';
import { applyTextSize } from '../../../ui/textSize';
import { button, h, knightPicker, labLink, picture, reloadOnHop } from '../controls';
import { faceOf, hiredId, personOf } from '../folk';
import { JOUST_LAB_HASH, KNIGHTS_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { dressed } from '../../../knights/armoury';
import { filmTools } from './film';
import { boutFromHash, hashFor, kitsFrom, matchFor, nextSeed, riding, seat, traitWords, type Bout } from './state';
import { JOUST_LAB_CSS } from './style';

export interface JoustLab { root: HTMLElement; match(): JoustMatch; phase(): Phase; stop(): void }

export function bootJoustLab(): JoustLab {
  document.title = 'Joust lab · Knights of Brackenford';
  const start = boutFromHash(location.hash, nextSeed(Date.now() % 99999));
  let bout: Bout = start.bout, draft = bout, speed: Speed = start.speed, view: ViewId = start.view, field = start.field, words = start.words;
  const share = (): void => history.replaceState(null, '', location.pathname + location.search + hashFor(bout, speed, view, field, words));
  const looks = (b: Bout) => {
    const left = personOf(b.left)!, right = personOf(b.right)!, kits = kitsFrom(b.gear);
    return kits ? { left: dressed(left, kits.left), right: dressed(right, kits.right) } : { left, right };
  };
  const occasion = (b: Bout): string => `Seed ${b.seed}`;

  // Changes the camera where the film stands, so the same moment can be seen both ways.
  const viewFaces = { side: h('i', { text: 'Side' }), iso: h('i', { text: 'Iso' }) };
  const viewButton = button(h('span', { class: 'jl-views' }, viewFaces.side, viewFaces.iso), () => { view = view === 'side' ? 'iso' : 'side'; screen.look(view); share(); showView(); }, { class: 'jl-view' });
  function showView(): void {
    for (const v of VIEWS) viewFaces[v].classList.toggle('is-on', v === view);
    viewButton.setAttribute('aria-label', view === 'side' ? 'Side-on view. Tap for isometric.' : 'Isometric view. Tap for side-on.');
  }

  // The house's own Sound setting: off here is off in the game, and the other way about.
  applyTextSize(settings().textSize);
  const soundButton = button('Sound', () => { changeSettings({ muted: !settings().muted }); showSound(); });
  const showSound = (): void => soundButton.setAttribute('aria-pressed', String(!settings().muted));
  showSound();

  // ── Who rides ────────────────────────────────────────────────────────────
  const ridersButton = button('Riders', () => showPanel(panel.hidden), { attrs: { 'aria-expanded': 'false', 'aria-controls': 'jl-panel' } });
  const pick = { left: knightPicker((id) => { draft = seat(draft, 'left', id); showDraft(); }), right: knightPicker((id) => { draft = seat(draft, 'right', id); showDraft(); }) };
  // Anyone at all, off the road: a fresh knight for hire each tap.
  const stranger = (side: Side) => {
    const face = picture(''), node = button(h('span', { class: 'jl-stranger' }, face, h('span', { text: 'Someone new' })), () => { draft = seat(draft, side, hiredId(makeRecruit(Math.floor(Math.random() * 0x100000000)))); showDraft(); }, { attrs: { 'aria-pressed': 'false' } });
    return { node, show: (id: string): void => { const hired = !isKnightId(id); node.setAttribute('aria-pressed', String(hired)); face.hidden = !hired; if (hired) face.src = faceOf(personOf(id)!); } };
  };
  const anyone = { left: stranger('left'), right: stranger('right') };
  const about = { left: h('p', { class: 'jl-about' }), right: h('p', { class: 'jl-about' }) }, seedText = h('span', { class: 'jl-seed' });
  const wordsButton = button('Tells in words', () => { words = !words; screen.words(words); wordsButton.setAttribute('aria-pressed', String(words)); share(); }, { attrs: { 'aria-pressed': String(words) } });
  // Where they ride: every competition by name.
  const fieldPick = h('select', { class: 'jl-field', attrs: { 'aria-label': 'Field' } }, ...COMPETITION_IDS.map((id) => h('option', { text: COMPETITIONS[id].title, attrs: { value: id } })));
  const panel = h('section', { class: 'jl-panel', attrs: { id: 'jl-panel', role: 'dialog', 'aria-label': 'Choose the riders', tabindex: '-1' } },
    h('div', { class: 'jl-corner' }, h('h2', { text: 'Your rider' }), pick.left.node, anyone.left.node, about.left), h('div', { class: 'jl-corner' }, h('h2', { text: 'Rival' }), pick.right.node, anyone.right.node, about.right),
    h('div', { class: 'jl-panel-foot' }, seedText, wordsButton, button('New seed', () => { draft = { ...draft, seed: nextSeed(draft.seed) }; showDraft(); }), fieldPick, button('Close', () => showPanel(false)), button('Ride', () => { field = COMPETITION_IDS.find((id) => id === fieldPick.value) ?? field; showPanel(false); rebook(draft); }, { class: 'jl-go' })));
  panel.hidden = true;
  function showDraft(): void {
    for (const side of SIDES) {
      const k = personOf(draft[side])!; pick[side].show(k.id); anyone[side].show(k.id);
      about[side].textContent = `${k.title}, ${k.order}. Melee ${k.stats.melee}, strength ${k.stats.strength}, speed ${k.stats.speed}, defense ${k.stats.defense}, piety ${k.stats.piety}. ${knownFor(riding(k, k.house))}${traitWords(k)}`;
    }
    seedText.textContent = `Seed ${draft.seed}`;
  }
  function showPanel(open: boolean): void {
    if (open) { film.hide(); draft = bout; fieldPick.value = field; showDraft(); }
    const had = panel.contains(document.activeElement);
    panel.hidden = !open; ridersButton.setAttribute('aria-expanded', String(open)); ridersButton.setAttribute('aria-pressed', String(open)); screen.pause(open);
    if (open) panel.focus({ preventScroll: true }); else if (had) ridersButton.focus({ preventScroll: true });
  }

  // ── The joust ────────────────────────────────────────────────────────────
  // Ahead of the screen's own stylesheet, which has the last word on anything they share.
  const style = h('style', { text: KNIGHTS_LAB_CSS + JOUST_LAB_CSS });
  document.head.append(style);
  const film = filmTools(() => labLink('Art lab', KNIGHTS_LAB_HASH, 'Go to the art lab'));
  const screen = openJoust(document.body, {
    joust: matchFor(bout), figures: looks(bout), occasion: occasion(bout), field, view, speed, audio: houseAudio(), words,
    onCall: (left, joust, move) => ridePass(joust, { left: withAsk(left, move) }),
    onSpeed: (to) => { speed = to; share(); },
    endings: [{ label: 'New seed', act: () => rebook({ ...bout, seed: nextSeed(bout.seed) }) }, { label: 'Rematch', act: () => rebook(bout) }],
    inspect: film.update,
    tools: { start: film.buttons, end: [soundButton, viewButton, ridersButton] },
  });
  screen.root.classList.add('kl'); screen.root.append(film.strip, panel);
  // A capture script can seek synchronously without loading a second copy of the game.
  Object.assign(screen.root, { film: film.controls });
  function rebook(to: Bout): void {
    if (screen.load(matchFor(to), looks(to), occasion(to), field)) { bout = to; share(); }
  }

  const onKey = (e: KeyboardEvent): void => {
    if (panel.hidden) film.key(e);
    else if (e.key === 'Escape') showPanel(false);
  };
  window.addEventListener('keydown', onKey);
  const unhop = reloadOnHop(JOUST_LAB_HASH);
  share(); showView();
  return { root: screen.root, match: screen.joust, phase: screen.phase, stop: () => {
    window.removeEventListener('keydown', onKey); unhop(); screen.close(); style.remove();
  } };
}
