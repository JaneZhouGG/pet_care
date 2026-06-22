create extension if not exists pgcrypto;

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  parent_name text not null,
  phone text not null,
  pet_type text not null,
  service_type text not null,
  note text,
  status text not null default 'pending',
  source text not null default 'website',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint appointments_parent_name_not_blank
    check (length(btrim(parent_name)) > 0),
  constraint appointments_phone_not_blank
    check (length(btrim(phone)) > 0),
  constraint appointments_pet_type_valid
    check (pet_type in ('猫咪', '小型犬', '中型犬', '大型犬')),
  constraint appointments_service_type_valid
    check (service_type in ('基础洁净洗护', '造型精修', '皮毛养护', '接送洗护')),
  constraint appointments_status_valid
    check (status in ('pending', 'confirmed', 'completed', 'cancelled'))
);

create index if not exists appointments_created_at_idx
  on public.appointments (created_at desc);

create index if not exists appointments_status_created_at_idx
  on public.appointments (status, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_appointments_updated_at on public.appointments;

create trigger set_appointments_updated_at
before update on public.appointments
for each row
execute function public.set_updated_at();

alter table public.appointments enable row level security;

drop policy if exists "No public direct appointment access" on public.appointments;

create policy "No public direct appointment access"
on public.appointments
for all
using (false)
with check (false);
