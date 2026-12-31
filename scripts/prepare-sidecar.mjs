// Bundles the API into one file and copies this Node runtime as a Tauri sidecar.
import { build } from 'esbuild';
import { copyFileSync, mkdirSync } from 'node:fs';
const base = 'apps/desktop/src-tauri';
const arch = { x64: 'x86_64', arm64: 'aarch64' }[process.arch];
const os = { win32: 'pc-windows-msvc', linux: 'unknown-linux-gnu', darwin: 'apple-darwin' }[process.platform];
if (!arch || !os) throw new Error('Unsupported platform');
mkdirSync(`${base}/binaries`, { recursive: true });
copyFileSync(process.execPath, `${base}/binaries/lifeos-node-${arch}-${os}${process.platform === 'win32' ? '.exe' : ''}`);
await build({ entryPoints: ['apps/api/src/index.ts'], bundle: true, platform: 'node', target: 'node22', format: 'cjs', outfile: `${base}/resources/api.cjs` });
