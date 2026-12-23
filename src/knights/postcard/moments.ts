// src/knights/postcard/moments.ts — which moments are worth a postcard, and what goes on each. The words are the
// Crier's own: it is asked what it would print if nothing else had happened. Says what to paint; card.ts paints it.
import { ON_PODIUM, type Landing, type Picture, type Player } from '../../art/knights/moments';
import { sceneFor, type SceneId } from '../../art/knights/quests';
import { printCrier, type CrierWeek, type Story } from '../crier';
import { asSeen, riderIn, type Game, type Homecoming } from '../game';
import { knightIn, type HouseKnight } from '../house';
import { nameList, questDef } from '../quests';
import { COMPETITIONS, isStranger, type Bout, type Competition, type CompetitionId } from '../tourney';
import { ALT } from './words';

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
  const rider = riderIn(game, c, b.winner), faller = riderIn(game, c, b.fallen), into = LANDS_IN[c.offer.competition] ?? 'grass';
  const masked = isStranger({ id: b.fallen });
  return { picture: { what: 'fall', rider, faller: { ...faller, masked }, into }, alt: ALT.fall(rider.name, faller.name, into) };
}

function podium(on: Landing | undefined, winners: readonly (Player & { name: string })[], above?: Player & { name: string }): { picture: Picture; alt: string } {
  const names = nameList(winners.slice(0, ON_PODIUM).map((k) => k.name));
  return { picture: { what: 'podium', winners, ...(on ? { on } : {}), ...(above ? { above } : {}) }, alt: above ? ALT.second(names, above.name) : ALT.first(names) };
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
  return { headline: story.headline, under: story.under, art: { kind: 'moment', picture: seen.picture }, alt: seen.alt, occasion: COMPETITIONS[competition].title, season, week, about: story.knightId ?? c.mine[0] ?? null };
}

/** Somebody home from a quest, however it went. A disaster is the better card. */
export function questMoment(game: Game, news: Homecoming): Moment {
  const { questId, success, party } = news, { title, kind } = questDef(questId), ending = success ? 'won' : 'lost' as const, scene = sceneFor({ id: questId, kind });
  // They came home as last week ended, so that is the week it belongs to.
  const { season, week } = game.house.lastWeek ?? game.house;
  const story = writtenUp(game, week, season, { quests: [news] });
  const who = party.map((k) => knightIn(game.house, k.id)).filter((k): k is HouseKnight => k !== undefined).map((k) => asSeen(game, k));
  return { headline: story.headline, under: story.under, art: { kind: 'quest', scene, ending, who }, alt: ALT.quest(scene, ending, nameList(party.map((k) => k.name))), occasion: title, season, week, about: story.knightId };
}
