alter table public.tailors
add column invited_by uuid references public.tailors (id) on delete set null;

create index tailors_invited_by_idx on public.tailors (invited_by);

create function public.check_tailor_invite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.invited_by is not null and not exists (
    select 1
    from public.tailors
    where id = new.invited_by and status = 'verified'
  ) then
    new.invited_by := null;
  end if;
  return new;
end;
$$;

revoke execute on function public.check_tailor_invite() from public, anon, authenticated;

create trigger tailors_check_invite
before insert on public.tailors
for each row execute function public.check_tailor_invite();

grant insert (invited_by) on table public.tailors to authenticated;

create function public.my_invites()
returns table (joined bigint, verified bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    count(*),
    count(*) filter (where invitee.status = 'verified')
  from public.tailors as invitee
  join public.tailors as inviter on inviter.id = invitee.invited_by
  where inviter.profile_id = (select auth.uid());
$$;

revoke execute on function public.my_invites() from public, anon;
grant execute on function public.my_invites() to authenticated;
