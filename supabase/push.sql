-- SkillTracker · Avisos push del reto semanal (con la app cerrada).
-- Ejecutar una vez en Supabase › SQL Editor, después de schema.sql. Guía completa: supabase/PUSH.md

create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  /** zona horaria del usuario (IANA), para avisar a su hora local */
  tz text not null default 'UTC',
  /** textos ya calculados por la app: {"titulo": "...", "texto": "..."} */
  aviso_inicio jsonb,
  aviso_balance jsonb,
  last_sent timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

drop policy if exists "ver mis suscripciones" on public.push_subscriptions;
create policy "ver mis suscripciones" on public.push_subscriptions for select to authenticated using (user_id = auth.uid());
drop policy if exists "crear mis suscripciones" on public.push_subscriptions;
create policy "crear mis suscripciones" on public.push_subscriptions for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "actualizar mis suscripciones" on public.push_subscriptions;
create policy "actualizar mis suscripciones" on public.push_subscriptions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "borrar mis suscripciones" on public.push_subscriptions;
create policy "borrar mis suscripciones" on public.push_subscriptions for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- Cada hora en punto llama a la función (que decide quién recibe aviso según su hora local).
-- Sustituye TU_PROYECTO y TU_CRON_SECRET (el mismo valor del secreto CRON_SECRET) y ejecuta esto aparte:
--
-- create extension if not exists pg_cron;
-- create extension if not exists pg_net;
-- select cron.schedule(
--   'avisos-reto', '0 * * * *',
--   $$ select net.http_post(
--        url := 'https://TU_PROYECTO.supabase.co/functions/v1/enviar-avisos',
--        headers := '{"Content-Type": "application/json", "x-cron-secret": "TU_CRON_SECRET"}'::jsonb,
--        body := '{}'::jsonb
--      ) $$
-- );
