// src/knights/ui/screens/keep.ts — the rooms in the keep: four doors on the left, everything that could go behind them on the right.
import { livery } from '../../../art/knights/palette';
import { emptyRoomArt, roomArt } from '../../../art/knights/village/rooms';
import { el } from '../../../ui/dom';
import { buildRoom, pullDownRoom, type Desk, type Game, type OpenScreen } from '../../game';
import { hasRoom, KEEP, ROOM_IDS, roomCost, ROOMS, whyNotRoom, type RoomId } from '../../keep';
import { toCanvas } from '../../joust/canvas';
import { COMPETITIONS } from '../../tourney';
import { crowns } from '../faces';
import { button, screen } from '../parts';
import { list } from '../words';

export const KEEP_CSS = `
.kn .kp { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); gap: 14px; align-items: start; }
.kn .kp-doors { position: sticky; top: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.kn .kp-door { display: grid; grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 5px; justify-items: stretch; align-content: start; } .kn .kp-door .kn-label { font-size: var(--kn-text-small); line-height: 1.3; }
.kn .kp-door canvas, .kn .kp-room canvas { display: block; width: 100%; height: auto; border-radius: 6px; image-rendering: pixelated; }
.kn .kp-door.is-empty { text-align: center; border: 1px dashed var(--kn-line); border-radius: 10px; color: var(--kn-soft); }
.kn .kp-rooms { display: grid; gap: 8px; }
.kn .kp-room { display: grid; grid-template-columns: 112px minmax(0, 1fr) auto; align-items: start; gap: 10px; padding: 6px 12px 6px 6px; text-align: left; }
.kn .kp-room .kn-label { justify-content: flex-start; font: 400 var(--kn-text-name)/1.05 var(--kn-pixel); } .kn .kp-words { display: grid; gap: 3px; justify-items: start; font-weight: 500; font-size: var(--kn-text-body); line-height: 1.35; }
.kn .kp-room[aria-pressed="true"] small { color: inherit; }
@media (max-width: 640px) { .kn .kp { grid-template-columns: minmax(0, 1fr); } .kn .kp-doors { position: static; } .kn .kp-room { grid-template-columns: 80px minmax(0, 1fr) auto; } }
`;
const STYLE_ID = 'kn-keep-styles';

export function open(desk: Desk<Game>): OpenScreen {
  if (!document.getElementById(STYLE_ID)) document.head.append(el('style', { text: KEEP_CSS, attrs: { id: STYLE_ID } }));
  const colours = livery(desk.game().house.colours), purse = el('span'), doors = el('div', { class: 'kp-doors', attrs: { role: 'group', 'aria-label': 'Your four rooms' } });
  const rows = el('div', { class: 'kp-rooms', attrs: { role: 'group', 'aria-label': 'Rooms you could have' } }), act = el('div');
  let shown: RoomId | null = null, sure = false;
  const picture = (id?: RoomId): HTMLCanvasElement => { const c = toCanvas(id ? roomArt(id, colours) : emptyRoomArt()); c.setAttribute('aria-hidden', 'true'); return c; };

  // Built once, so the list never jumps under a finger. Only the prices and which is chosen change.
  const cards = ROOM_IDS.map((id) => {
    const { name, rule, about } = ROOMS[id], price = el('span'), extra = el('small');
    const node = el('button', { class: 'kn-btn kn-plain kp-room', attrs: { type: 'button' }, onClick: () => pick(id) },
      picture(id), el('span', { class: 'kp-words' }, el('span', { class: 'kn-label', text: name }), el('span', { text: rule }), el('small', { text: about }), extra), price);
    rows.append(node);
    return { id, node, price, extra };
  });
  const pick = (id: RoomId): void => { shown = shown === id ? null : id; sure = false; draw(); };

  function build(id: RoomId): void {
    const done = buildRoom(desk.game(), id);
    if (!done.ok) { desk.say(done.message); return; }
    desk.set(done.game); desk.say(`${ROOMS[id].name} is ready.`); shown = null; draw();
  }
  function pull(id: RoomId): void {
    if (!sure) { sure = true; draw(); return; }
    const done = pullDownRoom(desk.game(), id);
    if (done.ok) { desk.set(done.game); desk.say(`${ROOMS[id].name} pulled down.`); } else desk.say(done.message);
    shown = null; sure = false; draw();
  }

  function draw(): void {
    const game = desk.game(), { keep } = game;
    purse.replaceChildren(crowns(game.house.crowns));
    doors.replaceChildren(...Array.from({ length: KEEP.spaces }, (_, i) => {
      const id = keep.rooms[i];
      return id ? el('button', { class: 'kn-btn kn-plain kp-door', attrs: { type: 'button', 'aria-pressed': String(shown === id) }, onClick: () => pick(id) }, picture(id), el('span', { class: 'kn-label', text: ROOMS[id].name }))
        : el('div', { class: 'kp-door is-empty' }, picture(), el('small', { text: 'Just the bucket' }));
    }));
    for (const { id, node, price, extra } of cards) {
      const mine = hasRoom(keep, id);
      node.setAttribute('aria-pressed', String(shown === id));
      price.replaceChildren(mine ? 'Yours' : crowns(roomCost(keep, id)));
      extra.textContent = id === 'trophies' && mine && keep.cups.length ? `On the shelf: ${list(keep.cups.map((c) => COMPETITIONS[c].title))}` : id === 'cheese' && mine && keep.cheese === game.house.season ? 'This season’s cheese has gone.' : '';
      extra.hidden = !extra.textContent;
    }
    act.replaceChildren();
    if (shown === null) act.append(el('small', { text: 'Each new room costs more than the last. Pulling one down gives nothing back.' }));
    else if (hasRoom(keep, shown)) { const id = shown; act.append(button(sure ? 'Sure? You get nothing back' : `Pull down the ${ROOMS[id].name.toLowerCase()}`, () => pull(id), { kind: 'careful' }).node); }
    else {
      const id = shown, add = button('Build it', () => build(id), { kind: 'main', note: `${ROOMS[id].name}, ${roomCost(keep, id)} crowns` });
      add.block(whyNotRoom(game, id)); act.append(add.node);
    }
  }
  draw();
  const node = screen({ title: 'Rooms in the keep', back: { name: 'Back to the village', go: () => desk.home() }, status: [purse], body: [el('div', { class: 'kp' }, doors, rows)], right: [act] });
  desk.tell('rooms');
  return { node, changed: draw };
}
