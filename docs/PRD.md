# Nirdeshika-SDK — Product Requirements Document

| Field | Value |
|-------|-------|
| Version | 1.0.0 |
| Date | 2026-08-15 |
| Status | Implemented |
| Author | Rahat Hasan |
| Organization | Akkhar-Labs |

---

# Product Requirements Document: Nirdeshika-SDK

## 1. Product Overview

**Nirdeshika-SDK** is a unified command-line tool that orchestrates the Boyon assembler and Shimu simulator into a single, seamless pipeline for Bengali-language assembly programming.

**Why it exists:** Currently, users must install and interact with Boyon and Shimu separately. This creates unnecessary friction, especially for students who are new to assembly programming. Nirdeshika-SDK eliminates that friction by providing one command to assemble, simulate, and produce output.

**Who it is for:** Students learning assembly programming in Bengali, teachers setting up lab environments, and developers working with Bengali assembly toolchains.

## 2. Problem Statement

| Pain Point | Description |
|---|---|
| Separate tools required | Users need Boyon AND Shimu installed independently |
| Setup friction | Each tool has its own installation procedure |
| Multiple commands | Users must manually chain assembly → simulation → output |
| No unified experience | No single entry point for the full pipeline |

## 3. Goals

- One command execution for the full assembly-to-output pipeline
- Auto-installation of Boyon and Shimu when missing
- Complete pipeline: assemble → simulate → produce output
- Auto-open result in the system's default text editor
- English CLI output; Bengali preserved in generated files
- Cross-platform support (Linux, macOS, Windows)

## 4. Non-Goals

- Not a replacement for Boyon or Shimu (each remains independently usable)
- Not a compiler for any language
- Not a hardware emulator
- Not a GUI-based tool (CLI-only for v1)

## 5. User Stories

- **As a student**, I want to run `nirdeshika --compute program.বয়ন` and see the simulation result immediately so I can focus on learning assembly.
- **As a teacher**, I want zero setup for my students so they can start programming without environment configuration overhead.
- **As a developer**, I want the SDK to detect and install missing tool dependencies automatically so I don't have to manage them manually.

## 6. Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | Detect if Boyon is installed on the system | P0 |
| FR-02 | Detect if Shimu is installed on the system | P0 |
| FR-03 | Auto-install missing tools when not found | P0 |
| FR-04 | Run the Boyon assembler on the input file | P0 |
| FR-05 | Run the Shimu simulator on the assembled output | P0 |
| FR-06 | Create a formatted output file from simulation results | P0 |
| FR-07 | Open the output file in the system's default text editor | P1 |
| FR-08 | CLI flag `--compute <file>` to run the full pipeline | P0 |
| FR-09 | CLI flag `--help` to display usage information | P0 |
| FR-10 | CLI flag `--version` to display the installed version | P0 |

## 7. CLI Language Strategy

The SDK CLI produces all user-facing output in English to ensure cross-platform compatibility. Standard operating system terminals often cannot reliably render Bengali text, making English the safer choice for a CLI tool.

| Aspect | Language | Rationale |
|---|---|---|
| CLI prompts, progress, errors, logs | English | Terminals do not reliably support Bengali rendering |
| `.বয়ন` source files | Bengali | Source code authored by the user in Bengali |
| Boyon debug output | Bengali | Preserves the assembler's native behavior |
| Shimu result file | Bengali | Preserves the simulator's native output |
| Final `সিমুলেটর_ফলাফল.txt` | Bengali | User-facing result file expected in Bengali |

**The SDK acts as an English bridge to the Bengali computing pipeline.**

Example:

```bash
$ nirdeshika --compute প্রোগ্রাম.বয়ন

[INFO] Checking Boyon assembler...
[INFO] Boyon found.
[INFO] Checking Shimu simulator...
[INFO] Shimu found.
[INFO] Assembling program...
[INFO] Assembly complete.
[INFO] Simulating...
[INFO] Simulation complete.
[INFO] Opening output file...

Result saved in: সিমুলেটর_ফলাফল.txt
```

## 8. Non-Functional Requirements

| NFR | Description |
|---|---|
| Performance | Fast execution with minimal overhead between pipeline stages |
| Efficiency | Low memory and disk footprint |
| Reliability | Graceful error handling with clear English messages |
| Language | English CLI output for terminal compatibility; Bengali output preserved in generated files |
| Simplicity | Minimal learning curve; a single command does everything |
| Portability | Works on Linux, macOS, and Windows without code changes |

## 9. Future Scope

- **Kotha language support** — extend the pipeline to support the Kotha programming language
- **GUI version** — graphical interface for users who prefer visual interaction
- **IDE integration** — plugins for VS Code and other popular editors
- **Package manager** — distribution via npm, pip, or platform-specific package managers