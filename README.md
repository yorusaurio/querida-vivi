# Querida Vivi

Espacio privado para que personas cercanas a Viviana le dejen cartas, fotos y videos. Cada quien ve solo lo suyo. Lo publicado llega a Vivi al momento, sin una cola de aprobación.

## Stack

- Next.js 16 (App Router, Cache Components) y React 19
- TypeScript estricto
- Tailwind CSS 4
- Supabase: Postgres, Auth, Storage y RLS
- Zod y React Hook Form
- Lucide
- Compresión de fotos en el navegador y, como referencia de pruebas, `sharp`
- Video en el navegador con Mediabunny / WebCodecs, y un worker con FFmpeg
- Vitest, Testing Library y Playwright

## Requisitos

- Node.js 20.9 o superior
- Un proyecto de Supabase

## Puesta en marcha

```bash
npm install
cp .env.example .env.local
```

En Windows PowerShell: `Copy-Item .env.example .env.local`.

Completa `.env.local` y sigue [docs/SUPABASE.md](docs/SUPABASE.md) para crear las tablas, las políticas y las cuentas de administración y de Vivi. Los límites y el video están en [docs/MEDIA.md](docs/MEDIA.md).

```bash
npm run dev
```

Abre `http://localhost:3000`.

## Scripts

| Comando | Uso |
|---|---|
| `npm run dev` | Desarrollo |
| `npm run build` | Producción |
| `npm run lint` | ESLint |
| `npm test` | Pruebas unitarias y de componente |
| `npm run test:e2e` | Playwright contra el servidor de desarrollo |
| `npm run media-worker` | Cola de videos que el navegador no pudo preparar |

## Rutas

- `/` inicio
- `/registro`, `/login`, `/recuperar-contrasena`, `/restablecer-contrasena`
- `/mis-mensajes`, `/mis-mensajes/nuevo`, `/mis-mensajes/[id]`
- `/vivi`, `/vivi/mensajes/[id]`
- `/admin`, `/admin/usuarios`, `/admin/mensajes`, `/admin/reportes`
- `/perfil`

El proxy refresca la sesión. Cada página privada vuelve a comprobar el perfil, y las operaciones sensibles también. Una cuenta suspendida termina en `/cuenta-suspendida` y la base rechaza sus escrituras.

## Variables

| Variable | Dónde |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Navegador y servidor |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Navegador |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo servidor |

## Netlify

1. Importa el repositorio. `netlify.toml` usa Node 22 y `@netlify/plugin-nextjs`.
2. Define las tres variables de entorno. Los correos de confirmación usan la dirección desde la que la persona se registró.
3. En Supabase, añade `https://tu-sitio.netlify.app/auth/callback` a las redirect URLs.
4. El worker de video no corre dentro de Netlify. Déjalo en una computadora o un proceso aparte con `npm run media-worker` mientras haya videos en cola. Si el navegador de la persona puede transcodificar, no hace falta esperar al worker.

No depende de funciones exclusivas de Vercel.

## Decisiones

- El rol sale de `profiles`, nunca de `user_metadata`.
- Los estados de un mensaje son `draft`, `published` y `hidden`.
- Los identificadores son UUID porque tienen que coincidir con Supabase Auth. El volumen previsto no justifica otra clave.
- Las fotos se comprimen en el dispositivo para no mandar 50 MB a una función. El worker de video existe porque un video de 500 MB no debe procesarse en una Server Action.
- No hay muro público ni música.

## Pruebas

`npm test` cubre acceso, validación, el SQL de RLS, la compresión de imágenes con `sharp` y la transcodificación con FFmpeg. `npm run test:e2e` cubre el inicio, la redirección de rutas privadas y la validación visible del registro.

Esas pruebas no levantan un proyecto Supabase remoto. Las políticas se revisan sobre la migración y se aplican cuando ejecutas el SQL en el proyecto. No afirmes que un mensaje real llegó a Vivi hasta haber creado las cuentas y publicado uno.
