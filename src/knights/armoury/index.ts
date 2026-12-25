// src/knights/armoury — everything the house owns and lends its knights: horses, gear, and what becomes of them. No drawing, no DOM.
export { add, dressFor, EMPTY, kitOf, lentCoat, moveIn, nameOf, OLD_SET, OLD_WEAPON, onlyFor, priceOf, ready, takeOut, thingIn, upgradeOf, whyNotUse, type NewThing, type Owner } from './armoury';
export { CART_KINDS, FOOT_KINDS, KIND_TEXT, MATTERED, PART_KINDS, STEP_NAMES, type CartKind, type FootKind, type KindText, type PartKind } from './content';
export { checkArmoury } from './check';
export { dressed, type Dress } from './dress';
export { plainKit } from './tastes';
export { dealerAt, dealerBack, horsesOn, lookedAt, rollHorse } from './dealer';
export { buy, FOR_SALE, improve, mend, mendQueue, roomFor, sell, takes, worth, workDone, type Deal, type Yard } from './shop';
export { ARMOURY_TUNING, COAT_KIND } from './tuning';
export type { Armoury, Bill, Cost, Damage, ForSale, HorseSelf, Kinds, Outing, Step, Thing, ThingSlot, Wearing } from './types';
export { afterEvent, billTotal, costText, dueNow } from './wear';
