// The contest film owns the clock. These poses only read the turn being shown.
import { FILM } from './film';
import type { Pose } from './stage';

const { lands } = FILM;
const part = (n: number, from: number, to: number): number => Math.min(1, Math.max(0, (n - from) / (to - from)));
const arc = (n: number, from: number, to: number): number => Math.sin(part(n, from, to) * Math.PI);

export type Bite = 'wait' | 'pinch' | 'slice' | 'whole' | 'gulp' | 'full' | 'wince' | 'dab' | 'fork' | 'peer' | 'cheer';
export interface Meal { bite: Bite; lift: number; eaten: number; drop: number; crumbs: number }

export function meal({ act, out, scored, strain, won, cue }: Pose, still: boolean): Meal {
  if (!act) return { bite: won ? 'cheer' : 'wait', lift: 0, eaten: out ? 2 : scored ? 4 : 0, drop: out ? 1 : 0, crumbs: 0 };
  const { move, at, mishap } = act;
  if (at < lands) {
    // Hold a tiny pinch aloft. Two quick scoops for steady munch. Both hands under the whole pie.
    const t = still ? 0.9 : at / lands;
    if (move === 'safe') return { bite: 'pinch', lift: part(t, 0.12, 0.45) * 0.7 + part(t, 0.8, 1) * 0.3, eaten: t > 0.2 ? 1 : 0, drop: 0, crumbs: 0 };
    if (move === 'solid') return {
      bite: 'slice', lift: part(t, 0, 0.28) - part(t, 0.34, 0.56) + part(t, 0.6, 0.9),
      eaten: t < 0.1 ? 0 : t < 0.62 ? 2 : 3, drop: 0, crumbs: still ? 0 : part(t, 0.3, 0.62),
    };
    return { bite: 'whole', lift: part(t, 0.22, 0.74), eaten: 0, drop: 0, crumbs: 0 };
  }
  const t = still ? 0.52 : part(at, lands, 1);
  const crumbs = still ? 0 : part(t, 0, 0.48);
  if (mishap) return { bite: 'wince', lift: 0, eaten: move === 'safe' ? 1 : move === 'solid' ? 3 : 2, drop: still ? 0.28 : part(t, 0.25, 0.84) ** 2, crumbs };
  const bite = t < 0.23 ? 'gulp' : strain >= 50 && t < 0.82 ? 'full'
    : cue === 'dab' || cue === 'fork' || cue === 'peer' ? cue : 'cheer';
  return { bite, lift: 0, eaten: 4, drop: 0, crumbs };
}

export type Ride = 'sit' | 'offer' | 'scratch' | 'grip' | 'spur' | 'race' | 'brake' | 'slump' | 'cheer';
export type Snack = 'sausage' | 'carrot' | 'bag';
export interface Flight {
  ride: Ride; wing: 0 | 1 | 2; cross: boolean; turned: boolean; snack: Snack | null;
  reach: number; grounded: boolean; napping: boolean; kick: boolean; dx: number; up: number;
}

export function flight({ act, fell, lead, strain, won, cue }: Pose, now: number, still: boolean): Flight {
  const ready = !!act && act.at < lands, failed = act ? !ready && act.mishap : fell;
  const t = !act || ready ? 0 : still ? 0.6 : part(act.at, lands, 1);
  const down = failed && cue !== 'cloud' ? !act || still ? 1 : part(t, 0, 0.42) ** 2 : 0;
  const grounded = down === 1, napping = grounded && cue === 'nap';
  const wing = grounded ? 2 : still ? 1 : ([0, 1, 2, 1] as const)[Math.floor(now / (act ? 95 : 155)) % 4]!;
  const move = act?.move, turned = move === 'safe' && (ready || (!failed && t < 0.58));
  const ride: Ride = failed ? grounded ? 'slump' : 'brake' : !move ? won ? 'cheer' : 'sit'
    : move === 'solid' ? 'grip' : move === 'bold' ? ready ? 'spur' : 'race'
    : turned ? cue === 'scratch' ? 'scratch' : 'offer' : 'sit';
  const reach = ready && !still ? Math.round(part(act.at, 0.04, lands * 0.78) * 4) : 4;
  const snack = ready && move === 'safe' && (cue === 'carrot' || cue === 'bag' || cue === 'sausage') ? cue : null;
  const dx = !act || still ? 0 : failed ? -7 * arc(t, 0, 0.5) : ride === 'race' ? 10 * arc(t, 0, 0.84) : 0;
  return {
    ride, wing, turned, snack, grounded, napping, dx, reach: turned || ride === 'spur' ? reach : 0, kick: ride === 'scratch' && !ready && wing === 0,
    cross: !grounded && (move === 'bold' || strain >= 50 || failed),
    up: (14 + lead * 10 + (still ? 0 : Math.sin(now / 420) * 2)) * (1 - down),
  };
}

/** Nobody in the audience knows whether it worked until the score lands. */
export function reading({ act, cue }: Pose, still: boolean) {
  const landed = act && act.at >= lands;
  const beat = !act ? 0 : still ? 2 : Math.min(3, Math.floor(4 * act.at / lands));
  const response = landed ? cue : null;
  return { beat, response, flub: !!landed && act.mishap };
}

/** Target positions in the archer's lane. Hat count follows the line, not the score multiplier. */
export function shot({ act, cue, scored, last, fell }: Pose, still: boolean) {
  const move = act?.move ?? last, back = move === 'bold', far = move === 'solid';
  const x = back ? 22 : far ? 25 : 21, y = back ? -46 : far ? -53 : -41;
  const landed = act ? act.at >= lands : !!last;
  const hit = act ? landed && !act.mishap : scored;
  const t = act?.at ?? 0;
  return {
    x, y, back, far, hit, count: back ? 3 : cue === 'pair' ? 2 : 1,
    draw: !act || landed ? 0 : still ? 3 : Math.round(3 * part(t, 0, 0.2)),
    flight: !act ? 0 : still ? Number(landed) : Math.floor(5 * part(t, 0.27, lands)) / 5,
    fly: !hit || !act ? 0 : still ? 0.55 : part(t, lands, 0.94),
    // Misses pass clear, except the saved turnip and fence strikes.
    aimY: (act?.mishap ?? fell) ? cue === 'root' ? y + 6 : cue === 'fence' ? -20 : -70 : y - 2,
    response: landed ? cue : null,
  };
}
