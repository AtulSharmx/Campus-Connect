-- Facts from sgtuniversity.ac.in (read 3 Nov 2026, see sgtu-student-app-research.md).
-- Only what the site states. Office contacts only: no drivers', students' or personal numbers.
-- Re-runnable: removes its own rows first (owner = 'SGT University website').

delete from public.faq_cards where owner = 'SGT University website';
delete from public.places where name in (
  'Examination Cell (A Block)', 'Registrar''s office (A Block)', 'Dean Students'' Welfare (C Block)',
  'Admission Cell (D Block)', 'Corporate Resource Centre / placements (E Block)', 'Apple Lab (E Block)',
  'B Block auditorium', 'C Block auditorium', 'Sports office and ground', 'B Block', 'C Block', 'D Block');

insert into public.places (name, category, block, floor, room, directions_note, opening_hours, data_checked_at, is_published) values
 ('Examination Cell (A Block)', 'Offices', 'A', null, null, 'Email coe@sgtuniversity.org, extension 6177.', null, current_date, true),
 ('Registrar''s office (A Block)', 'Offices', 'A', null, null, 'Email info@sgtuniversity.org.', null, current_date, true),
 ('Dean Students'' Welfare (C Block)', 'Offices', 'C', null, null, 'Email dsw@sgtuniversity.org. Student counselling, student council (Prabandhan) and grievances.', null, current_date, true),
 ('Admission Cell (D Block)', 'Offices', 'D', null, null, 'Toll-free 1800 102 5661, admissions@sgtuniversity.org.', 'Monday to Saturday, 8:30 am to 4:30 pm', current_date, true),
 ('Corporate Resource Centre / placements (E Block)', 'Offices', 'E', null, null, 'Placements. Email crc@sgtuniversity.org.', null, current_date, true),
 ('Apple Lab (E Block)', 'Labs and centres', 'E', null, null, null, null, current_date, true),
 ('B Block auditorium', 'Facilities', 'B', null, null, null, null, current_date, true),
 ('C Block auditorium', 'Facilities', 'C', null, null, null, null, current_date, true),
 ('Sports office and ground', 'Facilities', null, null, null, 'Marked on the campus map.', null, current_date, true),
 ('B Block', 'Blocks', 'B', null, null, 'Dental Sciences, Naturopathy and Yogic Sciences, an auditorium and a library. SGT Hospital is on this side.', null, current_date, true),
 ('C Block', 'Blocks', 'C', null, null, 'Medicine and Health Sciences, Allied Health Sciences, NRSC, Dean Students'' Welfare, an auditorium, a library and the fee counter (ground floor).', null, current_date, true),
 ('D Block', 'Blocks', 'D', null, null, 'Physiotherapy, Pharmacy, Nursing, Indian Medical System (Ayurveda), a library and the Admission Cell.', null, current_date, true);

update public.places set directions_note = 'Agricultural Sciences, Science, Mass Communication, Hotel and Tourism Management, Commerce and Management, Fashion and Design, the Examination Cell, the Registrar, a library and the Student Section for grade cards. The tea stall is in front of it, next to the parking.'
  where name = 'A Block';
update public.places set directions_note = 'The first block after Gate 1 (main gate). Engineering and Technology (SOET), Behavioural Sciences, Education and Law, plus ACIC, the Apple Lab and the placement office.'
  where name = 'E Block (SOET)';
update public.places set floor = 'Ground floor', directions_note = 'C Block, ground floor. Most students pay online on ERP instead.'
  where name = 'Fee submission';

