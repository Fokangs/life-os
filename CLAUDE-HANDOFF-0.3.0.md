# LIFE OS — Claude implementation & Windows EXE handoff

## Objetivo

Convertir **este repositorio completo** en una aplicación Windows instalable (`.exe`) de LIFE OS, manteniendo intactos y funcionales todos los recursos existentes: interfaz React, estilos, fuentes, iconos, SVG, imágenes, animaciones CSS, transiciones, componentes, datos y lógica. No reconstruir la interfaz desde cero ni reemplazarla por una plantilla genérica.

La versión visual 0.3.0 introduce una dirección Apple-inspired: jerarquía tipográfica de sistema, superficies translúcidas, iluminación ambiental, microinteracciones, transiciones suaves, profundidad y soporte `prefers-reduced-motion`.

## Reglas obligatorias de preservación

1. Antes de editar, inspecciona el repositorio completo y crea un inventario de archivos y recursos.
2. No elimines, renombres ni muevas assets sin actualizar todas sus referencias y demostrar que siguen cargando.
3. Mantén `apps/web/public/assets/aurora.svg` y `apps/web/public/assets/noise.svg`; se usan desde CSS con rutas `/assets/...` y deben quedar incluidas en el build de Vite.
4. Conserva los estilos de `apps/web/src/style.css`, incluidos keyframes, estados hover/active/focus, efectos de glass, iluminación y media queries. Puedes refactorizar a módulos CSS si verificas equivalencia visual y funcional.
5. No uses URLs de fuentes remotas como dependencia de ejecución. La interfaz usa una pila de fuentes de sistema compatible con SF Pro cuando está instalada, con fallbacks locales. No redistribuyas fuentes propietarias de Apple. Si se añade una fuente, debe tener licencia redistribuible y quedar guardada localmente con su licencia.
6. Mantén iconos Lucide como dependencias del proyecto y no sustituyas iconos por emojis.
7. No aplanes animaciones en imágenes, no conviertas SVG en PNG innecesariamente y no elimines transparencias.
8. Evita dependencias CDN para que el `.exe` funcione sin conexión a Internet en su capa visual.
9. No afirmes que algo funciona sin compilarlo y probarlo. Documenta cualquier parte aún simulada o pendiente.
10. No cambies la identidad visual: LIFE OS, fondo oscuro, acento lima, superficies grafito, tipografía limpia y estética premium discreta.

## Stack actual

- Monorepo npm workspaces.
- Frontend: React 19, TypeScript, Vite 6, lucide-react.
- API: Node.js / TypeScript en `apps/api`.
- Desktop shell: Tauri 2 / Rust en `apps/desktop/src-tauri`.
- Mobile scaffold: Expo / React Native en `apps/mobile`.
- Web build output: `apps/web/dist`.
- Configuración Tauri actual: `apps/desktop/src-tauri/tauri.conf.json`.

## Trabajo solicitado

### A. Acabado visual completo

- Revisa cada pantalla, estado, modal, lista, tarjeta, navegación y control.
- Aplica una experiencia coherente inspirada en los principios de interfaz de Apple, sin copiar logos, recursos propietarios ni pantallas exactas.
- Implementa transiciones de navegación y entrada/salida de vistas, animación de modales, feedback de botones, estados de carga, skeletons, empty states, toast/alertas, hover/focus, cambios de pestaña y notificaciones.
- Usa easing natural (`cubic-bezier`) y duraciones moderadas. Evita animar grandes superficies constantemente.
- Mantén la iluminación ambiental sutil: gradientes radiales, sombras suaves, bordes translúcidos, reflejos discretos y glassmorphism legible.
- Asegura contraste, foco visible, teclado, touch targets y accesibilidad.
- Respeta `prefers-reduced-motion`.
- Añade tema claro y oscuro de forma real, con tokens centralizados, manteniendo oscuro como tema inicial.
- Crea iconos de app y recursos de marca en formatos adecuados para Windows/Tauri, manteniendo un SVG maestro editable. No uses assets de Apple.
- Comprueba responsive en 1440px, 1024px, 768px, 390px y 320px.

### B. Convertir a aplicación Windows

Usa Tauri 2 como empaquetador de escritorio. No uses Electron salvo que exista una incompatibilidad demostrada y documentada.

