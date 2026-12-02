alter table public.garments add column upvotes integer not null default 0 check (upvotes >= 0);

create index garments_upvoted_feed_idx on public.garments (status, upvotes desc, published_at desc);

create table public.garment_upvotes (
  garment_id uuid not null references public.garments (id) on delete cascade,
  visitor_id uuid not null,
  participant_code text,
  created_at timestamptz not null default now(),
  primary key (garment_id, visitor_id)
);

create index garment_upvotes_visitor_created_idx on public.garment_upvotes (visitor_id, created_at);
create index garment_upvotes_participant_idx on public.garment_upvotes (participant_code);

alter table public.garment_upvotes enable row level security;

revoke all on table public.garment_upvotes from anon, authenticated;

drop trigger garments_set_updated_at on public.garments;

create trigger garments_set_updated_at
before update of
  name,
  category,
  subcategory,
  audience,
  material,
  description,
  story,
  price_rwf,
  making_days,
  status,
  rejection_reason,
  published_at,
  is_sample,
  archived_at
on public.garments
for each row execute function public.set_updated_at();

create function public.count_garment_upvotes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.garments
    set upvotes = upvotes + 1
    where id = new.garment_id;
  elsif tg_op = 'DELETE' then
    update public.garments
    set upvotes = greatest(upvotes - 1, 0)
    where id = old.garment_id;
  end if;
  return null;
end;
$$;

revoke execute on function public.count_garment_upvotes() from public, anon, authenticated;

create trigger garment_upvotes_count
after insert or delete on public.garment_upvotes
for each row execute function public.count_garment_upvotes();

drop function public.admin_report_summary();
drop function public.admin_garment_report();
drop function public.admin_participant_report();

create function public.admin_report_summary()
returns table (
  story_views bigint,
  visitors bigint,
  participants bigint,
  reading_seconds bigint,
  saves bigint,
  unsaves bigint,
  upvotes bigint,
  tailor_views bigint,
  directions_clicks bigint,
  call_clicks bigint,
  requests bigint,
  requests_after_reading bigint,
  median_minutes_to_request numeric
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();

  return query
  select
    count(*) filter (where events.event_type = 'story_view'),
    count(distinct events.visitor_id) filter (where events.event_type = 'story_view'),
    count(distinct events.participant_code),
    coalesce(sum(events.duration_seconds) filter (where events.event_type = 'story_read'), 0)::bigint,
    count(*) filter (where events.event_type = 'save'),
    count(*) filter (where events.event_type = 'unsave'),
    (select count(*) from public.garment_upvotes),
    count(*) filter (where events.event_type = 'tailor_view'),
    count(*) filter (where events.event_type = 'directions_click'),
    count(*) filter (where events.event_type = 'call_click'),
    count(*) filter (where events.event_type = 'request_sent'),
    (
      select count(*)
      from public.request_timings() as timings
      where timings.first_view <= timings.requested_at
    ),
    (
      select round(
        (percentile_cont(0.5) within group (
          order by extract(epoch from timings.requested_at - timings.first_view)::double precision
        ) / 60)::numeric,
        1
      )
      from public.request_timings() as timings
      where timings.first_view <= timings.requested_at
    )
  from public.analytics_events as events;
end;
$$;

create function public.admin_garment_report()
returns table (
  garment_id uuid,
  garment_name text,
  shop_name text,
  is_sample boolean,
  story_views bigint,
  visitors bigint,
  reading_seconds bigint,
  saves bigint,
  unsaves bigint,
  upvotes bigint,
  requests bigint,
  requests_after_reading bigint,
  median_minutes_to_request numeric
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();

  return query
  select
    garments.id,
    garments.name,
    tailors.shop_name,
    garments.is_sample,
    count(events.id) filter (where events.event_type = 'story_view'),
    count(distinct events.visitor_id) filter (where events.event_type = 'story_view'),
    coalesce(sum(events.duration_seconds) filter (where events.event_type = 'story_read'), 0)::bigint,
    count(events.id) filter (where events.event_type = 'save'),
    count(events.id) filter (where events.event_type = 'unsave'),
    garments.upvotes::bigint,
    count(events.id) filter (where events.event_type = 'request_sent'),
    (
      select count(*)
      from public.request_timings() as timings
      where timings.garment_id = garments.id
        and timings.first_view <= timings.requested_at
    ),
    (
      select round(
        (percentile_cont(0.5) within group (
          order by extract(epoch from timings.requested_at - timings.first_view)::double precision
        ) / 60)::numeric,
        1
      )
      from public.request_timings() as timings
      where timings.garment_id = garments.id
        and timings.first_view <= timings.requested_at
    )
  from public.garments
  join public.tailors on tailors.id = garments.tailor_id
  left join public.analytics_events as events on events.garment_id = garments.id
  group by garments.id, tailors.shop_name
  order by 5 desc, 2;
end;
$$;

create function public.admin_participant_report()
returns table (
  participant_code text,
  visitors bigint,
  story_views bigint,
  stories_viewed bigint,
  reading_seconds bigint,
  saves bigint,
  unsaves bigint,
  upvotes bigint,
  tailor_views bigint,
  requests bigint,
  requests_after_reading bigint,
  median_minutes_to_request numeric,
  first_seen timestamptz,
  last_seen timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();

  return query
  select
    events.participant_code,
    count(distinct events.visitor_id),
    count(*) filter (where events.event_type = 'story_view'),
    count(distinct events.garment_id) filter (where events.event_type = 'story_view'),
    coalesce(sum(events.duration_seconds) filter (where events.event_type = 'story_read'), 0)::bigint,
    count(*) filter (where events.event_type = 'save'),
    count(*) filter (where events.event_type = 'unsave'),
    (
      select count(*)
      from public.garment_upvotes as upvoted
      where upvoted.participant_code = events.participant_code
    ),
    count(*) filter (where events.event_type = 'tailor_view'),
    count(*) filter (where events.event_type = 'request_sent'),
    (
      select count(*)
      from public.request_timings() as timings
      where timings.participant_code = events.participant_code
        and timings.first_view <= timings.requested_at
    ),
    (
      select round(
        (percentile_cont(0.5) within group (
          order by extract(epoch from timings.requested_at - timings.first_view)::double precision
        ) / 60)::numeric,
        1
      )
      from public.request_timings() as timings
      where timings.participant_code = events.participant_code
        and timings.first_view <= timings.requested_at
    ),
    min(events.created_at),
    max(events.created_at)
  from public.analytics_events as events
  where events.participant_code is not null
  group by events.participant_code
  order by 1;
end;
$$;

revoke execute on function public.admin_report_summary() from public, anon;
revoke execute on function public.admin_garment_report() from public, anon;
revoke execute on function public.admin_participant_report() from public, anon;

grant execute on function public.admin_report_summary() to authenticated;
grant execute on function public.admin_garment_report() to authenticated;
grant execute on function public.admin_participant_report() to authenticated;
