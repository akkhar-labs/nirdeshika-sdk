# Nirdeshika

Write and run CPU programs in Bengali. This package includes the Boyon assembler and the Shimu simulator for the [Nirdeshika-16](https://github.com/Akkhar-Labs/Nirdeshika-16) instruction set.

It runs on Windows, macOS and Linux. You only need [Node.js](https://nodejs.org) 18 or later.

**Nothing to install?** Open MatrikaOS at [matrikaos.akkharlabs.com](https://matrikaos.akkharlabs.com), then write and run Bengali assembly in your browser.

## Try it

```bash
npx nirdeshika --demo
```

This runs a small Bengali program that adds 15 and 25. The report opens in your browser. Look for `৪০` (40).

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

Two reports are saved next to your program:

- `সিমুলেটর_ফলাফল.html` opens in your browser. It shows the output, your program, the machine code and the final registers, and works offline.
- `সিমুলেটর_ফলাফল.txt` is the plain-text report from Shimu, for scripts.

Add `--no-open` to skip opening the browser.

## MatrikaOS

Online at [matrikaos.akkharlabs.com](https://matrikaos.akkharlabs.com), or offline with:

```bash
npx nirdeshika --os
```

`--os` opens MatrikaOS, a preview of the planned Bengali operating system, as a small desktop in your browser. Write Bengali assembly in the editor and press চালান (or Ctrl+Enter) to run it. The processor window shows the current instruction, the registers and the flags, and you can go one step at a time, run to the end or change the speed. It also has a terminal (type সাহায্য for the commands), a file manager with the example programs, a memory view and an instruction reference. Your programs are kept in the browser, and সংরক্ষণ downloads them as `.বয়ন` files.

To open MatrikaOS with your own program already running:

```bash
npx nirdeshika --demo --os
npx nirdeshika --compute program.বয়ন --os
```

The page is one file, `মাতৃকা_ওএস.html`, and works offline. Inside it, the programs run on a JavaScript copy of Boyon and Shimu that the tests check against the real ones. When the program came from the command line, the processor window also says whether it ended with the same registers as Shimu. Unlike Boyon, the editor warns you about an instruction it doesn't know.

This is a preview, not a real operating system.

To use `nirdeshika` without `npx`, install it with `npm install -g nirdeshika`.

Many Windows terminals do not show Bengali correctly, so on Windows the report appears only in the browser. On macOS and Linux it is also printed.

## Learn more

- [Syntax guide](https://github.com/Akkhar-Labs/Boyon/blob/main/docs/SYNTAX.md)
- [Project Ekushey](https://github.com/Akkhar-Labs/project-ekushey)

## License

GPL-3.0. Made by Rahat Hasan, Akkhar-Labs.

The report page and MatrikaOS embed the Noto Sans Bengali, Noto Serif Bengali, Tiro Bangla (digits only), IBM Plex and Source Serif 4 fonts, which are licensed under the SIL Open Font License 1.1 (see `assets/fonts/OFL.txt`).
