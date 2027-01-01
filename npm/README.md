# Nirdeshika

Write and run CPU programs in Bengali. This package includes the Boyon assembler and the Shimu simulator for the [Nirdeshika-16](https://github.com/Akkhar-Labs/Nirdeshika-16) instruction set.

It runs on Windows, macOS and Linux. You only need [Node.js](https://nodejs.org) 18 or later.

## Try it

```bash
npx nirdeshika --demo
```

This runs a small Bengali program that adds 15 and 25. The report opens in your text editor. Look for `৪০` (40).

## Run your own program

Save this as `program.বয়ন`:

```
আদান সাময়িক-১ ১৫
সংযোজন সাময়িক-১ ২৫
প্রদর্শন সাময়িক-১
থামো
```

Then run it:

```bash
npx nirdeshika --compute program.বয়ন
```

The report is saved as `সিমুলেটর_ফলাফল.txt` next to your program and opens in your text editor. Add `--no-open` to skip opening it.

To use `nirdeshika` without `npx`, install it with `npm install -g nirdeshika`.

Many Windows terminals do not show Bengali correctly, so on Windows the report appears only in the text editor. On macOS and Linux it is also printed.

## Learn more

- [Syntax guide](https://github.com/Akkhar-Labs/Boyon/blob/main/docs/SYNTAX.md)
- [Project Ekushey](https://github.com/Akkhar-Labs/project-ekushey)

## License

GPL-3.0. Made by Rahat Hasan, Akkhar-Labs.
