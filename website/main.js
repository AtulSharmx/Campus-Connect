// Campus Connect landing page.

// When the APK is ready, put its path here (for example "campus-connect.apk") and every
// Download button starts the download. While it is empty, the buttons show a short message.
const APK_URL = '';

// Same club data as supabase/seed.sql. Only facts we actually have.
const CLUBS = [
  { name: 'Swarsidhhi', desc: 'Music', fact: 'About 1-2 hours a week. Anyone can join.', status: 'Open all year' },
  { name: 'Prabhandhan', desc: 'Student council' },
  { name: 'Mannthan', desc: 'MUN and debate' },
  { name: 'Shutterbugs', desc: 'Photography', fact: 'About 3-4 hours a week. Selection by interview.' },
  { name: 'Dastaan', desc: 'Poetry and storytelling' },
  { name: 'Antarang', desc: 'Theatre' },
  { name: 'Musicity', desc: 'Instrumental music', fact: 'About 5-7 hours a week. Interview and a task or audition.' },
  { name: 'Turing', desc: 'Technology' },
  { name: 'Chitradhar', desc: 'Art and expression' },
  { name: 'The Majesty', desc: 'Western dance' },
  { name: 'Alankar', desc: 'Art and craft', fact: 'Recruitment opens after Holi and after the Diwali fest.' },
  { name: 'Rotaract', desc: 'Social service' },
  { name: 'Nritya Aangan', desc: 'Classical and folk dance' },
  { name: 'Pehchaan', desc: 'Social awareness' },
  { name: 'Film Talkies', desc: 'Filmmaking' },
  { name: 'Happy Club', desc: 'Well-being' },
  { name: 'Virsa', desc: 'Bhangra and Giddha' },
  { name: 'Anubhooti', desc: 'Cultural diversity' },
  { name: 'Linguasphere', desc: 'Literary' },
  { name: 'Artsy', desc: 'Painting' },
  { name: 'Kala Kutir', desc: 'Art and craft' },
  { name: 'Kadam', desc: null },
];

const TINTS = ['yellow', 'white', 'blue', 'green', 'white', 'pink', 'white', 'blue'];
const PINS = ['#103858', '#0090F8', '#B42318', '#1B6532'];

function buildBoard() {
  const board = document.getElementById('board');
  const notes = document.createElement('div');
  notes.className = 'board-notes';
  board.append(notes);
  CLUBS.forEach((club, i) => {
    const note = document.createElement('article');
    note.className = `note ${TINTS[i % TINTS.length]}${club.desc ? '' : ' tbd'}`;
    // Deterministic, small tilts so the board looks pinned by hand but never messy.
    const tilt = ((i * 37) % 7) - 3; // -3..3
    note.style.setProperty('--r', `${tilt * 0.45}deg`);
    note.style.setProperty('--i', i);
    note.style.setProperty('--pin', PINS[(i * 5) % PINS.length]);

    const h = document.createElement('h3');
    h.textContent = club.name;
    const p = document.createElement('p');
    p.textContent = club.desc ?? 'Details coming soon';
    note.append(h, p);

    if (club.fact) {
      const f = document.createElement('p');
      f.className = 'note-fact';
      f.textContent = club.fact;
      note.append(f);
    }
    if (club.status) {
      const s = document.createElement('span');
      s.className = 'pill pill-green';
      s.textContent = club.status;
      note.append(s);
    }
    notes.append(note);
  });
  board.classList.add('pinning');
}

function setupTabs() {
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const tabbar = document.querySelectorAll('.s-tabbar [data-for]');

  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (on && panel.hidden) {
        panel.hidden = false;
        panel.classList.remove('entering');
        void panel.offsetWidth; // restart the swap animation
        panel.classList.add('entering');
      } else if (!on) {
        panel.hidden = true;
      }
    });
    const key = tab.id.replace('tab-', '');
    tabbar.forEach((el) => el.classList.toggle('on', el.dataset.for === key));
    if (focus) tab.focus();
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (step) {
        e.preventDefault();
        select(tabs[(i + step + tabs.length) % tabs.length], true);
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        select(tabs[e.key === 'Home' ? 0 : tabs.length - 1], true);
      }
    });
  });
  select(tabs[0]);
}

function setupDownload() {
  document.querySelectorAll('[data-download]').forEach((btn) => {
    if (APK_URL) {
      btn.href = APK_URL;
      btn.setAttribute('download', '');
      return;
    }
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const scope = btn.closest('.hero-copy, .install-copy');
      const status = scope?.querySelector('.download-status') ?? document.querySelector('.hero .download-status');
      status.textContent = 'The Android app is in its final round of testing. The download will appear right here very soon.';
      status.hidden = false;
      if (!scope) status.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });
}

function setupQr() {
  // Only useful on a computer, and only once the page is on a real web address.
  if (!/^https?:$/.test(location.protocol) || typeof qrcode !== 'function') return;
  const qr = qrcode(0, 'M');
  qr.addData(location.href.split('#')[0]);
  qr.make();
  document.getElementById('qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  document.getElementById('qr-card').hidden = false;
}

function setupNavShadow() {
  const nav = document.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

buildBoard();
setupTabs();
setupDownload();
setupNavShadow();
window.addEventListener('load', setupQr);
