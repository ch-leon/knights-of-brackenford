// One small stage for the selected card. It has no access to purchases, offers or saves.
import { figureKey, type HouseId, type Mode } from '../../art/knights';
import { LAST, tryoutAt, tryoutFrame } from '../../art/knights/tryout';
import { el } from '../../ui/dom';
import type { Recruit } from '../people';
import { face } from './faces';
import { isCalm } from './motion';
import { button } from './parts';

export function hiringPreview() {
  const canvas = el('canvas', { attrs: { role: 'img' } }), portrait = el('div', { class: 'kh-sitting' });
  const caption = el('small'), controls = el('div', { class: 'kh-rehearse' });
  const node = el('div', { class: 'kh-tryout' }, portrait, caption, controls);
  let mode: Mode = 'foot', key = '', raf = 0;

  function stop(): void {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function show(r: Recruit, house: HouseId): HTMLElement {
    const ctx = canvas.getContext('2d');
    if (!ctx) return face(r, house, 84);
    const still = isCalm(), next = [r.id, r.order, r.name, r.mount.name, figureKey(r), house, still].join('/');
    // Redrawing contract terms keeps the same performance, including a finished pose.
    if (next === key) return node;
    key = next;
    const toggle = el('button', { class: 'kn-btn kn-plain', attrs: { type: 'button' }, onClick: () => {
      mode = mode === 'foot' ? 'mounted' : 'foot'; play();
    } });
    portrait.replaceChildren(face(r, house, 84), canvas);
    controls.replaceChildren(toggle, ...(still ? [] : [button('Replay', play).node]));

    function play(): void {
      if (next !== key) return;
      stop();
      const riding = mode === 'mounted';
      toggle.textContent = riding ? 'On foot' : 'Mount';
      caption.textContent = still ? 'Your colours · Still' : riding ? 'Your colours · Mounted' : 'Your colours · On foot';
      const mount = r.mount.name ? `${r.mount.name}, a ${r.mount.coat} horse` : `a ${r.mount.coat} horse`;
      canvas.setAttribute('aria-label', `${r.name} ${riding ? `on ${mount}` : 'on foot'}, in your house colours`);
      const start = performance.now();
      let painted = -1;
      function tick(now: number): void {
        const frame = still ? LAST : tryoutAt(now - start);
        if (frame !== painted && ctx) {
          const b = tryoutFrame(r, house, mode, frame);
          if (canvas.width !== b.w || canvas.height !== b.h) { canvas.width = b.w; canvas.height = b.h; }
          const image = ctx.createImageData(b.w, b.h);
          image.data.set(b.data); ctx.putImageData(image, 0, 0);
          painted = frame;
        }
        raf = frame === LAST ? 0 : requestAnimationFrame(tick);
      }
      tick(start);
    }
    play();
    return node;
  }
  return { show, clear() { stop(); key = ''; } };
}
