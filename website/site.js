/* Campus Connect public website. Settings come from site-config.js; no tracking, no storage. */
const config = window.CAMPUS_CONFIG || {};

/* ---------- Phone menu ---------- */
const menuBtn = document.querySelector('.menu-btn');
const sheet = document.getElementById('menu-sheet');
if (menuBtn && sheet) {
  const setOpen = (open, returnFocus = true) => {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('.label').textContent = open ? 'Close' : 'Menu';
    sheet.classList.toggle('open', open);
    sheet.toggleAttribute('inert', !open);
    document.body.classList.toggle('menu-open', open);
    if (open) sheet.querySelector('a').focus();
    else if (returnFocus) menuBtn.focus();
  };
  sheet.setAttribute('inert', '');
  menuBtn.addEventListener('click', () => setOpen(menuBtn.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet.classList.contains('open')) setOpen(false); });
  matchMedia('(min-width: 761px)').addEventListener('change', (e) => e.matches && setOpen(false, false));
}

const head = document.querySelector('.site-head');
const onScroll = () => head && head.classList.toggle('scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---------- Download links ---------- */
// Only this site's own file or an https link may be used.
const safeUrl = (raw) => {
  try { const u = new URL(raw, location.href); return u.protocol === 'https:' || u.origin === location.origin ? u.href : null; } catch { return null; }
};

const apk = config.apkUrl && safeUrl(config.apkUrl);
document.querySelectorAll('[data-apk]').forEach((a) => {
  if (apk) { a.href = apk; if (new URL(apk).origin === location.origin) a.setAttribute('download', 'campus-connect.apk'); }
  else { a.setAttribute('aria-disabled', 'true'); a.addEventListener('click', (e) => e.preventDefault()); }
});
const size = config.apkSizeBytes ? `${Math.round(config.apkSizeBytes / 1048576)} MB` : '';
document.querySelectorAll('[data-apk-size]').forEach((el) => { if (size) el.textContent = size; });

// Google Play stays hidden until a real listing is set in site-config.js.
const play = config.playUrl && safeUrl(config.playUrl);
document.querySelectorAll('[data-play]').forEach((el) => {
  if (!play) return;
  el.hidden = false;
  el.querySelectorAll('a').forEach((a) => { a.href = play; });
});
document.querySelectorAll('[data-play-status]').forEach((el) => { if (play) el.textContent = 'Available'; });

/* ---------- Product film ---------- */
// The contact sheet of real screens stays until site-config.js has a filmUrl.
// Nothing downloads until the visitor presses Play, and it never starts on its own.
const film = document.querySelector('.film');
const filmUrl = config.filmUrl && safeUrl(config.filmUrl);
if (film && filmUrl) {
  const playBtn = film.querySelector('.film-play');
  const state = film.querySelector('.film-state');
  playBtn.hidden = false;
  state.textContent = config.filmLength || '';

  const start = () => {
    film.querySelector('.film-error')?.remove();
    const video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.setAttribute('aria-label', 'Campus Connect film');
    if (config.filmPoster) video.poster = config.filmPoster;
    const source = document.createElement('source');
    source.src = filmUrl;
    source.type = 'video/mp4';
    video.append(source);
    const captions = config.filmCaptions && safeUrl(config.filmCaptions);
    if (captions) {
      const track = Object.assign(document.createElement('track'), { kind: 'captions', srclang: 'en', label: 'English', src: captions, default: true });
      video.append(track);
    }
    const busy = Object.assign(document.createElement('div'), { className: 'film-busy' });
    busy.setAttribute('aria-hidden', 'true');
    const showBusy = (on) => { if (on) film.append(busy); else busy.remove(); };
    video.addEventListener('waiting', () => showBusy(true));
    video.addEventListener('playing', () => showBusy(false));
    // The last <source> reports a failed load; the video element does not.
    source.addEventListener('error', () => {
      showBusy(false);
      video.remove();
      const error = document.createElement('div');
      error.className = 'film-error';
      error.setAttribute('role', 'alert');
      error.innerHTML = '<p>The film could not load. Check your connection and try again.</p><button type="button">Try again</button>';
      film.classList.remove('playing');
      error.querySelector('button').addEventListener('click', start);
      film.append(error);
      playBtn.hidden = false;
    });
    playBtn.hidden = true;
    film.classList.add('playing');
    film.append(video);
    showBusy(true);
    video.play().catch(() => showBusy(false)); // a blocked play still leaves the controls
    video.focus();
  };
  playBtn.addEventListener('click', start);
}

/* ---------- Inside: screen viewer ---------- */
const viewer = document.querySelector('.viewer');
if (viewer) {
  const img = viewer.querySelector('.viewer-stage img');
  const buttons = [...viewer.querySelectorAll('.viewer-list button')];
  const live = viewer.querySelector('[aria-live]');
  const show = (btn) => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    const { name, alt } = btn.dataset;
    const srcset = `/assets/screens/${name}-400.webp 400w, /assets/screens/${name}-738.webp 738w`;
    const next = new Image();
    next.sizes = img.sizes;
    next.srcset = srcset;
    img.classList.add('fading');
    const swap = () => { img.srcset = srcset; img.src = `/assets/screens/${name}-738.webp`; img.alt = alt; img.classList.remove('fading'); };
    (next.decode ? next.decode() : Promise.resolve()).then(() => setTimeout(swap, 150), swap);
    live.textContent = `Showing ${btn.querySelector('.name').textContent}`;
  };
  buttons.forEach((b) => b.addEventListener('click', () => show(b)));
}
