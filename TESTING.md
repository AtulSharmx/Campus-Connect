# Pilot test checklist

Run this on a real Android phone (the APK, or Expo Go with `npx expo start --tunnel`) and on a laptop for the
admin website. Tick each line. If anything fails, note the screen and what you did.

## Before the pilot (admin website)
- [ ] Admin panel → **Show sample data** is **off**.
- [ ] Places: real places added (library, admin office, canteen, hostels, accounts/fees, medical room),
      each with block, floor and room checked in person. Sample places deleted.
- [ ] Ask Me answers: 15-20 real answers with Hindi and Hinglish questions and a few "other ways students ask".
      At least 5 marked **Most asked**. Sample cards deleted.
- [ ] Every club opened once: description, Instagram link opens the right page (check Happy Club), source label right.
- [ ] Turing's Instagram link added if found.
- [ ] Club heads linked only after checking their ID card in person.

## Sign up and log in (phone)
- [ ] New account: course list searches; Year only offers valid years (BCA 1-4, MBBS ends with Internship).
- [ ] Confirm password refuses a paste.
- [ ] OTP screen shows "Pilot build: test OTP in use"; 123456 creates the account and opens Home.
- [ ] Signing up again with the same registration number shows "You already have an account" → Log in fills the number.
- [ ] Wrong password shows "Registration number or password is incorrect."
- [ ] Log out asks for confirmation; logging back in works; the app remembers you after closing it.

## Home
- [ ] Greeting matches the time of day and shows your first name.
- [ ] Search bar opens Ask Me with the keyboard up.
- [ ] Sections with nothing in them are hidden; pull down refreshes.
- [ ] Taking members → a club opens its page.

## Clubs
- [ ] Search finds a club by name or description; All / Open now / Following filters work.
- [ ] Club page: facts, events, source label; Follow → Following; the club shows a bookmark in the list.
- [ ] Instagram button opens the club's page; Register opens the form (when a club has one).
- [ ] "Know a club that is missing? Tell us" sends, and it appears in the admin Inbox.

## Notices and places
- [ ] Filters All / University / Clubs / Events / Following work; followed clubs' new notices come first.
- [ ] Notice page shows photo and event date; "Where is this?" opens the place.
- [ ] Find a place: search and category chips; place page shows block, floor, room and Last checked.

## Ask Me
- [ ] Most asked suggestions answer when tapped.
- [ ] "library kahan hai" (Hinglish), "लाइब्रेरी कहाँ है" (Hindi) and "where is the library" (English) all find the same answer, in that language.
- [ ] Nonsense text says "I don't know that yet"; Tell us this question → thanks message; it appears in the admin Inbox
      without any phone number or registration number in it.

## Polls
- [ ] Home shows four boxes (Ask Me, Polls, Find a place, Clubs); each opens the right screen.
- [ ] Create poll: 2-4 answers, add/remove answers, duplicate answers are refused, 24 hours / 3 days / 7 days.
- [ ] "Show my name" off shows "Anonymous student"; on shows your name.
- [ ] Before voting no percentages show; after Vote the results appear and your answer has a tick.
- [ ] A second phone (another account) votes; pull down on the first phone and the total goes up.
- [ ] Filters All / Active / Closed / My polls work; a 4th poll in one day is refused.
- [ ] Report a poll from 3 accounts: it disappears for others; the creator sees "Hidden by the team".
- [ ] Admin website → Polls: reported poll is on top with reasons; Show again / Hide / Pause creator / Delete work.
- [ ] Deleting your own poll asks first.

## Club head (phone, linked account)
- [ ] Me → Manage my club opens the club.
- [ ] Edit club details → Sent for approval; My submissions shows "Waiting for approval".
- [ ] New notice with a photo and a date → Sent for approval.
- [ ] After the admin approves/rejects: status updates, reject reason shows.

## Admin (laptop browser)
- [ ] Students who log in on the website see "This website is for the Campus Connect team".
- [ ] Waiting for approval: club change shows before/after; Approve updates the club page and marks it confirmed.
- [ ] New university notice with Pin → shows under Important on Home.
- [ ] Add/edit a club, a place and an answer; delete a sample place.
- [ ] Inbox → Write answer pre-fills the question; saving removes it from the inbox.
- [ ] Users: change a role (not your own).

## Phone conditions
- [ ] Airplane mode: screens show "No connection" with Try again, and recover when back online.
- [ ] Large system font size: text wraps, nothing is cut off.
- [ ] TalkBack: tabs, buttons and the Ask Me button are read out with sensible names.
- [ ] A small phone (around 5.5") and a large one both look right, including the raised Ask Me button.
