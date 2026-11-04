// Campus Connect landing page.

// Set this once the APK is uploaded (e.g. 'campus-connect.apk'). Until then the buttons scroll to
// "Get Campus Connect" and the QR code opens this page.
const APK_URL = '';

/* ---------- hero: real questions students ask, with the answer Ask Me gives from checked facts */
const QUESTIONS = [
  { q: 'bus kitne baje jaati hai?', a: 'College bus 4:40 pm pe campus se nikalti hai. Subah apne stop pe 5 minute pehle pahunch jana.' },
  { q: 'library kab tak khuli rehti h?', a: 'E Block library 9 am se 4:30 pm tak khuli rehti hai. Lunch time pe band hoti hai.' },
  { q: 'fees kaise bharu?', a: 'SGT ERP se bharo: erp.sgtu.in ya SGT ERP app. Fees installments me nahi bhar sakte.' },
  { q: 'hostel ka gate kab band hota hai?', a: 'Boys aur girls dono hostel ka gate 9:30 pm pe band hota hai.' },
];

function setupAsk() {
  const q = document.getElementById('ask-q');
  const a = document.getElementById('ask-a');
  const aText = document.getElementById('ask-a-text');
  if (!q || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; // first example stays, still

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let i = 0;
  const loop = async () => {
    for (;;) {
      await wait(4200);
      if (document.hidden) continue;
      i = (i + 1) % QUESTIONS.length;
      a.classList.add('hidden');
      await wait(350);
      q.textContent = '';
      q.classList.add('typing');
      for (const ch of QUESTIONS[i].q) {
        q.textContent += ch;
        await wait(38 + Math.random() * 40);
      }
      await wait(380);
      q.classList.remove('typing');
      aText.textContent = QUESTIONS[i].a;
      a.classList.remove('hidden');
    }
  };
  loop();
}

/* ---------- download */
function setupDownload() {
  document.querySelectorAll('[data-download]').forEach((btn) => {
    if (APK_URL) {
      btn.href = APK_URL;
      btn.setAttribute('download', 'campus-connect.apk');
      btn.setAttribute('type', 'application/vnd.android.package-archive');
    } else if (btn.dataset.download === 'file') {
      btn.addEventListener('click', (e) => e.preventDefault());
    }
  });
}

/* ---------- QR (needs a real web address; scanning downloads the APK once it is live) */
function setupQr() {
  if (!/^https?:$/.test(location.protocol) || typeof qrcode !== 'function') return;
  const qr = qrcode(0, 'H'); // high error correction leaves room for the logo
  qr.addData(APK_URL ? new URL(APK_URL, location.href).href : location.href.split('#')[0]);
  qr.make();
  const box = document.getElementById('qr');
  const doc = new DOMParser().parseFromString(qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true }), 'image/svg+xml');
  box.append(document.importNode(doc.documentElement, true));
  const logo = document.createElement('span');
  logo.className = 'qr-logo';
  const img = document.createElement('img');
  img.src = 'logo-mark.png';
  img.alt = '';
  logo.append(img);
  box.append(logo);
  document.getElementById('qr-wrap').hidden = false;
}

setupAsk();
setupDownload();
window.addEventListener('load', setupQr);
