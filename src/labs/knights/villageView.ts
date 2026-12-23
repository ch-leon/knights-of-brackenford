// src/labs/knights/villageView.ts — the village tab: the clock, the Build tray, placing, and
// looking at a building or a knight. The rules are src/knights/village; this only asks and shows.
import { building, GROUP_NAMES, GROUPS, HOUSES, STAT_ICONS, STAT_IDS, STAT_NAMES, type BuildingId, type HouseId } from '../../art/knights';
import {
  advance, BONUSES, bonusesAt, bonusesOf, BUILDABLE, checkSpot, dayOf, dayPart, effectWords, gainWords, move, offerOf, openSpots, place, placedOf, refundFor,
  refusalWords, remove, suggestSpot, TRADES, VILLAGE, visitorsOf, type Cell, type Village,
} from '../../knights/village';
import { button, choice, h, housePicker, picture } from './controls';
import { faceOf, personOf } from './folk';
import { FOLK, FOLK_NAMES, folkFromHash, startTown, TOWN_NAMES, TOWNS, townFromHash, type Folk, type Town } from './villageStart';
import { VillageStage, type Ghost } from './villageStage';
import { SEASON_NAMES, seasonOf, sunsetOf, YEAR_WEEKS } from '../../art/knights';
import { HOUR_NAMES, HOURS, yearFromHash, type Hour } from './villageYear';

const PACES = [0, 1, 3] as const;
type Pace = (typeof PACES)[number];
type Panel = 'build' | 'building' | 'knight' | 'lab';
const TICK_MS = 1000 / VILLAGE.ticksPerSecond;
const SAY_MS = 4200;
/** The parts of the day the lab can hold. The sun sets at a different time each season. */
const HELD: Readonly<Record<Exclude<Hour, 'clock'>, (week: number) => number>> = { day: () => 0.4, dusk: (w) => sunsetOf(w) + 0.05, night: () => 0.94 };

const coin = (): HTMLElement => h('i', { class: 'kv-coin', attrs: { 'aria-hidden': 'true' } });
const nameOf = (id: BuildingId): string => building(id).name;

/** What a building does, in a few words, for its card. */
function pitch(id: BuildingId): string {
  const t = TRADES[id];
  return t.places ? gainWords(t.gives).join(', ') : `Next to others: ${BONUSES.filter((b) => b.a === id).map((b) => effectWords(b.toB ?? {})).join(', ')}`;
}

/** Every neighbour that would help a building, or be helped by it. */
function friendsOf(id: BuildingId): { name: string; who: string; effect: string }[] {
  const out: { name: string; who: string; effect: string }[] = [], g = building(id).group;
  for (const b of BONUSES) {
    const reach = b.b === 'visited' ? b.a !== id && TRADES[id].places > 0 : typeof b.b === 'string' ? b.b === id : b.b.includes(g);
    if (b.a === id) out.push({ name: b.name, who: b.b === 'visited' ? 'anywhere knights visit' : typeof b.b === 'string' ? nameOf(b.b).toLowerCase() : `${b.b.map((k) => GROUP_NAMES[k].toLowerCase()).join(' or ')} buildings`, effect: b.toA ? effectWords(b.toA) : `they get ${effectWords(b.toB!)}` });
    else if (reach && b.toB) out.push({ name: b.name, who: nameOf(b.a).toLowerCase(), effect: effectWords(b.toB) });
  }
  return out;
}

export class VillageView {
  readonly node: HTMLElement;
  private v: Village;
  private readonly stage: VillageStage;
  private readonly box: HTMLElement;
  private pace: Pace = 1;
  /** Village milliseconds shown so far, and the part of a step not yet taken. */
  private ms = 0;
  private spare = 0;
  private real = 0;
  private panel: Panel | null = null;
  private town: Town;
  private folk: Folk;
  private seed: number;
  /** The tiles a building could cover, worked out once per ghost and layout. */
  private open: { id: BuildingId; moving?: number; buildings: Village['buildings']; tiles: Cell[] } | null = null;
  private week: number;
  private hour: Hour;
  private sayUntil = 0;
  private sureUntil = 0;
  private drawn = '';
  private readonly cards = new Map<BuildingId, { node: HTMLButtonElement; thumb: HTMLCanvasElement; painted: HTMLCanvasElement | null }>();

