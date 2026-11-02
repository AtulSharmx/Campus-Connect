-- Seed data. Clubs come from the university's public clubs page and club presidents'
-- own form answers. Nothing else is invented. NO phone numbers anywhere in this file.
-- Rows marked is_sample = true are test data; hide them all with:
--   update public.app_settings set show_sample_data = false;

insert into public.clubs (name, short_description, data_label, recruitment_status, is_published) values
  ('Prabhandhan',   'Student council',               'university_list', 'info_coming', true),
  ('Mannthan',      'MUN and debate',                'university_list', 'info_coming', true),
  ('Dastaan',       'Poetry and storytelling',       'university_list', 'info_coming', true),
  ('Antarang',      'Theatre',                       'university_list', 'info_coming', true),
  ('Chitradhar',    'Art and expression',            'university_list', 'info_coming', true),
  ('Alankar',       'Art and craft',                 'university_list', 'info_coming', true),
  ('Nritya Aangan', 'Classical and folk dance',      'university_list', 'info_coming', true),
  ('The Majesty',   'Western dance',                 'university_list', 'info_coming', true),
  ('Rotaract',      'Social service',                'university_list', 'info_coming', true),
  ('Swarsidhhi',    'Music',                         'university_list', 'info_coming', true),
  ('Pehchaan',      'Social awareness',              'university_list', 'info_coming', true),
  ('Happy Club',    'Well-being',                    'university_list', 'info_coming', true),
  ('Anubhooti',     'Cultural diversity',            'university_list', 'info_coming', true),
  ('Virsa',         'Bhangra and Giddha',            'university_list', 'info_coming', true),
  ('Film Talkies',  'Filmmaking',                    'university_list', 'info_coming', true),
  ('Artsy',         'Painting',                      'university_list', 'info_coming', true),
  ('Linguasphere',  'Literary',                      'university_list', 'info_coming', true),
  ('Musicity',      'Instrumental music',            'university_list', 'info_coming', true),
  ('Shutterbugs',   'Photography',                   'university_list', 'info_coming', true),
  ('Kala Kutir',    'Art and craft',                 'university_list', 'info_coming', true),
  ('Turing',        'Technology',                    'university_list', 'info_coming', true),
  ('Kadam',         null,                            'university_list', 'info_coming', true);

-- ---------- CLUB FORM DATA (club presidents' form answers, 25 Oct 2026) ----------
-- Safe to run again on its own: every statement updates by club name or upserts.
-- Not stored on purpose: phone numbers, core members, presidents' year and branch, event photos.
-- The 00:19 Dastaan entry was a test and is ignored; the 23:40 entry is the real one.
update public.clubs set
  time_commitment = 'About 3-4 hours a week',
  eligibility = 'Open to everyone',
  selection_process = 'Interview',
  instagram_url = 'https://www.instagram.com/shutterbugs_sgtu/',
  data_label = 'confirmed_by_president', data_checked_at = '2026-10-25'
where name = 'Shutterbugs';

update public.clubs set
  category = 'Music',
  time_commitment = 'About 5-7 hours a week',
  eligibility = 'Open to everyone',
  recruitment_note = 'Recruitment usually happens at the start of the academic year.',
  selection_process = 'Interview and a task or audition',
  instagram_url = 'https://www.instagram.com/musicitysgt/',
  events = array['Yugam', 'Symphonious', 'Induction'],
  data_label = 'confirmed_by_president', data_checked_at = '2026-10-25'
where name = 'Musicity';

update public.clubs set
  category = 'Music',
  time_commitment = 'About 1-2 hours a week',
  eligibility = 'Open to everyone',
  recruitment_status = 'open_all_year',
  recruitment_note = 'Open the whole year. You can join any time.',
  selection_process = 'Anyone can join',
  instagram_url = 'https://www.instagram.com/swarsiddhisgtu/',
  events = array['Yugam', 'Symphonious', 'Goonj', 'EBSB', 'Musical Era'],
  data_label = 'confirmed_by_president', data_checked_at = '2026-10-25'
where name = 'Swarsidhhi';

update public.clubs set
  category = 'Art and media',
  time_commitment = 'About 5-7 hours a week',
  eligibility = 'Open to everyone',
  recruitment_note = 'Recruitment opens after Holi and after the Diwali fest.',
  selection_process = 'Registration through a Google Form',
  instagram_url = 'https://www.instagram.com/alankar_sgt/',
  events = array['Diwali (30 Oct)'],
  data_label = 'confirmed_by_president', data_checked_at = '2026-10-25'
where name = 'Alankar';

update public.clubs set
  time_commitment = 'About 3-4 hours a week',
  eligibility = 'Open to everyone',
  recruitment_note = 'Recruitment happens twice a year.',
  selection_process = 'Interview',
  instagram_url = 'https://www.instagram.com/rotaractclubofsgtuniversity/',
  events = array['HPV vaccination drive', 'Women''s Day celebration', 'Health camps'],
  data_label = 'confirmed_by_president', data_checked_at = '2026-10-25'
where name = 'Rotaract';

update public.clubs set
  category = 'Literary and speaking',
  time_commitment = 'About 3-4 hours a week',
  eligibility = 'Open to everyone',
  recruitment_note = 'Recruitment happens 2-3 times a year.',
  selection_process = 'Google Form registration, then an interview',
  instagram_url = 'https://www.instagram.com/dastaansgtu/',
  events = array['Chai aur Shayari', 'Izhaar', 'Mehfil'],
  data_label = 'confirmed_by_president', data_checked_at = '2026-10-25'
where name = 'Dastaan';

-- President and faculty names. Students see them only if a club sets show_president = true.
insert into public.club_contacts (club_id, president_name, faculty_coordinator)
select c.id, v.president, v.faculty
from (values
  ('Shutterbugs', 'Shubham', null),
  ('Musicity', 'Kashish Dalal', 'Monika Nain Deshwal'),
  ('Swarsidhhi', 'Sourabh Sharma', null),
  ('Alankar', 'Mahesh Kumar', 'Minerva Singh'),
  ('Rotaract', 'Apurva Yadav', 'Monika Deshwal'),
  ('Dastaan', 'Nikita Bali', null)
) as v(club, president, faculty)
join public.clubs c on c.name = v.club
on conflict (club_id) do update
  set president_name = excluded.president_name, faculty_coordinator = excluded.faculty_coordinator;

-- Alankar's Diwali event (from the president's form).
insert into public.announcements (scope, club_id, title, body, event_date, status)
select 'club', c.id, 'Diwali', 'Diwali event by Alankar. More details coming.', '2026-10-30', 'approved'
from public.clubs c
where c.name = 'Alankar'
  and not exists (select 1 from public.announcements a where a.club_id = c.id and a.title = 'Diwali');