- Configura `tauri.conf.json` para producto, identificador, ventana, CSP, iconos y bundle.
- Asegura que `frontendDist` apunte a `../../web/dist` desde `apps/desktop/src-tauri`.
- `beforeBuildCommand` debe compilar el frontend de forma reproducible.
- Añade scripts npm claros en raíz: `desktop:dev`, `desktop:build`, `desktop:build:msi` si procede y `web:build`.
- Genera los iconos de Tauri desde un asset maestro de LIFE OS (incluye `.ico` para Windows y PNGs requeridos). Mantén el original SVG dentro del repositorio.
- Empaqueta todos los recursos estáticos locales referenciados por el frontend.
- La aplicación debe arrancar sin servidor Vite de desarrollo. El bundle de producción debe usar `frontendDist`.
- Si la API Node se necesita en runtime, diseña su distribución como sidecar de Tauri o servicio local empaquetado, con binarios/configuración incluidos y arranque/parada controlados. No dejes la app dependiendo de que el usuario ejecute manualmente dos terminales. No expongas claves de IA en el frontend ni en el ejecutable.
- Si el backend aún no está listo para empaquetarse como sidecar, crea un modo de ejecución documentado y honesto; no simules que el `.exe` es autocontenido.
- Configura instalador Windows (NSIS y/o MSI) y build portable si es viable.
- Firma digital solo si se proporcionan certificados; nunca inventes firma o publisher.

### C. Integridad de recursos y assets

Crea `docs/ASSET-MANIFEST.md` que enumere:
- ruta del asset;
- tipo/formato;
- dónde se usa;
- si se copia al bundle;
- licencia/origen;
- comprobación de integridad.

Añade una prueba de build que falle si faltan los SVG/imagenes/fonts locales usados por CSS o HTML. Verifica el contenido de `apps/web/dist/assets` tras el build y comprueba que los assets están referenciados correctamente.

### D. Calidad y pruebas

Ejecuta y documenta:
- instalación limpia con `npm ci` (si hay lockfile; si no, genera y revisa `package-lock.json`);
- `npm run build`;
- pruebas unitarias e integración disponibles;
- smoke test de API;
- arranque de Tauri en modo desarrollo;
- empaquetado Release de Windows en un entorno Windows con Rust y WebView2 instalados;
- apertura del instalador y arranque de la app instalada;
- verificación visual de que fuentes, SVG, iconos, sombras y animaciones siguen presentes.

No marques un test como superado si no se ha ejecutado realmente. Si el entorno actual no es Windows, prepara los comandos y deja claramente indicado qué paso debe ejecutarse en Windows.

## Comandos objetivo para Windows

En PowerShell, para evitar el error de política de scripts que bloquea `npm.ps1`, usa `npm.cmd`:

```powershell
npm.cmd install
npm.cmd run build
npm.cmd run desktop:dev
npm.cmd run desktop:build
```

Para una instalación reproducible, una vez generado y comprobado `package-lock.json`:

```powershell
npm.cmd ci
npm.cmd run desktop:build
```

Los instaladores finales deben quedar en la carpeta de salida de Tauri, normalmente bajo `apps/desktop/src-tauri/target/release/bundle/` (comprueba la ruta real y no la supongas).

## Entregables que debes devolver

1. Repositorio completo actualizado, no solo un `.exe`.
2. ZIP del repositorio con código fuente, recursos, SVG, iconos, documentación y configuración.
3. Instalador Windows `.exe` y/o `.msi` real, solo si se pudo compilar en Windows.
4. `BUILD-REPORT.md` con versiones de herramientas, comandos ejecutados, resultados, advertencias y rutas exactas de artefactos.
5. `ASSET-MANIFEST.md` con inventario de recursos.
6. Instrucciones cortas para ejecutar en desarrollo y crear futuras builds.

## Criterio de aceptación

La entrega solo está completa cuando el instalador abre LIFE OS como aplicación de escritorio, la interfaz se ve igual que en el build web, todas las animaciones/transiciones/recursos están presentes, no depende de URLs externas para renderizar el diseño y las funciones que requieren backend están conectadas o identificadas claramente como pendientes. El ZIP fuente debe permitir reconstruir la aplicación sin perder assets.

**Empieza auditando y compilando el repositorio tal como está. Después corrige errores de base, completa el diseño, empaqueta Tauri y prueba. No borres funcionalidades existentes para conseguir una compilación rápida.**
