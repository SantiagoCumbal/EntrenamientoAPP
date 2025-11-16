# EntrenamientoAPP (Expo + Supabase + Clean Architecture)

Aplicación móvil para gestionar rutinas de entrenamiento entre entrenadores y usuarios. Incluye autenticación, roles, asignación de rutinas, registro de progreso con fotos (Storage) y chat en tiempo real (Realtime).

## Requisitos

- Node 18+
- Expo CLI
- Cuenta de Supabase

## Variables de entorno

Crea un archivo `.env` en la raíz basado en `.env.example` (sin espacios alrededor de `=`):

```
EXPO_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anon
```

## Esquema de base de datos (SQL)

Ejecuta en Supabase (SQL Editor). Activa RLS y crea políticas mínimas según tus necesidades.

```sql
-- Tabla de usuarios (perfil con rol)
create table if not exists public.usuarios (
   id uuid primary key references auth.users(id) on delete cascade,
   email text not null unique,
   nombre text,
   rol text not null check (rol in ('entrenador','usuario')),
   created_at timestamp with time zone default now()
);

alter table public.usuarios enable row level security;

-- Tabla de rutinas
create table if not exists public.rutinas (
   id uuid primary key default gen_random_uuid(),
   titulo text not null,
   descripcion text,
   entrenador_id uuid not null references public.usuarios(id) on delete cascade,
   created_at timestamp with time zone default now()
);

alter table public.rutinas enable row level security;

-- Planes de entrenamiento (ejercicios) por rutina
create table if not exists public.planes_entrenamiento (
   id uuid primary key default gen_random_uuid(),
   rutina_id uuid not null references public.rutinas(id) on delete cascade,
   nombre text not null,
   descripcion text,
   video_url text,
   created_at timestamp with time zone default now()
);

alter table public.planes_entrenamiento enable row level security;

-- Asignaciones de rutinas a usuarios
create table if not exists public.asignaciones (
   id uuid primary key default gen_random_uuid(),
   entrenador_id uuid not null references public.usuarios(id) on delete cascade,
   usuario_id uuid not null references public.usuarios(id) on delete cascade,
   rutina_id uuid not null references public.rutinas(id) on delete cascade,
   created_at timestamp with time zone default now()
);

alter table public.asignaciones enable row level security;

-- Progreso del usuario
create table if not exists public.progreso (
   id uuid primary key default gen_random_uuid(),
   usuario_id uuid not null references public.usuarios(id) on delete cascade,
   rutina_id uuid not null references public.rutinas(id) on delete cascade,
   fecha date not null,
   notas text,
   foto_url text,
   created_at timestamp with time zone default now()
);

alter table public.progreso enable row level security;

-- Mensajes (chat 1 a 1)
create table if not exists public.mensajes (
   id uuid primary key default gen_random_uuid(),
   contenido text not null,
   sender_id uuid not null references public.usuarios(id) on delete cascade,
   receiver_id uuid not null references public.usuarios(id) on delete cascade,
   created_at timestamp with time zone default now()
);

alter table public.mensajes enable row level security;
```

Políticas sugeridas (ejemplos básicos, ajusta a tu caso):

```sql
-- usuarios: cada quien ve su propio perfil
create policy "select own profile" on public.usuarios for select using (auth.uid() = id);
create policy "upsert own profile" on public.usuarios for insert with check (auth.uid() = id);
create policy "update own profile" on public.usuarios for update using (auth.uid() = id);

-- rutinas: entrenador creador puede CRUD; otros pueden select si están asignados (simplificado: select pública)
create policy "rutinas select all" on public.rutinas for select using (true);
create policy "rutinas by owner" on public.rutinas for all using (auth.uid() = entrenador_id) with check (auth.uid() = entrenador_id);

-- planes: select todos, modificar si dueño de la rutina
create policy "planes select all" on public.planes_entrenamiento for select using (true);
create policy "planes by owner" on public.planes_entrenamiento for all using (
   exists(select 1 from public.rutinas r where r.id = rutina_id and r.entrenador_id = auth.uid())
) with check (
   exists(select 1 from public.rutinas r where r.id = rutina_id and r.entrenador_id = auth.uid())
);

-- asignaciones: entrenador ve/crea las suyas; usuario ve las suyas
create policy "asignaciones trainer" on public.asignaciones for all using (auth.uid() = entrenador_id) with check (auth.uid() = entrenador_id);
create policy "asignaciones user select" on public.asignaciones for select using (auth.uid() = usuario_id);

-- progreso: cada usuario CRUD de su progreso
create policy "progreso by user" on public.progreso for all using (auth.uid() = usuario_id) with check (auth.uid() = usuario_id);

-- mensajes: cada quien ve y escribe sus mensajes
create policy "mensajes select" on public.mensajes for select using (auth.uid() in (sender_id, receiver_id));
create policy "mensajes insert" on public.mensajes for insert with check (auth.uid() = sender_id);
```

## Storage

Crea los buckets:
- `fotos-progreso` (Public o Private)
- `videos-ejercicios` (Public o Private)

En Storage, habilita acceso público o firma URLs según tus requisitos.

Notas sobre videos (Planes):
- En la pantalla `Planes`, el entrenador puede seleccionar un archivo de video local para un ejercicio y, al presionar "Guardar", el video se sube automáticamente al bucket `videos-ejercicios`. No se requiere presionar un botón adicional.
- Si en lugar de archivo local pegas una `URL de video (opcional)`, no se sube nada y se usa esa URL tal cual.
- Dependencias usadas: `expo-document-picker` (selección del archivo) y `expo-web-browser` (abrir el enlace del video desde el listado).

## Realtime

En Supabase > Realtime, habilita el esquema `public` y las tablas `mensajes` para cambios `INSERT`.

## Ejecutar

```powershell
npm install
npx expo start
```

## Funcionalidades

- Autenticación: login/registro con roles (entrenador/usuario).
- Rutinas: entrenador crea/borra; usuario ve asignadas.
- Planes: entrenador añade planes a sus rutinas; si elige un video local, se sube automáticamente a Storage al guardar.
- Progreso: usuario registra fecha, notas y foto (Storage).
- Chat: mensajes en tiempo real (Realtime) 1:1 por email del receptor.

## Estructura (Clean Architecture)

- `src/domain`: modelos y casos de uso.
- `src/data/services`: cliente de Supabase.
- `src/presentation`: hooks reutilizables.
- `app`: UI con Expo Router.
