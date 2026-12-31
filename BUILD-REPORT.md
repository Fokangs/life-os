# Informe de compilación (31-12-2026)

Entorno: Linux x86_64, Node 22.24.0, npm 10.9.9. Sin Rust ni Windows.

## Ejecutado y superado
- Código original: `npm install`, `npm run build`.
- Tras los cambios: `npm ci`, `npm run desktop:prepare`, `npm run test:assets` (5 assets).
- API empaquetada: health 200, simulate 200, CORS permite Tauri y no otro origen, se cierra al cerrarse stdin.

## NO ejecutado
Compilación de Rust, `desktop:dev`, `desktop:build`, instaladores, app instalada y revisión visual.

## Obtener el instalador
En GitHub: sube el repositorio (con `.github`) y ejecuta el workflow "Windows installer"; descarga `life-os-windows`.

En Windows (Node 22, Rust stable, C++ Build Tools, WebView2), PowerShell:

    npm.cmd ci
    npm.cmd run desktop:dev
    npm.cmd run desktop:build

Salida esperada: `apps/desktop/src-tauri/target/release/bundle/{nsis,msi}/`.

## Correcciones
- `apps/desktop` añadido a los workspaces (el CLI de Tauri no se instalaba).
- API como sidecar, solo en 127.0.0.1, CORS restringido, datos en la carpeta de datos de la app.
- CSP, iconos, comprobación de assets y workflow de Windows.

## IA y tema
- IA configurable en Settings (URL, modelo, clave): publicaciones al pulsar "Advance day", respuesta en WhatsApp y /api/ai/decide.
- Probado con un proveedor simulado local, no con uno real.
- Tema claro (`light.css`, generado con `python3 scripts/light-theme.py`); captura revisada de la pantalla principal.

## Subir a GitHub
Crea un repositorio vacío y, dentro de la carpeta descomprimida:

    git init
    git add .
    git commit -m "LIFE OS 0.3.0"
    git branch -M main
    git remote add origin https://github.com/TU_USUARIO/life-os.git
    git push -u origin main

Luego: pestaña Actions > Windows installer > descarga `life-os-windows`.

## Pendiente
- Skeletons, toasts y animación de salida de modales; revisión de accesibilidad y responsive.
- Correo, Instagram, etc. son simulados. La IA no actúa en ellos ni en segundo plano.
- La clave se guarda sin cifrar en la carpeta de datos. El puerto 4000 debe estar libre.
- Sin firma digital: SmartScreen mostrará un aviso.
