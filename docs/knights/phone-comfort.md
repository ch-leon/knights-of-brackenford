# Phone comfort rules

Every house screen should be readable on a bus and playable with two thumbs. The shared parts in
`src/knights/ui/` already follow these rules, so a screen built from them mostly gets them free.
The labs keep their own styles.

**Status:** built, and waiting for its first screen (step A6 of the [cut-over plan](cutover-plan.md)).

| Rule | How |
|---|---|
| **Text is 12px or more, and follows Text size** | Use the `--kn-text-…` steps, never a px size. The pixel face starts at 20px, because it draws small |
| **Every good or bad thing has a symbol** | `toned('bad', 'Heavy Sleeper')` or `change(-2, 'Speed')`. A tick is good, a warning triangle is bad, a two-way arrow is both |
| **Buttons are at least 48px each way,** and the main one 56px | `button` and `iconButton`, 8px or more apart |
| **Buttons sit in the bottom corners** | `screen({ left, right })`. The ways round go left; the main button goes last on the right. Over the village or a joust, use `thumbs(left, right, true)` |
| **A double tap is one tap** | `oneTapAtATime(root)` in `oneTap.ts`, already on for the title and the whole house. The second tap never presses a button the first one brought up |
| **One gold button a screen** | `kind: 'main'` |
| **A button you can't press says why** | `hire.block('Needs 40 more crowns')`. It gets a padlock and stays readable |
| **Every shake and flash has a calm version** | `shake` and `flash` for part of a page, `shakeAt` and `flashAt` for a canvas. Calm follows the phone's Reduce motion setting: a gold edge replaces a shake, a faint tint replaces a flash |
| **Never more than three flashes a second,** calm or not | `flash` sees to it. On a canvas, ask a `flashGate()` first |
| **Words read at 4.5:1 or better** | Use the `--kn-…` colours. Add `kn-paper` to a card for parchment, and the same names change to suit |

## Starting a screen

```ts
import { button, change, ensureHouseStyles, screen } from '../ui';

ensureHouseStyles();
const ride = button('Ride', enter, { kind: 'main', note: 'Costs 10 crowns' });
root.append(screen({ title: 'The Pig Fair Tilt', back: { name: 'Back to the village', go: back }, body: [change(3, 'Strength')], right: [ride.node] }));
```

- **Text size:** the setting itself is `src/ui/textSize.ts`. The house needs to save the choice and
  call `applyTextSize` when it loads.
- **Your own CSS:** test it with `expect(comfortProblems(MY_CSS)).toEqual([])` from
  `src/knights/ui/rules.ts`. It finds small text, fixed sizes, and animations with no calm version.
- **At Larger text,** let the body scroll. Don't shrink words to fit.

## Hiring a knight

The [practice green](recruits.md#at-the-practice-green) lives inside the selected
card. The list and card scroll separately. Choosing a recruit brings their portrait
back to the top and keeps the list in place. Scroll down the card to read terms,
promises and warnings. The signing buttons stay at the foot, separate from the preview.
If the usual fee is unaffordable, the reason stays on the button and the card shows
the current fee and wage.

`src/knights/ui/hiringPreview.ts` reuses one canvas. A new selection or switching
between mounted and foot cancels the last performance. Changing the term leaves the
picture alone. The last pose holds until another choice or replay. Closing the
screen cancels playback. Reduce Motion shows a labelled still in either view,
with no Replay button.
