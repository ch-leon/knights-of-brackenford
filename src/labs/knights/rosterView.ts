// src/labs/knights/rosterView.ts — everything laid out flat: the cast, every frame, the horses
// and the pictures the kit was imported from.
import {
  ASSETS, CLIPS, frameCount, HOUSES, horseFrame, KNIGHTS, livery, nextFrame, RECOLOUR_SOURCES, recolourCloth, STATE_NAMES, STATES,
  type AssetGroup, type Mode,
} from '../../art/knights';
import { GESTURE_CROP, gestureAt, gestureFrame, isGesture, PEAK, type Gesture } from '../../art/knights/gesture';
import { makeRecruit } from '../../knights/people';
import { PixelBuffer } from '../../art/pixel';
import { loadImage, toCanvas, type FrameCache } from './canvas';
import { button, h } from './controls';
import { KNIGHT_IDS, type Change, type LabState } from './state';

const GROUPS: readonly (readonly [AssetGroup, string])[] = [
  ['standing', 'Standing figures'], ['portraits', 'Portraits'], ['actions', 'Action poses and sheets'], ['icons', 'Stat and gear icons'], ['estate', 'Estate buildings'], ['scenery', 'Scenery'],
];

/** The art's drawn area is smaller than its frame; crop to it so more fits on a phone. */
const CROP: Readonly<Record<Mode, { x: number; y: number; w: number; h: number }>> = {
  foot: { x: 8, y: 8, w: 108, h: 95 }, mounted: { x: 8, y: 8, w: 148, h: 130 },
};

interface Moving { ctx: CanvasRenderingContext2D; paint: (frame: number) => CanvasImageSource; crop: { x: number; y: number; w: number; h: number } }

export class RosterView {
  private moving: Moving[] = [];
  private frame = 0;
  private spent = 0;
  private built = '';

  constructor(readonly node: HTMLElement, private readonly frames: FrameCache, private readonly send: (c: Change) => void) {}

  /** Rebuild only when something it shows has changed. */
  show(s: LabState, dpr: number): void {
    const key = [s.sheet, s.house, s.mode, s.sheet === 'imported' ? '' : s.knight, s.sheet === 'horses' || s.sheet === 'cast' ? s.state : ''].join();
    if (key === this.built) return;
    const keep = this.built.split(',')[0] === s.sheet ? this.node.scrollTop : 0;
    this.built = key; this.moving = []; this.frame = 0; this.spent = 0;
    this.node.replaceChildren(...this.build(s, dpr));
    this.node.scrollTop = keep;
    this.paint();
  }

  private build(s: LabState, dpr: number): HTMLElement[] {
    switch (s.sheet) {
      case 'prepare': case 'victory': case 'defeat': return this.gestures(s, dpr, s.sheet);
      case 'cast': return this.cast(s, dpr);
      case 'frames': return this.strips(s, dpr);
      case 'horses': return this.horses(s, dpr);
      case 'imported': return this.imported(s, dpr);
    }
  }

  /** Cards move together, on the chosen state's own timing. */
  tick(s: LabState, ms: number): void {
    if (!s.playing || !this.moving.length) return;
    this.spent += Math.min(ms, 250) * s.speed;
    if (isGesture(s.sheet)) {
      const frame = gestureAt(this.spent % 1600, false);
      if (this.frame !== frame) { this.frame = frame; this.paint(); }
      return;
    }
    const hold = CLIPS[s.state].hold[this.frame];
    if (this.spent < hold) return;
    this.spent -= hold; this.frame = nextFrame(s.state, this.frame); this.paint();
  }
  private paint(): void {
    for (const { ctx, paint, crop: c } of this.moving) { ctx.clearRect(0, 0, c.w, c.h); ctx.drawImage(paint(this.frame), -c.x, -c.y); }
  }

  private canvas(w: number, hh: number, zoom: number, dpr: number): HTMLCanvasElement {
    const c = h('canvas', { attrs: { 'aria-hidden': 'true' } });
    c.width = w; c.height = hh; c.style.width = `${(w * zoom) / dpr}px`;
    return c;
  }
  private animated(crop: Moving['crop'], zoom: number, dpr: number, paint: Moving['paint']): HTMLCanvasElement {
    const c = this.canvas(crop.w, crop.h, zoom, dpr), ctx = c.getContext('2d');
    if (ctx) this.moving.push({ ctx, paint, crop });
    return c;
  }

