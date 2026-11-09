/* Campus Connect public website. Settings come from site-config.js; no tracking, no storage. */
const config = window.CAMPUS_CONFIG || {};

// Mobile menu
const menuBtn = document.querySelector('.menu-btn');
const nav = document.getElementById('site-nav');
if (menuBtn && nav) {
  const setOpen = (open) => { menuBtn.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); };
  menuBtn.addEventListener('click', () => setOpen(menuBtn.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); menuBtn.focus(); } });
  matchMedia('(min-width: 761px)').addEventListener('change', (e) => e.matches && setOpen(false));
}

const head = document.querySelector('.site-head');
if (head) addEventListener('scroll', () => head.classList.toggle('scrolled', scrollY > 8), { passive: true });

// Only this site's own file or an https link may be used as a download.
const safeUrl = (raw) => {
  try { const u = new URL(raw, location.href); return u.protocol === 'https:' || u.origin === location.origin ? u.href : null; } catch { return null; }
};

const apk = config.apkUrl && safeUrl(config.apkUrl);
document.querySelectorAll('[data-apk]').forEach((a) => {
  if (apk) { a.href = apk; if (new URL(apk).origin === location.origin) a.setAttribute('download', 'campus-connect.apk'); }
  else { a.setAttribute('aria-disabled', 'true'); a.addEventListener('click', (e) => e.preventDefault()); }
});
const size = config.apkSizeBytes ? `${Math.round(config.apkSizeBytes / 1048576)} MB` : '';
document.querySelectorAll('[data-apk-size]').forEach((el) => { el.textContent = size; });

// Google Play: hidden until config.playUrl is set.
const play = config.playUrl && safeUrl(config.playUrl);
document.querySelectorAll('[data-play]').forEach((el) => {
  if (!play) return;
  el.hidden = false;
  el.querySelectorAll('a').forEach((a) => { a.href = play; });
});

// Product film: the poster stays until config.filmUrl is set, and nothing loads until Play is pressed.
const film = config.filmUrl && safeUrl(config.filmUrl);
const frame = document.querySelector('.film-frame');
if (film && frame) {
  const video = document.createElement('video');
  video.controls = true;
  video.preload = 'none';
  video.playsInline = true;
  video.src = film;
  if (config.filmPoster) video.poster = config.filmPoster;
  video.setAttribute('aria-label', 'Campus Connect product film');
  frame.replaceChildren(video);
}

// Inside: the phone on the right shows the screen of the chapter in view.
const stage = document.querySelector('.stage .phone');
if (stage && 'IntersectionObserver' in window) {
  const [current, next] = stage.querySelectorAll('img');
  const show = (src, alt) => {
    if (current.getAttribute('src') === src) return;
    next.src = src; next.alt = alt;
    next.onload = () => { next.style.opacity = '1'; setTimeout(() => { current.src = src; current.alt = alt; next.style.opacity = '0'; }, 360); };
  };
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const img = e.target.querySelector('.phone img');
    if (img) show(img.getAttribute('src'), img.alt);
  }), { rootMargin: '-45% 0px -45% 0px' });
  document.querySelectorAll('.chapter').forEach((c) => io.observe(c));
}
