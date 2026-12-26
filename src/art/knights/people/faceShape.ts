// Reuse two choices made at birth, so a new hat, grey hair or a bad day never changes a jaw.
// Shared by the portrait and field painters. No extra dice or save fields.
import { IRISES, type Face, type HairStyle } from './face';

const SHAPES = ['long', 'round', 'angular', 'square'] as const;
export type FaceShape = (typeof SHAPES)[number];

const START: Record<HairStyle, FaceShape> = {
  bald: 'square', tonsure: 'long', crop: 'round', shaggy: 'square', bob: 'round',
  long: 'angular', braids: 'angular', bun: 'round', curls: 'long', topknot: 'square',
};

export function faceShape(face: Face): FaceShape {
  return SHAPES[(SHAPES.indexOf(START[face.hair]) + IRISES.indexOf(face.iris)) % SHAPES.length]!;
}
