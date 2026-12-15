-- Friends of friends (PRD F16.13, v1.17.0).
--
-- Everyone chooses whether friends of their friends may see their Recs. Off
-- for everyone to start, including people already here: nothing becomes
-- more visible until its author turns it on.
--
-- What a friend of a friend sees is exactly the good words the person shared
-- with friends: never group-only good words, never Want to watch. They reach
-- it only from a friend's profile, which lists that friend's friends who
-- turned it on (and your mutual friends). Row-level security on good_words
-- is unchanged, so these good words never appear on Home, title pages,
-- activity, or email for a friend of a friend: only these functions read
-- them, and each checks who is asking.

alter table public.profiles add column friends_of_friends boolean not null default false;

-- Turn it on or off for yourself.
create function public.set_friends_of_friends(p_on boolean) returns void
language sql security definer set search_path = '' as $$
  update public.profiles set friends_of_friends = coalesce(p_on, false)
  where user_id = (select auth.uid());
$$;

-- Do two people share a friend? Internal only.
create function public.share_a_friend(p_a uuid, p_b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.friendships fa
    join public.friendships fb
      on fb.status = 'accepted'
      and (case when fa.user_low = p_a then fa.user_high else fa.user_low end) in (fb.user_low, fb.user_high)
    where fa.status = 'accepted'
      and p_a in (fa.user_low, fa.user_high)
      and p_b in (fb.user_low, fb.user_high)
      and p_b <> (case when fa.user_low = p_a then fa.user_high else fa.user_low end)
  );
$$;

-- May I see this person's Recs as a friend of a friend? They turned it on,
-- they aren't me, and we share a friend. Answers only for the person asking.
create function public.can_view_as_friend_of_friend(p_person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null
    and p_person <> (select auth.uid())
    and exists (select 1 from public.profiles p where p.user_id = p_person and p.friends_of_friends)
    and public.share_a_friend((select auth.uid()), p_person);
$$;

-- Their name, for the top of their profile, only when you may see it.
create function public.friend_of_friend_name(p_person uuid) returns text
language sql stable security definer set search_path = '' as $$
  select p.display_name from public.profiles p
  where p.user_id = p_person and public.can_view_as_friend_of_friend(p_person);
$$;

-- A friend's friends, for the Friends row on their profile: your mutual
-- friends, and their friends who turned friends of friends on. Never you,
-- and nothing at all unless they're your friend.
create function public.friends_of_my_friend(p_friend uuid)
returns table (user_id uuid, name text, mutual boolean)
language sql stable security definer set search_path = '' as $$
  select other.id, coalesce(p.display_name, ''), public.is_friend(other.id)
  from public.friendships f
  cross join lateral (select case when f.user_low = p_friend then f.user_high else f.user_low end as id) other
  join public.profiles p on p.user_id = other.id
  where public.is_friend(p_friend)
    and f.status = 'accepted'
    and p_friend in (f.user_low, f.user_high)
    and other.id <> (select auth.uid())
    and (public.is_friend(other.id) or p.friends_of_friends)
  order by lower(coalesce(p.display_name, ''));
$$;

-- Their good words shared with friends, as cards, in the same shape as
-- title_cards, for a friend of a friend who may see them. Empty otherwise.
create function public.friend_of_friend_cards(p_person uuid)
returns table (
  id uuid,
  tmdb_id integer,
  media_type text,
  title text,
  year smallint,
  poster_path text,
  genres jsonb,
  runtime_minutes smallint,
  seasons smallint,
  accent text,
  vouchers jsonb,
  latest_at timestamptz,
  is_new boolean,
  group_ids uuid[],
  friends boolean,
  via_group uuid
)
language sql stable security definer set search_path = '' as $$
  select t.id, t.tmdb_id, t.media_type, t.title, t.year, t.poster_path, t.genres, t.runtime_minutes, t.seasons, t.accent,
    jsonb_build_array(jsonb_build_object('user_id', gw.user_id, 'name', coalesce(p.display_name, ''), 'note', gw.note, 'at', gw.friends_shared_at)),
    gw.friends_shared_at, false, null::uuid[], null::boolean, null::uuid
  from public.good_words gw
  join public.titles t on t.id = gw.title_id
  join public.profiles p on p.user_id = gw.user_id
  where gw.user_id = p_person
    and gw.friends_shared_at is not null
    and public.can_view_as_friend_of_friend(p_person)
  order by gw.friends_shared_at desc, t.title;
$$;

-- Find a friend (v1.18.0): friends of your friends who turned the setting
-- on, by name, each with one friend you share. Shown only when you search
-- for a name on Friends; never as suggestions.
create function public.friends_of_friends_to_find()
returns table (user_id uuid, name text, via_name text)
language sql stable security definer set search_path = '' as $$
  select distinct on (other.id) other.id, coalesce(p.display_name, ''), coalesce(mp.display_name, '')
  from public.friendships fm
  cross join lateral (select case when fm.user_low = (select auth.uid()) then fm.user_high else fm.user_low end as id) mine
  join public.friendships fo on fo.status = 'accepted' and mine.id in (fo.user_low, fo.user_high)
  cross join lateral (select case when fo.user_low = mine.id then fo.user_high else fo.user_low end as id) other
  join public.profiles p on p.user_id = other.id and p.friends_of_friends
  join public.profiles mp on mp.user_id = mine.id
  where fm.status = 'accepted'
    and (select auth.uid()) in (fm.user_low, fm.user_high)
    and other.id <> (select auth.uid())
    and not public.is_friend(other.id)
  order by other.id, lower(coalesce(mp.display_name, ''))
  limit 500;
$$;

-- Asking to be friends (PRD F16.1): someone you share a group with, as
-- before, or now a friend of a friend who lets friends of friends find them.
create or replace function public.request_friend(p_user uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user();
  existing public.friendships;
begin
  if p_user = uid then return 'self'; end if;
  if not (public.shares_group(p_user) or public.can_view_as_friend_of_friend(p_user)) then return 'not_allowed'; end if;
  perform pg_advisory_xact_lock(hashtext('friends:' || least(uid, p_user)::text || greatest(uid, p_user)::text));
  select * into existing from public.friendships where user_low = least(uid, p_user) and user_high = greatest(uid, p_user);
  if found then
    if existing.status = 'accepted' then return 'already_friends'; end if;
    if existing.requested_by = uid then return 'already_requested'; end if;
    perform public.make_friends(uid, p_user);
    return 'friends';
  end if;
  insert into public.friendships (user_low, user_high, status, requested_by)
    values (least(uid, p_user), greatest(uid, p_user), 'pending', uid);
  insert into public.activity_items (user_id, type, actor_id) values (p_user, 'friend_request', uid);
  return 'requested';
end $$;

revoke execute on function public.share_a_friend from public, anon, authenticated;
revoke execute on function
  public.set_friends_of_friends, public.can_view_as_friend_of_friend, public.friend_of_friend_name,
  public.friends_of_my_friend, public.friend_of_friend_cards, public.friends_of_friends_to_find
from public, anon;
grant execute on function
  public.set_friends_of_friends, public.can_view_as_friend_of_friend, public.friend_of_friend_name,
  public.friends_of_my_friend, public.friend_of_friend_cards, public.friends_of_friends_to_find
to authenticated;
