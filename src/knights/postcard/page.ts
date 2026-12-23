// src/knights/postcard/page.ts — the button that makes a postcard, and the page that shows it before it goes
// anywhere. The page lies over the screen it came from, which is still there underneath when it closes.
import { setBackLayer } from '../../ui/back';
import { el } from '../../ui/dom';
import { button, screen } from '../ui/parts';
import { postFor, type Sent } from './send';
import { SENT } from './words';

export interface Card {
  /** The picture in words. */
  alt: string;
  file: string;
  paint(): Promise<HTMLCanvasElement>;
}

export const POSTCARD_CSS = `
.kn .pc-card { display: grid; place-items: center; height: 100%; min-height: 0; }
.kn .pc-card canvas { display: block; max-width: 100%; max-height: 100%; min-height: 0; border-radius: 4px; box-shadow: 0 4px 0 rgb(0 0 0 / .35); }
.kn .pc-said { align-self: center; }
@media (orientation: portrait) { .kn .pc-card { height: auto; } }
`;
const STYLE_ID = 'kn-postcard-styles';

const pictureOf = (canvas: HTMLCanvasElement, name: string): Promise<File> => new Promise((done, failed) => {
  canvas.toBlob((blob) => (blob ? done(new File([blob], name, { type: 'image/png' })) : failed(new Error('no picture'))), 'image/png');
});

/** "Postcard", for beside a big moment. `card` is only asked for once it is tapped. */
export function postcardButton(card: () => Card): HTMLElement {
  const node = button('Postcard', () => openPostcard(node, card())).node;
  return node;
}

function openPostcard(from: HTMLElement, card: Card): void {
  const over = from.closest<HTMLElement>('.kh-over');
  // A double tap would open two.
  if (!over || over.querySelector('.pc-page')) return;
  if (!document.getElementById(STYLE_ID)) document.head.append(el('style', { text: POSTCARD_CSS, attrs: { id: STYLE_ID } }));
  const under = [...over.children].filter((n): n is HTMLElement => n instanceof HTMLElement);
  const said = el('span', { class: 'pc-said', attrs: { role: 'status', 'aria-live': 'polite' }, text: 'Painting…' }), holder = el('div', { class: 'pc-card' }), right = el('div', { attrs: { style: 'display:contents' } });
  const close = (): void => { page.remove(); under.forEach((n) => { n.inert = false; }); from.focus({ preventScroll: true }); };
  const page = screen({ title: 'Postcard', back: { name: 'Back', go: close }, body: [holder], left: [said], right: [right] });
  page.classList.add('pc-page');
  under.forEach((n) => { n.inert = true; });
  over.append(page); setBackLayer(page, close);
  page.querySelector<HTMLElement>('.kn-body')?.focus({ preventScroll: true });

  void (async () => {
    const canvas = await card.paint(), picture = await pictureOf(canvas, card.file), post = postFor(picture);
    canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', card.alt);
    holder.replaceChildren(canvas); said.textContent = '';
    const { save, share } = post;
    let busy = false;
    const tell = (how: Sent): void => { said.textContent = how === 'cancelled' ? '' : how === 'failed' && save ? SENT.failedHere : SENT[how]; };
    if (save) right.append(button('Save picture', () => tell(save(picture)), { kind: share ? 'plain' : 'main' }).node);
    if (share) right.append(button('Share', () => {
      // A browser refuses a second sheet while one is up.
      if (busy) return;
      busy = true; said.textContent = '';
      void share(picture).then(tell).finally(() => { busy = false; });
    }, { kind: 'main' }).node);
  })().catch((error: unknown) => { console.error(error); said.textContent = SENT.unpainted; });
}
