# Echo Run

A side-scrolling endless runner about a mint blob who can step between two worlds that occupy the same ground. Day and night are drawn on top of each other. Only the world you are in is solid.

It grew out of Dariusz Parys’s old Microsoft Virtual Academy endless runner (the Phaser 2 demo still sitting in `MVAEndlessRunner/`). The bombs, the coins, and the “how far did you get?” score are still the heart of it. Everything else is new.

## Play

You run on your own. The opening is slow, so the first jumps and phases have time to land, and the pace climbs as the meters do. Jump the mines, slide the saws, and phase when a gate or a floor belongs to the other world.

The title screen offers a practice course before a scored run. Practice teaches jump, slide, phase, and the shell one step at a time, and it waits until you have done the action before it moves on. A mistake resets that step. There is no score and no game over, and practice does not change your best. You can leave it and replay it from the title whenever you want. The first time you open the game, with nothing saved yet, practice is the highlighted choice, and a run is still one move or one tap away.

Finishing practice is remembered in this browser, in the same `echo-run-save-v1` save as your best scores. A later run still starts at the slow opening pace. It skips the long lesson chunks, because you already practiced them, and begins on a quiet stretch of coins. If you skip practice, a real run still teaches those chunks while the pace is easy.

**Phase** swaps day and night. The world you leave behind turns ghostly: its floors, mines, and coins stop being real. For a brief moment after the swap you can slip through a hazard in the world you just entered and shatter it. The ghost you leave behind keeps running in the old world, grabbing that world’s coins and breaking its hazards, then fades.

The course is a chain of chunks. The first few teach jump, slide, phase, and the shell. After that the chunks are picked from a pool that gets meaner as the meters climb: gaps, staircases, gates that alternate worlds, bombs that drop, Rift Drones, launch pads with sky routes, and a violet storm. Four biomes scroll by. Mint Hills, Honey Orchard, Tideglass, Violet Storm.

A **Rift Drone** is a hovering sentry that belongs to one world, gold in the day and a sharp cyan wedge at night. It never appears in practice, and a scored run does not meet one before 220 m. It sweeps in from the right, tracks your lane, and locks on — a reticle, a lane line, and a short chirp — before it dashes. Jump a low dash or slide a high one. Phase while it is locked or already dashing and the echo you leave behind baits it: the drone shatters, a BAIT callout pops, and the break feeds your combo. An active shell smashes it the same way a shell smashes any other hazard.

A **Phase Launch Pad** sits on the floor or a sky shelf. Day pads are gold, night pads are cyan, and pads that belong to both worlds are silver. A pad is solid only in its own world: step on a solid pad and it vaults you onto the sky route; a ghostly pad lets you run straight through and keep the ground. The first sky lesson uses a gold day pad, so staying in day takes the launch and SHIFT to night keeps the ground. Phase just before a night pad to light it, take the launch, and pick up a `LAUNCH` bonus that feeds the combo. Sky bridges sit around lift 150–230, high enough that a normal jump cannot reach them, with room to spare under the top of the view.

An **Air Dive-Slam** is a fast-fall. In the air, from a jump or a sky arc, press Down or Slide and the runner streaks straight down. Landing on solid ground or a sky platform hits with a shockwave: the blob squashes, a ring bursts out, and a nearby hazard in the current world shatters for a `SLAM` bonus that feeds the combo. Dive-Slam onto a solid launch pad and the pad answers with a **Super Launch**. Keep holding Slide through the landing and the runner drops into a ground slide. A pit is still a pit: diving into a gap still falls.

A **shell** is a rare ring that exists in only one world, so you have to phase (and usually jump) to take it. It lasts a little over two seconds. While it is up, touching a hazard shatters that hazard and feeds your combo instead of ending the run. Pits still kill you, and the ring pops on its own. The last moment flickers and ticks. Grabbing another shell only refreshes the timer. Most of the course has no shell at all, so the difficulty still bites once it pops.

Score is `meters × 10`, plus coins and shattered hazards multiplied by a combo that climbs when you keep collecting and cools off when you don’t. Your best run and a local top 8 are stored in this browser under `echo-run-save-v1`.

## Controls

| Action | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Jump | Space, W, Up, Z | A, d-pad up | JUMP, or tap the screen on desktop |
| Slide | Down, S, Ctrl | B, d-pad down, stick down | SLIDE, or swipe down |
| Dive-Slam | Down or S in the air | B, d-pad down, or stick down in the air | SLIDE or swipe down in the air |
| Phase | Shift, K, J, F, X | X, Y, or LB | PHASE |
| Pause | Esc, P | Start | — |
| Mute | M | — | — |

On the title screen, Left, Right, Up, and Down choose Practice or Run, and Space, Enter, or Start confirms the highlighted choice. A click or a tap on either word starts that mode. The words follow the last device you used: keyboard, gamepad, or touch. Esc leaves practice without marking it finished. At the end of practice, Space starts a real run and Esc returns to the title. On the game over screen, Space retries and Esc returns to the title. Jumping is a little forgiving: you can still jump a moment after leaving a ledge, a press just before you land is remembered, and letting go early hops shorter.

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
- The shell is a reimagining of Dariusz’s 2025 shield collectible: a short pickup that lets you smash a hazard instead of dying to it. The ring, the one-world placement, and the shell sounds are new and generated in code. Nothing was taken from the old shield art.
- Echo Run’s art is drawn in code at startup. No external sprites.
- Music and sound effects are synthesized in the browser with the Web Audio API. No audio files. The soft tone when a practice step resets is synthesized the same way.
- [Fredoka](https://fonts.google.com/specimen/Fredoka) by the Fredoka Project Authors, used for the UI under the SIL Open Font License 1.1. See `public/licenses/Fredoka-OFL.txt`.
- [Phaser](https://phaser.io/) 4, MIT license.
