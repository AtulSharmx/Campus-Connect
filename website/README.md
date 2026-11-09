# Campus Connect public website

Static HTML/CSS/vanilla JS. No app credentials or npm build required for this website. Publish the website/ directory only. Preserve the existing admin service.

## Local preview (PowerShell)

```powershell
$env:HOST="0.0.0.0"
$env:PORT="8080"
node scripts/website-dev.mjs
```

Run from the repository root. Open the printed localhost address. For a phone on the same network, replace localhost with the laptop Wi-Fi IPv4 address; keep the printed port. Busy ports automatically advance. Ctrl+C stops the preview.

## Release settings

site-config.js owns apkUrl, apkSizeBytes, playUrl (Google Play, hidden until set), filmUrl/filmPoster (product film, poster until set) and siteUrl. The current APK is downloads/campus-connect.apk. Recheck its version and installation before release. Contact is atul.s1@sgtuniversity.ac.in.

Confirm the exact purchased domain before publishing; current configured spelling is campusconnets.in. Run `node scripts/website-meta.mjs https://CONFIRMED-DOMAIN/` before DNS connection, then review metadata, sitemap and robots. Preserve admin, mail and unrelated DNS records. Verify public HTTPS, actual downloads, redirects and Search Console after connecting.

This release is Android-only. See DESIGN-NOTES.md for pages, design system and settings. The product film lives in ../video (Remotion). Keep font licences with the distributed assets.
