# Lanes — prototype

A landscape browser client for the engine-free CivWar rules core. Train one of three units, evolve when you have enough XP and gold, or build and upgrade the first turret. Blue starts on the left. Destroy the orange base to win. Pause freezes the match, and Play again restarts with the same seed.

## Build and play locally

From the repository root, use Node 22+, CMake 3.20+ and a C++20 compiler. To reuse an activated emsdk 7.0.1 installation, set `EMSDK_DIR` before running both shell scripts. Otherwise setup installs the pin under `mobile/.emsdk/`.

```sh
bash mobile/scripts/setup-emsdk.sh
bash mobile/scripts/build-wasm.sh
npm --prefix mobile ci
npm --prefix mobile run build
npm --prefix mobile run preview
```

Open the loopback preview at `http://127.0.0.1:4173/`. All runtime assets live in `mobile/dist/`. The Canvas draws the full lane and both teams. The DOM controls use the C++ command validator and costs. The player's doctrine offer stays pending.

## Reproduce a match

| Query | Effect |
|---|---|
| `seed=42` | Fix the unsigned 32-bit match seed. |
| `difficulty=0..2` | Easy, Normal (default), Hard. |
| `autostart=1` | Begin immediately. |
| `demo=1` | Let the seeded AI control both teams. |
| `debug=1` | Expose `window.__cw` and show FPS during real-time play. |
| `manual=1` | Enable debug hooks and advance only on explicit ticks. |

At `/?seed=42&autostart=1&manual=1`, tap a train card and call `window.__cw.advance(60)` to simulate three seconds. Use `state()` for the v1 snapshot, `lastResult()` for the last player command's result and `grant(gold, xp)` to exercise purchase requirements. Debug grants are part of the M1 test interface.

## Rules bridge and checks

The native and WASM CMake targets compile the same five simulation sources and harness JSON loader. Emscripten embeds the upstream data at `/data`. In the static catalog, `ages[].trainSlots` indexes `units` in the core's command order. The list also contains champion definitions for rendering. Runtime turret slots expose the core's current `upgradeCost` (-1 at maximum level).

The C ABI is in `sim/cw_api.h` and the typed client boundary is in `src/sim/SimPort.ts`. Each match advances in 50 ms ticks with the AI acting before the simulation step. The parity test compares completed Normal vs Normal matches for seeds 1–20 by winner, full end time and a bit-level FNV-1a digest.

See [AGENTS.md](../AGENTS.md) for native, WASM, browser and screenshot commands. Playwright serves the production build locally. The screenshot command checks PNG dimensions, runs the fixed match script and verifies live unit counts before saving into `docs/screenshots/`.
