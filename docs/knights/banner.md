# The house banner

A house has colours, a pattern, a badge and a motto. Leon has not reviewed the patterns, badges or mottoes yet.

- **Choosing it:** on the new house card, already filled in at random. Later, tap the keep, then **Banner**. It is free.
- **Colours can't change later.** The season's rivals are picked from the colours you left over (`rivalsOf()`).
- **Who wears it:** every knight of the house, on shield, surcoat and horse. They keep their own shield shape, hat
  and horse. Rival houses' riders still wear a badge each.
- **Where else it hangs:** quest postcards, the keep, the Banner building, the joust's scoreboard and flags,
  the head of the parade when a winner rides home, and the title page.
- **Houses saved before this** have no banner (`game.banner.raised` is `null`). They look as they did until one is raised.

## Using it in a screen

| You want | Call |
|---|---|
| Your own knight, as they look now | `asSeen(game, knight)`, which also gives them any hat they won. `riderIn()` already does it. With no game to hand, `wearing(knight, arms)` |
| The banner itself, with its motto | `bannerPicture(zoom, colours, game.banner.raised)` in `src/knights/ui/banner.ts` |
| Cloth or a shield in the house's pattern | `dressed(colours, look.pattern)` in place of `livery(colours)` |
| The village | `stage.setHouse(colours, game.banner.raised)` |

**Adding a pattern:** a name in `PATTERNS` and a line in `isTrimAt()`, both in `src/art/knights/arms.ts`.
**Adding a badge:** a name in `BADGES`, a big drawing beside it, and a small one in `gear.ts` for shields.

Small portraits don't show the banner: the eight named knights' are finished pictures. A buckler stays plain wood.
