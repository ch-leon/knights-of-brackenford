// src/labs/knights/liege/boot.ts — `/#liegelab`: this season's decree, your answer, and what it does to a house of four.
//
// Saves nothing. The knights enter competitions by themselves. The address carries the seed, so a good
// decree can be sent to someone: #liegelab?seed=12
import { PORTRAITS, type KnightId } from '../../../art/knights';
import { whereabouts, type Line } from '../../../knights/house';
import { BAND_NAMES, bandOf, DECREE_IDS, DECREES, FAVOUR, ruleLines, type Answer, type DecreeId } from '../../../knights/liege';
import { button, h, labLink, picture, reloadOnHop } from '../controls';
import { KNIGHTS_LAB_HASH, LIEGE_LAB_HASH } from '../route';
import { KNIGHTS_LAB_CSS } from '../style';
import { hashFor, newGame, nextSeed, playSeason, playWeek, reply, seedFromHash, type LabGame } from './state';
import { LIEGE_LAB_CSS } from './style';

export interface LiegeLab { root: HTMLElement; state(): LabGame; stop(): void }

const rules = (id: DecreeId): HTMLElement => h('ul', { class: 'll-rules' }, ...ruleLines(id).map(({ text, good }) => h('li', { class: good ? 'is-good' : 'is-bad', text })));

