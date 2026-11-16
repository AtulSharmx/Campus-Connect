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
// The main Download buttons get the blob fill (decorative spans, hidden from screen readers). The phone menu's
// button is touch-only, and a disabled button gets nothing.
document.querySelectorAll('.btn[data-apk]:not([aria-disabled])').forEach((a) => {
  if (a.closest('.menu-sheet')) return;
  const blobs = Object.assign(document.createElement('span'), { className: 'blobs', innerHTML: '<i></i><i></i><i></i><i></i>' });
  blobs.setAttribute('aria-hidden', 'true');
  a.classList.add('btn-blob');
  a.append(blobs);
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

/* ---------- Quiet arrivals: a few chosen blocks on Home, Inside, Story and Download ---------- */
// Only what is still below the fold waits, once; anything already on screen is never hidden.
const reveals = document.querySelectorAll('[data-reveal]');
if (reveals.length && 'IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const show = (el) => { el.classList.replace('reveal-wait', 'revealed'); io.unobserve(el); };
  const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && show(e.target)), { rootMargin: '0px 0px -10% 0px' });
  // Keyboard focus can land on a link inside a block that has not crossed the line yet: never focus something unseen.
  document.addEventListener('focusin', (e) => { const el = e.target.closest?.('.reveal-wait'); if (el) show(el); });
  reveals.forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add('reveal-wait');
    io.observe(el);
  });
}

