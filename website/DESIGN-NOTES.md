# Campus Connect — approved Android landing page

Implemented the approved architecture: Android hero, Bento essentials (Notices, Clubs, Places), Ask Me, Find Teammates, compact campus utilities, student-team trust section, three-step installation, FAQ and final APK action. Original navy/white/ice-blue palette. Self-hosted Inter variable font with its upstream licence. Six supplied screenshots are contextual and open in an accessible modal viewer. No invented metrics or testimonials.

Public platform promotion is Android-only across homepage, supporting pages, footer, metadata and sitemap. The former browser guide and link script were removed from the public directory. App, backend and admin code were not changed in this implementation. Contact: atul.s1@sgtuniversity.ac.in.

QA: Chromium widths 320/390/768/1024/1366/1440/1920; no horizontal overflow or page errors. Six viewer images decode, Escape closes and focus returns. Menu, FAQ anchor, local links, direct APK buttons and timed download acknowledgement passed. JS syntax, lint and TypeScript passed. 276 links/assets checked across ten HTML pages. Actual device install and final public-domain checks remain launch tasks.

Supporting-page styles remain in styles.css; landing.css owns the rebuilt homepage. Historical layout notes elsewhere do not describe this release.

## FAQ, footer and download acknowledgement refinement

FAQ heading/questions/answers enlarged. All public footers use App / Project & Support / Privacy & Policies groups, without displaying email addresses. The Contact page retains the support email. Added a factual Accessibility page with known limits and a barrier-reporting path, not a compliance certification. Existing policy/data-request pages remain linked.

Download message redesigned with an Android file summary, installation help, dismiss controls and a 3.5 second auto-close timer. Its time indicator describes only message dismissal, not file download progress. Reduced-motion preference disables the decorative time-bar animation. Actual browser downloads still start immediately.

Checked footer conventions on https://signal.org/ and https://www.mozilla.org/en-US/ . No irrelevant business policies, fake social links or certification claims were added.

QA: widths 320/390/768/1024/1440/1920, all FAQ rows, no homepage/footer email, contact and accessibility pages, automatic popup dismissal and focus restoration passed. 314 local links/assets across eleven HTML pages passed; lint and TypeScript passed.

## Support pages and motion decision

Android actions now use rounded pill geometry. Added dedicated FAQ and Report a Problem pages and updated footer destinations. Eleven supporting pages share support.css: white canvas, self-hosted Inter, consistent headings, breadcrumb, section navigation, readable paragraphs and related support links. Existing content and known team identity retained. Checked all eleven at 320/390/768/1440 px, local section anchors, keyboard FAQ and rounded CTA; 463 links/assets across thirteen HTML pages passed. Lint and TypeScript passed.

No decorative cookie consent banner was added: the public website has no optional analytics/advertising tracking to accept or reject. Cookies & Storage explains the current behavior. Revisit actual controls if optional trackers are introduced.

Motion preview is pending all user assets. Prefer one restrained real app recording with a poster fallback, explicit pause/play, and reduced-motion behavior; avoid repeating motion across the page or rendering fabricated interactions. Sources checked: https://web.dev/articles/lazy-loading-video and https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion .

Landing finishing pass: retained the approved architecture and navy theme. Refined hero copy measure, introduction spacing, Bento text readability, focus states, feature section rhythm, utility column separators, real SVG utility icons, installation step markers, club callout and footer typography. Rounded Android actions retained. No media walkthrough added before the user's complete recordings. Main page passed the seven-width interaction suite again, including all six viewers/focus, menu, FAQ and APK acknowledgement; 463 local links/assets, lint and TypeScript passed.

Brand and headline update: user selected “Find your people. Find your way.” The higher-resolution app logo asset supplied representative solid pixel samples #163B5E and #0097FF (raster edges/compression contain additional shades). Updated website dark surfaces, buttons and text to logo navy, large headline/accent elements to logo bright blue, and quiet surfaces to blue tints. Body text remains dark for legibility. No native app source changed. Also separated the download help link onto its own line. Palette, headline and overflow checks passed at 320/390/768/1024/1440/1920 px; lint and TypeScript passed.

Composition revision after visual feedback: removed the hero background panel, reduced repetitive coloured card surfaces, joined Bento panels into one intentional group, simplified step markers and utility chrome, and restrained the bright headline accent to “way.” Preserved approved content, Android actions, logo colours, and the fitted screenshot viewer. Desktop/mobile screenshots inspected; seven-width functionality suite, links, lint and TypeScript passed. Aesthetic approval remains the user's judgment rather than a test result.

FAQ interaction: homepage and dedicated FAQ page use a single-open native details group. Opening another question closes the previous answer; tapping an open question closes it. Mobile/desktop, keyboard and club FAQ deep link verified.