-- Instagram pages found from the clubs' own profiles (bio names SGT University), checked 2 Nov 2026.
-- Turing: no page found yet.
update public.clubs c set instagram_url = v.url
from (values
  ('Prabhandhan', 'https://www.instagram.com/prabandhansgtu/'),
  ('Mannthan', 'https://www.instagram.com/mannthan.sgt/'),
  ('Antarang', 'https://www.instagram.com/antrangtheatresgt/'),
  ('Chitradhar', 'https://www.instagram.com/chitradharsgt_/'),
  ('Nritya Aangan', 'https://www.instagram.com/nrityaaangansgtu/'),
  ('The Majesty', 'https://www.instagram.com/the_majesty_sgtu/'),
  ('Pehchaan', 'https://www.instagram.com/pehchaan_sgtu/'),
  ('Happy Club', 'https://www.instagram.com/happyclubsgt/'),
  ('Anubhooti', 'https://www.instagram.com/anubhutisgtu/'),
  ('Virsa', 'https://www.instagram.com/virsabhangrasgtu/'),
  ('Film Talkies', 'https://www.instagram.com/film_talkies_sgt/'),
  ('Artsy', 'https://www.instagram.com/artsyclubsgt/'),
  ('Linguasphere', 'https://www.instagram.com/linguasphere_sgtu/'),
  ('Kala Kutir', 'https://www.instagram.com/kalakutir_69/'),
  ('Kadam', 'https://www.instagram.com/kadam.sgtuniversity/')
) as v(name, url)
where c.name = v.name;

-- Defaults for clubs we have no form answers from yet (team decision, 2 Nov 2026).
-- These clubs still show "From the university's club list, not yet confirmed by the club".
update public.clubs set eligibility = 'Open to everyone' where eligibility is null;
update public.clubs set time_commitment = 'Usually 2-3 hours a week' where time_commitment is null;

-- ---------- SAMPLE DATA (is_sample = true, is_published = false) ----------
insert into public.places (name, category, block, floor, room, directions_note, is_sample) values
  ('[Sample] Place A', 'Sample', 'Sample block', 'Ground floor', '000', 'Sample row for testing. Replace with real places.', true),
  ('[Sample] Place B', 'Sample', 'Sample block', 'First floor', '101', 'Sample row for testing. Replace with real places.', true);

with cards as (
  insert into public.faq_cards (category, question_en, question_hi, question_hinglish, answer, owner, is_most_asked, is_sample) values
    ('Sample', '[Sample] Where is the library?', '[नमूना] लाइब्रेरी कहाँ है?', '[Sample] library kahan hai?',
     'Sample answer for testing. Replace with verified information.', 'Campus Connect team', true, true),
    ('Sample', '[Sample] What are the canteen timings?', '[नमूना] कैंटीन का समय क्या है?', '[Sample] canteen kab khulti hai?',
     'Sample answer for testing. Replace with verified information.', 'Campus Connect team', true, true),
    ('Sample', '[Sample] How do I get my ID card?', '[नमूना] आईडी कार्ड कैसे मिलेगा?', '[Sample] ID card kaise milega?',
     'Sample answer for testing. Replace with verified information.', 'Campus Connect team', false, true),
    ('Sample', '[Sample] Where is the admin office?', '[नमूना] एडमिन ऑफिस कहाँ है?', '[Sample] admin office kidhar hai?',
     'Sample answer for testing. Replace with verified information.', 'Campus Connect team', false, true),
    ('Sample', '[Sample] How do I join a club?', '[नमूना] क्लब कैसे जॉइन करें?', '[Sample] club kaise join karein?',
     'Sample answer for testing. Replace with verified information.', 'Campus Connect team', true, true)
  returning id, question_en
)
insert into public.faq_aliases (faq_id, text)
select id, a from cards, unnest(case
  when question_en like '%library%' then array['library timing', 'books kahan milti hain']
  when question_en like '%canteen%' then array['food', 'khana kahan milega']
  when question_en like '%ID card%' then array['identity card', 'id card lost']
  when question_en like '%admin office%' then array['administration', 'fees office']
  else array['club join', 'society join']
end) as a;