/* ---------- Product film ---------- */
// The opening frame stays, with no Play, until site-config.js has a filmUrl.
// Nothing downloads until the visitor presses Play, and it never starts on its own.
const film = document.querySelector('.film');
const filmUrl = config.filmUrl && safeUrl(config.filmUrl);
if (film && filmUrl) {
  const playBtn = film.querySelector('.film-play');
  playBtn.hidden = false;
  // The board shows the film's own poster until Play. It is in the HTML (sized webp copies of filmPoster), so it
  // is fetched once at the right size; swapping it here would download the large poster a second time.

  // No browser controls: the round button and a click anywhere on the film play and pause it.
  const icon = playBtn.querySelector('path');
  const PLAY = icon.getAttribute('d');
  const PAUSE = 'M7 5h3.2v14H7zm6.8 0H17v14h-3.2z';
  const sync = (on) => {
    film.classList.toggle('is-on', on);
    icon.setAttribute('d', on ? PAUSE : PLAY);
    playBtn.setAttribute('aria-label', `${on ? 'Pause' : 'Play'} Campus Connect film`);
  };

  const start = () => {
    film.querySelector('.film-error')?.remove();
    const video = document.createElement('video');
    video.playsInline = true;
    video.disablePictureInPicture = true;
    video.addEventListener('contextmenu', (e) => e.preventDefault()); // no "Save video as"
    video.addEventListener('play', () => sync(true));
    video.addEventListener('pause', () => sync(false));
    video.addEventListener('ended', () => sync(false));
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
      sync(false);
      error.querySelector('button').addEventListener('click', start);
      film.append(error);
    });
    film.classList.add('playing');
    film.append(video);
    showBusy(true);
    video.play().catch(() => { showBusy(false); sync(false); }); // a blocked play leaves the Play button
  };
  film.addEventListener('click', (e) => {
    if (e.target.closest('.film-error')) return;
    const video = film.querySelector('video');
    if (!video) start();
    else if (video.paused) video.play().catch(() => {});
    else video.pause();
  });
}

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
  let turn = 0; // the latest move wins; an older one stops at its next await
  // Moving on: the old part slides a little the way you're going and fades (180ms), the new one comes in from the
  // other side, phone first, then heading, lede, list and count 40ms apart. Web Animations, so a quick second
  // click picks up from wherever the motion is instead of snapping. Reduced motion: a plain swap.
  const EASE = 'cubic-bezier(.2, .7, .2, 1)'; // the site's --ease
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const running = new Set();
  const run = (el, frames, opts) => {
    const a = el.animate(frames, { easing: EASE, fill: 'both', ...opts });
    running.add(a);
    return a;
  };
  // Freeze every animation (finished or mid-flight) as inline style and drop it, so nothing piles up and the next
  // motion starts from exactly what is on screen.
  const settle = () => {
    running.forEach((a) => { try { a.commitStyles(); } catch { /* element left the page */ } a.cancel(); });
    running.clear();
  };
  const clear = (el) => { el.style.opacity = ''; el.style.transform = ''; };
  const render = (d, i) => {
    copy.innerHTML = '';
    const h = Object.assign(document.createElement('h2'), { textContent: d.h });
    const p = Object.assign(document.createElement('p'), { className: 'lede', textContent: d.lede });
    const ul = document.createElement('ul');
    d.list.forEach((t) => ul.append(Object.assign(document.createElement('li'), { textContent: t })));
    const count = Object.assign(document.createElement('p'), { className: 'show-count small muted', textContent: `${i + 1} of ${data.length}` });
    copy.append(h, p, ul, count);
  };
  const go = async (i, focusTab = false) => {
    const sign = i > current ? 1 : -1; // decided before wrapping, so Next from the last part still slides forward
    i = (i + data.length) % data.length;
    if (i === current) return;
    current = i;
    const t = ++turn;
    const d = data[i];
    tabs.forEach((tab, n) => { tab.setAttribute('aria-selected', String(n === i)); tab.tabIndex = n === i ? 0 : -1; });
    if (focusTab) tabs[i].focus();
    // Bring the chosen tab to the middle of the strip (it scrolls sideways on a phone) without moving the page:
    // scrollIntoView would also jerk the whole page up when the tabs are above the screen.
    const strip = tabs[i].parentElement;
    if (strip.scrollWidth > strip.clientWidth) {
      const tr = tabs[i].getBoundingClientRect(), sr = strip.getBoundingClientRect();
      strip.scrollTo({ left: strip.scrollLeft + tr.left - sr.left - (sr.width - tr.width) / 2, behavior: reduce.matches ? 'auto' : 'smooth' });
    }
    panel.setAttribute('aria-labelledby', tabs[i].id);
    const srcset = `/assets/screens/${d.id}-400.webp 400w, /assets/screens/${d.id}-738.webp 738w`;
    const next = new Image();
    next.sizes = img.sizes;
    next.srcset = srcset;
    const ready = next.decode ? next.decode().catch(() => {}) : Promise.resolve();
    const still = reduce.matches || !img.animate;
    settle();
    if (!still) {
      // The leaving part eases out gently ('ease'): the site's front-loaded curve would drop it in one frame
      // and read as a blink.
      const out = [
        run(img, [{ opacity: 0, transform: `translateX(${-sign * 20}px)` }], { duration: 180, easing: 'ease' }),
        run(copy, [{ opacity: 0, transform: `translateX(${-sign * 12}px)` }], { duration: 180, easing: 'ease' }),
      ];
      await Promise.allSettled(out.map((a) => a.finished));
    }
    await ready;
    if (t !== turn) return;
    img.srcset = srcset; img.src = `/assets/screens/${d.id}-738.webp`; img.alt = d.alt;
    if (img.decode) await img.decode().catch(() => {}); // never show a half-drawn screen
    if (t !== turn) return;
    render(d, i);
    settle();
    clear(copy);
    if (still) { clear(img); return; }
    const enter = [
      run(img, [{ opacity: 0, transform: `translateX(${sign * 20}px)` }, { opacity: 1, transform: 'none' }], { duration: 320 }),
      ...[...copy.children].map((el, n) =>
        run(el, [{ opacity: 0, transform: `translateX(${sign * 12}px)` }, { opacity: 1, transform: 'none' }], { duration: 280, delay: n * 40 })),
    ];
    await Promise.allSettled(enter.map((a) => a.finished));
    if (t !== turn) return;
    settle();
    [img, ...copy.children].forEach(clear);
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
