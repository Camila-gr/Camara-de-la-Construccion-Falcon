/* =========================================================
   Panel Administrador — Cámara de la Construcción Falcón

   EJECUTAR UNA SOLA VEZ en Supabase:
   Dashboard -> SQL Editor -> New query -> pegar todo -> Run.

   Qué hace:
   1. Crea la tabla pública panel_admins (quién puede entrar al panel).
   2. Crea la función es_panel_admin(), que responde si el usuario
      autenticado actual está en esa tabla.
   3. Habilita RLS y otorga al rol "authenticated" y solo para
      administradores, en:
        - agremiados
        - convenios_censo
        - programas_diagnosticos
        - programas_postulaciones
      los permisos de lectura (SELECT), edición (UPDATE) y
      eliminación (DELETE) que usa el panel.
   El público (anon) sigue sin poder leer ni modificar nada:
   los formularios del sitio continúan escribiendo por RPC.

   Es idempotente: se puede volver a ejecutar sin romper nada.
   ========================================================= */

/* ---------- 1. Tabla de administradores ---------- */
create table if not exists public.panel_admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  correo     text,
  nombre     text,
  creado_en  timestamptz not null default now()
);

alter table public.panel_admins enable row level security;

grant select on public.panel_admins to authenticated;
revoke all on public.panel_admins from anon;

/* ---------- 2. Verificación de administrador ---------- */
create or replace function public.es_panel_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.panel_admins a where a.user_id = auth.uid()
  );
$$;

revoke all on function public.es_panel_admin() from public;
grant execute on function public.es_panel_admin() to authenticated;

/* Cada administrador solo puede leer su propia fila */
drop policy if exists panel_admins_lectura_propia on public.panel_admins;
create policy panel_admins_lectura_propia
  on public.panel_admins
  for select
  to authenticated
  using (user_id = auth.uid());

/* ---------- 3. Lectura de los formularios ---------- */
do $$
declare
  tabla text;
  tablas text[] := array[
    'agremiados',
    'convenios_censo',
    'programas_diagnosticos',
    'programas_postulaciones'
  ];
begin
  foreach tabla in array tablas loop
    if to_regclass('public.' || tabla) is null then
      raise notice 'Aviso: la tabla public.% no existe, se omite.', tabla;
      continue;
    end if;

    execute format('alter table public.%I enable row level security', tabla);
    execute format('revoke all on public.%I from anon', tabla);
    execute format('grant select on public.%I to authenticated', tabla);

    execute format('drop policy if exists panel_admin_lectura on public.%I', tabla);
    execute format(
      'create policy panel_admin_lectura on public.%I for select to authenticated using (public.es_panel_admin())',
      tabla
    );
  end loop;
end $$;

/* ---------- 4. Edición y eliminación desde el panel ---------- */
do $$
declare
  tabla text;
  tablas text[] := array[
    'agremiados',
    'convenios_censo',
    'programas_diagnosticos',
    'programas_postulaciones'
  ];
begin
  foreach tabla in array tablas loop
    if to_regclass('public.' || tabla) is null then
      raise notice 'Aviso: la tabla public.% no existe, se omite.', tabla;
      continue;
    end if;

    execute format('grant update, delete on public.%I to authenticated', tabla);

    execute format('drop policy if exists panel_admin_edicion on public.%I', tabla);
    execute format(
      'create policy panel_admin_edicion on public.%I for update to authenticated ' ||
      'using (public.es_panel_admin()) with check (public.es_panel_admin())',
      tabla
    );

    execute format('drop policy if exists panel_admin_eliminacion on public.%I', tabla);
    execute format(
      'create policy panel_admin_eliminacion on public.%I for delete to authenticated using (public.es_panel_admin())',
      tabla
    );
  end loop;
end $$;

      insert into public.panel_admins (user_id, correo, nombre)
      select id, email, 'Administrador'
      from auth.users
      where email = 'cvconstruccionfalcon@gmail.com'
      on conflict (user_id) do nothing;

