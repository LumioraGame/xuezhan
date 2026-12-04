# AGENTS.md — xuezhan (Lumiora fork of hloolx/xuezhan, MIT)

## Project map

The UE 5.8 game shares its C++20 rules and AI in `Source/CivWar/Sim/` with the CMake harness in `Tests/SimHarness/`. Both load `Content/Data/*.json`. Game, Net, View and UI under `Source/CivWar/` contain the engine integration. The Lumiora C ABI, WebAssembly build, phone client and browser tests live in `mobile/`.

## Guarded areas

Change these only with explicit ticket scope: `Source/`, `Content/` (including data), `Config/`, `Tests/`, `Tools/`, `Docs/`, `.github/workflows/`, `CivWar.uproject`, `LICENSE`, `CREDITS.md` and `启动游戏.cmd`. Keep author-private art, derivatives of `Docs/images/*.png`, model files and credentials out of commits. The public audit rejects tracked root `build/` paths and does not scan TypeScript or ES modules.

## Check commands

Run from the repo root on Ubuntu 24.04 or macOS, with Python 3.8+, CMake 3.20+ and a C++20 compiler.

```bash
python3 -I Tools/check_data_schema.py
python3 -I Tools/check_public_release.py
cmake -S Tests/SimHarness -B Intermediate/SimHarness-linux -DCMAKE_BUILD_TYPE=Release
cmake --build Intermediate/SimHarness-linux -j
./Intermediate/SimHarness-linux/SimHarness Content/Data --matches 20
```

Expect `schema OK`, `0 issues` and `检查 201 项，失败 0 项`.

## mobile/ commands

Use Node 22+, emsdk 7.0.1 and Playwright Chromium. Set `EMSDK_DIR` to reuse an activated 7.0.1 SDK. Otherwise setup installs the pin in ignored `mobile/.emsdk/`. The browser install is user-level.

```bash
bash mobile/scripts/setup-emsdk.sh
cmake -S mobile/sim -B mobile/.build/native -DCMAKE_BUILD_TYPE=Release
cmake --build mobile/.build/native -j
ctest --test-dir mobile/.build/native --output-on-failure
bash mobile/scripts/build-wasm.sh
npm --prefix mobile ci
npm --prefix mobile run typecheck
npm --prefix mobile test
npm --prefix mobile run test:parity
(cd mobile && npx playwright install chromium)
npm --prefix mobile run test:e2e
npm --prefix mobile run screenshots
npm --prefix mobile run build && du -sb mobile/dist
```

After the one-time SDK and browser setup, `npm --prefix mobile run check` runs the checks, excluding screenshot capture. On macOS use GNU du for the byte-size check.

## PR proof

Use `.github/pull_request_template.md`. Include the tested commit, OS and compiler, CMake, Node and emcc versions, each command and exit code, an AC table with evidence and screenshots at all three sizes. Record whether macOS was tested. Use local results as evidence.

## Stop and report

Stop if passing a check requires changing a guarded file, credentials, system packages, or a different SDK pin. Report upstream compiler warnings, any native/WASM parity difference and any discrepancy between the spec and the data. Report an estimate overrun of about 50%, or sooner if the ticket sets an earlier split point.
