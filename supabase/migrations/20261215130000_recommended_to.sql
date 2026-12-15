-- Recommended to (PRD F4.1, v1.18.0).
--
-- After putting in a good word shared with friends, you can name friends it's
-- especially for. Only two kinds of people ever see who it's for: you, the
-- author, and each person it's for (who sees only that it's for them).
-- Everyone else who can see the good word sees it as before. Nothing here
-- widens who can see a good word: you can only name friends, and only on a
-- good word shared with friends, which your friends can already see.

create table public.good_word_recipients (
  good_word_id uuid not null references public.good_words (id) on delete cascade,
  recipient_id uuid not null references public.profiles (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (good_word_id, recipient_id)
);
create index good_word_recipients_recipient on public.good_word_recipients (recipient_id);

alter table public.good_word_recipients enable row level security;

-- The author sees everyone their good word is for; a recipient sees their own row.
create policy "good_word_recipients: author or recipient" on public.good_word_recipients
  for select to authenticated
  using (
    recipient_id = (select auth.uid())
    or exists (select 1 from public.good_words gw where gw.id = good_word_id and gw.user_id = (select auth.uid()))
  );

-- Who your good word on this title is for: exactly these people, of your
-- friends, while it's shared with friends. Anyone else in the list is
-- ignored. Returns how many it's now for, or null when you have no good word
-- on the title or it isn't shared with friends.
create function public.set_good_word_recipients(p_title uuid, p_people uuid[]) returns int
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  word uuid;
  total int;
begin
  if uid is null then return null; end if;
  select gw.id into word from public.good_words gw
    where gw.user_id = uid and gw.title_id = p_title and gw.friends_shared_at is not null;
  if word is null then return null; end if;
  delete from public.good_word_recipients r
    where r.good_word_id = word and not (r.recipient_id = any (coalesce(p_people, '{}')));
  insert into public.good_word_recipients (good_word_id, recipient_id)
    select word, person from unnest(coalesce(p_people, '{}')) as person
    where person <> uid and public.is_friend(person)
    on conflict do nothing;
  select count(*) into total from public.good_word_recipients r where r.good_word_id = word;
  return total;
end $$;

revoke execute on function public.set_good_word_recipients from public, anon;
grant execute on function public.set_good_word_recipients to authenticated;
grant select on public.good_word_recipients to authenticated;
