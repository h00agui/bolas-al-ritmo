# Bolas al ritmo

Vídeos verticales (TikTok, Reels, Shorts) de una o varias bolas que **tocan una canción**: caen por un circuito 3D de teclas de piano (o placas, barras, tambores y bumpers) colgado de una pared, bajan a saltos por plataformas en 2D, o rebotan dentro de un aro, y en cada choque suena la nota que toca. La música sale del MIDI, nota a nota, con el instrumento que elijas.

- **Web**: sube un MIDI o una canción (se convierte a MIDI en el navegador), ajusta y descarga el MP4. Todo se procesa en tu navegador; no se sube nada a ningún servidor.
- **Motor de render** (Node + ffmpeg): el mismo núcleo, para renders por lotes o desde la línea de comandos.

## Cómo se usa la web

1. **Música**. _Subir MIDI_ (lo más fiable) o _Subir canción_: MP3, M4A, WAV o un vídeo MP4. En la app de escritorio también vale un **enlace de YouTube** (descarga el audio con yt-dlp, que se baja solo la primera vez). La canción se convierte a MIDI con Basic Pitch; funciona mejor con piano, voz sola o un instrumento limpio. Con una mezcla completa (voz + batería) conviene subir la melodía como MIDI. Elige el tramo exacto con _Inicio_ y _Fin_ (o los campos mm:ss.d). Después:
   - Elige las **pistas** (las de percusión vienen desmarcadas).
   - **Qué notas**: _Melodía_ (una nota por choque, la más aguda), _Acordes_ (todas las notas simultáneas en el mismo choque) o _Bajo_.
   - **Empieza en** (toca el piano roll) y **Duración**; **Velocidad** para ralentizar o acelerar; **Separación mínima** para que la bola no tenga que chocar más rápido de lo que se ve bien.
2. **Sonido**: instrumento (piano, caja de música, marimba, 8-bit…), volumen, reverb, el **golpe de la bola** (un «toc» corto bajo cada nota, el toque ASMR de los vídeos de bolas musicales) y si las notas se dejan sonar o duran lo que dice el MIDI. El botón de reproducir suena en vivo.
3. **Escena**: modo _Circuito 3D_ (un marble run de pared de teclas de piano y carriles que se adapta al ritmo del MIDI: hileras de teclas en lo rápido, saltos horizontales a ritmo medio y carriles con curvas en U en lo lento; teclas de neón alineadas que se encienden del color de la nota, tuberías transparentes con reborde de neón cuya luz sigue a la bola (ondas, horquillas, rizos, hélices y vórtices según la música), canica de cristal configurable, estela, 15 fondos, teclas oscuras con neón o de madera, metal o color pastel, carriles de tubería o de alambre cromado, cámara frontal ladeada fija y suave, luz, pendiente, anchura, tamaños, resplandor), _Plataformas_ o _Aro_; colores por nota o por paleta, tamaños, gravedad, estela, chispas, fondo, textos (título, artista, tu @usuario), logo propio, nombre de las notas y contador.
4. **Compilación de tramos** (el formato que arrasa en las cuentas de bolas musicales: «¿Conoces estas canciones?», «¿Cuál suena mejor?»): cada tramo guarda su canción, su trozo (8–10 s, el estribillo), su instrumento y su aspecto. Carga una canción, elige el trozo y pulsa _Añadir la canción actual como tramo_; repite con 6–8 canciones (o usa _Comparativa de instrumentos_ para la misma melodía con varios instrumentos, un tramo por instrumento). Cada tramo lleva su número grande (o su nombre escrito a máquina), una pregunta fija arriba, fundido a blanco entre tramos, un cierre que pide comentarios y, si se quiere, bola, teclas y carriles distintos en cada tramo. _Ver_ carga un tramo en la vista previa (con sus rótulos) y _Actualizar_ guarda en él lo que haya en ese momento.
5. **Descargar**: _Crear vídeo MP4_ (1080×1920, 30 fps); con la compilación activada, el vídeo es la compilación entera. Después _Guardar MP4_ o, en el móvil, _Compartir…_ para mandarlo a TikTok. _Guardar proyecto_ deja un `.json` con todos los ajustes; _Descargar MIDI_ guarda la transcripción.

