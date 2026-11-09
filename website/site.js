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

// The download QR shows only once the public /download address is confirmed (see site-config.js).
if (config.qrReady === true) document.querySelectorAll('.qr').forEach((el) => { el.hidden = false; });

/* ---------- Product film ---------- */
// Frames from the film-in-progress stay until site-config.js has a filmUrl.
// Nothing downloads until the visitor presses Play, and it never starts on its own.
const film = document.querySelector('.film');
const filmUrl = config.filmUrl && safeUrl(config.filmUrl);
if (film && filmUrl) {
  const playBtn = film.querySelector('.film-play');
  playBtn.hidden = false;
  const state = document.querySelector('.film-state');
  if (state) state.textContent = config.filmLength ? `The film, ${config.filmLength}` : 'The film';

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

// Before the film exists, the scene list swaps the frame on the board.
const poster = document.querySelector('.film-poster img');
document.querySelectorAll('.scenes button').forEach((btn, _, all) => btn.addEventListener('click', () => {
  if (!poster || film.classList.contains('playing')) return;
  all.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  const { frame, alt } = btn.dataset;
  poster.classList.add('fading');
  const next = new Image();
  next.src = `/assets/film-frames/${frame}-1280.webp`;
  const swap = () => {
    poster.srcset = `/assets/film-frames/${frame}-480.webp 480w, /assets/film-frames/${frame}-1280.webp 1280w`;
    poster.src = next.src; poster.alt = alt; poster.classList.remove('fading');
  };
  next.decode().then(swap, swap);
}));

/* ---------- Inside: showcase ---------- */
// One phone, six parts of the app. Tabs follow the ARIA tabs pattern; arrows, keys and a swipe also move.
const showcase = document.querySelector('.showcase');
if (showcase) {
  const data = JSON.parse(document.getElementById('show-data').textContent);
  const tabs = [...showcase.querySelectorAll('[role="tab"]')];
  const panel = document.getElementById('show-panel');
  const img = showcase.querySelector('.show-stage img');
  const copy = showcase.querySelector('.show-copy');
  let current = 0;
  const go = (i, focusTab = false) => {
    i = (i + data.length) % data.length;
    if (i === current) return;
    const dir = i > current ? 'left' : 'right';
    current = i;
    const d = data[i];
    tabs.forEach((t, n) => { t.setAttribute('aria-selected', String(n === i)); t.tabIndex = n === i ? 0 : -1; });
    if (focusTab) tabs[i].focus();
    tabs[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    panel.setAttribute('aria-labelledby', tabs[i].id);
    const srcset = `/assets/screens/${d.id}-400.webp 400w, /assets/screens/${d.id}-738.webp 738w`;
    const next = new Image();
    next.sizes = img.sizes;
    next.srcset = srcset;
    img.classList.add(`out-${dir}`);
    copy.classList.add('fading');
    const swap = () => setTimeout(() => {
      img.srcset = srcset; img.src = `/assets/screens/${d.id}-738.webp`; img.alt = d.alt;
      copy.innerHTML = '';
      const h = Object.assign(document.createElement('h2'), { textContent: d.h });
      const p = Object.assign(document.createElement('p'), { className: 'lede', textContent: d.lede });
      const ul = document.createElement('ul');
      d.list.forEach((t) => ul.append(Object.assign(document.createElement('li'), { textContent: t })));
      const count = Object.assign(document.createElement('p'), { className: 'show-count small muted', textContent: `${i + 1} of ${data.length}` });
      copy.append(h, p, ul, count);
      img.classList.remove('out-left', 'out-right');
      copy.classList.remove('fading');
    }, 180);
    (next.decode ? next.decode() : Promise.resolve()).then(swap, swap);
  };
  tabs.forEach((t, n) => {
    t.addEventListener('click', () => go(n));
    t.addEventListener('keydown', (e) => {
      const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (move) { e.preventDefault(); go(current + move, true); }
      if (e.key === 'Home') { e.preventDefault(); go(0, true); }
      if (e.key === 'End') { e.preventDefault(); go(data.length - 1, true); }
    });
  });
  showcase.querySelector('.show-step.prev').addEventListener('click', () => go(current - 1));
  showcase.querySelector('.show-step.next').addEventListener('click', () => go(current + 1));
  // A horizontal swipe on the phone moves to the next or previous part.
  const stage = showcase.querySelector('.show-stage');
  let startX = null;
  stage.addEventListener('pointerdown', (e) => { startX = e.clientX; });
  stage.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 40) go(current + (dx < 0 ? 1 : -1));
  });
}