  // The furniture.
  private readonly coins = h('b', { attrs: { style: 'font-weight:400' } });
  private readonly day = h('b', { attrs: { style: 'font-weight:400' } });
  private readonly sun = h('i');
  private readonly speeds = choice('Speed', PACES, (p) => ({ face: p ? `${p}×` : h('span', { class: 'kv-pause' }, h('i'), h('i')), label: p ? `${p} times speed` : 'Pause' }), (p) => this.setPace(p), 'kv-speeds');
  private readonly note = h('div', { class: 'kv-say', attrs: { role: 'status', 'aria-live': 'polite' } });
  private readonly side = h('aside', { class: 'kv-panel' });
  private readonly title = h('h2');
  private readonly body = h('div', { class: 'kv-body' });
  private readonly foot = h('div', { class: 'kv-foot' });
  private readonly moveButton = button('Move', () => this.startMove());
  private readonly removeButton = button('Remove', () => this.tapRemove());
  private readonly tray: HTMLElement;
  private readonly lab: HTMLElement;
  private readonly houses: ReturnType<typeof housePicker>;
  private readonly houseName = h('h3');
  private readonly weekName = h('h3');
  private readonly weeks = choice('Week of the season', Array.from({ length: YEAR_WEEKS }, (_, i) => i + 1), (w) => ({ face: String(w), label: `Week ${w}, ${SEASON_NAMES[seasonOf(w)].toLowerCase()}` }), (w) => this.setWeek(w), 'kl-grid kv-weeks');
  private readonly hours = choice('Time of day', HOURS, (t) => ({ face: HOUR_NAMES[t], label: HOUR_NAMES[t] }), (t) => this.setHour(t), 'kl-grid kl-two');
  private readonly placeTitle = h('h2');
  private readonly placeNote = h('p');
  private readonly go = button('Place', () => this.confirm(), { class: 'kv-go' });
  private readonly placing = h('div', { class: 'kv-place' }, h('div', {}, this.placeTitle, this.placeNote), button('Cancel', () => this.cancel()), this.go);

