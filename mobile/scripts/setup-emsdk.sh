#!/usr/bin/env bash
set -eo pipefail
source "$(dirname "$0")/emsdk.sh"
if ! has_pin "$sdk"; then
    if [[ ! -d "$sdk" ]]; then
        git clone --depth 1 https://github.com/emscripten-core/emsdk.git "$sdk"
    fi
    "$sdk/emsdk" install "$version"
    "$sdk/emsdk" activate "$version"
fi
use_sdk
