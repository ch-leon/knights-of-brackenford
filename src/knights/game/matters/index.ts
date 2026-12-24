// src/knights/game/matters/index.ts — everything anybody can come to the morning court about. One line each.
import { backPay, enough, lastSeason, leftAtHome, plaque, quarrel, thanks, tiredLegs } from './knights';
import { follow } from './captain';
import type { Matter } from './matter';
import { bellRope, gooseBed, portrait, snoring, turnip, wedding } from './village';

export const MATTERS: readonly Matter[] = [
  lastSeason, follow, enough, leftAtHome, backPay, quarrel, tiredLegs, plaque, thanks,
  turnip, snoring, bellRope, portrait, wedding, gooseBed,
];
export type { Answer, Caller, Mark, Matter, Scene, Upshot } from './matter';
