# Installation Guide — Nirdeshika-SDK

## Table of Contents

- [From APT repository (recommended)](#from-apt-repository-recommended)
- [From .deb package (manual)](#from-deb-package-manual)
- [From source (CMake)](#from-source-cmake)
- [Auto-install behavior](#auto-install-behavior)
- [PATH setup](#path-setup)
- [Platform notes](#platform-notes)

---

## From APT repository (recommended)

The easiest way to install Nirdeshika-SDK is via the Akkhar-Labs APT repository. This also enables automatic updates via `apt-get upgrade`.

Add the repository and install:

```bash
echo "deb [trusted=yes] https://akkhar-labs.github.io/apt-repo/ stable main" | sudo tee /etc/apt/sources.list.d/nirdeshika.list
sudo apt-get update
sudo apt-get install nirdeshika-sdk
```

This installs the `nirdeshika` binary to `/usr/bin/nirdeshika` and makes it available system-wide.

### Verify installation

```bash
nirdeshika --version
# Output: nirdeshika-sdk version 1.0.0
```

---

## From .deb package (manual)

A pre-built `.deb` package is provided for 64-bit Linux systems.

```bash
sudo dpkg -i nirdeshika-sdk_1.0.0_amd64.deb
```

This installs the `nirdeshika` binary to `/usr/bin/nirdeshika` and makes it available system-wide.

### Verify installation

```bash
nirdeshika --version
# Output: nirdeshika-sdk version 1.0.0
```

### Dependencies

The package depends on `libc6`. On most Debian-based distributions this is already satisfied. If you encounter missing dependency errors, run:

```bash
sudo apt-get install -f
```

---

## From source (CMake)

### Prerequisites

- **CMake** 3.10 or later
- **C compiler** — GCC, Clang, or MSVC (C11 support required)
- **make**

### Build steps

```bash
# Clone the repository
git clone https://github.com/Akkhar-Labs/nirdeshika-sdk.git
cd nirdeshika-sdk

# Configure and build
mkdir build
cd build
cmake ..
make
```

The binary is produced at `build/nirdeshika`.

### Run without installing

```bash
./build/nirdeshika --version
./build/nirdeshika --compute ../path/to/program.বয়ন
```

---

## Auto-install behavior

Nirdeshika-SDK includes three auto-install mechanisms:

### 1. Self-installation

On first run, `nirdeshika` automatically copies itself to `~/.local/bin/nirdeshika` and adds `~/.local/bin` to your PATH (via `~/.bashrc` or `~/.profile`). Subsequent runs use the globally installed copy.

### 2. Boyon auto-install

When `nirdeshika --compute` is run and Boyon is not found on the system, the SDK looks for a sibling directory named `Boyon/` (cloned from `https://github.com/Akkhar-Labs/Boyon`). If found, it:

1. Runs `make` inside the Boyon directory
2. Copies the built `boyon` binary to `~/.local/bin/`
3. Ensures `~/.local/bin` is on PATH

### 3. Shimu auto-install

Same as Boyon — when Shimu is not found, the SDK looks for a sibling directory named `Shimu/` (cloned from `https://github.com/Akkhar-Labs/Shimu`), builds it, and installs the binary to `~/.local/bin/`.

### Manual install of dependencies

If the sibling repos are not present, the SDK prints instructions to clone and build them manually:

```bash
# Boyon
git clone https://github.com/Akkhar-Labs/Boyon.git
cd Boyon
make
cp boyon ~/.local/bin/

# Shimu
git clone https://github.com/Akkhar-Labs/Shimu.git
cd Shimu
make
cp shimu ~/.local/bin/
```

---

## PATH setup

The SDK automatically adds `~/.local/bin` to your PATH by appending the following line to `~/.bashrc` or `~/.profile`:

```bash
export PATH="$HOME/.local/bin:$PATH"
```

If you need to set it up manually or the auto-setup could not modify your shell config, add the line above to your shell's rc file and run:

```bash
source ~/.bashrc
```

### Verify PATH

```bash
command -v nirdeshika
# Should print: /home/yourname/.local/bin/nirdeshika
# or:          /usr/bin/nirdeshika
```

---

## Platform notes

### Linux

- **Primary target.** Fully supported.
- **APT repository** available for Debian/Ubuntu-based distributions (recommended).
- `.deb` package available for Debian/Ubuntu-based distributions.
- Builds with GCC or Clang via CMake.
- Auto-install uses `~/.local/bin/` for user-level installation.
- Output file opens with `xdg-open`.

### Windows

- Not natively supported in v1.0.0.
- Use **WSL (Windows Subsystem for Linux)** with Ubuntu or another Debian-based distribution.
- Inside WSL, follow the Linux instructions (APT repository, `.deb` package, or build from source).
- The `xdg-open` call works inside WSL if a Windows browser is set as the default.

### macOS

- Build from source using Clang (part of Xcode Command Line Tools).
- Install Xcode Command Line Tools: `xcode-select --install`
- Then follow the standard CMake build steps.
- Output file opens with `open`.
- No `.deb` package or APT repository is provided.