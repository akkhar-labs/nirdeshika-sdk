#!/bin/sh
# Check that the WebAssembly tools give the same results as the native ones.
# Usage: sh compare-native.sh <boyon> <shimu> <folder with .বয়ন files>
set -eu
cli=$(cd "$(dirname "$0")/../bin" && pwd)/nirdeshika.js
boyon=$1 shimu=$2 examples=$(cd "$3" && pwd)
work=$(mktemp -d)
mkdir "$work/native" "$work/wasm"
count=0
for program in "$examples"/*.বয়ন; do
  cp "$program" "$work/native/p.বয়ন"
  cp "$program" "$work/wasm/p.বয়ন"
  (cd "$work/native" && "$boyon" p.বয়ন && "$shimu" p.ব) > /dev/null
  (cd "$work/wasm" && node "$cli" -c p.বয়ন --no-open) > /dev/null
  cmp "$work/native/p.ব" "$work/wasm/p.ব"
  cmp "$work/native/সিমুলেটর_ফলাফল.txt" "$work/wasm/সিমুলেটর_ফলাফল.txt"
  echo "same: $(basename "$program")"
  count=$((count + 1))
done
[ "$count" -gt 0 ]
