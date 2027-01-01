# APT repository

The live APT repository is at [Akkhar-Labs/apt-repo](https://github.com/Akkhar-Labs/apt-repo). To install from it:

```bash
echo "deb [trusted=yes] https://akkhar-labs.github.io/apt-repo/ stable main" | sudo tee /etc/apt/sources.list.d/nirdeshika.list
sudo apt-get update
sudo apt-get install nirdeshika-sdk
```

The index files in this folder are an old 1.0.0 snapshot and are not used. To build a new package, run `sh build-deb.sh` with `Boyon/` and `Shimu/` next to this repo.
