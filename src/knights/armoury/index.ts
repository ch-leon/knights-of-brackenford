// src/knights/armoury — everything the house owns and lends its knights: horses, gear, and what becomes of them. No drawing, no DOM.
export { add, dressFor, EMPTY, kitOf, kitWords, lentCoat, moveIn, nameOf, OLD_SET, OLD_WEAPON, onlyFor, pieceName, priceOf, ready, spareOf, takeOut, thingIn, upgradeOf, whyNotUse, type NewThing, type Owner } from './armoury';
export { bestAgainst, edgeOf, type Choices } from './answers';
export { CART_KINDS, FOOT_KINDS, KIND_TEXT, MATTERED, PART_KINDS, STEP_NAMES, type CartKind, type FootKind, type KindText, type PartKind } from './content';
export { checkArmoury } from './check';
export { dressed, type Dress } from './dress';
export { ageOf, habitOf, horseLegs, horseNotes, horsesAfter, horsesWeek, horseWords, inLastSeason, isHorse, knowsRider, longTogether, onlyKnow, rollHorse, seasonsOf, type HorseNews, type HorseNote, type HorseThing } from './horses';
export { DEATH, HABITS, horseText, WHY, type HabitId } from './horseWords';
export { plainKit, TASTES, usualKit } from './tastes';
export { dealerAt, dealerBack, horsesOn, lookedAt } from './dealer';
export { buy, FOR_SALE, improve, mend, mendQueue, roomFor, sell, takes, worth, workDone, type Deal, type Yard } from './shop';
export { ARMOURY_TUNING, COAT_KIND, HORSE_TUNING } from './tuning';
export type { Armoury, Bill, Cost, Damage, FieldHorse, ForSale, HorseSelf, Kinds, Outing, Packed, Seen, Step, Thing, ThingSlot, Wearing } from './types';
export { afterEvent, billTotal, costText, dueNow } from './wear';
