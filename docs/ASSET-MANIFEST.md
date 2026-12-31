# LIFE OS asset manifest — 0.3.0

| Path | Format | Usage | Bundle behavior | Origin / license |
|---|---|---|---|---|
| `apps/web/public/assets/aurora.svg` | SVG | Ambient aurora lighting behind the main hero | Vite copies to `dist/assets` or `dist` public root; CSS references `/assets/aurora.svg` | Original LIFE OS vector asset |
| `apps/web/public/assets/noise.svg` | SVG | Subtle grain texture overlay | Vite copies to `dist/assets` or `dist` public root; CSS references `/assets/noise.svg` | Original LIFE OS vector asset |
| `apps/web/src/style.css` | CSS | Design tokens, surfaces, lighting, responsive layouts, transitions and keyframe animations | Compiled and bundled by Vite | Original LIFE OS stylesheet; includes system font stack |
| `lucide-react` package | React icon components | UI icons | Bundled by Vite from npm dependency | Lucide license; retain dependency/license notices |

## Font policy

The UI uses the native system stack `-apple-system`, `BlinkMacSystemFont`, `SF Pro Display`, `SF Pro Text`, `Segoe UI`, sans-serif. Apple SF fonts are used only when already available on the operating system; they are not redistributed. Windows falls back to Segoe UI. Do not bundle proprietary Apple fonts. Any future bundled font must be redistributable and have its license recorded here.

## Integrity checks

- Keep all paths case-correct; Windows may hide case mistakes that break Linux builds.
- Verify both SVG files exist before building.
- Verify built HTML/CSS requests resolve with HTTP 200 in production preview.
- Verify the desktop bundle includes the built web assets and the app icon set.

## Añadido en el empaquetado

| Ruta | Uso | En el instalador | Origen |
|---|---|---|---|
| `apps/web/public/assets/life-os-mark.svg` | SVG maestro de los iconos | Sí (dist) | LIFE OS |
| `apps/desktop/src-tauri/icons/*` | Iconos de app e instalador | Sí | Generados con `npm run desktop:icons` |
| `binaries/lifeos-node-*` (generado) | Runtime de la API | Sí | Node.js, licencia MIT y terceros |
| `resources/api.cjs` (generado) | API empaquetada | Sí | `apps/api/src` |

Integridad: `npm run test:assets`. SHA-256:

```
38ffe8889a8cdad6d89377b80efe710ef762b754bf20499c80cfbc6f7d277f45  apps/web/public/assets/aurora.svg
154ed5e1ac62187a68ae5e2ddb3acbc1ad0f0af5db4cb43053ac6ec6f9700247  apps/web/public/assets/life-os-mark.svg
1f07e8d426ecf3dc909ce7de5e7ceba6cc9f2687eb89cc84f89e965579414328  apps/web/public/assets/noise.svg
31ecab4d884a46a7fbd5276b000e995a57a73c1ac2a0254338c19036a8a31fab  apps/desktop/src-tauri/icons/icon.ico
```
