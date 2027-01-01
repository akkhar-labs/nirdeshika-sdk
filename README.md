# Nirdeshika-SDK

> **Status: Stable.** Nirdeshika-SDK v1.0 is complete, so updates are rare by design. Bugs still get fixed. Next in the project: Nirdeshika-16-EE (Extended Edition).

Nirdeshika-SDK is a unified command-line tool that orchestrates the Boyon assembler and Shimu simulator into a single seamless pipeline for Bengali-language assembly programming. Instead of installing and chaining multiple tools manually, a single command assembles, simulates, and produces the final output — reducing friction for students, teachers, and developers working with the Nirdeshika-16 ISA.

## Try it in your browser

Open **[matrikaos.akkharlabs.com](https://matrikaos.akkharlabs.com)**. Nothing to install.

That is MatrikaOS, a preview of the planned Bengali operating system, as a small desktop in your browser. Write Bengali assembly in the editor, press চালান (Run), and watch the Nirdeshika-16 processor go through it step by step. It also has a terminal, example programs and an instruction reference. See [MatrikaOS](#matrikaos) below.

## Quick Start

On Windows, macOS or Linux, with [Node.js](https://nodejs.org) 18 or later:

```bash
npx nirdeshika --demo
```

This runs a small Bengali program that adds 15 and 25. In the report, look for `৪০` (40). To run your own program, use `npx nirdeshika --compute program.বয়ন`. To open the same program in MatrikaOS, add `--os`: `npx nirdeshika --demo --os`. See [npm/README.md](npm/README.md) for more.

### Build it yourself

On Ubuntu, Debian or WSL, copy and paste this:

```bash
sudo apt install git cmake build-essential
git clone https://github.com/Akkhar-Labs/nirdeshika-sdk.git
cd nirdeshika-sdk
mkdir -p build && cd build
cmake ..
make
cd ..
./build/nirdeshika --compute examples/যোগ.বয়ন
cat examples/সিমুলেটর_ফলাফল.txt
```

This runs the same program. The first run also downloads and builds Boyon and Shimu. In the report, look for `৪০` again.

## Features

- **One-command pipeline** — `nirdeshika --compute কোড.বয়ন` runs the full assembly-to-output chain
- **Auto-install** — detects missing Boyon or Shimu dependencies and downloads and builds them automatically
- **Self-installing** — copies itself to `~/.local/bin/` on first run for global access
- **Auto-open result** — opens the simulation output in the system's default text editor
- **Cross-platform** — works on Linux, macOS, and Windows through npm; the native build needs WSL on Windows
- **English CLI, Bengali output** — terminal-friendly English messages, Bengali preserved in all generated files

## Prerequisites

- **CMake** 3.10+ (for building from source)
- **C compiler** (GCC or Clang)
- **make**
- **git** (to download the source, including Boyon and Shimu on first run)

On Ubuntu, Debian or WSL: `sudo apt install git cmake build-essential`

Boyon and Shimu are installed automatically. The APT and `.deb` packages already include them, so they need none of the above.

## Installation

### Method 1: APT repository (Debian and Ubuntu)

Add the Akkhar-Labs APT repository and install:

```bash
echo "deb [trusted=yes] https://akkhar-labs.github.io/apt-repo/ stable main" | sudo tee /etc/apt/sources.list.d/nirdeshika.list
sudo apt-get update
sudo apt-get install nirdeshika-sdk
```

`nirdeshika`, `boyon` and `shimu` are installed to `/usr/bin/` and available system-wide. The package is for 64-bit Intel/AMD (amd64) systems. On ARM, build from source.

### Method 2: .deb package (manual)

```bash
wget https://akkhar-labs.github.io/apt-repo/pool/main/nirdeshika-sdk_1.0.1_amd64.deb
sudo dpkg -i nirdeshika-sdk_1.0.1_amd64.deb
```

`nirdeshika`, `boyon` and `shimu` are installed to `/usr/bin/` and available system-wide. The package is for 64-bit Intel/AMD (amd64) systems. On ARM, build from source.

### Build from source

```bash
git clone https://github.com/Akkhar-Labs/nirdeshika-sdk.git
cd nirdeshika-sdk
mkdir -p build && cd build
cmake ..
make
```

The binary is produced at `build/nirdeshika`. On first run, it automatically copies itself to `~/.local/bin/` and adds that directory to your PATH. Open a new terminal to use `nirdeshika` from any folder.

## Usage

```bash
# Run the full assembly-to-simulation pipeline
nirdeshika --compute program.বয়ন

# Short form
nirdeshika -c program.বয়ন

# Display help
nirdeshika --help
nirdeshika -h

# Display version
nirdeshika --version
nirdeshika -v
```

## MatrikaOS

MatrikaOS is a browser desktop for writing and running Nirdeshika-16 programs:

- **Online:** [matrikaos.akkharlabs.com](https://matrikaos.akkharlabs.com)
- **Offline, from the npm package:** `npx nirdeshika --os`. This opens the same desktop as one HTML file (`মাতৃকা_ওএস.html`) that works without internet.
- **With your program already running:** `npx nirdeshika --compute program.বয়ন --os`. The processor window then also says whether it ended with the same registers as Shimu.

It has an editor (Ctrl+Enter runs, and it warns about unknown instructions), a processor view with registers, flags, step-by-step and speed controls, a terminal with Bengali commands (type `সাহায্য`), a file manager with the examples, a memory view and an instruction reference. Your programs stay in your browser and are never sent anywhere; সংরক্ষণ (Save) downloads them as `.বয়ন` files.

Inside MatrikaOS, programs run on a JavaScript copy of Boyon and Shimu. The npm tests check it against the real tools, byte for byte. MatrikaOS is a preview, not a real operating system, and `--os` is only in the npm package, not the native build.

## Pipeline Overview

```
Input (.বয়ন)  ──→  Boyon (assembler)  ──→  .ব (object)  ──→  Shimu (simulator)  ──→  সিমুলেটর_ফলাফল.txt
```

1. **Detection** — checks if Boyon and Shimu are installed; downloads and builds them if missing
2. **Assembly** — runs `boyon` on the input `.বয়ন` file, producing a `.ব` object file
3. **Simulation** — runs `shimu` on the assembled `.ব` file, producing simulation results
4. **Output** — saves the result as `সিমুলেটর_ফলাফল.txt` and opens it in the default text editor when a desktop is available

## Output

The final result is written to `সিমুলেটর_ফলাফল.txt` next to your `.বয়ন` file. This file contains the full simulation output in Bengali, as generated by Shimu.

## Language Strategy

| Aspect | Language | Reason |
|---|---|---|
| CLI prompts, progress, errors | English | Terminals do not reliably render Bengali |
| `.বয়ন` source files | Bengali | User-authored assembly code |
| `.ব` assembled output | Bengali | Boyon's native format |
| `সিমুলেটর_ফলাফল.txt` | Bengali | Shimu's simulation output |

The SDK acts as an **English bridge** to the Bengali computing pipeline.

## Development

### Build

```bash
mkdir -p build && cd build
cmake ..
make
```

### Test

From the repository root, run the included sample:

```bash
./build/nirdeshika --compute examples/যোগ.বয়ন
```

## License

GNU General Public License v3.0, the same as Boyon and Shimu. See [LICENSE](LICENSE).

Copyright © 2026 Rahat Hasan, Akkhar-Labs.