Navegadores: Chrome y Edge crean el MP4 en segundos (WebCodecs); el modo 3D tarda más (dibuja con la tarjeta gráfica fotograma a fotograma). Si al navegador le falta algún codificador, la web graba el vídeo en tiempo real (tarda lo que dura el vídeo; hay que quedarse en la pestaña). La conversión a MIDI usa la GPU si está disponible.

## Aplicación de escritorio (Windows)

La misma web empaquetada con Electron, sin navegador ni instalación de Node: abre archivos y guarda vídeos con diálogos normales de Windows y se actualiza sola.

- **Instalar**: descarga `Bolas-al-ritmo-Setup-<versión>.exe` de la página de [Releases](https://github.com/h00agui/bolas-al-ritmo/releases) y ejecútalo. Como el instalador no está firmado, Windows SmartScreen avisa la primera vez: _Más información → Ejecutar de todas formas_. También hay una versión portable (`-Portable-`) que no necesita instalación.
- **Actualizar**: la app comprueba al arrancar si hay una versión nueva en Releases, la descarga y la instala al cerrar. Arriba a la derecha hay una fila _Versión x · Buscar actualizaciones_ que enseña el estado (buscando, descargando con porcentaje, lista) y, cuando está descargada, un botón _Reiniciar e instalar_ (también en _Ayuda → Buscar actualizaciones_). La versión portable no se actualiza sola: su botón abre la página de descargas.
- **Publicar una versión nueva**: sube el número en `package.json`, haz commit y crea la etiqueta: `git tag v0.2.0 && git push origin main v0.2.0`. El workflow `release.yml` construye el instalador en un runner de Windows y lo publica en Releases (también se puede lanzar a mano desde la pestaña _Actions_; crea la etiqueta él mismo).
- **En desarrollo**: `npm run app` construye y abre la app; `npm run app:build` genera el instalador en `release/` (en Windows); `npm run test:app` la arranca sin pantalla y hace una captura.

## Desarrollo

Requisitos: Node 20 o superior; `ffmpeg` en el PATH para el motor y las pruebas.

```bash
npm install
npm run dev          # web en http://localhost:5173
npm test             # pruebas unitarias (MIDI, choques, sampler)
npm run build        # genera dist/ (web lista para publicar)
npm run test:e2e     # prueba de punta a punta en Chrome sin pantalla (necesita Chrome y la build)
node scripts/frames.mjs --times 1,5,10 [--export]   # capturas (y vídeo) de la vista previa 3D para revisar el aspecto
npm run lint         # ESLint + Prettier
```

### Motor de render

```bash
npm run render -- --midi cancion.mid --out video.mp4
npm run render -- --midi cancion.mid --mode ring --instrument caja-de-musica --title "Mi canción" --handle "@micuenta"
npm run render -- --midi cancion.mid --project proyecto.json --out video.mp4   # ajustes guardados desde la web
npm run render -- --midi cancion.mid --stills 1.5,10,20 --out revision          # fotogramas PNG para revisar
```

Opciones: `--mode platforms|ring` (el modo 3D se exporta desde la web o la app), `--instrument <id>` (ver `src/core/audio/catalog.js`), `--selection melody|chords|bass`, `--start`, `--duration`, `--speed`, `--min-gap`, `--title`, `--subtitle`, `--handle`, `--palette`, `--color-mode nota|paleta`.

## Cómo funciona

```
MIDI o canción ─► partitura (notas) ─► choques (cuándo y qué notas) ─► plan (dónde choca la bola)
                                            │                               │
                                            ▼                               ▼
                                   sampler (audio nota a nota)      dibujo de cada fotograma
                                            └──────────► MP4 ◄─────────────┘
```

1. **Partitura** (`src/core/midi/parse.ts`, `src/web/transcribe.ts`): `@tonejs/midi` lee los `.mid`; Basic Pitch (TensorFlow.js, en un worker) convierte el audio.
2. **Choques** (`src/core/music/hits.ts`): filtra pistas y alturas, agrupa acordes, elige melodía/acordes/bajo, aplica tramo, velocidad y separación mínima.
3. **Plan** (`src/core/modes/*.ts`): la canción manda _cuándo_ choca la bola; el planificador decide _dónde_. Para cada intervalo prueba cientos de destinos con gravedad y se queda con los rebotes creíbles (búsqueda en haz). En _Plataformas_, cada plataforma se inclina justo para que la bola salga hacia el siguiente destino; la cámara sigue el descenso.
4. **Audio** (`src/core/audio/sampler.ts`): cada choque toca sus notas con los samples del instrumento (envolvente, paneo por altura, reverb por convolución). El mismo código produce el audio de la exportación y del motor.
5. **Vídeo**: Canvas 2D estándar (`src/core/scene`), así que dibuja igual en el navegador y en Node. Exportación con WebCodecs + mp4-muxer en la web; fotogramas en bruto a ffmpeg en el motor.

## Añadir un modo visual

Un modo implementa la interfaz `Mode` de `src/core/modes/mode.ts`:

```ts
export const miModo: Mode<MiPlan> = {
  id: 'escalera',
  name: 'Escalera',
  description: '…',
  planKeys: [...COMMON_PLAN_KEYS, 'miAjuste'], // ajustes que obligan a recalcular el plan
  plan(hits, duration, style) {
    /* devuelve un objeto JSON con la trayectoria */
  },
  draw(ctx, t, plan, style, env) {
    /* dibuja el instante t en 1080×1920 */
  },
};
```

Regístralo en `src/core/modes/index.ts`. Si tiene ajustes propios, añádelos a `SceneStyle` (`src/core/scene/style.ts`), a `index.html` (con `data-mode="escalera"` para que solo se vean en ese modo) y a la tabla `CTLS` de `src/web/main.ts`. Ideas: telaraña (líneas entre choques), aros concéntricos que se rompen, varias bolas, espiral.

## Añadir un instrumento

Añade una entrada a `src/core/audio/catalog.js` con el nombre del instrumento General MIDI (lista en `https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/names.json`) y ejecuta `npm run instruments -- <id>`. El pack queda en `public/instruments/`.

## Publicar la web

**GitHub Pages** (gratis con el repositorio público): Settings → Pages → _Build and deployment_ → Source: **GitHub Actions**. A partir de ahí, cada push a `main` publica en `https://h00agui.github.io/bolas-al-ritmo/` (workflow `pages.yml`).

**Cloudflare Pages** (gratis, permite uso comercial, dominio propio):

- _Con el panel_: Workers & Pages → Create → Pages → Connect to Git → este repositorio. Build command `npm run build`, output `dist`. Cada push a `main` publica solo.
- _Con GitHub Actions_: añade los secretos `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` al repositorio y el workflow `deploy.yml` publica en cada push.

La web es estática (carpeta `dist/`), así que también vale cualquier otro hosting de archivos estáticos.

**Como artefacto de Claude** (para probarla sin instalar nada): `npm run build:artifact` genera `dist/` con rutas relativas y los binarios (`.pack`, `.bin`, `.mid`) en base64 con extensión `.txt`, que es lo que el servidor de artefactos puede servir (`src/web/b64assets.ts` los decodifica al vuelo); luego se publica la carpeta con la herramienta de artefactos. La exportación usa la capacidad `downloads` del artefacto para entregar el MP4.

## Estructura

```
src/core/        núcleo compartido (sin DOM): midi/, music/, audio/, modes/, scene/, project.ts
src/web/         la web (Vite): main.ts, audio.ts (reproducción), export.ts, transcribe.ts + worker, pianoroll.ts
src/cli/         motor de render en Node
src/node/        utilidades Node (ffmpeg, caché de instrumentos)
electron/        aplicación de escritorio: main.ts (ventana, protocolo app://, diálogos, actualizaciones), preload.ts
public/          instrumentos, modelo de transcripción (lo copia `npm run assets`), ejemplo, cabeceras
scripts/         build-instruments.mjs, sync-assets.mjs, make-demo.ts
tests/unit/      Vitest · tests/e2e/ Chrome sin pantalla
.github/         CI (lint, tipos, pruebas, build, e2e), despliegue web y publicación de la app
```

Licencia: privada (ver `LICENSE`). Componentes de terceros en `THIRD_PARTY.md`.
