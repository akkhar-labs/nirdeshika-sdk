#!/bin/sh
# Compile Boyon and Shimu to WebAssembly. Needs Emscripten (emcc) and the
# Boyon/ and Shimu/ repos next to nirdeshika-sdk/. Run: sh build-wasm.sh
set -eu
here=$(cd "$(dirname "$0")" && pwd)
root=$here/../..
flags="-O2 -Dmain=tool_main -sMODULARIZE=1 -sSINGLE_FILE=1 -sENVIRONMENT=node -sFORCE_FILESYSTEM=1 -sNODEJS_CATCH_EXIT=0 -sNODEJS_CATCH_REJECTION=0 -sEXPORTED_FUNCTIONS=_run_tool -sEXPORTED_RUNTIME_METHODS=ccall,FS"
emcc $flags -I"$root/Boyon/include" "$root"/Boyon/src/*.c "$here/glue.c" -o "$here/lib/boyon.js"
emcc $flags -I"$root/Shimu/include" "$root"/Shimu/src/*.c "$root"/Shimu/src/utils/*.c "$here/glue.c" -o "$here/lib/shimu.js"
