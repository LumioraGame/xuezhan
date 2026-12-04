# Shared by setup and build. An unsuitable override falls back to the local pin.
mobile_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
version=7.0.1

has_pin() {
    [[ -x "$1/upstream/emscripten/emcc" && -f "$1/.emscripten" &&
       -f "$1/upstream/emscripten/emscripten-version.txt" ]] &&
        [[ $(tr -d '"[:space:]' < "$1/upstream/emscripten/emscripten-version.txt") == "$version" ]]
}

sdk="$mobile_dir/.emsdk"
if [[ -n ${EMSDK_DIR:-} ]] && has_pin "$EMSDK_DIR"; then
    sdk=$(cd "$EMSDK_DIR" && pwd)
fi

use_sdk() {
    # emsdk_env prints the caller's paths by default.
    source "$sdk/emsdk_env.sh" >/dev/null 2>&1
    "$sdk/upstream/emscripten/emcc" --version
}
