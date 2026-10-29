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

-- Overrides from club presidents' form answers (checked 2026-10-25).
-- Dastaan's form entry was a test, so it has no override.
update public.clubs set
  time_commitment = 'About 3-4 hours a week',
  eligibility = 'Open to anyone',
  selection_process = 'Interview',
  show_president = false,
  data_label = 'confirmed_by_president', data_checked_at = '2026-10-25'
where name = 'Shutterbugs';

update public.clubs set
  time_commitment = 'About 5-7 hours a week',
  eligibility = 'Open to anyone',
  recruitment_note = 'Recruitment usually happens at the start of the academic year.',
  selection_process = 'Interview and a task or audition',
  data_label = 'confirmed_by_president', data_checked_at = '2026-10-25'
where name = 'Musicity';

update public.clubs set
  time_commitment = 'About 1-2 hours a week',
  eligibility = 'Open to anyone',
  recruitment_status = 'open_all_year',
  selection_process = 'Anyone can join',
  data_label = 'confirmed_by_president', data_checked_at = '2026-10-25'
where name = 'Swarsidhhi';

update public.clubs set
  time_commitment = 'About 5-7 hours a week',
  eligibility = 'Open to anyone',
  recruitment_note = 'Recruitment opens after Holi and after the Diwali fest.',
  selection_process = 'Registration through a Google Form',
  data_label = 'confirmed_by_president', data_checked_at = '2026-10-25'
where name = 'Alankar';

-- Faculty coordinators (shown only if the club sets show_president = true).
insert into public.club_contacts (club_id, faculty_coordinator)
select id, 'Monika Nain Deshwal' from public.clubs where name = 'Musicity';
insert into public.club_contacts (club_id, faculty_coordinator)
select id, 'Minerva Singh' from public.clubs where name = 'Alankar';

-- Alankar's Diwali event (from the president's form).
insert into public.announcements (scope, club_id, title, body, event_date, status)
select 'club', id, 'Diwali', 'Diwali event by Alankar. More details coming.', '2026-10-30', 'approved'
from public.clubs where name = 'Alankar';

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
