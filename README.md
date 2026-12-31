# LIFE OS 0.3.0

LIFE OS is a persistent social-world simulation presented through a virtual phone interface. This release adds an Apple-inspired visual polish layer with system typography, ambient lighting, glass surfaces, microinteractions, responsive motion and original SVG assets.

## Requirements

- Node.js 20 LTS or newer
- npm 10 or newer
- For Windows desktop packaging: Rust stable, Microsoft C++ Build Tools and WebView2 runtime (Tauri 2 prerequisites)

## Run locally on Windows

Use `npm.cmd` in PowerShell if script execution blocks `npm.ps1`:

```powershell
npm.cmd install
npm.cmd run dev
```

Open the Vite URL printed in the terminal. The API runs separately as part of the root `dev` command.

## Build web and API

```powershell
npm.cmd run build
```

## Desktop development / packaging

```powershell
npm.cmd run desktop:dev
npm.cmd run desktop:build
```

Tauri output is normally under `apps/desktop/src-tauri/target/release/bundle/`. Check the actual generated path and build report. Desktop packaging requires the native Windows toolchain; a successful web build alone is not proof that the `.exe` works.

## Assets and visual design

- `apps/web/public/assets/aurora.svg` — ambient lighting.
- `apps/web/public/assets/noise.svg` — subtle grain overlay.
- `apps/web/public/assets/life-os-mark.svg` — editable brand icon source.
- `apps/web/src/style.css` — motion, lighting, system font stack and responsive visual system.
- `docs/ASSET-MANIFEST.md` — asset inventory and font policy.

Apple SF fonts are not redistributed. On supported Apple systems the native system stack may use SF Pro; Windows uses Segoe UI fallback. No remote font request is required for the interface.

## Claude handoff

See [`CLAUDE-HANDOFF-0.3.0.md`](./CLAUDE-HANDOFF-0.3.0.md). It instructs Claude to audit, preserve all assets and motion, finish Tauri packaging, run tests, and return the complete source ZIP plus a real Windows installer only after a Windows build has succeeded.

## Important status note

This is a development project, not a certified production release. Do not claim that native installers, API sidecar packaging, cloud multiplayer, or production security are complete unless those items have been implemented and tested. The handoff document lists the required acceptance checks.
