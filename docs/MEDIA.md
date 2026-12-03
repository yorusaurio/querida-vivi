# Medios

Querida Vivi prepara las fotografías en el navegador y los videos de dos maneras: en el navegador cuando el dispositivo puede, y en un worker con FFmpeg cuando no.

## Límites

Están en `lib/media/limits.ts`. La base de datos repite los tamaños de salida en `register_ready_attachment` y `create_video_job` (`supabase/migrations/20261201120000_init.sql`). Si cambias un límite, actualiza los dos sitios.

| | Entrada | Salida |
|---|---|---|
| Fotografía | 50 MB, JPEG, PNG, WebP, HEIC/HEIF | lado mayor 2560 px, calidad inicial 85%, máximo 10 MB, 10 por mensaje |
| Video | 500 MB, 3 minutos, MP4, MOV, WebM | MP4, H.264, AAC, máximo 1920×1080 y 100 MB, 1 por mensaje |

Una fotografía que ya es más pequeña no se amplía. Si tiene transparencia, la salida es WebP. Si no, JPEG. Si después de bajar la calidad sigue por encima de 10 MB, la persona ve un mensaje para probar otra imagen.

El bitrate del video se calcula para caber en 100 MB según la duración, con un techo de 8 Mbps y un suelo de 450 kbps. FFmpeg, en el worker, reintenta con CRF 23, 28 y 32.

## Fotografías

En el navegador, `lib/media/browser.ts`:

1. Si el archivo es HEIC o HEIF, `heic2any` lo convierte a JPEG.
2. `createImageBitmap` aplica la orientación de la foto.
3. Un canvas reduce la resolución si hace falta y exporta WebP o JPEG.

En Node, `lib/media/node-pipeline.ts` hace el mismo criterio con `sharp` y, para HEIC, `heic-convert`. Las pruebas de `tests/images.test.ts` ejecutan esta ruta. Es la referencia de calidad, orientación y transparencia. El navegador no pasa por `sharp`: Netlify no puede recibir archivos de 50 MB en una función.

## Videos

La interfaz no se bloquea con un modal. Mientras el video se prepara se puede seguir editando el texto. Hay una barra de progreso cuando el navegador informa el avance.

### En el navegador

`lib/media/browser.ts` usa [Mediabunny](https://mediabunny.dev/) y WebCodecs:

- contenedor MP4 con `faststart` en memoria
- video AVC/H.264
- audio AAC a 128 kbps
- resolución contenida en 1920×1080, sin ampliar
- recorte si dura más de 3 minutos

Si el navegador no puede codificar, el archivo original se sube al bucket privado `incoming` y queda un trabajo `pending`. La persona puede seguir usando la plataforma. El mensaje dice que el video quedó en preparación.

### Worker

`scripts/media-worker.ts` usa la misma transcodificación de `lib/media/node-pipeline.ts`, con el binario de `ffmpeg-static` (FFmpeg, libx264 y AAC). No uses una Server Action, una Route Handler ni una Edge Function para esto: un video de varios minutos no cabe en el tiempo de una función de Netlify.

```bash
npm install
npm run media-worker
```

El comando lee `.env.local`. Necesita `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`. Revisa la cola cada 5 segundos, descarga el original, transcodifica, sube el MP4 al bucket `media`, marca el adjunto como `ready` y borra el original. Si falla, el adjunto queda en `failed` y la persona puede pulsar Reintentar.

También borra archivos de `incoming` con más de 24 horas. No conservamos el original después de una transcodificación correcta.

No hay un servicio de pago externo. El costo es el de la máquina donde dejes el worker (tu computadora o un proceso pequeño) más el almacenamiento de Supabase. Mediabunny no tiene costo de licencia más allá de su uso bajo MPL-2.0.

## Almacenamiento

Buckets privados:

- `media`: archivos ya preparados. Límite del bucket 100 MB.
- `incoming`: originales en espera. Límite del bucket 500 MB.

Las rutas son `{usuario}/{mensaje}/{archivo}`. Las políticas de Storage solo dejan leer, subir y borrar dentro de la carpeta del propio usuario. Vivi y administración reciben URLs firmadas de 30 minutos, generadas en el servidor después de comprobar que la fila es visible por RLS. No hay URLs públicas permanentes.

En el plan de Supabase, el límite global de subida puede ser menor que 500 MB. Si un video original no entra, súbelo ya preparado o revisa el límite en Storage Settings. Las fotografías salen del navegador por debajo de 10 MB.

Los videos usan `preload="none"` y no se reproducen solos. Las fotos usan carga diferida.
