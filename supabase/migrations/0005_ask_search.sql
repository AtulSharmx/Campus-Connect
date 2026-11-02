-- 0005: Ask Me search. No AI: trigram similarity (pg_trgm) plus a small full-text bonus,
-- over FAQ questions (English, Hindi, Hinglish), FAQ aliases and places.
-- SECURITY INVOKER, so RLS decides what the student can see (published rows, plus samples
-- while the sample switch is on). The app applies the match threshold (src/lib/config.ts).
create function public.ask_search(p_query text)
returns table (kind text, id uuid, score real, title text, answer text, place_id uuid)
language sql stable security invoker set search_path = public, extensions as $$
  with input as (
    select lower(trim(left(coalesce(p_query, ''), 300))) as q,
           websearch_to_tsquery('simple', replace(lower(trim(left(coalesce(p_query, ''), 300))), ' ', ' or ')) as tsq
  ),
  faq_texts as (
    select f.id, f.question_en as title, f.answer, f.place_id, lower(t.txt) as txt
    from faq_cards f
    cross join lateral (values (f.question_en), (f.question_hi), (f.question_hinglish)) as t(txt)
    where t.txt is not null
    union all
    select f.id, f.question_en, f.answer, f.place_id, lower(a.text)
    from faq_aliases a
    join faq_cards f on f.id = a.faq_id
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

revoke all on function public.ask_search(text) from public, anon;
grant execute on function public.ask_search(text) to authenticated;
