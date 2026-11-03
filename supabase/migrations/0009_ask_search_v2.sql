-- 0009: Ask Me search ignores filler words, and hides sample rows when the switch is off (also for admins).
create or replace function public.ask_search(p_query text)
returns table (kind text, id uuid, score real, title text, answer text, place_id uuid)
language sql stable security invoker set search_path = public, extensions as $$
  -- Filler words ("where is", "kahan hai") are dropped so they do not decide the match.
  with raw as (select lower(trim(left(coalesce(p_query, ''), 300))) as r),
  cleaned as (
    select coalesce(nullif(trim(regexp_replace(regexp_replace(r,
      '\m(where|is|the|are|of|in|to|what|which|how|can|do|does|i|me|my|there|any|please|pls|kahan|kaha|kahaan|kidhar|kaise|kya|hai|h|hain|ka|ki|ke|ko|se|mein|mai|bhai|yaar|bro|batao|bata|koi)\M', ' ', 'g'),
      '\s+', ' ', 'g')), ''), r) as q
    from raw
  ),
  input as (
    select q, websearch_to_tsquery('simple', replace(q, ' ', ' or ')) as tsq from cleaned
  ),
  faq_texts as (
    select f.id, f.question_en as title, f.answer, f.place_id, lower(t.txt) as txt
    from faq_cards f
    cross join lateral (values (f.question_en), (f.question_hi), (f.question_hinglish)) as t(txt)
    where t.txt is not null and (not f.is_sample or show_samples())
    union all
    select f.id, f.question_en, f.answer, f.place_id, lower(a.text)
    from faq_aliases a
    join faq_cards f on f.id = a.faq_id
    where not f.is_sample or show_samples()
  ),
  faq_scored as (
    select 'faq'::text as kind, ft.id, ft.title, ft.answer, ft.place_id,
           max(
             greatest(similarity(i.q, ft.txt), word_similarity(i.q, ft.txt), word_similarity(ft.txt, i.q))
             + least(0.15, ts_rank_cd(to_tsvector('simple', ft.txt), i.tsq))
           )::real as score
    from faq_texts ft, input i
    group by ft.id, ft.title, ft.answer, ft.place_id
  ),
  place_scored as (
    select 'place'::text as kind, p.id,
           greatest(similarity(i.q, lower(p.name)), word_similarity(lower(p.name), i.q), word_similarity(lower(p.category), i.q) * 0.9)::real as score,
           p.name as title, null::text as answer, p.id as place_id
    from places p, input i
    where not p.is_sample or show_samples()
  )
  select s.kind, s.id, s.score, s.title, s.answer, s.place_id
  from (
    select kind, id, score, title, answer, place_id from faq_scored
    union all
    select kind, id, score, title, answer, place_id from place_scored
  ) as s
  where length((select q from input)) >= 2
  order by s.score desc
  limit 5;
$$;


