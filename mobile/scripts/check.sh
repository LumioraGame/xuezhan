#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
python3 -I Tools/check_data_schema.py
python3 -I Tools/check_public_release.py
cmake -S Tests/SimHarness -B Intermediate/SimHarness-linux -DCMAKE_BUILD_TYPE=Release
cmake --build Intermediate/SimHarness-linux -j
./Intermediate/SimHarness-linux/SimHarness Content/Data --matches 20

cd mobile
npm ci
npm run build:native
npm run build:wasm
npm run typecheck
npm test
npm run test:parity
npm run test:e2e
npm run build
du -sb dist
