# Replacement recordings needed

Three scenes in the film use demo data that reads as test data. They are marked `replace` in `edl.json` and
in `src/Film.tsx` (a label shows in Remotion Studio only). Until new recordings arrive, the film keeps the
current footage; nothing is faked or redrawn.

| Scene | Current file | Problem |
|---|---|---|
| Find teammates | find-teammates.mp4 | Placeholder post text ("About this hackathon this is the description of hackathon"); the same account (Atul) owns the post and sends the interest request; Accept is never completed |
| Polls | polls.mp4 | Placeholder poll ("Hello Fresher": Hi / Hello / What's up) with one vote |
| Lost & Found | lost-found.mp4 | Empty list and an empty form; nothing is posted or returned |

## Before you record (all three)
- Same phone set-up as before: portrait, the phone's own screen recorder, Do Not Disturb on, no touch dots.
- If the recorder can hide its floating controls, hide them. If not, drag the bubble to the bottom-right
  corner over plain background before you start, and do not touch it during the take.
- Use two real team accounts on two phones (or sign out and in between takes): Atul and Ishan or Jatin. Their
  name, course and year will be on screen, so check they are happy to appear.
- Real content only: a real event you are actually entering, a real question, a real item. Do not create extra
  accounts to inflate votes or replies.
- Never type a phone number or registration number. The Teammates accept step reveals the contact each side
  chose to share, so use a contact the team is happy to show in public (the project's own email or handle).
- Pause about one second before and after every tap. Scroll slowly. Keep each take short (20 to 40 s).
- Save into `video/public/recordings/` with the names below.

## 1. Find teammates (teammates-a.mp4 on Atul's phone, teammates-b.mp4 on the second phone)
1. **A (Atul):** Home → Find teammates → Create a post. Fill it in for real:
   - What do you need? "Members for my team"
   - Event or opportunity: the event you are actually entering
   - Tell students about it: one or two plain sentences on what you are building
   - Where is it? and Location or venue: the real place
   - Event date
   - Skills or interests needed, for example "UI design, React Native"
   - People needed
   
   Tap **Publish post** and stay on the published post for 2 s. (The typing can be skipped in the film; the
   Publish tap and the published post matter.)
2. **B (second account):** Find teammates → open Atul's post → in **Interested?**:
   - write a short introduction
   - add the contact to share
   - turn on "Share this contact only if I am accepted"
   - tap **I'm interested** and hold on "Request sent. You can follow it in My requests." for 2 s
3. **A:** open the notification "<name> is interested: <post title>" → the request card shows the name,
   course, year and message. Then:
   - tap **Accept request**
   - fill in "Your contact to share" and turn on the share switch
   - tap **Accept and share contact**
   - hold on the accepted card for 2 s

The film will use about 9 s: the published post, the request being sent, the notification, and Accept, with a
close-up on the request card and the Accepted state.

## 2. Polls (polls-a.mp4 for creating the poll, polls-b.mp4 for voting)
1. **A:** Polls → + → Create a poll. Use a real question students would answer. For example, "Where do you
   study between classes?", with up to four answers such as "E Block library", "Canteen", "Classroom" and
   "Somewhere else". Choose Open for and Show my name, then tap **Post poll**.
2. Vote once from each other team account before the main take (results only show after you vote).
3. **B (an account that has not voted):** open Polls. The poll shows "N votes. Results show after you vote."
   - pick one answer, pause, tap **Vote**
   - hold on the results (percentages, your answer ticked) for 2 s
   - do not switch answers before voting

The film will use the vote and the result (about 4 s), with a close-up on the result bars.

## 3. Lost & Found (lostfound-a.mp4 on the finder's phone, lostfound-b.mp4 on the owner's phone)
Use a real, ordinary item, not an ID card or wallet (the app asks for no photos of those).
1. **Finder (Ishan or Jatin):** Lost & Found → **I found something** → fill in:
   - What is it?: choose the type
   - Short name: for example "Blue steel bottle"
   - Details: what it looks like, keeping one detail back
   - Where: for example "E Block library, near the lift"
   - When: today
   - Photo: optional
   
   Tap **Post**, then hold on the list showing the new Found card for 2 s.
2. **Owner (Atul):** Home → Lost & Found → the Found card in the list → open it → **This is mine?**:
   - write a short note with the detail only the owner would know
   - tap **This is mine**
   - hold on "Sent. <finder> will see your reply." for 2 s
3. **Finder:** open the post → Replies → Atul's reply → tap **Accept** → hold on
   "Accepted. Meet Atul at the Student Section (E Block, room 201)." for 2 s.
4. Optional, finder: **Returned, close this post** → Close post.

The film will use about 6 s: the posted card, the reply, and the accepted handover line, with a close-up on
the handover line. The film's line can then say something the footage proves, such as "Handovers happen in
person." (the app's own words).

## After the recordings arrive
They are read with `scripts/contact-sheet.py`, cut by adding them to `edl.json`, cleaned by
`scripts/make-clips.py`, given close-ups in `src/Film.tsx`, rendered (master and web), checked frame by frame
for private data and recorder artefacts, and shown for approval before anything else changes.
