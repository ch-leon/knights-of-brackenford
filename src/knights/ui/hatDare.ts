// src/knights/ui/hatDare.ts — the page before a joust when there is a hat riding on it, and what is said after.
import { el } from '../../ui/dom';
import { hatTalk, nextJoust, riderIn, takeDare, talkBefore, type Desk, type Game, type Rider } from '../game';
import { HAT_NAMES } from '../rivals';
import { face } from './faces';
import { button, screen, toned } from './parts';

/** The page to show before riding, or null when there is nothing to ask or tell. Either answer calls `ride`. */
export function hatPage(desk: Desk<Game>, ride: () => void): HTMLElement | null {
  const game = desk.game(), c = game.competitions.running, talk = c && !c.calls.length ? hatTalk(game) : null;
  // A dare already accepted was asked and answered, even if the game has been closed since.
  if (!c || !talk || (talk.kind === 'dare' && talk.accepted)) return null;
  const next = nextJoust(c)!, me = riderIn(game, c, next.left), them = riderIn(game, c, next.right), dare = talk.kind === 'dare', theirs = HAT_NAMES[talk.win.headgear];
  const accept = (): void => {
    const before = desk.game();
    desk.set(takeDare(before));
    // Not saved, not dared: closing the game must not be a way out of it.
    if (desk.saveNow()) ride(); else desk.set(before);
  };
  const who = (r: Rider): HTMLElement => el('div', { class: 'kh-who' }, face(r, r.house, 72), el('b', { text: r.name }));
  const win = { dare: `Win and ${me.name} wears the ${theirs}`, theirs: `Win and ${me.name} keeps the ${theirs}`, yours: `Win and the ${theirs} comes home` }[talk.kind];
  const lose = !talk.lose ? null : dare ? `Lose and ${them.name} wears ${me.name}’s ${HAT_NAMES[talk.lose.headgear]}` : `Lose and the ${theirs} goes back`;
  return screen({
    title: dare ? 'A dare' : 'There’s a hat on this one', back: { name: 'Back to the village', go: () => desk.home() },
    body: [el('section', { class: 'kn-card kn-paper kh-dare' },
      el('div', { class: 'kh-row' }, who(me), el('span', { text: 'against' }), who(them)),
      el('h2', { text: talk.line }), el('p', { class: 'kn-soft', text: talkBefore(game)?.record ?? '' }),
      el('div', { class: 'kh-row' }, toned('good', win), ...(lose ? [toned('bad', lose)] : [])))],
    left: dare ? [button('No, just ride', ride).node] : [],
    right: [button(dare ? 'Ride for the hats' : 'Ride', dare ? accept : ride, { kind: 'main', note: `against ${them.name}` }).node],
  });
}

/** What has just happened to anybody's hat between these two moments, in the diary's words. */
export function hatStory(before: Game, after: Game): string[] {
  if (before.hats.taken === after.hats.taken) return [];
  return after.house.diary.lines.slice(before.house.diary.lines.length).filter((l) => l.what === 'news').map((l) => l.text);
}
