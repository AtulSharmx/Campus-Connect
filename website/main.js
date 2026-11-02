// Campus Connect landing page.

// When the APK is ready, copy it into this folder and put its file name here,
// e.g. 'campus-connect.apk'. Every Download button then downloads it directly.
// While it is empty, the buttons show a short "almost ready" message instead.
const APK_URL = '';

// Mirrors supabase/seed.sql. Only facts we actually have; nothing invented.
const CLUBS = [
  { name: 'Swarsidhhi', desc: 'Music', hue: 'green', confirmed: true, time: '1-2 hrs', who: 'Anyone', open: true, selection: 'Anyone can join. No audition.' },
  { name: 'Prabhandhan', desc: 'Student council', hue: 'navy' },
  { name: 'Mannthan', desc: 'MUN and debate', hue: 'blue' },
  { name: 'Shutterbugs', desc: 'Photography', hue: 'blue', confirmed: true, time: '3-4 hrs', who: 'Anyone', selection: 'Interview.' },
  { name: 'Dastaan', desc: 'Poetry and storytelling', hue: 'amber', confirmed: true, time: '3-4 hrs', who: 'Anyone', selection: 'Google Form registration, then an interview.', recruits: '2-3 times a year.' },
  { name: 'Antarang', desc: 'Theatre', hue: 'pink' },
  { name: 'Musicity', desc: 'Instrumental music', hue: 'amber', confirmed: true, time: '5-7 hrs', who: 'Anyone', selection: 'Interview, then a task or audition.', recruits: 'Usually at the start of the academic year.' },
  { name: 'Turing', desc: 'Technology', hue: 'teal' },
  { name: 'Chitradhar', desc: 'Art and expression', hue: 'pink' },
  { name: 'The Majesty', desc: 'Western dance', hue: 'navy' },
  { name: 'Alankar', desc: 'Art and craft', hue: 'pink', confirmed: true, time: '5-7 hrs', who: 'Anyone', selection: 'Register through the club\'s Google Form.', recruits: 'After Holi and after the Diwali fest.' },
  { name: 'Rotaract', desc: 'Social service', hue: 'green', confirmed: true, time: '3-4 hrs', who: 'Anyone', selection: 'Interview.', recruits: 'Twice a year.' },
  { name: 'Nritya Aangan', desc: 'Classical and folk dance', hue: 'amber' },
  { name: 'Pehchaan', desc: 'Social awareness', hue: 'teal' },
  { name: 'Film Talkies', desc: 'Filmmaking', hue: 'navy' },
  { name: 'Happy Club', desc: 'Well-being', hue: 'green' },
  { name: 'Virsa', desc: 'Bhangra and Giddha', hue: 'amber' },
  { name: 'Anubhooti', desc: 'Cultural diversity', hue: 'teal' },
  { name: 'Linguasphere', desc: 'Literary', hue: 'blue' },
  { name: 'Artsy', desc: 'Painting', hue: 'pink' },
  { name: 'Kala Kutir', desc: 'Art and craft', hue: 'green' },
  { name: 'Kadam', desc: null, hue: 'navy' },
];

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};
const svgEl = (tag, attrs = {}) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
  return n;
};
const icon = (id) => {
  const s = svgEl('svg', { class: 'icon', 'aria-hidden': 'true' });
  s.append(svgEl('use', { href: `#${id}` }));
  return s;
};

/* ---------------- the board ---------------- */
const TINTS = ['yellow', 'white', 'blue', 'green', 'white', 'pink', 'white', 'blue', 'yellow', 'green', 'white'];
const PINS = ['#133B5F', '#0096FF', '#C2364F', '#17663A'];

function buildBoard() {
  const board = document.getElementById('board');
  const notes = el('div', 'board-notes');
  CLUBS.forEach((club, i) => {
    const note = el('article', `note ${TINTS[i % TINTS.length]}${club.desc ? '' : ' tbd'}`);
    const tilt = ((i * 37) % 7) - 3; // deterministic -3..3
    note.style.setProperty('--r', `${tilt * 0.5}deg`);
    note.style.setProperty('--i', i);
    note.style.setProperty('--pin', PINS[(i * 5) % PINS.length]);
    note.append(el('h3', null, club.name), el('p', null, club.desc ?? 'Details coming soon'));
    if (club.time) note.append(el('p', 'note-fact', `About ${club.time} a week. ${club.who} can join.`));
    if (club.open) note.append(el('span', 'tag', 'Open all year'));
    notes.append(note);
  });
  board.append(notes);
  board.classList.add('pinning');
  setupThread(board, notes);
}