  constructor(house: HouseId, onHouse: (id: HouseId) => void, still: boolean) {
    ({ town: this.town, seed: this.seed } = townFromHash(location.hash)); this.folk = folkFromHash(location.hash); this.v = startTown(this.town, this.seed, this.folk);
    if (still) this.pace = 0;
    const art = h('canvas', { attrs: { role: 'img', 'aria-label': 'The village. Drag to look around, tap a building or a knight.' } }), words = h('canvas', { attrs: { 'aria-hidden': 'true' } });
    this.stage = new VillageStage(art, words, house, this.v);
    this.stage.onTap = ({ pick, tile }) => {
      const g = this.stage.ghost;
      if (g) { const { w, h: d } = building(g.id); this.aim(Math.round(tile.x - w / 2), Math.round(tile.y - d / 2)); return; }
      this.stage.selected = pick; this.show(pick ? pick.kind : null);
    };
    this.stage.onDragGhost = (gx, gy) => this.aim(gx, gy);
    this.houses = housePicker(onHouse);

    this.tray = h('div', { class: 'kv-body', attrs: { 'aria-label': 'Buildings' } });
    for (const g of GROUPS) {
      const ids = BUILDABLE.filter((id) => building(id).group === g);
      if (!ids.length) continue;
      this.tray.append(h('h3', { text: GROUP_NAMES[g] }));
      for (const id of ids) {
        const thumb = h('canvas', { attrs: { width: '210', height: '150', 'aria-hidden': 'true' } });
        const node = button(thumb, () => this.startBuild(id), { class: 'kv-card', attrs: { 'data-build': id } });
        node.append(h('span', {}, h('b', { text: nameOf(id) }), h('small', { text: pitch(id) })), h('span', { class: 'kv-cost' }, coin(), String(TRADES[id].cost)));
        this.cards.set(id, { node, thumb, painted: null }); this.tray.append(node);
      }
    }
    this.lab = h('div', { class: 'kv-body' }, this.houseName, this.houses.node, h('h3', { text: 'Start again' }),
      h('div', { class: 'kl-grid kl-two' }, ...TOWNS.map((t) => button(TOWN_NAMES[t], () => this.restart(t)))),
      h('h3', { text: 'Who lives here' }), h('div', { class: 'kl-grid kl-two' }, ...FOLK.map((f) => button(FOLK_NAMES[f], () => { this.folk = f; this.restart(this.town); }))),
      button('+500 coins', () => { this.v.coins += 500; this.refresh(); }));
    this.lab.prepend(this.weekName, this.weeks.node, h('h3', { text: 'Time of day' }), this.hours.node);
    ({ week: this.week, hour: this.hour } = yearFromHash(location.hash)); this.setWeek(this.week); this.setHour(this.hour);
    this.foot.append(this.moveButton, this.removeButton);
    this.side.append(h('div', { class: 'kv-head' }, this.title, button('✕', () => { this.stage.selected = null; this.show(null); }, { attrs: { 'aria-label': 'Close' } })), this.body, this.tray, this.lab, this.foot);

    this.box = h('div', { class: 'kv-box' }, art, words);
    this.node = h('div', { class: 'kl-view kv' }, this.box,
      h('div', { class: 'kv-tl' }, h('div', { class: 'kv-purse' }, h('span', {}, coin(), this.coins), h('span', {}, this.day, h('span', { class: 'kv-day' }, this.sun)))),
      h('div', { class: 'kv-tr' }, this.speeds.node),
      h('div', { class: 'kv-bl' }, button('−', () => this.stage.zoom(-1), { attrs: { 'aria-label': 'Zoom out' } }), button('+', () => this.stage.zoom(1), { attrs: { 'aria-label': 'Zoom in' } }),
        button('Keep', () => this.stage.home(), { attrs: { 'aria-label': 'Back to the keep' } }), button('Lab', () => { this.stage.selected = null; this.show(this.panel === 'lab' ? null : 'lab'); })),
      h('div', { class: 'kv-br' }, button('Build', () => { this.stage.selected = null; this.show(this.panel === 'build' ? null : 'build'); }, { class: 'kv-build' })),
      this.note, this.side, this.placing);
    this.speeds.show(this.pace); this.setHouse(house); this.show(null);
    this.say(still ? 'The village is paused. Press 1× to start it.' : 'Tap Build to add a building. Tap a building or a knight to look closer.');
  }

  // ── The time of year ─────────────────────────────────────────────────────
  private setWeek(week: number): void { this.week = week; this.stage.setWeek(week); this.weeks.show(week); this.weekName.textContent = `Week ${week}: ${SEASON_NAMES[seasonOf(week)].toLowerCase()}`; }
  private setHour(hour: Hour): void { this.hour = hour; this.hours.show(hour); }

  // ── What boot.ts calls ───────────────────────────────────────────────────
  setHouse(house: HouseId): void { this.stage.setHouse(house); this.houses.show(house); this.houseName.textContent = HOUSES[house].name; }
  home(): void { this.stage.home(); }
  resize(dpr: number): void { this.stage.resize(this.box.clientWidth, this.box.clientHeight, dpr); this.cover(); }

