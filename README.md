<div align="center">

<img src="public/logo.png" alt="Fairy logo" width="88" />

# Fairy

**A themed, opinionated fork of [LobsterAI](https://github.com/netease-youdao/LobsterAI) — the open-source desktop AI agent.**

Same engine, same capabilities. Different face. 

<p>
  <img src="https://img.shields.io/badge/based%20on-LobsterAI-FF5A36?style=flat-square" alt="Based on LobsterAI" />
  <a href="LICENSE"><img src="https://img.shields.io/github/license/Flame-kd/Fairy-based-on-lobsterai-public?style=flat-square" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/platform-Windows-4493F8?style=flat-square" alt="Platform: Windows" />
  <img src="https://img.shields.io/badge/electron-43-47848F?style=flat-square&logo=electron&logoColor=white" alt="Electron 43" />
</p>

[简体中文](README_zh.md) · **English**

</div>

## What is this

Fairy is not a new agent. It is [LobsterAI](https://github.com/netease-youdao/LobsterAI) with a custom visual identity layered on top, plus a handful of fixes for problems I hit while using it as a daily driver.

Everything LobsterAI can do — read your files, run tools, drive a browser, edit Office documents, schedule recurring jobs, control from chat apps — Fairy does too. The upstream engine is untouched where it matters; the changes are front-end presentation and a few behavioral fixes.

If you want the assistant itself, go to [LobsterAI](https://github.com/netease-youdao/LobsterAI). If you want to see what a themed fork looks like, or you specifically want the fixes listed below, read on.

## What's different

### The eye

The home screen has an eye. It is not decoration — it reflects what the agent is doing.

- **`relaxed_mode`** — the resting state, open and calm. This is the default.
- **`working_mode`** — narrows and focuses the moment you start typing.
- Switching between moods plays a **horizontal glitch transition** — a brief chromatic tear rather than a crossfade.
- Every 6 seconds the eye performs a **0.4-second tear burst**, so it never looks completely static.
- The eye is **draggable**, and both the eye and its surrounding glow travel together.
- A **radial blue backdrop** tracks the eye's position, so the light in the room follows where you put it.

All eye layers scale around the viewport center rather than their own top-left corner, which keeps the geometry honest at any window size.

### Defaults that respect intent

- The app **opens on the Fairy agent** instead of the built-in main agent.
- The **main agent is hidden from the sidebar**. Deleting it caused errors, so it stays present but out of the way — you get a clean single-agent list without touching the underlying data.

### Fixes

Two bugs that made the app hard to live with:

**A second conversation always failed.** DSH emits a `complete` event when a run finishes but no `runTermination`, so the run never settled and the next attempt tripped over the still-open run. Fairy settles runs from the completion event directly.

**Deleted conversations came back after restart.** The cleanup step ran *after* the delete transaction had already removed the row, so the code that removes DSH session files couldn't find the native session id and skipped the work. Fairy captures that id *before* the transaction, so cleanup actually runs.

### Launching

`Fairy-launch.vbs` starts the dev build with **no console windows at all** — no launcher terminal, no Vite terminal. The launcher polls for Electron and stops the Vite server on exit, so nothing is left listening after you quit.

## Requirements

- **Windows** (the launch scripts and packaging are Windows-specific)
- **Node.js** 20 or newer — a real Node binary, not an Electron shim
- **Git**

## Quick start

```bash
git clone https://github.com/Flame-kd/Fairy-based-on-lobsterai-public.git
cd Fairy-based-on-lobsterai-public
npm install
```

Then either run it in the foreground:

```bash
npm run dev
```

Or use the windowless launcher, which is what daily use looks like:

```bat
Fairy-launch.vbs
```

Double-clicking the `.vbs` is the intended entry point. It starts Vite, waits for it, launches Electron, and tears Vite down when you quit.

## Building

The packaging pipeline is upstream's:

```bash
npm run dist:win
```

That runs the TypeScript build, the Vite bundle, the Electron main-process compile, the skills build, and `electron-builder` against `scripts/electron-builder-config.cjs`. Output lands in the configured `output` directory.

Two things bite people on Windows, both worth knowing before you spend an hour:

- **Use a real Node binary.** The bundled Node wrapper that ships with some Electron apps reports `process.versions.electron` and makes `electron-builder` fail in confusing ways. Install actual Node.
- **Path length.** The bundled LibreOffice kit pushes some paths past 260 characters. If packaging dies with `ENOTDIR` or a path-too-long error, exclude `@deepseek-ai/libreoffice-kit` from the build or enable long paths.

Note that Fairy shares LobsterAI's `appId`, so a packaged Fairy and an installed LobsterAI **cannot run at the same time** — the single-instance lock stops the second one.

## Repository layout

The parts Fairy actually touches:

| Path | What lives there |
| --- | --- |
| `src/renderer/components/common/FairyEye.tsx` | The eye component and its mood states |
| `src/renderer/components/common/fairyEye.css` | Eye styling, glitch transition, tear animation |
| `src/renderer/components/common/FairyBackdrop.tsx` | Radial backdrop that follows the eye |
| `src/renderer/components/common/fairyEyeSvg.ts` | Eye geometry |
| `src/renderer/store/slices/agentSlice.ts` | Default-agent selection at startup |
| `src/main/remote/sessionCommandService.ts` | Run settlement from the completion event |
| `src/main/remote/sessionDeletionService.ts` | Native session id capture before delete |
| `Fairy-launch.vbs` | Windowless launcher |

Everything else is LobsterAI. See the [upstream repository](https://github.com/netease-youdao/LobsterAI) for the engine, the DSH runtime, the skills system, and the connectors.

## A note on the commit history

This repository is a fork, and the history is honest about it: roughly 5,300 commits come from upstream LobsterAI and its contributors, and the last 15 are the Fairy changes. GitHub's contributor list reflects that. If you want to see only what Fairy changed:

```bash
git log --author="Flame" --oneline
```

## License

MIT, inherited from LobsterAI. See [LICENSE](LICENSE).

Fairy is an independent fork. It is not affiliated with or endorsed by NetEase Youdao. All credit for the agent itself belongs to the [LobsterAI contributors](https://github.com/netease-youdao/LobsterAI/graphs/contributors).