  private gestures(s: LabState, dpr: number, moment: Gesture): HTMLElement[] {
    this.frame = s.playing ? 0 : PEAK;
    const cast = [...KNIGHT_IDS.map((id) => KNIGHTS[id]), makeRecruit(19, { order: 'Archer' }), makeRecruit(27, { order: 'Berserker' })];
    const crop = GESTURE_CROP[s.mode];
    return [h('div', { class: 'kl-gestures' }, ...cast.map((who, i) => {
      const house = who.id === s.knight ? s.house : who.house;
      const art = this.animated(crop, dpr, dpr, (frame) => this.frames.get(
        ['gesture', who.id, moment, s.mode, house, frame].join('/'), () => gestureFrame(who.id, who, house, s.mode, moment, frame),
      ));
      return h('figure', { attrs: { title: who.title } }, art,
        h('figcaption', {}, h('b', { text: who.name }), h('small', { text: i < KNIGHT_IDS.length ? who.order : 'Recruit' })));
    }))];
  }

  private cast(s: LabState, dpr: number): HTMLElement[] {
    const zoom = Math.max(1, Math.floor((116 * dpr) / CROP[s.mode].w));
    return [h('div', { class: 'kl-cards' }, ...KNIGHT_IDS.map((id) => {
      const k = KNIGHTS[id];
      // Everyone in their own colours, so the eight can be compared; the chosen knight wears the chosen house.
      const house = id === s.knight ? s.house : k.house;
      const face = h('span', {}, this.animated(CROP[s.mode], zoom, dpr, (frame) => this.frames.knight({ knight: id, house, state: s.state, mode: s.mode, frame })));
      const card = button(face, () => this.send({ set: 'knight', to: id }), { class: 'kl-card', attrs: { 'aria-pressed': String(id === s.knight), 'data-card': id } });
      card.append(h('b', { text: k.name }), h('small', { text: k.order }), h('small', { text: HOUSES[house].name }));
      return card;
    }))];
  }

  private strips(s: LabState, dpr: number): HTMLElement[] {
    return STATES.map((state) => {
    const crop = CROP[s.mode], zoom = Math.max(1, Math.floor((s.mode === 'foot' ? 82 : 112) * dpr / crop.w));
    return h('section', {}, h('h2', { text: `${STATE_NAMES[state]}: ${frameCount(state)} frames` }), h('div', { class: 'kl-frames' },
      ...CLIPS[state].hold.map((ms, frame) => {
        const c = this.canvas(crop.w, crop.h, zoom, dpr);
        c.getContext('2d')?.drawImage(this.frames.knight({ knight: s.knight, house: s.house, state, mode: s.mode, frame }), -crop.x, -crop.y);
        return h('figure', { attrs: { 'data-frame': `${state}-${frame}` } }, c, h('figcaption', { text: `${frame + 1} · ${ms} ms` }));
      })));
    });
  }

  private horses(s: LabState, dpr: number): HTMLElement[] {
    const crop = CROP.mounted, zoom = Math.max(1, Math.floor((116 * dpr) / crop.w));
    const row = (barded: boolean): HTMLElement => h('div', { class: 'kl-cards' }, ...KNIGHT_IDS.map((id) => {
      const { mount, look, name } = KNIGHTS[id];
      const c = this.animated(crop, zoom, dpr, (frame) => this.frames.get(`horse-${mount.coat}-${barded ? s.house : 'bare'}-${look.emblem}-${s.state}-${frame}`, () => horseFrame(mount.coat, s.state, frame, barded ? s.house : undefined, look.emblem)));
      return h('figure', { class: 'kl-horse' }, c, h('figcaption', { text: mount.name ? `${mount.name}, ${mount.coat}` : `${name}’s ${mount.coat}` }));
    }));
    return [h('section', {}, h('h2', { text: `Barded for ${HOUSES[s.house].name}` }), row(true)), h('section', {}, h('h2', { text: 'Saddle only' }), row(false))];
  }

  private imported(s: LabState, dpr: number): HTMLElement[] {
    // The recolour helper at work on the prototype's own sheets.
    const tinted = h('div', { class: 'kl-pics' }), mine = this.built;
    for (const url of Object.values(RECOLOUR_SOURCES)) {
      void loadImage(url).then((img) => {
        if (!img || this.built !== mine) return;
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
        const ctx = c.getContext('2d')!; ctx.drawImage(img, 0, 0);
        const out = toCanvas(recolourCloth(new PixelBuffer(c.width, c.height, ctx.getImageData(0, 0, c.width, c.height).data), livery(s.house).cloth));
        out.style.width = `${(c.width * Math.max(1, Math.round(dpr))) / dpr}px`;
        tinted.append(h('figure', {}, out));
      });
    }
    return [
      h('section', {}, h('h2', { text: `Prototype sheets recoloured for ${HOUSES[s.house].name}` }), tinted),
      ...GROUPS.map(([group, title]) => h('section', {}, h('h2', { text: title }), h('div', { class: 'kl-pics' },
        ...ASSETS.filter((a) => a.group === group).map((a) => h('figure', {}, h('img', { attrs: { src: a.url, alt: a.name, title: a.name, loading: 'lazy' } })))))),
    ];
  }
}
