#!/bin/sh
# Build the amd64 .deb with nirdeshika, boyon and shimu inside.
# Expects Boyon/ and Shimu/ next to this repo. Usage: ./build-deb.sh [output-dir]
set -eu
here=$(cd "$(dirname "$0")" && pwd)
out=$(cd "${1:-$here}" && pwd)
version=$(sed -n 's/^#define VERSION "\(.*\)"/\1/p' "$here/src/main.c")
[ "$(uname -m)" = x86_64 ] && default_cc=gcc || default_cc=x86_64-linux-gnu-gcc
CC=${CC:-$default_cc}
pkg=$(mktemp -d)
trap 'rm -rf "$pkg"' EXIT
chmod 755 "$pkg"
mkdir -p "$pkg/usr/bin" "$pkg/DEBIAN"
# Static, so the package runs on any amd64 distribution version.
build() { name=$1; inc=$2; shift 2; "$CC" -O2 -s -static -I"$inc" "$@" -o "$pkg/usr/bin/$name"; }
build nirdeshika "$here/include" "$here"/src/*.c
build boyon "$here/../Boyon/include" "$here"/../Boyon/src/*.c
build shimu "$here/../Shimu/include" "$here"/../Shimu/src/*.c "$here"/../Shimu/src/utils/*.c
cat > "$pkg/DEBIAN/control" <<EOF
Package: nirdeshika-sdk
Version: $version
Section: devel
Priority: optional
Architecture: amd64
Installed-Size: $(du -sk "$pkg/usr" | cut -f1)
Maintainer: Rahat Hasan <rahathasan5773@gmail.com>
Homepage: https://github.com/akkhar-labs
Description: Nirdeshika-SDK - Bengali Computing Toolchain
 Assemble and simulate Bengali assembly programs with one command.
 Includes the Boyon assembler and the Shimu simulator for Nirdeshika-16.
EOF
dpkg-deb --root-owner-group --build "$pkg" "$out/nirdeshika-sdk_${version}_amd64.deb"