  /** One picture's worth of real time. */
  frame(passed: number): void {
    // Coming back to a sleeping tab carries on from where it was, not from where it would be.
    const real = Math.min(passed, 250); this.real += real; this.spare += real * this.pace;
    const steps = Math.floor(this.spare / TICK_MS);
    if (steps) {
      this.spare -= steps * TICK_MS; this.ms += steps * TICK_MS;
      for (const e of advance(this.v, steps)) {
        if (e.kind === 'leave') { this.stage.pop(e.resident, e.gains); if (e.gains.stats) this.stage.cast.cheer(e.resident, this.ms); }
        if (e.kind === 'dawn') this.say(`Day ${e.day}. The keep pays ${e.coins} coins. Yesterday: ${e.yesterday.coins} coins earned, ${e.yesterday.stats} stat points trained.`);
      }
    }
    this.stage.setTime(this.hour === 'clock' ? dayPart(this.v) : HELD[this.hour](this.week));
    this.stage.prepare(); this.stage.draw(this.ms + this.spare, this.real);
    this.refresh();
    if (this.sayUntil && this.real > this.sayUntil) { this.sayUntil = 0; this.note.classList.remove('kv-on'); }
  }

  // ── Placing ──────────────────────────────────────────────────────────────
  private startBuild(id: BuildingId): void {
    const near = this.stage.centreTile(), spots = openSpots(this.v, id), at = suggestSpot(this.v, id, near, spots);
    this.begin(id, at ?? { x: Math.round(near.x), y: Math.round(near.y) }, spots);
  }
  private startMove(): void {
    const s = this.stage.selected, p = s?.kind === 'building' ? placedOf(this.v, s.uid) : undefined;
    if (p) this.begin(p.id, { x: p.gx, y: p.gy }, openSpots(this.v, p.id, p.uid), p.uid);
  }
  private begin(id: BuildingId, at: Cell, spots: readonly Cell[], moving?: number): void {
    const { w, h: d } = building(id), tiles = new Map<string, Cell>();
    for (const s of spots) for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) tiles.set(`${s.x + x},${s.y + y}`, { x: s.x + x, y: s.y + y });
    this.open = { id, buildings: this.v.buildings, tiles: [...tiles.values()], ...(moving === undefined ? {} : { moving }) };
    this.stage.selected = null; this.show(null);
    this.go.textContent = moving === undefined ? 'Place' : 'Move';
    this.aim(at.x, at.y); this.stage.reveal(at.x + w / 2, at.y + d / 2);
    this.node.classList.add('kv-placing'); this.placing.hidden = false;
  }
  private aim(gx: number, gy: number): void {
    const o = this.open!, { id, moving } = o, check = checkSpot(this.v, id, gx, gy, moving);
    // Money is the one thing that doesn't stop you seeing what a spot would do.
    const bonuses = check.ok || check.why === 'coins' ? bonusesAt(this.v, id, gx, gy, moving) : [];
    this.stage.ghost = { id, gx, gy, check, bonuses, open: o.tiles, ...(moving === undefined ? {} : { moving }) };
    this.placeWords(this.stage.ghost);
  }
  private placeWords(g: Ghost): void {
    this.placeTitle.replaceChildren(nameOf(g.id), ...(g.moving === undefined ? [h('span', { class: 'kv-cost' }, coin(), String(TRADES[g.id].cost))] : []));
    const names = [...new Set(g.bonuses.map((b) => b.name))];
    this.placeNote.className = g.check.ok ? (names.length ? 'kv-yes' : '') : 'kv-no';
    this.placeNote.textContent = !g.check.ok ? refusalWords(this.v, g.check) : names.length ? `${names.join(', ')}: the buildings in gold help each other.` : 'No bonus here. Tap or drag to try another spot.';
    this.go.disabled = !g.check.ok;
  }
  private confirm(): void {
    const g = this.stage.ghost;
    if (!g) return;
    const done = g.moving === undefined ? place(this.v, g.id, g.gx, g.gy) : { ...move(this.v, g.moving, g.gx, g.gy), uid: g.moving };
    if (!done.ok) { this.aim(g.gx, g.gy); return; }
    this.cancel();
    const names = [...new Set(g.bonuses.map((b) => b.name))];
    this.say(`${nameOf(g.id)} ${g.moving === undefined ? 'built' : 'moved'}.${names.length ? ` Bonus: ${names.join(', ')}.` : ''}`);
  }
  private cancel(): void { this.stage.ghost = null; this.open = null; this.placing.hidden = true; this.node.classList.remove('kv-placing'); }

  private tapRemove(): void {
    const s = this.stage.selected, p = s?.kind === 'building' ? placedOf(this.v, s.uid) : undefined;
    if (!p) return;
    if (this.real > this.sureUntil) { this.sureUntil = this.real + 3000; this.refresh(true); return; }
    remove(this.v, p.uid); this.stage.selected = null; this.show(null); this.say(`${nameOf(p.id)} taken down. ${refundFor(p.id)} coins back.`);
  }

  // ── The panel ────────────────────────────────────────────────────────────
  private show(panel: Panel | null): void {
    this.panel = panel; this.sureUntil = 0; this.drawn = '';
    this.side.hidden = panel === null; this.tray.hidden = panel !== 'build'; this.lab.hidden = panel !== 'lab'; this.body.hidden = panel === 'build' || panel === 'lab';
    this.foot.hidden = panel !== 'building'; this.placing.hidden = this.stage.ghost === null;
    this.node.classList.toggle('kv-open', panel !== null); this.body.scrollTop = 0;
    this.cover(); this.refresh(true);
    const s = this.stage.selected;
    if (s?.kind === 'building') { const p = placedOf(this.v, s.uid)!, { w, h: d } = building(p.id); this.stage.reveal(p.gx + w / 2, p.gy + d / 2); }
  }
  /** Tell the camera how much of the town the panel hides. Upright, it comes up from the bottom instead. */
  private cover(): void { this.stage.cover(!this.side.hidden && this.side.offsetWidth < this.node.clientWidth ? this.side.offsetWidth : 0); }

  private setPace(p: Pace): void { this.pace = p; this.speeds.show(p); if (this.note.textContent?.includes('paused')) this.note.classList.remove('kv-on'); }
  private say(text: string): void { this.note.textContent = text; this.note.classList.add('kv-on'); this.sayUntil = this.real + SAY_MS; }

  private restart(town: Town): void {
    this.cancel(); this.town = town; this.seed++; this.v = startTown(town, this.seed, this.folk); this.ms = 0; this.spare = 0;
    this.stage.setVillage(this.v); this.show(null); this.stage.home(); this.say(`${TOWN_NAMES[town]}, day 1.`);
  }

  /** Bring the words up to date. Only what has changed is touched, so nothing moves under a finger. */
  private refresh(all = false): void {
    const { v } = this, set = (n: HTMLElement, t: string): void => { if (n.textContent !== t) n.textContent = t; };
    set(this.coins, String(v.coins)); set(this.day, `Day ${dayOf(v)}`); this.sun.style.transform = `scaleX(${dayPart(v).toFixed(2)})`;
    const g = this.stage.ghost;
    // Coins come in while you are deciding.
    if (g && !g.check.ok && g.check.why === 'coins' && v.coins >= TRADES[g.id].cost) this.aim(g.gx, g.gy);
    if (this.panel === 'build') { set(this.title, 'Build'); this.drawCards(); }
    if (this.panel === 'lab') set(this.title, 'Lab');
    if (this.panel === 'building') this.aboutBuilding(all);
    if (this.panel === 'knight') this.aboutKnight(all);
  }

  private drawCards(): void {
    for (const [id, c] of this.cards) {
      c.node.classList.toggle('kv-dear', this.v.coins < TRADES[id].cost);
      const art = this.stage.portrait(id);
      if (!art || art === c.painted) continue;
      const ctx = c.thumb.getContext('2d')!, k = Math.min(c.thumb.width / art.width, c.thumb.height / art.height, 1.6);
      ctx.clearRect(0, 0, c.thumb.width, c.thumb.height); ctx.imageSmoothingEnabled = k < 1; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(art, (c.thumb.width - art.width * k) / 2, c.thumb.height - art.height * k, art.width * k, art.height * k); c.painted = art;
    }
  }

  private aboutBuilding(all: boolean): void {
    const s = this.stage.selected, p = s?.kind === 'building' ? placedOf(this.v, s.uid) : undefined;
    if (!p) return;
    const t = TRADES[p.id], o = offerOf(this.v, p.uid), who = visitorsOf(this.v, p.uid).inside.map((r) => personOf(r.id)?.name ?? r.id), sure = this.real <= this.sureUntil;
    const now = JSON.stringify([p.uid, who, sure, this.v.buildings.length, o]);
    if (!all && now === this.drawn) return;
    this.drawn = now; this.title.textContent = nameOf(p.id);
    const bonuses = bonusesOf(this.v.buildings).get(p.uid)!, wants = friendsOf(p.id).filter((f) => !bonuses.some((b) => b.name === f.name));
    this.body.replaceChildren(
      h('p', { text: building(p.id).blurb }),
      ...(t.places ? [h('p', {}, h('b', { text: gainWords(o.gives).join(', ') }), ` each visit. ${Math.round(o.seconds * 10) / 10} seconds.`),
        ...(o.gives.lessons ? [h('p', { text: `${VILLAGE.lessonsPerPoint} lessons make a point. A knight can take in ${VILLAGE.lessonsPerDay} a day.` })] : []),
        h('p', { text: `${who.length} of ${o.places} places taken${who.length ? `: ${who.join(', ')}` : ''}.` })] : p.id === 'keep' ? [h('p', { text: `Pays ${VILLAGE.dawnCoins} coins every dawn.` })] : []),
      ...(bonuses.length ? [h('h3', { text: 'Bonuses' }), h('ul', {}, ...bonuses.map((b) => h('li', {}, h('b', { text: b.name }), `: ${effectWords(b.effect)}`)))] : []),
      ...(wants.length ? [h('h3', { text: 'Put it next to' }), h('ul', {}, ...wants.map((f) => h('li', { text: `${f.who[0].toUpperCase()}${f.who.slice(1)}: ${f.effect}` })))] : []),
    );
    this.foot.hidden = p.id === 'keep'; this.removeButton.textContent = sure ? `Sure? +${refundFor(p.id)}` : 'Remove';
  }

  private aboutKnight(all: boolean): void {
    const s = this.stage.selected, r = s?.kind === 'knight' ? this.v.residents.find((k) => k.id === s.id) : undefined;
    const k = r && personOf(r.id);
    if (!r || !k) return;
    const d = r.doing, at = d.kind === 'use' ? d.at : d.kind === 'walk' ? d.to : null, p = at === null ? undefined : placedOf(this.v, at);
    const doing = p ? `${d.kind === 'use' ? 'At' : 'Walking to'} the ${nameOf(p.id).toLowerCase()}.` : d.kind === 'walk' ? 'Out for a wander.' : 'Deciding what to do next.';
    const now = JSON.stringify([r.id, doing, r.stats, Math.round(r.energy)]);
    if (!all && now === this.drawn) return;
    this.drawn = now; this.title.textContent = k.name;
    const energy = h('i'); energy.style.width = `${r.energy}%`;
    this.body.replaceChildren(
      h('div', { class: 'kl-who' }, picture(faceOf(k), `Portrait of ${k.name}`), h('h2', { text: k.title }), h('p', { text: k.order })),
      h('p', { text: doing }), h('h3', { text: `Energy ${Math.round(r.energy)}` }), h('div', { class: 'kv-energy' }, energy),
      h('div', { class: 'kl-stats' }, ...STAT_IDS.map((id) => {
        const up = r.stats[id] - k.stats[id];
        return h('span', { class: 'kl-stat', attrs: { role: 'img', 'aria-label': `${STAT_NAMES[id]} ${r.stats[id]}`, title: STAT_NAMES[id] } }, picture(STAT_ICONS[id]), String(r.stats[id]), ...(up ? [h('span', { class: 'kv-up', text: `+${up}` })] : []));
      })),
    );
  }
}
