// src/knights/armoury — everything the house owns and lends its knights: horses, gear, and what becomes of them. No drawing, no DOM.
export { add, dressFor, EMPTY, kitOf, kitWords, lentCoat, moveIn, nameOf, OLD_SET, OLD_WEAPON, onlyFor, pieceName, priceOf, ready, spareOf, takeOut, thingIn, upgradeOf, whyNotUse, type NewThing, type Owner } from './armoury';
export { CART_KINDS, FOOT_KINDS, KIND_TEXT, MATTERED, PART_KINDS, STEP_NAMES, type CartKind, type FootKind, type KindText, type PartKind } from './content';
export { checkArmoury } from './check';
export { dressed, type Dress } from './dress';
export { ageOf, habitOf, horseLegs, horseNotes, horsesAfter, horsesWeek, horseWords, inLastSeason, isHorse, knowsRider, onlyKnow, rollHorse, seasonsOf, type HorseNews, type HorseNote, type HorseThing } from './horses';
export { DEATH, HABITS, horseText, WHY, type HabitId } from './horseWords';
export { plainKit, TASTES, usualKit } from './tastes';
export { ARMOURY_TUNING, COAT_KIND, HORSE_TUNING } from './tuning';
export type { Armoury, Bill, Cost, Damage, FieldHorse, HorseSelf, Kinds, Outing, Packed, Seen, Step, Thing, ThingSlot, Wearing } from './types';
export { afterEvent, billTotal, costText, dueNow } from './wear';
