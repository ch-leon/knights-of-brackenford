// src/knights/postcard/moments.ts — which moments are worth a postcard, and what goes on each. The words are the
// Crier's own: it is asked what it would print if nothing else had happened. Says what to paint; card.ts paints it.
import { withReaction } from '../../art/knights/reaction';
import { ON_PODIUM, type Landing, type Picture, type Player } from '../../art/knights/moments';
import { sceneFor, type Ending, type SceneId } from '../../art/knights/quests';
import { printCrier, type CrierWeek, type Story } from '../crier';
import { asSeen, riderIn, type Game, type Homecoming } from '../game';
import { knightIn, type HouseKnight } from '../house';
import { nameList, questDef } from '../quests';
import { textOf, isStranger, type Bout, type Competition, type CompetitionId } from '../tourney';
import { ALT } from './words';

/** Use the same result in the paper and on its shared copy. Ordinary news keeps the usual face. */
export function storyFigure(game: Game, story: Story): HouseKnight | undefined {
  const k = story.knightId ? knightIn(game.house, story.knightId) : undefined;
  if (!k) return undefined;
  const who = asSeen(game, k);
  switch (story.kind) {
    case 'win': case 'questWon': case 'unhorsing': case 'ownSide': return withReaction(who, 'victory');
    case 'loss': case 'questLost': case 'fall': case 'runnerUp': case 'held': return withReaction(who, 'defeat');
    default: return who;
  }
}

/** Both the quest board and the postcard show the people who are still here. */
export function questFigures(game: Game, party: readonly { id: string }[], ending: Ending): HouseKnight[] {
  const reaction = ending === 'won' ? 'victory' : ending === 'lost' ? 'defeat' : undefined;
  return party.flatMap(({ id }) => {
    const k = knightIn(game.house, id);
    return k ? [withReaction(asSeen(game, k), reaction)] : [];
  });
}

/** The painted part: a competition's moment, or a quest's scene. */
export type Art = { kind: 'moment'; picture: Picture } | { kind: 'quest'; scene: SceneId; ending: 'won' | 'lost'; who: readonly HouseKnight[] };

export interface Moment {
  headline: string;
  under: string;
  art: Art;
  /** The picture in words. */
  alt: string;
  /** What it was, for the bottom of the card: "The Pig Fair Tilt". */
  occasion: string;
  season: number;
  week: number;
  /** Whose badge goes on the stamp. */
  about: string | null;
}

/** What the Crier would lead with if this were all that happened. The same dice as the real paper, so if it does lead the paper it reads the same there. */
function writtenUp({ house, crier }: Game, week: number, season: number, news: Pick<CrierWeek, 'competitions' | 'quests'>): Story {
  const { crowns, renown } = house, quiet = { season, week, crowns: { from: crowns, to: crowns }, renown: { from: renown, to: renown }, lines: [] };
  // Only the papers from before it: a story isn't told differently because it has been told.
  const back = crier.back.filter((e) => e.season < season || (e.season === season && e.week < week));
  return printCrier({ house: { ...house, owed: 0, lastWeek: quiet }, back, ...news })!.lead;
}

const LANDS_IN: Partial<Readonly<Record<CompetitionId, Landing>>> = { pigfair: 'mud', garden: 'roses', bridge: 'river', ogre: 'river' };

/** Somebody worth looking at coming off a horse, or null. */
function falling(game: Game, c: Competition, b: Bout | undefined): { picture: Picture; alt: string } | null {
  if (!b?.fallen) return null;
  const rider = withReaction(riderIn(game, c, b.winner), 'victory');
  const faller = withReaction(riderIn(game, c, b.fallen), 'defeat');
  const masked = isStranger({ id: b.fallen }), into = LANDS_IN[c.offer.competition] ?? 'grass';
  return { picture: { what: 'fall', rider, faller: { ...faller, masked }, into }, alt: ALT.fall(rider.name, faller.name, into) };
}

function podium(on: Landing | undefined, winners: readonly (Player & { name: string })[], above?: Player & { name: string }): { picture: Picture; alt: string } {
  const names = nameList(winners.slice(0, ON_PODIUM).map((k) => k.name));
  const team = winners.map((k) => withReaction(k, above ? 'defeat' : 'victory'));
  const picture: Picture = { what: 'podium', winners: team, ...(on ? { on } : {}), ...(above ? { above: withReaction(above, 'victory') } : {}) };
  return { picture, alt: above ? ALT.second(names, above.name) : ALT.first(names) };
}

/** A finished competition as a postcard, or null if there is nothing in it to send anybody. */
export function competitionMoment(game: Game, c: Competition): Moment | null {
  const { season, week, competition } = c.offer, story = writtenUp(game, week, season, { competitions: [c] });
  const mine = (id: string): boolean => c.mine.includes(id), last = c.bouts[c.bouts.length - 1], on = LANDS_IN[competition];
  const player = (id: string): Player & { name: string } => riderIn(game, c, id);
  const seen = ((): { picture: Picture; alt: string } | null => {
    switch (story.kind) {
      // The joust that settled it, if somebody left a horse. Otherwise the cup.
      case 'win': return (last && last.winner === story.knightId && !mine(last.fallen ?? '') ? falling(game, c, last) : null) ?? podium(on, [player(story.knightId!)]);
      case 'houseWin': return podium(on, c.mine.map(player));
      case 'fall': return falling(game, c, c.bouts.find((b) => b.fallen === story.knightId));
      case 'unhorsing': return falling(game, c, c.bouts.find((b) => b.winner === story.knightId && b.fallen && !mine(b.fallen)));
      case 'ownSide': return falling(game, c, c.bouts.find((b) => mine(b.left) && mine(b.right) && b.winner === story.knightId));
      case 'held': return falling(game, c, c.bouts.find((b) => b.winner === story.knightId && b.fallen));
      // Only a knockout ends with the winner in the last joust.
      case 'runnerUp': return last?.label === 'Final' && !mine(last.winner) ? podium(on, [player(story.knightId!)], player(last.winner)) : null;
      default: return null;
    }
  })();
  if (!seen) return null;
  return { headline: story.headline, under: story.under, art: { kind: 'moment', picture: seen.picture }, alt: seen.alt, occasion: textOf(c.offer).title, season, week, about: story.knightId ?? c.mine[0] ?? null };
}

/** Somebody home from a quest, however it went. A disaster is the better card. */
export function questMoment(game: Game, news: Homecoming): Moment {
  const { questId, success, party } = news, { title, kind } = questDef(questId), ending = success ? 'won' : 'lost' as const, scene = sceneFor({ id: questId, kind });
  // They came home as last week ended, so that is the week it belongs to.
  const { season, week } = game.house.lastWeek ?? game.house;
  const story = writtenUp(game, week, season, { quests: [news] });
  const who = questFigures(game, party, ending);
  return { headline: story.headline, under: story.under, art: { kind: 'quest', scene, ending, who }, alt: ALT.quest(scene, ending, nameList(party.map((k) => k.name))), occasion: title, season, week, about: story.knightId };
}
