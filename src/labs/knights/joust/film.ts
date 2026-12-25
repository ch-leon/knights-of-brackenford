// Compare a pass without riding it again. The strip folds away for full-HUD captures.
import type { FilmControls } from '../../../knights/joust';
import { button, h } from '../controls';

export function filmTools(artLink: () => HTMLAnchorElement) {
  const gallery = artLink();
  let film: FilmControls;
  const jump = (ms: number | null): void => { if (ms !== null) film.seek(ms); };
  const step = (frames: number): void => {
    if (!film.script) return;
    // Keep repeated steps on exact millisecond boundaries such as contact.
    const next = Math.min(film.time, film.script.length) + frames * 1000 / 60;
    jump(Math.abs(next - Math.round(next)) < 1e-6 ? Math.round(next) : next);
  };
  const toggle = (): void => {
    if (film.held) film.resume();
    else film.pause();
  };
  const show = button('Film', () => expand(strip.hidden), { attrs: { 'aria-controls': 'jl-film', 'aria-expanded': 'false' } });
  const clock = h('span', { class: 'jl-clock' });
  const play = button('Pause', toggle);
  const land = button('Landing', () => jump(film.landing));
  const strip = h('div', { class: 'jl-film', attrs: { id: 'jl-film', role: 'group', 'aria-label': 'Review pass' } },
    clock, play,
    button('−1', () => step(-1), { attrs: { 'aria-label': 'Step back one frame' } }),
    button('+1', () => step(1), { attrs: { 'aria-label': 'Step forward one frame' } }),
    button('Horse', () => jump(600)), button('Exchange', () => jump(1050)),
    button('Contact', () => jump(film.script!.contact)), land,
    button('From start', () => film.replay()), artLink());
  show.hidden = strip.hidden = true;

  function expand(open: boolean): void {
    strip.hidden = !open;
    show.textContent = open ? 'Hide' : 'Film';
    show.setAttribute('aria-expanded', String(open));
    if (open) update(film);
  }
  function update(now: FilmControls): void {
    film = now;
    if (gallery.hidden !== !!film.script) {
      gallery.hidden = !!film.script;
      show.hidden = !film.script;
    }
    if (!film.script) {
      if (!strip.hidden) expand(false);
      return;
    }
    if (strip.hidden) return;
    const stamp = (film.time / 1000).toFixed(3) + ' s';
    if (clock.textContent !== stamp) clock.textContent = stamp;
    const label = film.held ? 'Resume' : 'Pause';
    if (play.textContent !== label) play.textContent = label;
    const standing = film.landing === null;
    if (land.disabled !== standing) land.disabled = standing;
  }
  function key(e: KeyboardEvent): void {
    if (!film.script || e.ctrlKey || e.altKey || e.metaKey) return;
    switch (e.key.toLowerCase()) {
      case 'escape': expand(false); break;
      case 'f': expand(strip.hidden); break;
      case 'p': toggle(); break;
      case 'arrowleft': step(-1); break;
      case 'arrowright': step(1); break;
      case 'h': jump(600); break;
      case 'x': jump(1050); break;
      case 'c': jump(film.script.contact); break;
      case 'l': jump(film.landing); break;
      case 'r': film.replay(); break;
      default: return;
    }
    e.preventDefault();
  }
  return { buttons: [gallery, show], strip, update, key, hide: () => expand(false), get controls() { return film; } };
}
