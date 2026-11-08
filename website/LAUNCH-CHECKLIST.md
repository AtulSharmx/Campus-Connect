# Before connecting the domain: SEO, AEO & GEO

**Launch reminder for this project:** before connecting or changing the public domain, confirm its exact spelling with Atul and complete the checks below. The current domain stays `campusconnets.in`; it is not automatically treated as a typo. Do not touch the app, admin deployment, or unrelated DNS records.

## What these terms mean

| Term | Meaning | What we actually do here |
| --- | --- | --- |
| SEO | Search Engine Optimization: help search engines find and understand useful pages. | Descriptive titles, crawlable static HTML, mobile layouts, canonical URLs, sitemap, links and fast local assets. |
| AEO | Answer Engine Optimization: an industry term for presenting clear answers to specific questions. | Plain answers about the app, audience, installation, iPhone availability and project identity, without changing the site's student-friendly tone. |
| GEO | Generative Engine Optimization: improving discoverability/representation in generated answers. | Consistent factual descriptions, visible team identity, useful supporting pages and accurate structured data. No fabricated proof or hidden instructions for AI crawlers. |

These approaches overlap. Google says its existing SEO practices also apply to AI Overviews and AI Mode; there is no special AI schema or required AI text file. Indexing, rank and AI citations are not guaranteed. FAQ markup alone does not guarantee a rich result. Mobile visitors use the same public website; this checklist does not make the installed APK searchable internally or complete App Store optimization.

## Before deployment or DNS changes

1. Confirm the exact public domain with Atul. Keep `campusconnets.in` unless he supplies a different confirmed domain.
2. Get the latest tested Android APK, publish it to a real download URL, and set `apkUrl` in `site-config.js`. Test its contents/install version. An older build is not a substitute.
3. Real Android screenshots have been supplied and connected to the hero/features. The completed Ask Me response is used; its loading duplicate is excluded. Check the screenshots remain representative of the release at publication time.
4. The user confirmed the public emails: `atul@campusconnect.in`, `ishan.raj@campusconnect.in`, and `jatin@campusconnect.in`. Atul is the primary support/privacy contact. Verify that these mailboxes receive mail before launch; website links alone do not provision email hosting. Confirm the Privacy Policy accurately describes the actual deployed app/services and that the team can process manual data requests. These are project-specific pages, not a certification of legal compliance.
5. Use only Atul, Ishan and Jatin as the credited team, without invented roles, company registration or university affiliation.
6. Run this from the repository root with the confirmed site root:

   ```bat
   node scripts\website-meta.mjs https://campusconnets.in/
   ```

   This synchronizes all public page canonical URLs, social URLs/images, structured data URLs, `site-config.js`, `robots.txt` and `sitemap.xml`. It does not deploy or change DNS.
7. Check that every indexed page has one descriptive title/H1, a unique description, a correct canonical, a working public response and a link from another page. Check sitemap XML and structured JSON syntax. Do not add fake ratings, offers, addresses or official-university claims.
8. Test at phone/tablet/desktop widths. Recheck keyboard controls, contrast, reduced-motion behavior, footer/legal links, HTTPS asset URLs and installation guidance. Use PageSpeed Insights after the real HTTPS URL is live; a local layout test is not a measured Core Web Vitals score.
9. Current site uses self-hosted fonts and no waitlist, advertising or analytics scripts. If trackers/providers change, update the privacy/cookie explanation first.
10. iPhone browser version: build with `npm run build:student-web`, deploy `dist-student` as the separate student static app, connect its confirmed subdomain, and set `webAppUrl` in the public site config. Keep `iosUrl` empty unless a genuine App Store/TestFlight release exists. Test Safari sign-in, Home Screen mode, photo upload and navigation on a real iPhone before public promotion. This online browser build does not enable system Web Push.

## Domain connection

1. Deploy only the public static website to the existing Render service, not the whole two-service Blueprint.
2. Check its Render URL, including APK download, supporting pages and missing-page behavior.
3. Add the confirmed domain in Render Custom Domains.
4. Ask the friend to apply the exact root/www records shown by Render in the existing DNS provider. Preserve `admin`, MX, TXT and all unrelated records. No account password, OTP or domain transfer is needed.
5. Verify in Render and wait for HTTPS/certificate readiness. Pick one canonical host and check root/www redirect to it without loops.

## After the domain is live

