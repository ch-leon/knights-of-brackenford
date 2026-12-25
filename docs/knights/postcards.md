# Postcards to send

A **Postcard** button makes a picture of a moment worth bragging about, shows it, then shares or saves it. Leon has not
reviewed the look or the choice of moments yet.

| Where the button is | What is on the card |
|---|---|
| A competition's prize-giving | The Crier's headline over the moment itself: the cup, or whoever left their horse |
| A quest, the week they come home | The quest's own painted scene, won or lost |
| The Brackenford Crier | The front page |

A competition gets one for a win, a fall, an unhorsing, second place in a final, or two of your own meeting. Anything duller
has no button: `competitionMoment()` in `src/knights/postcard/moments.ts` decides.

- **The words are the Crier's.** It is asked what it would print if nothing else had happened that week, with the same dice as
  the real paper, so a card sent on Tuesday matches the front page when the week ends.
- **Your arms are on the stamp:** the badge and pattern of the house's banner, in its colours. A house from before banners
  shows the badge of the knight the card is about.
- **The Masked Stranger keeps the mask on,** even upside down.
- **Nothing about the player is on it or in the file.** House and knight names, the season and the week, and that is all.

The [three moving quest pictures](quests.md#postcards) always share their original still, even if you tap Postcard halfway through an action.

## How it leaves the game

`src/knights/postcard/send.ts`. Nothing is uploaded, and there is no new service.

| Where | Share | Save |
|---|---|---|
| Browser that can share a picture | Its own share sheet | A download |
| Any other browser | No button | A download |
| iPhone and Android apps | The phone's share sheet, through Capacitor (`native.ts`) | From that sheet: a web view can't download |

The Android app now links Capacitor's Filesystem and Share, which only the iPhone app did before. The iPhone app has a line in
`Info.plist` saying why it saves to Photos: iOS closes an app that saves there without one. **Neither app has been tried on a phone.**

## Adding one

- **A new moment:** a case in `competitionMoment()`, or a function beside `questMoment()`, and a button from `index.ts` on its
  screen. The page opens over the screen it came from, so nothing underneath is lost.
- **A new picture:** `src/art/knights/moments/`, on the same 256 by 160 board as the quests' scenes.
