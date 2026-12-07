
-- ============================================================
-- Virti Shah CPA
-- Contact Enquiries / Lead Management Migration
-- ============================================================

create extension if not exists pgcrypto;

-- 1. Contact enquiries table
create table if not exists public.contact_enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  name text not null,
  email text not null,
  firm text,
  service text,
  message text not null,

  status text not null default 'new',
  notification_status text not null default 'pending',

  constraint contact_enquiries_name_check
    check (
      char_length(trim(name)) > 0
      and char_length(name) <= 120
    ),

  constraint contact_enquiries_email_check
    check (
      char_length(trim(email)) > 0
      and char_length(email) <= 160
    ),

  constraint contact_enquiries_firm_check
    check (
      firm is null or char_length(firm) <= 160
    ),

  constraint contact_enquiries_service_check
    check (
      service is null or char_length(service) <= 80
    ),

  constraint contact_enquiries_message_check
    check (
      char_length(trim(message)) > 0
      and char_length(message) <= 4000
    ),

  constraint contact_enquiries_status_check
    check (
      status in ('new', 'contacted', 'resolved')
    ),

  constraint contact_enquiries_notification_status_check
    check (
      notification_status in ('pending', 'sent', 'failed')
    )
);

-- 2. Indexes
create index if not exists idx_contact_enquiries_created_at
  on public.contact_enquiries (created_at desc);

create index if not exists idx_contact_enquiries_status
  on public.contact_enquiries (status);

create index if not exists idx_contact_enquiries_notification_status
  on public.contact_enquiries (notification_status);

-- 3. Updated-at trigger
create or replace function public.set_contact_enquiries_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_contact_enquiries_updated_at
  on public.contact_enquiries;

create trigger trg_contact_enquiries_updated_at
  before update on public.contact_enquiries
  for each row
  execute function public.set_contact_enquiries_updated_at();

-- 4. Admin authorization helper
-- IMPORTANT:
-- This email must match an email in ADMIN_EMAILS.
-- Add additional authorized admin emails to the array if needed.

create or replace function public.is_virti_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''))
    = any (
      array[
        lower('support.virtishahcpa@gmail.com')
      ]::text[]
    );
$$;

revoke all on function public.is_virti_admin() from public;
grant execute on function public.is_virti_admin() to authenticated;

-- 5. Enable RLS
alter table public.contact_enquiries
  enable row level security;

-- Remove old and current policies if they exist.
-- This makes policy creation safe when rerunning the migration.

drop policy if exists
  "Public can submit new contact enquiries"
  on public.contact_enquiries;

drop policy if exists
  "Authenticated admins can read contact enquiries"
  on public.contact_enquiries;

drop policy if exists
  "Authenticated admins can update contact enquiries"
  on public.contact_enquiries;

drop policy if exists
  "Authenticated admins can delete contact enquiries"
  on public.contact_enquiries;

drop policy if exists
  "Authorized admins can read contact enquiries"
  on public.contact_enquiries;

drop policy if exists
  "Authorized admins can update contact enquiries"
  on public.contact_enquiries;

drop policy if exists
  "Authorized admins can delete contact enquiries"
  on public.contact_enquiries;

-- 6. Explicit table permissions
revoke all on table public.contact_enquiries from public;
revoke all on table public.contact_enquiries from anon;
revoke all on table public.contact_enquiries from authenticated;

-- Anonymous visitors can only insert enquiries.
grant insert on table public.contact_enquiries to anon;

-- Authenticated users receive only operations controlled by RLS.
grant select, insert, update, delete
  on table public.contact_enquiries
  to authenticated;

-- 7. Public submission policy
create policy "Public can submit new contact enquiries"
  on public.contact_enquiries
  for insert
  to anon, authenticated
  with check (
    status = 'new'
    and notification_status = 'pending'
  );

-- 8. Admin-only read policy
create policy "Authorized admins can read contact enquiries"
  on public.contact_enquiries
  for select
  to authenticated
  using (
    (select public.is_virti_admin())
  );

-- 9. Admin-only update policy
create policy "Authorized admins can update contact enquiries"
  on public.contact_enquiries
  for update
  to authenticated
  using (
    (select public.is_virti_admin())
  )
  with check (
    (select public.is_virti_admin())
    and status in ('new', 'contacted', 'resolved')
    and notification_status in ('pending', 'sent', 'failed')
  );

-- 10. Admin-only delete policy
create policy "Authorized admins can delete contact enquiries"
  on public.contact_enquiries
  for delete
  to authenticated
  using (
    (select public.is_virti_admin())
  );

-- 11. Notification status RPC
-- Only the server-side service_role can execute this function.
-- Never expose the secret key to frontend code.

create or replace function public.mark_contact_enquiry_notification(
  p_id uuid,
  p_notification_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin

  if p_notification_status not in ('sent', 'failed') then
    raise exception 'Invalid notification status';
  end if;

  update public.contact_enquiries
  set notification_status = p_notification_status
  where id = p_id
    and notification_status = 'pending';

  if not found then
    raise exception 'Enquiry not found or notification already processed';
  end if;

end;
$$;

-- Remove execution privileges from all other roles.
revoke all on function
  public.mark_contact_enquiry_notification(uuid, text)
  from public, anon, authenticated;

-- Only the server-side service role may execute it.
grant execute on function
  public.mark_contact_enquiry_notification(uuid, text)
  to service_role;

-- ============================================================
-- END OF MIGRATION
-- ============================================================