with c as (
  insert into public.faq_cards (category, question_en, question_hi, question_hinglish, answer, owner, data_checked_at, is_published, is_most_asked) values
  ('Campus', 'Which faculties are in which block?', 'कौन सी फैकल्टी किस ब्लॉक में है?', 'kaunsa department kis block me hai?',
   'A Block: Agriculture, Science, Mass Communication, Hotel Management, Commerce and Management, Fashion and Design, Exam Cell, Registrar.
B Block: Dental, Naturopathy and Yoga, auditorium.
C Block: Medicine, Allied Health Sciences, Dean Students'' Welfare, fee counter.
D Block: Physiotherapy, Pharmacy, Nursing, Ayurveda, Admission Cell.
E Block: Engineering (SOET), Behavioural Sciences, Education, Law, ACIC, placements.', 'SGT University website', current_date, true, true),
  ('Campus', 'Which gate do I use to enter campus?', 'कैंपस में किस गेट से जाएँ?', 'campus me kis gate se jaye?',
   'The website says access to the campus is only through Gate 1 (the main gate). E Block is the first block after it.', 'SGT University website', current_date, true, false),
  ('Campus', 'What is the university address?', 'यूनिवर्सिटी का पता क्या है?', 'college ka address kya hai?',
   'SGT University, Budhera, Gurugram-Badli Road, Gurugram 122505, Haryana.', 'SGT University website', current_date, true, false),
  ('Contacts', 'Important office contacts', 'ज़रूरी ऑफिस के नंबर और ईमेल', 'office ka number ya email kya hai?',
   'Student Section: 93195 92846 (ext. 6139 / 6140).
Accounts / fees: fee@sgtuniversity.org (ext. 4071).
Exam Cell: coe@sgtuniversity.org (ext. 6177).
Transport: transport@sgtuniversity.org, 95997 84653 / 70424 95698.
Admissions: 1800 102 5661, admissions@sgtuniversity.org.
Students'' Welfare: dsw@sgtuniversity.org.', 'SGT University website', current_date, true, true),
  ('Fees', 'How do I pay my fees?', 'फीस कैसे जमा करें?', 'fees kaise jama kare?',
   'Pay on SGT ERP (erp.sgtu.in or the SGT ERP app) by net banking, card, wallet or UPI. You do not need a receipt from the counter after paying on ERP. A demand draft payable at Gurugram also works. Cheque, NEFT and RTGS are not accepted. Otherwise, use the fee counter at C Block, ground floor. Fees cannot be paid in instalments.', 'SGT University website', current_date, true, false),
  ('Fees', 'Who do I contact about fees?', 'फीस के बारे में किससे बात करें?', 'fees ki problem kisse bole?',
   'Contact the Accounts Department: fee@sgtuniversity.org, extension 4071. The fee counter is at C Block, ground floor.', 'SGT University website', current_date, true, false),
  ('Exams', 'What should I take to the exam hall?', 'परीक्षा हॉल में क्या ले जाना है?', 'exam me kya leke jana hai?',
   'Carry your admit card and your ID card. Phones and other storage devices are not allowed.', 'SGT University website', current_date, true, true),
  ('Exams', 'I lost my admit card. What do I do?', 'एडमिट कार्ड खो गया तो क्या करें?', 'admit card kho gaya?',
   'Download a duplicate admit card from your ERP.', 'SGT University website', current_date, true, false),
  ('Exams', 'When are the end-term exams?', 'एंड टर्म परीक्षा कब होती है?', 'final exam kab hote hai?',
   'Usually December and January for odd semesters, and May and June for even semesters. Exact dates are in the date sheet on the website, and your Student Section sends it on WhatsApp.', 'SGT University website', current_date, true, false),
  ('Exams', 'How do I get my answer sheet re-checked?', 'उत्तर पुस्तिका की री-चेकिंग कैसे करें?', 'recheck kaise hota hai?',
   'Apply within 10 days of the result for re-checking a theory paper. To see your answer book, apply within 7 days of the result. It is a one-time chance, and the fee is paid at the fee counter.', 'SGT University website', current_date, true, false),
  ('Exams', 'What if I miss the re-appear form?', 'री-अपीयर फॉर्म छूट जाए तो?', 'reappear form bharna bhool gaya?',
   'You may not be allowed in that re-appear exam. You can register for the next odd or even semester exam instead.', 'SGT University website', current_date, true, false),
  ('Exams', 'Can I write my exam in Hindi?', 'क्या परीक्षा हिंदी में लिख सकते हैं?', 'exam hindi me de sakte hai?',
   'Exams are normally written in English. Hindi is allowed only for university umbrella courses (ability enhancement, general electives, value-added and skill courses under NEP 2020).', 'SGT University website', current_date, true, false),
  ('Rules', 'Can a shortage of attendance be excused?', 'क्या कम अटेंडेंस माफ हो सकती है?', 'attendance short ho to kuch ho sakta hai?',
   'You need at least 75% in each theory and practical subject. In exceptional cases the Dean can excuse up to 5%. Attendance credit is given for blood donation, re-appear exam days and approved sports, NCC or NSS events. If you are detained, you must attend make-up classes before the next exam.', 'SGT University website', current_date, true, false),
  ('Documents', 'Where do I get my grade card and certificates?', 'ग्रेड कार्ड और सर्टिफिकेट कहाँ मिलेंगे?', 'grade card kahan milega?',
   'Final grade cards and certificates come from the Student Section at A Block. The Migration Certificate comes from the Registration Branch after paying the fee. For a lost certificate, apply on the form with the fee and an FIR copy.', 'SGT University website', current_date, true, false),
  ('Documents', 'When do I get my student ID card?', 'स्टूडेंट आईडी कार्ड कब मिलेगा?', 'id card kab milega?',
   'ID cards are issued after registration and once all your documents are submitted.', 'SGT University website', current_date, true, false),
  ('Placements', 'What do I need for placements?', 'प्लेसमेंट के लिए क्या चाहिए?', 'placement ke liye kya criteria hai?',
   'You need 60% throughout (10th, 12th and your UG course) and 80% attendance in the training programme. Placements start in the first week of August. Contact: Corporate Resource Centre (E Block), crc@sgtuniversity.org.', 'SGT University website', current_date, true, false),
  ('Placements', 'I missed a company registration. What now?', 'कंपनी का रजिस्ट्रेशन छूट गया तो?', 'company registration miss ho gaya?',
   'Contact your faculty placement coordinator immediately. Registrations should be done within 24 hours; extensions happen only in a few cases.', 'SGT University website', current_date, true, false),
  ('Transport', 'What are the college bus timings?', 'कॉलेज बस का समय क्या है?', 'bus kitne baje aati hai?',
   'Buses reach campus at 8:20 am and leave at 4:40 pm, as per the website (students say about 4:45 pm). Be at your stop 5 minutes early. 55 routes run across Delhi NCR and Haryana, from Rewari, Rohtak, Sohna, Gurugram, Faridabad, Dwarka, Rohini and more.', 'SGT University website', current_date, true, false),
  ('Transport', 'How do I apply for the college bus?', 'कॉलेज बस के लिए आवेदन कैसे करें?', 'bus ke liye apply kaise kare?',
   'Apply on ERP by choosing your pickup point and route, and submit the signed form (yours and a parent''s) to the Student Section. After approval, pay on ERP and the transport team issues the bus pass. The pass is valid for 6 months or 1 year; renew on ERP 7 days before it ends. You cannot board without a valid pass. A duplicate pass costs Rs 200.', 'SGT University website', current_date, true, false),
  ('Transport', 'What are the bus rules?', 'बस के नियम क्या हैं?', 'bus ke rules kya hai?',
   'No food or cold drinks in the bus. Hostel students cannot use the bus. Travelling without a valid pass is fined Rs 1000 plus 6 months'' fee. Transport fees are not refundable.', 'SGT University website', current_date, true, false),
  ('Hostel', 'What are the hostel fees?', 'हॉस्टल की फीस कितनी है?', 'hostel fees kitni hai?',
   'The website lists: twin sharing Rs 2,00,000, three sharing Rs 1,80,000, four sharing Rs 1,40,000 a year. Mess is included. Fees are paid yearly; no instalments. Check the current amount with the hostel office, as the website does not give a year.', 'SGT University website', current_date, true, false),
  ('Hostel', 'What are the hostel names?', 'हॉस्टल के नाम क्या हैं?', 'hostel ke naam kya hai?',
   'Girls: Ganga, Kaveri, Godavari, Krishna, Yamuna, Narmada and Saraswati. Boys: Nilgiri and Kanchanjanga. PG: C.V. Raman PG Hostel.', 'SGT University website', current_date, true, false),
  ('Hostel', 'What are the hostel timings and rules?', 'हॉस्टल का समय और नियम क्या हैं?', 'hostel ka gate kitne baje band hota hai?',
   'The gate closes at 9:30 pm for both boys and girls. Silent hours are 10 pm to 7 am. Visitors only in the visitors'' room: weekdays 5 to 7 pm, Sundays and holidays 10 am to 7 pm. Leave is taken on ERP. No cooking, appliances (except room AC, April to September), pets or vehicles. Bring your own lock with 3 keys, a dustbin, and a bucket and mug.', 'SGT University website', current_date, true, false),
  ('Hostel', 'What are the mess timings?', 'मेस का समय क्या है?', 'mess ka time kya hai?',
   'Working days: breakfast 7:15 to 8:15 am, lunch 1 to 1:30 pm, dinner 7:30 to 8:45 pm.
Holidays: breakfast 7:30 to 9 am, lunch 1 to 2 pm, dinner 7:30 to 9 pm.
Eat in the mess only and dress properly.', 'SGT University website', current_date, true, false),
  ('Hostel', 'How do I contact my hostel warden?', 'हॉस्टल वार्डन से कैसे बात करें?', 'warden ka number kahan milega?',
   'Every hostel has a warden. Their mobile numbers are displayed in the hostel area.', 'SGT University website', current_date, true, false),
  ('Library', 'How do I issue books from the library?', 'लाइब्रेरी से किताब कैसे लें?', 'library se book kaise issue kare?',
   'Books are issued and returned from 9 am to 5 pm. To become a member, submit the form signed by your Dean with your SGTU ID card. E-books are on sgtuniversity.knimbus.com and the mLibrary app.', 'SGT University website', current_date, true, false),
  ('Scholarship', 'What scholarships are there?', 'कौन सी स्कॉलरशिप मिलती हैं?', 'scholarship kaise milti hai?',
   'Merit (12th or CUET): 90%+ gets 100% tuition, 80 to 89.99% gets 50%, 70 to 79.99% gets 25% (not for MBBS, BDS, BAMS, B.Sc Nursing, B.Pharm, BPT and a few others).
From 2nd year: 75% aggregate, all papers cleared in the first attempt and 80% attendance gives 25% off tuition.
Also sports and arts (state 25%, national 50%), girl child 5%, siblings 35%, defence 5%.
Only one scholarship at a time, tuition fee only.', 'SGT University website', current_date, true, false),
  ('Help', 'How do I report ragging?', 'रैगिंग की शिकायत कैसे करें?', 'ragging ki complaint kaha kare?',
   'Call the National Anti-Ragging Helpline, 24x7 toll-free 1800-180-5522, or email helpline@antiragging.in. Ragging is a criminal offence. You can also file a complaint on sgtuniversity.ac.in/grievance-complaints.', 'SGT University website', current_date, true, false),
  ('Help', 'How do I file a complaint or grievance?', 'शिकायत कैसे दर्ज करें?', 'complaint kaise kare?',
   'Use the online forms at sgtuniversity.ac.in/grievance-complaints (general, exams, ragging, sexual harassment, discrimination and more). You can also contact Students'' Welfare at dsw@sgtuniversity.org, or the Student Counselling Cell, which is confidential.', 'SGT University website', current_date, true, false),
  ('Help', 'Is there a counsellor I can talk to?', 'क्या कोई काउंसलर है?', 'counsellor se baat kar sakte hai?',
   'Yes. The Student Counselling Cell under Students'' Welfare is confidential. Contact dsw@sgtuniversity.org, or talk to your mentor.', 'SGT University website', current_date, true, false),
  ('Calendar', 'What are the holidays in 2026?', '2026 की छुट्टियाँ कौन सी हैं?', 'chuttiyan kab hai?',
   'Coming up: Diwali Sun 8 Nov, Guru Nanak Jayanti Tue 24 Nov. Restricted (optional, with approval): Vishwakarma Day Mon 9 Nov, Bhai Duj Wed 11 Nov, Christmas Fri 25 Dec.', 'SGT University website', current_date, true, false),
  ('Events', 'When is SGT Synergy 2026?', 'एसजीटी सिनर्जी कब है?', 'synergy kab hai?',
   'The website banner says SGT Synergy 2026 is on 18, 19 and 20 November 2026. Synergy is the university techno fest.', 'SGT University website', current_date, true, false),
  ('Events', 'What are the main events and fests?', 'मुख्य इवेंट और फेस्ट कौन से हैं?', 'college me kaunse fest hote hai?',
   'Synergy (techno fest), Pradarshan (engineering tech fest), YUGAM, Diwali Mela, Holi, Teej, Janmashtami, Christmas, and faculty events like Krishi Mela and moot courts. The student council is Prabandhan.', 'SGT University website', current_date, true, false),
  ('Clubs', 'How many academic clubs are there?', 'कितने एकेडमिक क्लब हैं?', 'academic club kitne hai?',
   'The website says there are 80 academic clubs run by students with faculty advisors. Anvaya is the student body for them. You can join one or more.', 'SGT University website', current_date, true, false)
  returning id, question_en
)
insert into public.faq_aliases (faq_id, text)
select c.id, a from c, unnest(case c.question_en
  when 'Which faculties are in which block?' then array['bca kis block me hai', 'law kahan hai', 'pharmacy kis block me hai', 'dental block', 'nursing block', 'mba kahan padhte hai', 'hotel management block', 'exam cell kahan hai', 'registrar office']
  when 'Which gate do I use to enter campus?' then array['entry gate', 'gate number 1', 'main entrance']
  when 'What is the university address?' then array['college location', 'sgt kahan hai', 'pin code']
  when 'Important office contacts' then array['student section number', 'contact number', 'helpline number', 'phone number', 'email id', 'accounts email', 'exam cell email']
  when 'How do I pay my fees?' then array['fees online', 'upi se fees', 'fee installment', 'emi me fees', 'erp payment']
  when 'Who do I contact about fees?' then array['accounts department', 'fee problem', 'fee issue']
  when 'What should I take to the exam hall?' then array['exam me phone le ja sakte hai', 'admit card', 'exam documents']
  when 'I lost my admit card. What do I do?' then array['duplicate admit card', 'admit card download']
  when 'When are the end-term exams?' then array['date sheet', 'exam date', 'semester exam kab hai']
  when 'How do I get my answer sheet re-checked?' then array['rechecking', 're evaluation', 'copy dikhwani hai', 'marks kam aaye']
  when 'What if I miss the re-appear form?' then array['back paper', 'reappear exam', 'supply exam']
  when 'Can I write my exam in Hindi?' then array['exam ka medium', 'hindi medium']
  when 'Can a shortage of attendance be excused?' then array['attendance condone', 'detained ho gaya', 'make up class', 'medical attendance']
  when 'Where do I get my grade card and certificates?' then array['marksheet kahan milegi', 'migration certificate', 'degree kab milegi', 'duplicate marksheet']
  when 'When do I get my student ID card?' then array['new id card', 'id card nahi mila']
  when 'What do I need for placements?' then array['placement criteria', 'placement cell', 'job kaise milegi', 'internship']
  when 'I missed a company registration. What now?' then array['placement registration missed']
  when 'What are the college bus timings?' then array['bus route', 'bus kahan se chalti hai', 'bus kab aati hai', 'route list']
  when 'How do I apply for the college bus?' then array['bus pass kaise banaye', 'bus pass renew', 'duplicate bus pass', 'transport form']
  when 'What are the bus rules?' then array['bus me khana', 'bus fine', 'transport fees refund']
  when 'What are the hostel fees?' then array['hostel charges', 'hostel kitne ka hai', 'hostel fee installment']
  when 'What are the hostel names?' then array['girls hostel name', 'boys hostel name', 'pg hostel']
  when 'What are the hostel timings and rules?' then array['hostel rules', 'hostel gate time', 'hostel me kya le jana hai', 'visitor time', 'hostel leave']
  when 'What are the mess timings?' then array['mess timing', 'breakfast kitne baje', 'dinner time', 'lunch time']
  when 'How do I contact my hostel warden?' then array['warden number', 'warden kaun hai']
  when 'How do I issue books from the library?' then array['library card', 'library membership', 'ebooks', 'book issue']
  when 'What scholarships are there?' then array['scholarship criteria', 'fee concession', 'merit scholarship', 'sports scholarship']
  when 'How do I report ragging?' then array['ragging helpline', 'koi ragging kar raha hai', 'senior pareshan kar raha hai']
  when 'How do I file a complaint or grievance?' then array['grievance form', 'shikayat', 'harassment complaint']
  when 'Is there a counsellor I can talk to?' then array['stress ho raha hai', 'mental health', 'counselling cell', 'tension hai']
  when 'What are the holidays in 2026?' then array['holiday list', 'diwali ki chutti', 'chutti kab hai', 'leave list']
  when 'When is SGT Synergy 2026?' then array['synergy date', 'tech fest kab hai']
  when 'What are the main events and fests?' then array['fest', 'events list', 'cultural fest']
  when 'How many academic clubs are there?' then array['anvaya', 'academic club']
  else array[]::text[] end) as a;

-- Atul's E Block answers, now with what the website adds.
update public.faq_cards set answer = 'The SOET (E Block) Student Section is in room 201, 2nd floor. Go there for any student-related query; for a personal problem you can also talk to your mentor. Final grade cards and certificates are given at the Student Section in A Block. Phone: 93195 92846 (ext. 6139 / 6140).'
  where question_en = 'Where is the Student Section?' and owner = 'Campus Connect team';
update public.faq_cards set answer = 'College runs from 9 am to 4:30 pm. The college bus leaves at about 4:40 to 4:45 pm.'
  where question_en = 'What are the college timings?' and owner = 'Campus Connect team';
update public.faq_cards set answer = 'If your attendance is below 75% in a subject, you are detained and cannot sit that exam. In exceptional cases the Dean can excuse up to 5%. Keep it above 75%.'
  where question_en = 'What happens if my attendance is below 75%?' and owner = 'Campus Connect team';
update public.faq_cards set answer = 'Girls hostels (Ganga, Kaveri, Godavari, Krishna, Yamuna, Narmada, Saraswati): on the C Block side.
Boys hostels (Nilgiri, Kanchanjanga): at the T-point between E Block and A Block.
PG: C.V. Raman PG Hostel.'
  where question_en = 'Where are the hostels?' and owner = 'Campus Connect team';
update public.faq_cards set answer = 'Blocks: A, B, C, D and E, with the Law faculty in the block next to E.
E Block (SOET): the first block after Gate 1. A Block: Agriculture, Science, Mass Comm, Hotel Management, Commerce, Fashion and Design. B Block: Dental. C Block: Medicine and Allied Health. D Block: Physiotherapy, Pharmacy, Nursing, Ayurveda.'
  where question_en = 'Which blocks are on campus?' and owner = 'Campus Connect team';
