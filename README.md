# Echo Run

A side-scrolling endless runner about a mint blob who can step between two worlds that occupy the same ground. Day and night are drawn on top of each other. Only the world you are in is solid.

It grew out of Dariusz Parys’s old Microsoft Virtual Academy endless runner (the Phaser 2 demo still sitting in `MVAEndlessRunner/`). The bombs, the coins, and the “how far did you get?” score are still the heart of it. Everything else is new.

## Play

You run on your own. Jump the mines, slide the saws, and phase when a gate or a floor belongs to the other world.

**Phase** swaps day and night. The world you leave behind turns ghostly: its floors, mines, and coins stop being real. For a brief moment after the swap you can slip through a hazard in the world you just entered and shatter it. The ghost you leave behind keeps running in the old world, grabbing that world’s coins and breaking its hazards, then fades.

The course is a chain of chunks. The first few teach jump, slide, and phase. After that the chunks are picked from a pool that gets meaner as the meters climb: gaps, staircases, gates that alternate worlds, bombs that drop, and a violet storm. Four biomes scroll by. Mint Hills, Honey Orchard, Tideglass, Violet Storm.

Score is `meters × 10`, plus coins and shattered hazards multiplied by a combo that climbs when you keep collecting and cools off when you don’t. Your best run and a local top 8 are stored in this browser under `echo-run-save-v1`.

## Controls

| Action | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Jump | Space, W, Up, Z | A, d-pad up | JUMP, or tap the screen on desktop |
| Slide | Down, S, Ctrl | B, d-pad down, stick down | SLIDE |
| Phase | Shift, K, J, F, X | X, Y, or LB | PHASE |
| Pause | Esc, P | Start | — |
| Mute | M | — | — |

On the title screen, Enter, Space, or a click starts the run. On the game over screen, Space retries and Esc returns to the title. Jumping is a little forgiving: you can still jump a moment after leaving a ledge, a press just before you land is remembered, and letting go early hops shorter.

Touch buttons appear on coarse pointers and after the first touch.

## Run it

```bash
npm install
npm run dev
```

The dev server listens on port 5173. Production build:

```bash
npm run build
npm run preview
```

`npm run build` typechecks, then writes a static site to `dist/`. The Vite `base` is relative, so that folder can be hosted from any path, including GitHub Pages.

## Credits

- Original game and the idea of a mint runner dodging bombs for meters and coins: Dariusz Parys, for the Microsoft Virtual Academy HTML5 course. The legacy Phaser 2 project remains in `MVAEndlessRunner/` and is not what `npm run dev` serves.
- Echo Run’s art is drawn in code at startup. No external sprites.
- Music and sound effects are synthesized in the browser with the Web Audio API. No audio files.
- [Fredoka](https://fonts.google.com/specimen/Fredoka) by the Fredoka Project Authors, used for the UI under the SIL Open Font License 1.1. See `public/licenses/Fredoka-OFL.txt`.
- [Phaser](https://phaser.io/) 4, MIT license.
