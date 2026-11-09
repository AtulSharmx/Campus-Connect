// Public release settings. Leave a value empty to hide what depends on it.
window.CAMPUS_CONFIG = Object.freeze({
  apkUrl: '/downloads/campus-connect.apk',
  apkSizeBytes: 100813749,
  playUrl: '', // Google Play listing; the Download page shows it once set
  filmUrl: '', // product film (mp4); the home page swaps the poster for a player once set
  filmPoster: '',
  filmCaptions: '', // WebVTT captions for the film
  filmLength: '', // shown next to Play, e.g. '0:30'
  siteUrl: 'https://campusconnets.in/',
  // The home page QR (assets/qr-download.svg) opens https://campusconnets.in/download/.
  // Keep false until that address is live and the printed code has been scanned on a real phone.
  qrReady: false,
});