export function bootLiegeLab(): LiegeLab {
  document.title = 'Liege lab · Knights of Brackenford';
  let game = newGame(seedFromHash(location.hash, nextSeed(Date.now() % 99_991))), problem = '', all = false;

  const when = h('h1'), purse = h('span', { class: 'll-purse' });
  const next = button('Next week', () => go(playWeek), { class: 'll-go' }), skip = button('Season’s end', () => go(playSeason));
  const list = button('All twelve', () => { all = !all; sync(); });
  const top = h('header', { class: 'll-top' }, labLink('Art lab', KNIGHTS_LAB_HASH, 'Go to the art lab'), when, purse, list, button('New game', () => begin(nextSeed(game.house.seed))), skip, next);

  const decree = h('section', { class: 'll-decree', attrs: { 'aria-label': 'This season’s decree' } });
  const mood = h('b'), fill = h('i'), points = h('span'), meter = h('div', { class: 'll-meter', attrs: { role: 'meter', 'aria-label': 'Favour', 'aria-valuemin': '0', 'aria-valuemax': String(FAVOUR.most) } }, fill,
    ...Object.values(FAVOUR.bands).filter((n) => n > 0).map((n) => h('u', { attrs: { style: `left:${n}%` } })));
  const knights = h('ul', { class: 'll-knights', attrs: { 'aria-label': 'Your knights' } }), past = h('ul', { class: 'll-past', attrs: { 'aria-label': 'Decrees so far' } });
  const side = h('section', { class: 'll-side' }, h('div', { class: 'll-mood' }, mood, points), meter, knights, h('h3', { text: 'Before this' }), past);
  const diary = h('ul', { class: 'll-lines', attrs: { 'aria-live': 'polite' } }), diaryName = h('h3');
  const news = h('section', { class: 'll-news' }, diaryName, diary);
  const root = h('main', { class: 'kl ll' }, top, side, decree, news), style = h('style', { text: KNIGHTS_LAB_CSS + LIEGE_LAB_CSS });
  document.head.append(style); document.body.append(root);

  function begin(seed: number): void {
    game = newGame(seed); problem = ''; all = false;
    history.replaceState(null, '', location.pathname + location.search + hashFor(seed));
    sync();
  }
  function go(play: (g: LabGame) => LabGame): void { game = play(game); problem = ''; all = false; diary.scrollTop = 0; sync(); }
  function say(answer: Answer): void { ({ game, problem } = reply(game, answer)); sync(); next.focus({ preventScroll: true }); }

  function showDecree(): void {
    const { decree: d } = game.liege, text = DECREES[d.id];
    if (all) {
      decree.replaceChildren(...DECREE_IDS.map((id) => h('article', { class: 'll-one' }, h('h2', { text: DECREES[id].title }), h('p', { class: 'll-law', text: `“${DECREES[id].law}”` }), h('p', { class: 'll-why', text: DECREES[id].why }), rules(id))));
      return;
    }
    const odds = `${Math.round(d.visitChance * 100)}% chance he visits this season. Caught ignoring it: lose ${Math.abs(FAVOUR.caught)} favour. Obey to the end: gain ${FAVOUR.kept}.`;
    const answered = d.answer === 'obey' ? 'You are obeying this one.' : 'You are ignoring this one.', seen = d.visited ? ` He came in week ${d.visited}.` : ' He has not been yet.';
    decree.replaceChildren(h('article', { class: 'll-scroll' }, h('small', { text: 'By order of your liege' }), h('h2', { text: text.title }), h('p', { class: 'll-law', text: `“${text.law}”` }), h('p', { class: 'll-why', text: text.why })),
      h('h3', { text: 'If you obey, all season' }), rules(d.id), h('p', { class: 'll-odds', text: odds }),
      d.answer ? h('p', { class: 'll-said', text: answered + seen }) : h('div', { class: 'll-answer' }, button('Obey', () => say('obey'), { class: 'll-go' }), button('Ignore it', () => say('ignore'))),
      ...(problem ? [h('p', { class: 'll-problem', attrs: { role: 'alert' }, text: problem })] : []));
  }
  function showSide(): void {
    const { favour } = game.liege;
    mood.textContent = BAND_NAMES[bandOf(favour)]; points.textContent = `Favour ${favour}`; fill.style.width = `${(100 * favour) / FAVOUR.most}%`;
    meter.setAttribute('aria-valuenow', String(favour)); meter.setAttribute('aria-valuetext', `${favour}, ${mood.textContent}`);
    knights.replaceChildren(...game.house.knights.map((k) => { const w = whereabouts(game.house, k.id); return h('li', { attrs: { 'data-at': w.at } }, picture(PORTRAITS[k.id as KnightId]), h('span', {}, h('b', { text: k.name }), w.at === 'hurt' ? `Hurt, ${w.weeks} wk` : 'Home')); }));
    past.replaceChildren(...(game.liege.past.length ? [...game.liege.past].reverse().map((d) => h('li', {}, h('b', { text: DECREES[d.id].title }), d.answer === 'obey' ? 'Obeyed' : d.visited ? 'Ignored, and caught' : 'Ignored, got away with it')) : [h('li', { text: 'This is his first. There will be more.' })]));
  }
  function showNews(): void {
    const week = game.house.lastWeek, last = (week?.lines ?? []).filter((l) => l.what !== 'stat');
    // Your liege first: he is what the lab is for.
    const lines: readonly Line[] = [...game.house.diary.lines, ...last.filter((l) => l.what === 'news'), ...last.filter((l) => l.what !== 'news')];
    diaryName.textContent = week ? `Week ${week.week}, season ${week.season}` : 'What happened';
    const signed = (n: number | undefined, unit: string): string[] => (n ? [`${n > 0 ? '+' : '−'}${Math.abs(n)} ${unit}`] : []);
    diary.replaceChildren(...(lines.length ? lines.map((l) => h('li', { attrs: { 'data-what': l.what } }, l.text, ...[...signed(l.crowns, 'crowns'), ...signed(l.renown, 'renown')].map((t) => h('small', { text: t })))) : [h('li', { text: 'Answer your liege, then turn the week. Your knights will enter what suits them.' })]));
  }
  function sync(): void {
    const { season, week, crowns, renown } = game.house, waiting = !game.liege.decree.answer;
    when.textContent = `Season ${season}, week ${week}`; purse.textContent = `${crowns} crowns · ${renown} renown`;
    list.setAttribute('aria-pressed', String(all));
    // Silence counts as a no, so the lab asks first rather than letting a stray tap answer for you.
    next.disabled = skip.disabled = waiting;
    showDecree(); showSide(); showNews();
  }

  const unhop = reloadOnHop(LIEGE_LAB_HASH);
  begin(game.house.seed);
  return { root, state: () => game, stop: () => { unhop(); root.remove(); style.remove(); } };
}
