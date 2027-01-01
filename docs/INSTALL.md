# Installation Guide — Nirdeshika-SDK

## Table of Contents

- [With npm (any OS)](#with-npm-any-os)
- [From APT repository (Debian and Ubuntu)](#from-apt-repository-debian-and-ubuntu)
- [From .deb package (manual)](#from-deb-package-manual)
- [From source (CMake)](#from-source-cmake)
- [Auto-install behavior](#auto-install-behavior)
- [PATH setup](#path-setup)
- [Platform notes](#platform-notes)

---

## With npm (any OS)

Works on Windows, macOS and Linux with Node.js 18 or later. No compiler is needed.

```bash
npm install -g nirdeshika
nirdeshika --demo
```

---

## From APT repository (Debian and Ubuntu)

On Debian and Ubuntu, you can install Nirdeshika-SDK from the Akkhar-Labs APT repository. This also enables automatic updates via `apt-get upgrade`.

Add the repository and install:

```bash
echo "deb [trusted=yes] https://akkhar-labs.github.io/apt-repo/ stable main" | sudo tee /etc/apt/sources.list.d/nirdeshika.list
sudo apt-get update
sudo apt-get install nirdeshika-sdk
```

This installs `nirdeshika`, `boyon` and `shimu` to `/usr/bin/` and makes them available system-wide.

### Verify installation

```bash
nirdeshika --version
# Output: nirdeshika-sdk version 1.0.1
```

---

## From .deb package (manual)

A pre-built `.deb` package is provided for 64-bit Intel/AMD (amd64) Debian and Ubuntu systems. On ARM, build from source.

```bash
wget https://akkhar-labs.github.io/apt-repo/pool/main/nirdeshika-sdk_1.0.1_amd64.deb
sudo dpkg -i nirdeshika-sdk_1.0.1_amd64.deb
```

This installs `nirdeshika`, `boyon` and `shimu` to `/usr/bin/` and makes them available system-wide.

### Verify installation

```bash
nirdeshika --version
# Output: nirdeshika-sdk version 1.0.1
```

### Dependencies

None. The package includes `nirdeshika`, `boyon` and `shimu`.

---

## From source (CMake)

### Prerequisites

- **CMake** 3.10 or later
- **C compiler** — GCC or Clang (C11 support required)
- **make**
- **git**

On Ubuntu, Debian or WSL:

```bash
sudo apt install git cmake build-essential
```

### Build steps

```bash
# Clone the repository
git clone https://github.com/Akkhar-Labs/nirdeshika-sdk.git
cd nirdeshika-sdk

# Configure and build
mkdir -p build
cd build
cmake ..
make
cd ..
```

The binary is produced at `build/nirdeshika`.

### Run without installing

```bash
./build/nirdeshika --version
./build/nirdeshika --compute examples/যোগ.বয়ন
```

---

## Auto-install behavior

Nirdeshika-SDK includes three auto-install mechanisms:

### 1. Self-installation

On first run, `nirdeshika` automatically copies itself to `~/.local/bin/nirdeshika` and adds `~/.local/bin` to your PATH (via `~/.bashrc`, `~/.zshrc` or `~/.profile`). Subsequent runs use the globally installed copy.

### 2. Boyon auto-install

When `nirdeshika --compute` is run and Boyon is not found on the system, the SDK uses a sibling `Boyon/` directory if there is one. Otherwise it downloads `https://github.com/Akkhar-Labs/Boyon` to `~/.local/share/nirdeshika/` (needs `git`). Then it:

1. Runs `make` inside the Boyon directory
2. Copies the built `boyon` binary to `~/.local/bin/`
3. Ensures `~/.local/bin` is on PATH

### 3. Shimu auto-install

Same as Boyon — when Shimu is not found, the SDK uses a sibling `Shimu/` directory or downloads `https://github.com/Akkhar-Labs/Shimu`, builds it, and installs the binary to `~/.local/bin/`.

### Manual install of dependencies

If the automatic install fails (for example, with no internet), install them manually:

```bash
# Boyon
git clone https://github.com/Akkhar-Labs/Boyon.git
make -C Boyon
mkdir -p ~/.local/bin
cp Boyon/bin/boyon ~/.local/bin/

# Shimu
git clone https://github.com/Akkhar-Labs/Shimu.git
make -C Shimu
cp Shimu/bin/shimu ~/.local/bin/
```

---

## PATH setup

The SDK automatically adds `~/.local/bin` to your PATH by appending the following line to `~/.bashrc`, `~/.zshrc` or `~/.profile`:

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
- **APT repository** available for Debian/Ubuntu-based distributions.
- `.deb` package available for Debian/Ubuntu-based distributions.
- Builds with GCC or Clang via CMake.
- Auto-install uses `~/.local/bin/` for user-level installation.
- Output file opens with `xdg-open`.

### Windows

- Use the [npm package](#with-npm-any-os). The native build below is not supported on Windows itself.
- For the native build, use **WSL (Windows Subsystem for Linux)** with Ubuntu or another Debian-based distribution.
- Inside WSL, follow the Linux instructions (APT repository, `.deb` package, or build from source).
- If the result does not open by itself, open `সিমুলেটর_ফলাফল.txt` next to your program.

### macOS

- Build from source using Clang (part of Xcode Command Line Tools).
- Install Xcode Command Line Tools: `xcode-select --install`
- Then follow the standard CMake build steps.
- Output file opens with `open`.
- No `.deb` package or APT repository is provided.