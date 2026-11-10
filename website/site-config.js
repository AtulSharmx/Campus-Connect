// Public release settings. Leave a value empty to hide what depends on it.
window.CAMPUS_CONFIG = Object.freeze({
  apkUrl: '/downloads/campus-connect.apk',
  apkSizeBytes: 100813749,
  playUrl: '', // Google Play listing; the Download page shows it once set
  // Film v2 with music and UI sounds, local preview (not yet approved: three demo scenes may be re-recorded).
  // Source: video/out/campus-connect-film-web.mp4. Bump ?v= whenever the file is replaced, so browsers fetch it again.
  filmUrl: '/assets/film/campus-connect-film.mp4?v=2-audio', // product film (mp4); the home page swaps the poster for a player once set
  filmPoster: '/assets/film/film-poster.jpg',
  filmCaptions: '', // WebVTT captions for the film
  filmLength: '1:07', // not shown in the current film layout
  siteUrl: 'https://www.campusconnets.in/',
  // The home page QR (assets/qr-download.svg) opens https://campusconnets.in/download/.
  // Keep false until that address is live and the printed code has been scanned on a real phone.
  qrReady: false,
});
