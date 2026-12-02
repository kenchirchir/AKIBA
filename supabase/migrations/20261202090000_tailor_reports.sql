create table public.tailor_reports (
  id uuid primary key default gen_random_uuid(),
  tailor_id uuid not null references public.tailors (id) on delete cascade,
  garment_id uuid references public.garments (id) on delete set null,
  reason text not null check (
    reason in ('not-a-tailor', 'payment-upfront', 'fake-photos', 'disappeared', 'abusive', 'other')
  ),
  details text check (char_length(details) <= 500),
  visitor_id uuid,
  status text not null default 'open' check (status in ('open', 'dismissed', 'actioned')),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index tailor_reports_status_created_idx on public.tailor_reports (status, created_at desc);
create index tailor_reports_tailor_id_idx on public.tailor_reports (tailor_id);
create index tailor_reports_garment_id_idx on public.tailor_reports (garment_id);
create index tailor_reports_visitor_created_idx on public.tailor_reports (visitor_id, created_at);
create index tailor_reports_reviewed_by_idx on public.tailor_reports (reviewed_by);

alter table public.tailor_reports enable row level security;

create policy "Admins read reports"
on public.tailor_reports for select to authenticated
using ((select public.is_admin()));

revoke all on table public.tailor_reports from anon, authenticated;
grant select on table public.tailor_reports to authenticated;

create function public.admin_resolve_reports(tailor uuid, outcome text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  resolved integer;
begin
  perform public.require_admin();

  if outcome not in ('dismissed', 'actioned') then
    raise exception 'Reports can only be dismissed or actioned' using errcode = '22023';
  end if;

  if outcome = 'actioned' then
    update public.tailors
    set status = 'suspended'
    where id = tailor;
  end if;

  update public.tailor_reports
  set status = outcome, reviewed_by = (select auth.uid()), reviewed_at = now()
  where tailor_id = tailor and status = 'open';

  get diagnostics resolved = row_count;
  return resolved;
end;
$$;

revoke execute on function public.admin_resolve_reports(uuid, text) from public, anon;
grant execute on function public.admin_resolve_reports(uuid, text) to authenticated;
