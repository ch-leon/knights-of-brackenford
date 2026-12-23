// src/knights/ui/screens/liege.ts — a notice from your liege: the decree, what obeying it does, and your answer.
import { el } from '../../../ui/dom';
import { answerLiege, decreeNow, type Desk, type Game, type OpenScreen } from '../../game';
import { BAND_NAMES, bandOf, DECREES, FAVOUR, ruleLines, rulesFor, type Answer } from '../../liege';
import { button, ensureHouseStyles, screen, toned } from '..';
import { crowns } from '../faces';

export const LIEGE_CSS = `
.kn .lg { display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 12px; align-items: start; }
.kn .lg-notice { display: grid; gap: 6px; padding: 14px 18px; } .kn .lg-notice h2 { font-size: var(--kn-text-title); }
.kn .lg-law { font-size: var(--kn-text-button); font-weight: 600; }
.kn .lg-rules { display: grid; gap: 4px; margin-top: 6px; padding-top: 8px; border-top: 1px solid var(--kn-line); font-weight: 600; }
.kn .lg-side { display: grid; gap: 10px; }
.kn .lg-meter { position: relative; height: 14px; margin: 6px 0 4px; border-radius: 7px; overflow: hidden; background: var(--kn-raised); }
.kn .lg-meter i { position: absolute; inset: 0 auto 0 0; background: var(--kn-gold); } .kn .lg-meter u { position: absolute; top: 0; bottom: 0; width: 2px; background: var(--kn-ink); }
.kn .lg-past { display: grid; gap: 6px; } .kn .lg-past li { display: grid; }
@media (max-width: 640px) { .kn .lg { grid-template-columns: minmax(0, 1fr); } }
`;
const STYLE_ID = 'kn-liege-styles';

export function open(desk: Desk<Game>): OpenScreen {
  ensureHouseStyles();
  if (!document.getElementById(STYLE_ID)) document.head.append(el('style', { text: LIEGE_CSS, attrs: { id: STYLE_ID } }));
  const node = el('div', { attrs: { style: 'display:contents' } });

  function say(answer: Answer): void {
    const old = desk.game(), said = answerLiege(old, answer);
    if (!said.ok) { desk.say(said.message); return; }
    desk.set(said.game);
    // Not saved, not said.
    if (!desk.saveNow()) { desk.set(old); return; }
    desk.say(answer === 'obey' ? 'You will obey. He is thrilled.' : 'You never heard a thing.');
  }

  function mood(game: Game): HTMLElement {
    const { favour } = game.liege, band = bandOf(favour), gift = FAVOUR.gift[band], name = BAND_NAMES[band];
    return el('div', { class: 'kn-card' }, el('h2', { text: name }),
      el('div', { class: 'lg-meter', attrs: { role: 'meter', 'aria-label': 'Favour', 'aria-valuemin': '0', 'aria-valuemax': String(FAVOUR.most), 'aria-valuenow': String(favour), 'aria-valuetext': `${favour}, ${name}` } },
        el('i', { attrs: { style: `width:${(100 * favour) / FAVOUR.most}%` } }), ...Object.values(FAVOUR.bands).filter((n) => n > 0).map((n) => el('u', { attrs: { style: `left:${n}%` } }))),
      el('small', { text: `Favour ${favour} of ${FAVOUR.most}. ${gift ? `Worth ${gift} crowns when the season ends.` : `From ${FAVOUR.bands.liked}, he sends a purse each season.`}` }));
  }

  function draw(): void {
    const game = desk.game(), decree = decreeNow(game), back = { name: 'Back to the post', go: () => desk.go('letters') }, status = [crowns(game.house.crowns)];
    if (!decree) {
      node.replaceChildren(screen({ title: 'Your liege', back, status, body: [el('p', { text: 'You have a liege. He has not said anything yet. Enjoy it.' })] }));
      return;
    }
    const { title, law, why } = DECREES[decree.id], { once } = rulesFor(decree.id), { answer, visited } = decree;
    const obey = button('Obey', () => say('obey'), { kind: 'main' }), ignore = button('Ignore it', () => say('ignore'));
    if (once > game.house.crowns) obey.block(`Costs ${once - game.house.crowns} more crowns`);
    const stance = answer === 'obey' ? 'You are obeying this one.' : 'You are ignoring this one.';
    const notice = el('article', { class: 'kn-card kn-paper lg-notice' }, el('small', { text: 'By order of your liege' }), el('h2', { text: title }), el('p', { class: 'lg-law', text: `“${law}”` }), el('p', { class: 'kn-soft', text: why }),
      el('ul', { class: 'lg-rules' }, el('li', {}, el('small', { text: answer === 'ignore' ? 'What it would have done, had you heard about it' : answer ? 'Until the season ends' : 'If you obey, until the season ends' })), ...ruleLines(decree.id).map(({ text, good }) => el('li', {}, toned(good ? 'good' : 'bad', text)))));
    const terms = el('div', { class: 'kn-card' }, ...(answer
      ? [el('h2', { text: stance }), el('small', { text: visited ? `He came to look in week ${visited}.` : 'He has not been to look yet.' })]
      : [el('p', { text: `${Math.round(decree.visitChance * 100)}% chance he visits this season.` }), el('small', { text: `Obey to the end: +${FAVOUR.kept} favour. Caught ignoring it: −${Math.abs(FAVOUR.caught)}. No answer by the end of the week counts as ignoring it.` })]));
    const past = [...game.liege.past].reverse().slice(0, 4).map((d) => el('li', {}, el('b', { text: DECREES[d.id].title }), el('small', { text: d.answer === 'obey' ? 'Obeyed' : d.visited ? 'Ignored, and caught' : 'Ignored, and got away with it' })));
    node.replaceChildren(screen({
      title: 'Your liege', back, status,
      body: [el('div', { class: 'lg' }, notice, el('div', { class: 'lg-side' }, terms, mood(game), ...(past.length ? [el('div', { class: 'kn-card' }, el('h2', { text: 'Before this' }), el('ul', { class: 'lg-past' }, ...past))] : [])))],
      ...(answer ? {} : { right: [ignore.node, obey.node] }),
    }));
  }
  draw();
  return { node, changed: draw };
}
