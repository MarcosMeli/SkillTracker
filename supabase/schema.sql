-- SkillTracker: un documento JSON por usuario (marcas + historial).
create table if not exists public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_state enable row level security;

create policy "leer mi estado" on public.user_state
  for select using (auth.uid() = user_id);
create policy "crear mi estado" on public.user_state
  for insert with check (auth.uid() = user_id);
create policy "actualizar mi estado" on public.user_state
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Permisos para la API (algunos proyectos nuevos no los dan por defecto).
grant usage on schema public to authenticated;
grant select, insert, update on public.user_state to authenticated;