/* A single line that "connects" pins across the board, like the logo's nodes.
   It draws itself once, then sways gently like a real thread. */
function setupThread(board, notesEl) {
  const svg = document.getElementById('thread');
  let pts = [];
  let path, nodes = [];
  let raf = 0;

  // offsetLeft/Top ignore CSS transforms, so this works even while notes are still animating in.
  const measure = () => {
    const limit = board.clientHeight * 0.68;
    const pins = [...notesEl.children].map((n) => ({
      x: notesEl.offsetLeft + n.offsetLeft + n.offsetWidth / 2,
      y: notesEl.offsetTop + n.offsetTop + 13,
    })).filter((p) => p.y < limit);
    // Zig-zag: walk down the board, always jumping to a different column.
    pins.sort((a, c) => a.y - c.y);
    const picked = [];
    for (const p of pins) {
      const last = picked[picked.length - 1];
      if (!last || (Math.abs(p.x - last.x) > 60 && p.y - last.y > 40)) picked.push(p);
      if (picked.length === 5) break;
    }
    return picked;
  };

  const d = (sag) => {
    if (pts.length < 2) return '';
    let s = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + sag(i);
      s += ` Q ${mx} ${my + Math.abs(b.x - a.x) * 0.08} ${b.x} ${b.y}`;
    }
    return s;
  };
  const restSag = () => 22;

  const draw = (animate) => {
    cancelAnimationFrame(raf);
    svg.replaceChildren();
    pts = measure();
    if (pts.length < 2) return;
    path = svgEl('path', { d: d(restSag) });
    svg.append(path);
    nodes = pts.map((p) => {
      const c = svgEl('circle', { cx: p.x, cy: p.y, r: 5.5 });
      svg.append(c);
      return c;
    });
    if (!animate || reduceMotion) return;

    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len}`;
    path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], {
      duration: 1600, delay: 1200, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'backwards',
    }).finished.then(() => { path.style.strokeDasharray = ''; sway(); });
    nodes.forEach((c, i) => c.animate(
      [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1)' }],
      { duration: 380, delay: 1200 + (1600 * i) / (nodes.length - 1), easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' },
    ));
    nodes.forEach((c) => { c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center'; });
  };

  const sway = () => {
    const t0 = performance.now();
    const tick = (t) => {
      const k = (t - t0) / 1000;
      path.setAttribute('d', d((i) => 22 + Math.sin(k * 1.1 + i * 1.3) * 5));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };

  // Wait for fonts so note heights (and pin positions) are final.
  (document.fonts?.ready ?? Promise.resolve()).then(() => draw(true));
  let to;
  window.addEventListener('resize', () => { clearTimeout(to); to = setTimeout(() => draw(false) || (!reduceMotion && path && sway()), 150); });
  // Pause the sway when the board is off screen.
  new IntersectionObserver(([e]) => {
    if (!path || reduceMotion) return;
    if (e.isIntersecting) { if (!raf) sway(); } else { cancelAnimationFrame(raf); raf = 0; }
  }).observe(board);
}

/* ---------------- phone preview ---------------- */
function buildClubList(openClub) {
  const list = document.getElementById('club-list');
  const shown = ['Swarsidhhi', 'Shutterbugs', 'Musicity', 'Alankar', 'Mannthan', 'Antarang', 'Kadam'];
  shown.map((n) => CLUBS.find((c) => c.name === n)).forEach((club) => {
    const row = el('button', 'club-row');
    row.type = 'button';
    const mono = el('span', 'mono', club.name[0]);
    mono.dataset.hue = club.hue;
    const text = el('span', 'club-row-text');
    text.append(el('b', null, club.name), el('span', 'muted', club.desc ?? 'Details coming soon'));
    const status = el('span', club.open ? 'status status-open' : 'status', club.open ? 'Open' : club.confirmed ? 'Confirmed' : 'Info coming');
    row.append(mono, text, status);
    row.addEventListener('click', () => openClub(club.name));
    list.append(row);
  });
}

function renderDetail(club) {
  const box = document.getElementById('club-detail');
  box.replaceChildren();

  const top = el('div', 'detail-top');
  const back = el('button', 'back');
  back.type = 'button';
  back.append(icon('i-back'), document.createTextNode('Clubs'));
  back.addEventListener('click', closeDetail);
  top.append(back);

  const body = el('div', 'detail-body');
  const hero = el('div', 'detail-hero');
  const mono = el('span', 'mono', club.name[0]);
  mono.dataset.hue = club.hue;
  const name = el('div');
  name.append(el('h3', null, club.name), el('span', 'muted', club.desc ?? 'Details coming soon'));
  hero.append(mono, name);
  body.append(hero);

  if (club.confirmed) {
    const facts = el('div', 'facts');
    [[club.time, 'per week'], [club.who, 'can join'], club.open ? ['Open', 'all year'] : ['Not yet', 'announced']]
      .forEach(([b, s]) => { const d = el('div'); d.append(el('b', null, b), el('span', null, s)); facts.append(d); });
    body.append(facts);

    const sel = el('div', 'detail-section');
    sel.append(el('h4', null, 'How selection works'), el('p', null, club.selection));
    body.append(sel);
    if (club.recruits) {
      const rec = el('div', 'detail-section');
      rec.append(el('h4', null, 'When they recruit'), el('p', null, club.recruits));
      body.append(rec);
    }
    const src = el('p', 'source');
    src.append(icon('i-check'), document.createTextNode('Confirmed by the club president on 25 Oct 2026'));
    body.append(src);
  } else {
    body.append(el('p', 'empty-note', 'Time needed, who can join and how selection works will appear here once the club confirms them.'));
    const src = el('p', 'source pending');
    src.append(icon('i-clock'), document.createTextNode('From the university\'s club list. Not yet confirmed by the club.'));
    body.append(src);
  }

  const actions = el('div', 'detail-actions single');
  const follow = el('span', 'app-btn app-btn-primary');
  follow.append(icon('i-plus'), document.createTextNode('Follow club'));
  actions.append(follow);

  box.append(top, body, actions);
}

let closeDetail = () => {};

function setupPhone() {
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const tabbar = document.querySelectorAll('.tabbar [data-for]');
  const detail = document.getElementById('club-detail');

  closeDetail = () => {
    detail.classList.remove('open');
    setTimeout(() => { detail.hidden = true; }, reduceMotion ? 0 : 420);
  };

  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (on && panel.hidden) {
        panel.hidden = false;
        panel.classList.remove('entering');
        void panel.offsetWidth;
        panel.classList.add('entering');
      } else if (!on) panel.hidden = true;
    });
    detail.classList.remove('open');
    detail.hidden = true;
    const key = tab.id.replace('tab-', '');
    const barKey = key === 'places' ? 'home' : key; // Find a place opens from Home in the app
    tabbar.forEach((s) => s.classList.toggle('on', s.dataset.for === barKey));
    if (focus) tab.focus();
  };

  const openClub = (name) => {
    const club = CLUBS.find((c) => c.name === name);
    if (!club) return;
    if (document.getElementById('panel-clubs').hidden) select(document.getElementById('tab-clubs'));
    renderDetail(club);
    detail.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => detail.classList.add('open')));
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); select(tabs[(i + step + tabs.length) % tabs.length], true); }
      if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); select(tabs[e.key === 'Home' ? 0 : tabs.length - 1], true); }
    });
  });

  document.querySelectorAll('[data-open-tab]').forEach((b) =>
    b.addEventListener('click', () => select(document.getElementById(`tab-${b.dataset.openTab}`))));
  document.querySelectorAll('.device [data-club]').forEach((b) =>
    b.addEventListener('click', () => openClub(b.dataset.club)));

  buildClubList(openClub);
  select(tabs[0]);
}

/* ---------------- download ---------------- */
// With APK_URL set, every Download button downloads the APK.
// Without it, the hero button just glides to "Get the app" and the main button does nothing yet.
function setupDownload() {
  document.querySelectorAll('[data-download]').forEach((btn) => {
    if (APK_URL) {
      btn.href = APK_URL;
      btn.setAttribute('download', 'campus-connect.apk');
      btn.setAttribute('type', 'application/vnd.android.package-archive');
      btn.dataset.noScroll = '';
    } else if (btn.dataset.download === 'file') {
      btn.addEventListener('click', (e) => e.preventDefault());
    }
  });
}

/* ---------------- page swipe between sections ---------------- */
// Clicking a section link sweeps a curved navy panel across the screen, jumps to the
// section underneath it, sweeps away, and the section's heading lands with a small bump.
const SECTION_LABELS = { top: 'Campus Connect', clubs: 'Clubs', features: 'Features', about: 'About', faq: 'FAQ', 'get-the-app': 'Get the app' };
const SWIPE_EASE = 'cubic-bezier(.76, 0, .24, 1)';
let swiping = false;

function bump(section) {
  const head = section.querySelector('h1, h2') ?? section;
  head.classList.remove('arrive');
  void head.offsetWidth;
  head.classList.add('arrive');
  head.addEventListener('animationend', () => head.classList.remove('arrive'), { once: true });
}

function goalFor(target) {
  if (target.id === 'top') return 0;
  const navH = document.getElementById('nav').offsetHeight;
  const maxY = document.documentElement.scrollHeight - window.innerHeight;
  return Math.min(maxY, Math.max(0, target.getBoundingClientRect().top + window.scrollY - navH - 8));
}

async function swipeTo(target) {
  const goal = goalFor(target);
  if (reduceMotion || Math.abs(goal - window.scrollY) < 2) {
    window.scrollTo(0, goal);
    return;
  }
  if (swiping) return;
  swiping = true;

  const swipe = document.getElementById('swipe');
  const [blue, navy] = swipe.querySelectorAll('.swipe-layer');
  const label = document.getElementById('swipe-label');
  const down = goal > window.scrollY;
  const from = down ? '115%' : '-115%';
  const to = down ? '-115%' : '115%';

  label.textContent = SECTION_LABELS[target.id] ?? '';
  swipe.dataset.dir = down ? 'down' : 'up';
  blue.style.transform = navy.style.transform = `translateY(${from})`;
  swipe.classList.add('on');

  const move = (layer, a, b, delay, duration) =>
    layer.animate([{ transform: `translateY(${a})` }, { transform: `translateY(${b})` }],
      { duration, delay, easing: SWIPE_EASE, fill: 'forwards' }).finished;

  // 1. Cover
  move(blue, from, '0%', 0, 560);
  await move(navy, from, '0%', 80, 560);
  await label.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
    { duration: 240, easing: 'ease-out', fill: 'forwards' }).finished;

  // 2. Jump while nothing is visible
  window.scrollTo(0, goal);
  await new Promise((r) => setTimeout(r, 140));

  // 3. Reveal
  label.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
  move(navy, '0%', to, 60, 600);
  await move(blue, '0%', to, 140, 600);

  swipe.classList.remove('on');
  [blue, navy, label].forEach((n) => n.getAnimations().forEach((an) => an.cancel()));
  blue.style.transform = navy.style.transform = '';
  swiping = false;
  bump(target);
}

function setupGlide() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || 'noScroll' in a.dataset || e.defaultPrevented) return;
    const target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target) return;
    e.preventDefault();
    swipeTo(target);
    history.replaceState(null, '', a.getAttribute('href'));
  });
}

/* ---------------- nav: scrolled border + gliding pill ---------------- */
function setupNav() {
  const nav = document.getElementById('nav');
  const pill = nav.querySelector('.nav-pill');
  const links = [...nav.querySelectorAll('.nav-links a')];
  const sections = links.map((l) => document.getElementById(l.getAttribute('href').slice(1)));
  let current = null;

  const moveTo = (link) => {
    if (!link) { pill.style.opacity = '0'; return; }
    pill.style.opacity = '1';
    pill.style.width = `${link.offsetWidth}px`;
    pill.style.transform = `translateX(${link.offsetLeft}px)`;
  };
  const onScroll = () => {
    nav.classList.toggle('scrolled', window.scrollY > 8);
    const line = nav.offsetHeight + window.innerHeight * 0.3;
    let active = null;
    sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= line) active = links[i]; });
    if (window.scrollY < 40) active = null;
    if (active !== current) {
      links.forEach((l) => l.classList.toggle('active', l === active));
      current = active;
      moveTo(active);
    }
  };
  links.forEach((l) => {
    l.addEventListener('mouseenter', () => moveTo(l));
    l.addEventListener('focus', () => moveTo(l));
  });
  nav.querySelector('.nav-links').addEventListener('mouseleave', () => moveTo(current));
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => moveTo(current));
}

/* ---------------- QR (desktop only, needs a real web address) ---------------- */
function setupQr() {
  if (!/^https?:$/.test(location.protocol) || typeof qrcode !== 'function') return;
  const qr = qrcode(0, 'H'); // high error correction leaves room for the logo
  // Once the APK is live, scanning downloads it directly; until then it opens this page.
  qr.addData(APK_URL ? new URL(APK_URL, location.href).href : location.href.split('#')[0]);
  qr.make();
  const box = document.getElementById('qr');
  const doc = new DOMParser().parseFromString(qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true }), 'image/svg+xml');
  box.append(document.importNode(doc.documentElement, true));
  const logo = el('span', 'qr-logo');
  const img = el('img');
  img.src = 'logo-mark.png';
  img.alt = '';
  logo.append(img);
  box.append(logo);
  document.getElementById('qr-wrap').hidden = false;
}


buildBoard();
setupPhone();
setupDownload();
setupGlide();
setupNav();
window.addEventListener('load', setupQr);