1. Check homepage + all sitemap pages return 200 over HTTPS; nonexistent pages should return a real 404 rather than redirect every request to the homepage. The admin SPA's rewrite rule must not be copied into this static site.
2. Recheck canonical URLs, Open Graph image access, robots and sitemap on the final domain. Ensure no hosting setting adds `noindex` to the public site. Keep the admin site's existing search restrictions.
3. Add the domain in Google Search Console. Ask the DNS owner to add Google's exact verification TXT value. Keep all other DNS records. Verify ownership, submit `https://CONFIRMED-DOMAIN/sitemap.xml`, and use URL Inspection on the homepage and important pages.
4. Request indexing if offered, then monitor Page Indexing and Search Performance. Discovery can take time. Also verify the site in Bing Webmaster Tools if desired. Do not buy a ranking guarantee.
5. Run mobile/desktop PageSpeed Insights and fix measured issues. Test a real Android download and an actual iPhone link only when configured.
6. Keep app availability, policies, team details and screenshots current. Build genuine references from the project's own social profiles or legitimate university/club pages with permission; do not create fake citations or backlinks.

## Primary sources checked

- Google SEO Starter Guide: https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- Google AI features and your website: https://developers.google.com/search/docs/appearance/ai-features
- Google sitemap guide: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- GEO research paper: https://arxiv.org/abs/2311.09735
- Apple distribution: https://developer.apple.com/documentation/xcode/distributing-your-app-for-beta-testing-and-releases
- Apple membership: https://developer.apple.com/programs/
- Apple TestFlight: https://developer.apple.com/testflight/
- Render domains: https://render.com/docs/custom-domains

Checked 8 November 2026. Recheck provider requirements at the actual launch, especially Apple membership and distribution rules.

## Student browser app deployment

- Existing `render.yaml` (public/admin) stays unchanged. `render-student.yaml` describes only the new student site. Do not recreate or replace the admin service.
- Build command: `npm ci && npm run build:student-web`; publish directory: `dist-student`. Configure the same public Supabase URL/publishable key as the Android app. Never put a service-role key or AI key in public environment variables.
- Proposed student host is `app.campusconnets.in`. Confirm the domain first; then use the exact Render hostname supplied for that new service in an `app` CNAME. Preserve `admin`, MX, TXT and unrelated records.
- Student SPA routes need the fallback to `/index.html`. The marketing website must keep its real static 404 behavior.
- The student app uses a build-time flag. Existing admin builds default to admin and are not switched by a URL query. The APK's behavior is unchanged.
- Public landing pages stay indexable; authenticated student app pages use noindex. The public sitemap includes the iPhone guide, not private account pages.
- Build/link locally: run `npm run build:student-web`, then `npm run preview:student-web` on port 5502. Landing links automatically use the same local hostname with port 5502. A public HTTPS deployment is needed for real users outside the preview network.
- Home Screen metadata/manifest are supplied. There is no offline data cache or browser system push in this version.

Hosting budget check: Render Hobby includes two custom domains; extra domains are billed separately. The new student Blueprint deliberately does not auto-add a custom domain. Use the service's actual free onrender.com address in `webAppUrl` if avoiding an extra custom-domain charge, or choose another suitable static host before adding `app`. Check the actual plan at deployment: https://render.com/docs/custom-domains

## Local verification — 8 November 2026

- Student production export completed. Lint, TypeScript and app self-check passed.
- Eight platform-mode checks passed, including the existing admin default and native Android behavior.
- Chromium mobile browser checks passed for signup/recovery at 320/390 px and twelve authenticated student routes with an intercepted fixture backend. Ask Me submission, browser date input, student/admin routing separation, manifest and deep links passed; no page errors were recorded. These fixture checks do not prove live account creation, SMS delivery or live backend writes.
- Public iPhone CTA, guide, footer and app-login navigation passed at 390/1440 px on both local public preview servers. Home and guide screenshots were inspected.
- Real iPhone Safari, Home Screen launch, photo upload and the final HTTPS deployment still require device testing. No native iOS build, offline mode or browser system push is provided by this change.

Desktop preview revision: the earlier footer-size/button-height polish was removed after user feedback. Changes now apply only above 850 px: a viewport-sized hero, a bounded 420 px preview panel, a lighter background without the centre stripe, feature previews without a second coloured slab, and a bounded team preview. Hero, full phone and CTA fit in the tested 1024x650, 1280x620, 1366x650, 1536x680, 1920x900 and 2560x1200 viewports without horizontal overflow. All four feature tabs and team screenshots passed at 1024/1366/1920 px. Mobile screenshots at 320/390/768 px were byte-identical with the desktop revision enabled and disabled. Lint and TypeScript passed. Actual device and final live-domain verification remain pending.

Desktop readability follow-up: feature/team body copy is 17 px, feature lists and links 15 px, community descriptions 16 px, and community labels 14 px above 850 px. Closed community cards have equal height and aligned labels; opening the Lost & Found screenshot does not stretch adjacent cards. The club CTA is now a contained navy button. Chromium checks passed at 1024/1280/1366/1920 px for typography, card alignment, expanded previews and the FAQ CTA opening/scrolling below the sticky header. Hero viewport and mobile pixel comparisons still pass; lint and TypeScript passed.
