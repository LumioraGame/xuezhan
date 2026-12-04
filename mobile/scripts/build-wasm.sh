#!/usr/bin/env bash
set -eo pipefail
source "$(dirname "$0")/emsdk.sh"
if ! has_pin "$sdk"; then
    echo 'Run bash mobile/scripts/setup-emsdk.sh first.' >&2
    exit 1
fi
use_sdk
emcmake cmake -S "$mobile_dir/sim" -B "$mobile_dir/.build/wasm" -DCMAKE_BUILD_TYPE=MinSizeRel
cmake --build "$mobile_dir/.build/wasm" -j
