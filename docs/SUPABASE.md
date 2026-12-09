# Supabase

## Crear el proyecto

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En Project Settings → API copia la URL y la clave publicable o `anon`.
3. Copia también la clave `service_role`. Va solo en el servidor.
4. Abre el SQL Editor y ejecuta el archivo `supabase/migrations/20261201120000_init.sql` completo.
5. Comprueba que existen los buckets privados `media` e `incoming`. La migración los crea. Si el proyecto rechaza el `insert` en `storage.buckets`, créalos a mano como privados, con los MIME y tamaños descritos en `docs/MEDIA.md`, y vuelve a ejecutar solo las políticas de `storage.objects` si faltaron.

## Perfil: apellido y foto

Si el proyecto ya se creó con la migración inicial, ejecuta también `supabase/migrations/20261202221000_profile_details.sql` en el SQL Editor. Añade el apellido y la foto. Sin ese paso, guardar el perfil responde que falta actualizar la base.

## Color de la carta

Ejecuta `supabase/migrations/20261209155000_letter_paper.sql` en el SQL Editor. Añade el color del papel. Sin ese paso, guardar un mensaje responde que falta actualizar la base. Las cartas que ya existan quedan en marfil.

## Buzón de sugerencias

Ejecuta `supabase/migrations/20261209170000_support_tickets.sql` en el SQL Editor. Crea los tickets privados entre participantes y administración. Sin ese paso, el buzón responde que falta actualizar la base. Vivi no entra a ese canal.

## Auth

En Authentication → URL configuration:

- Site URL: la dirección donde corre la aplicación, por ejemplo `http://localhost:3000` o la URL de Netlify.
- Redirect URLs:
  - `http://localhost:3000/auth/callback`
  - `https://tu-sitio.netlify.app/auth/callback`

Deja activado el proveedor de correo y contraseña. La confirmación de correo puede quedarse activa: el registro avisa que hay que revisar el correo y `/auth/callback` cambia el código por una sesión.

En Authentication → Email templates, los enlaces deben apuntar a `{{ .RedirectTo }}` o incluir `{{ .SiteURL }}/auth/callback`. El valor `emailRedirectTo` de la aplicación ya manda a `/auth/callback`.

## Primera cuenta de administración y la de Vivi

El registro siempre crea el rol `participant`. Nadie puede elegirse administrador ni Vivi desde el navegador. El trigger ignora cualquier rol que venga en los metadatos del usuario.

1. Regístrate con tu correo.
2. Regístrate con el correo de Vivi, o pide que lo haga ella.
3. En el SQL Editor, como `postgres`:

```sql
update public.profiles
set role = 'admin'
where email = 'tu-correo@ejemplo.com';

update public.profiles
set role = 'vivi'
where email = 'vivi@ejemplo.com';
```

El trigger permite ese cambio porque lo ejecuta `postgres`, no un participante. Después, un administrador activo puede cambiar roles desde `/admin/usuarios`. Solo puede haber una Vivi activa.

Cierra sesión y vuelve a entrar para que la aplicación lea el perfil nuevo.

## Qué protege la base

- RLS activado y forzado en todas las tablas de la aplicación.
- Un participante solo ve, edita y borra sus mensajes y archivos.
- Vivi solo lee mensajes `published` y sus archivos `ready`. No ve borradores ni mensajes ocultos.
- Un mensaje publicado aparece para Vivi sin aprobación.
- Administración puede leer y moderar. Ocultar pasa el mensaje a `hidden`. Restaurar lo devuelve a `published`.
- El autor no puede cambiar `author_id`, asignarse `hidden` ni republicar un mensaje oculto. Tampoco tiene permiso de columna para cambiar `role`, `status` o `email`.
- Las funciones `security definer` viven con `search_path` vacío, comprueban `auth.uid()` y no se pueden ejecutar como `anon`.
- `rate_limit_events` no tiene políticas ni permisos para el navegador. Solo lo escribe el servidor con la clave de servicio.
- Storage no entrega la carpeta de otra persona. Las URLs de Vivi se firman en el servidor.

La clave `service_role` solo se importa desde `lib/supabase/admin.ts`, que usa `server-only`.
