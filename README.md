# Nirdeshika-SDK APT Repository

This repository hosts the **Nirdeshika-SDK** package for Debian/Ubuntu systems (amd64).

## Adding the Repository

```bash
# Add the repository to your sources list
echo "deb [trusted=yes] file:///path/to/apt-repo stable main" | sudo tee /etc/apt/sources.list.d/nirdeshika-sdk.list
```

> Replace `/path/to/apt-repo` with the absolute path to this directory.
> Remove `[trusted=yes]` and set up GPG signing for production use.

## Installing Nirdeshika-SDK

```bash
sudo apt-get update
sudo apt-get install nirdeshika-sdk
```

## Removing the Repository

```bash
sudo rm /etc/apt/sources.list.d/nirdeshika-sdk.list
sudo apt-get update
```

## Package Details

- **Package:** nirdeshika-sdk
- **Version:** 1.0.0
- **Architecture:** amd64
- **Section:** devel
- **Maintainer:** Rahat Hasan <rahathasan5773@gmail.com>