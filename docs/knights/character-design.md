# Character design bible

**Knights of Brackenford · 26 December 2026**

[Printable field guide](character-design.pdf) · [Named knights](#named-knights) · [Recruits](#recruits) · [Movement](#movement) · [Making a new knight](#making-a-new-knight)

**Cover the name and compare the portrait with the rider. Can you still tell who it is?** Leon approved the [revised faces](https://github.com/ch-leon/knights-of-brackenford/pull/248) after the first miniature heads lost the likeness of the portraits. Use the portrait itself on the moving figure. The original [order sheet](chibi-order-sheet.jpg) remains a reference for bodies, armour and heraldry.

## Named knights

Every strip reads **Ready · Victory · Defeat · On foot · Mounted**. The two figures show the ready face. Tap a strip to inspect the pixels. The notes describe the current art and signature gestures.

### Pip · Squire · Compact

![Pip ready, victorious, defeated, on foot and mounted](characters/pip.png)

Blue cap, cream feather, wide grin and tufts of brown hair. Keep the eyes large and the jaw short. Pip adjusts the brim, jumps with a laugh or wipes away a tear.

### Cael · Archer · Nimble

![Cael ready, victorious, defeated, on foot and mounted](characters/cael.png)

The feather points back over a green hood. A sharp jaw, lowered brows and one raised corner of the mouth give Cael that sideways look. Cael reaches for a feather, winks over an imaginary shot or grits his teeth.

### Osric · Cleric · Balanced

![Osric ready, victorious, defeated, on foot and mounted](characters/osric.png)

Grey side tufts, one curl, heavy lids and a long nose. Leave room between the nose and the chin for the frown. Osric folds his sleeves, smiles through a blessing or rolls his eyes skyward.

### Bram · Berserker · Heavy

![Bram ready, victorious, defeated, on foot and mounted](characters/bram.png)

Curved horns, a dark nose guard and a red-brown beard give Bram a broad outline. Leave a gap in the beard for the mouth. Bram rolls his shoulders, roars with both fists up or throws his arms wide.

### Torra · Crusader · Heavy

![Torra ready, victorious, defeated, on foot and mounted](characters/torra.png)

A teal plume curls over a rounded steel helm. Keep the gold brow bar and projecting visor clear of the raised lance. Torra taps the hinge, punches the air or drops her chin towards the guard.

### Iri · Paladin · Nimble

![Iri ready, victorious, defeated, on foot and mounted](characters/iri.png)

Two silver wings frame a dark opening. Keep the cyan eyes bright against it and the gold ridge between them. Iri fastens the cape, spreads both arms like wings or lets the eyes droop.

### Hesper · Templar · Balanced

![Hesper ready, victorious, defeated, on foot and mounted](characters/hesper.png)

A flat top, straight sides, a broad gold cross and a cream collar distinguish this helm from Torra’s curved visor. Hesper puts a glove to her chest, bows in victory or folds inward in defeat.

### Aldous · Commander · Balanced

![Aldous ready, victorious, defeated, on foot and mounted](characters/aldous.png)

A gold crown sits over a mail coif. The white brows, swept moustache and pointed beard frame a very small mouth. Aldous settles his belt, salutes with a wink or lets his brows sag.

## Recruits

The following are **repeatable examples** from `makeRecruit(seed)`. They demonstrate the five expressions and all four jaw shapes. The seeds reproduce the examples in this edition of the game. New hires still come from the generator.

### Gunnild · Bright · Round jaw · Seed 181

![Gunnild ready, victorious, defeated, on foot and mounted](characters/seed-181.png)

Freckles and a feathered cap. A wide laugh gives way to tears.

### Nicola · Stern · Angular jaw · Seed 179

![Nicola ready, victorious, defeated, on foot and mounted](characters/seed-179.png)

The chin stays pointed through a toothy grin or a glum frown.

### Anselmo · Fierce · Square jaw · Seed 174

![Anselmo ready, victorious, defeated, on foot and mounted](characters/seed-174.png)

Green paint frames the eyes. The jaw opens for a roar or sets in a snarl.

### Zeb · Sleepy · Square jaw · Seed 183

![Zeb ready, victorious, defeated, on foot and mounted](characters/seed-183.png)

Keep the patch in place. The visible eye closes in contentment or looks up in dismay.

### Isolda · Wry · Long jaw · Seed 188

![Isolda ready, victorious, defeated, on foot and mounted](characters/seed-188.png)

The scar stays put under the hood. Look for a wink or a tight grimace.

- **Identity.** Hairstyle and iris colour determine the jaw and nose. Preserve the saved skin, hair, beard, marks and equipment across a hire, reload or change of house. Grey hair leaves the jaw alone.
- **Personality.** The usual expression drives the result. A rivalry can make a knight bruised, smug, nervous or furious while waiting. Keep visible bruises and decorations through the result. Closed visors show emotion through the slit.
- **Equipment.** Attach up to two visible trait items to the body or the edge of the portrait. A trophy hat carries its donor’s colours and metal. A named knight in borrowed headgear uses the generated face defined in [under.ts](../../src/art/knights/people/under.ts). Compare that version with the matching portrait.
- **Direction.** Recruits look more directly towards the viewer than the painted cast. Let the eyes glance towards the opponent. Back views rely on hair, headgear and silhouette. A helmet knocked loose travels on its own.

## Movement

![Pip’s eight victory poses, from standing through the jump and back to the ground](characters/pip-victory.png)

Pip dips, springs off both feet, opens his arms and lands. The eight frames start at **0, 110, 210, 310, 430, 720, 840 and 970 ms**. The longest hold gives the face time to register. Reduced motion holds the fifth pose, at 430 ms.

Keep the ready expression until the result appears. Replay or seek backwards to check that the rider and scoreboard reset together. A blink or shout must leave the held result readable. When two knights overlap, check the first clear frame on either side of contact.

## Making a new knight

1. **Start with a silhouette.** Choose compact like Pip, nimble like Cael, balanced like Osric or heavy like Bram. Pick two features that survive village scale, such as a crest and a broad collar. Use five tones from shadow to glint for the kit. Change the cloth and trim for the house. Protect skin, metal and the colours of the named head.
2. **Paint three expressions together.** Use the same three-quarter angle, face proportions and upper-left light. Show the result in the brows, lids, mouth and head tilt. A closed helm can speak through its visor and posture. Keep the navy background clear around feathers and horns.
3. **Fit the portrait to the body.** Named portraits are 72 × 72 px palette PNGs. The packer removes the navy background. Register each pose at the neck, especially when a feather or horn shifts the centre. Current named scales range from 0.59 to 0.64. Generated heads use the portrait painter without the bust, background or props, anchored at (36, 32) at scale 0.65.
4. **Check it in play at 844 × 390.** Compare ready, victory and defeat on foot and mounted. Look for a floating chin, cropped crest, background fringe or an eye hidden by a glove, bow or lance. Try a dark complexion, an eye patch, a long beard and a closed helm. Change colours, save, reload and replay. Check reduced motion too.

## Working files

| Task | Reference |
| --- | --- |
| Character, order and build | [Roster](../../src/art/knights/roster.ts) · [Body proportions](../../src/art/knights/body.ts) · [House colours](../../src/art/knights/palette.ts) |
| Paint and attach a named head | [24 portraits](../../src/art/knights/assets/expressions/) · [Neck positions](../../src/art/knights/portraitHead.ts) · [Packing tool](../../src/art/knights/tools/fieldHeads.mjs) |
| Generate a recruit | [Recruit guide](recruits.md) · [Face shapes](../../src/art/knights/people/faceShape.ts) · [Shared head](../../src/art/knights/people/portrait.ts) · [Expressions](../../src/art/knights/people/portraitExpressions.ts) |
| Check poses and timing | [Gestures](../../src/art/knights/gesture.ts) · [Result timing](joust-screen.md) · [Reference strip exporter](characters/render.mjs) |

Run `npm run dev` and open [the victory lineup](http://localhost:5173/#knightslab?view=roster&sheet=victory), [the hiring lab](http://localhost:5173/#recruitlab) or [Pip against Cael](http://localhost:5173/#joustlab?left=pip&right=cael&seed=2&view=iso).

After changing a named portrait, run `node src/art/knights/tools/fieldHeads.mjs` to rebuild the pixel data. Run `npx vite-node docs/knights/characters/render.mjs` to refresh the strips from the renderer. Both tools use `sharp`. Review the strips and refresh the dated PDF when the design changes. Run `npx vitest run tests/knights/fieldLikeness.test.ts tests/knights/recruitHeads.test.ts tests/knights/gesture.test.ts` to check the fit.

[Game bible and decisions](bible.md#4-platform-and-presentation) · [Play Knights of Brackenford](https://ch-leon.github.io/knights-of-brackenford/)
