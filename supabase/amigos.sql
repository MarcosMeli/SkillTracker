-- SkillTracker · Modo amigos (seguir el progreso de un compañero y retarse).
-- Ejecutar una vez en Supabase › SQL Editor, después de schema.sql.

-- Perfil público opcional: solo lo ven tus amigos.
create table if not exists public.perfiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  codigo text unique not null,
  nombre text not null check (char_length(nombre) between 1 and 40),
  resumen jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

-- Amistades (se guardan en los dos sentidos).
create table if not exists public.amistades (
  user_id uuid not null references auth.users (id) on delete cascade,
  amigo_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, amigo_id)
);

-- Retos entre amigos: llegar a un nivel/marca de una skill antes de una fecha.
create table if not exists public.retos (
  id uuid primary key default gen_random_uuid(),
  de uuid not null default auth.uid() references auth.users (id) on delete cascade,
  para uuid not null references auth.users (id) on delete cascade,
  skill_id text not null,
  nivel int not null,
  meta int not null,
  hasta date,
  mensaje text check (char_length(mensaje) <= 140),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aceptado', 'rechazado', 'cerrado')),
  created_at timestamptz not null default now()
);

alter table public.perfiles enable row level security;
alter table public.amistades enable row level security;
alter table public.retos enable row level security;

drop policy if exists "ver mi perfil y el de mis amigos" on public.perfiles;
create policy "ver mi perfil y el de mis amigos" on public.perfiles for select to authenticated using (
  user_id = auth.uid()
  or exists (select 1 from public.amistades a where a.user_id = auth.uid() and a.amigo_id = perfiles.user_id)
);
drop policy if exists "crear mi perfil" on public.perfiles;
create policy "crear mi perfil" on public.perfiles for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "actualizar mi perfil" on public.perfiles;
create policy "actualizar mi perfil" on public.perfiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "borrar mi perfil" on public.perfiles;
create policy "borrar mi perfil" on public.perfiles for delete to authenticated using (user_id = auth.uid());

drop policy if exists "ver mis amistades" on public.amistades;
create policy "ver mis amistades" on public.amistades for select to authenticated using (user_id = auth.uid() or amigo_id = auth.uid());
drop policy if exists "borrar mis amistades" on public.amistades;
create policy "borrar mis amistades" on public.amistades for delete to authenticated using (user_id = auth.uid() or amigo_id = auth.uid());

drop policy if exists "ver mis retos" on public.retos;
create policy "ver mis retos" on public.retos for select to authenticated using (auth.uid() in (de, para));
drop policy if exists "retar a un amigo" on public.retos;
create policy "retar a un amigo" on public.retos for insert to authenticated with check (
  de = auth.uid() and exists (select 1 from public.amistades a where a.user_id = auth.uid() and a.amigo_id = para)
);
drop policy if exists "responder o cerrar mis retos" on public.retos;
create policy "responder o cerrar mis retos" on public.retos for update to authenticated using (auth.uid() in (de, para)) with check (auth.uid() in (de, para));
drop policy if exists "borrar retos que creé" on public.retos;
create policy "borrar retos que creé" on public.retos for delete to authenticated using (de = auth.uid());

-- Añadir amigo por código (sin poder listar los perfiles de otros).
create or replace function public.agregar_amigo(p_codigo text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_amigo uuid;
begin
  if auth.uid() is null then
    raise exception 'Inicia sesión primero';
  end if;
  select user_id into v_amigo from public.perfiles where codigo = upper(trim(p_codigo));
  if v_amigo is null then
    raise exception 'No existe ningún perfil con ese código';
  end if;
  if v_amigo = auth.uid() then
    raise exception 'Ese es tu propio código';
  end if;
  insert into public.amistades (user_id, amigo_id) values (auth.uid(), v_amigo), (v_amigo, auth.uid())
  on conflict do nothing;
  return v_amigo;
end;
$$;

revoke all on function public.agregar_amigo(text) from public, anon;
grant execute on function public.agregar_amigo(text) to authenticated;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.perfiles to authenticated;
grant select, delete on public.amistades to authenticated;
grant select, insert, update, delete on public.retos to authenticated;
