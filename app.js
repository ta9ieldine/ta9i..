/* =========================================================
   me wybe — interactions
   1. mouse spotlight
   2. copy username buttons
   3. avatar fallback (initials show if the image is missing)
   ========================================================= */

const root = document.documentElement;

/* ---------- 1. spotlight follows the mouse ---------- */
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  window.addEventListener(
    'pointermove',
    (event) => {
      root.style.setProperty('--x', event.clientX + 'px');
      root.style.setProperty('--y', event.clientY + 'px');
      document.body.classList.add('has-pointer');
    },
    { passive: true }
  );

  document.addEventListener('pointerleave', () => {
    document.body.classList.remove('has-pointer');
  });
}

/* ---------- 2. copy usernames ---------- */
const toast = document.querySelector('.toast');
let toastTimer;

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) {
    /* fall through to the manual method */
  }

  try {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    const ok = document.execCommand('copy');
    field.remove();
    return ok;
  } catch (_) {
    return false;
  }
}

document.querySelectorAll('[data-copy]').forEach((button) => {
  button.addEventListener('click', async () => {
    const text = button.dataset.copy;
    const ok = await copyText(text);

    showToast(ok ? `Copied ${text}` : `Could not copy — ${text}`);

    if (ok) {
      button.classList.add('is-done');
      setTimeout(() => button.classList.remove('is-done'), 1400);
    }
  });
});

/* ---------- 3. video background ---------- */
const bgVideo = document.getElementById('bgVideo');

if (bgVideo) {
  const bgLayer = bgVideo.closest('.bg');

  /* The clip is the whole point of the design, so we keep it running.
     Flip this to true if you want the video to freeze for users who
     have "reduce motion" enabled in their system settings. */
  const PAUSE_WHEN_REDUCED = false;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const revealVideo = () => {
    if (!bgVideo.videoWidth) return;
    bgVideo.classList.add('is-ready');
    if (bgLayer) bgLayer.classList.add('has-video');
  };

  const dropVideo = () => {
    bgVideo.remove();
  };

  if (bgVideo.readyState >= 2) {
    revealVideo();
  } else {
    bgVideo.addEventListener('loadeddata', revealVideo, { once: true });
  }

  bgVideo.addEventListener('playing', revealVideo);

  bgVideo.addEventListener('error', dropVideo, { once: true });

  const source = bgVideo.querySelector('source');
  if (source) source.addEventListener('error', dropVideo, { once: true });

  const start = () => {
    /* make sure the clip can always run in the background */
    bgVideo.muted = true;
    bgVideo.loop = true;
    bgVideo.setAttribute('playsinline', '');
    bgVideo.setAttribute('muted', '');
    const attempt = bgVideo.play();
    if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {});
  };

  if (reduceMotion && PAUSE_WHEN_REDUCED) {
    bgVideo.removeAttribute('autoplay');
    bgVideo.pause();
  } else {
    start();

    /* some browsers block autoplay until the first interaction */
    const retry = () => {
      if (bgVideo.paused) start();
      if (!bgVideo.paused) {
        window.removeEventListener('pointerdown', retry);
        window.removeEventListener('keydown', retry);
        window.removeEventListener('touchstart', retry);
      }
    };
    window.addEventListener('pointerdown', retry);
    window.addEventListener('keydown', retry);
    window.addEventListener('touchstart', retry);

    /* keep the background clip running when the tab comes back */
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && bgVideo.paused) start();
    });
  }
}

/* ---------- 4. avatar fallback ---------- */
const avatarImage = document.querySelector('.avatar__img');

if (avatarImage) {
  const hideBrokenImage = () => {
    avatarImage.style.display = 'none';
  };

  if (avatarImage.complete && avatarImage.naturalWidth === 0) {
    hideBrokenImage();
  } else {
    avatarImage.addEventListener('error', hideBrokenImage);
  }
}

/* ---------- 5. profile view counter ---------- */
const viewsBox = document.querySelector('[data-views]');
const viewsCount = document.querySelector('[data-views-count]');

if (viewsBox && viewsCount) {
  /* abacus.jasoncameron.dev is a free counter with no account needed.
     The number is global: every visitor anywhere increases it. */
  const VIEWS_API = 'https://abacus.jasoncameron.dev';
  const VIEWS_NAMESPACE = 'ta9i-page-live';
  const VIEWS_KEY = 'views';

  /* one view per browser session, so refreshing does not inflate the count */
  const SESSION_KEY = 'ta9i:view-counted';
  const LOCAL_KEY = 'ta9i:local-views';

  const readStore = (store, key) => {
    try { return window[store].getItem(key); } catch (_) { return null; }
  };

  const writeStore = (store, key, value) => {
    try { window[store].setItem(key, value); } catch (_) {}
  };

  const formatViews = (value) => value.toLocaleString('en-US');

  const setLabel = (value) => {
    viewsBox.setAttribute('aria-label', `${formatViews(value)} profile views`);
    viewsBox.title = `${formatViews(value)} profile views`;
  };

  let shown = 0;
  let countFrame = 0;

  const paint = (value, animate) => {
    const next = Math.max(0, Math.round(value));
    cancelAnimationFrame(countFrame);

    if (!animate || next === shown) {
      shown = next;
      viewsCount.textContent = formatViews(next);
      viewsBox.classList.remove('is-loading');
      return;
    }

    const from = shown;
    const started = performance.now();
    const duration = 700;
    viewsBox.classList.remove('is-loading');

    const tick = (now) => {
      const t = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      shown = Math.round(from + (next - from) * eased);
      viewsCount.textContent = formatViews(shown);

      if (t < 1) {
        countFrame = requestAnimationFrame(tick);
      } else {
        shown = next;
        viewsCount.textContent = formatViews(next);
      }
    };

    countFrame = requestAnimationFrame(tick);

    /* restart the little "rise" + eye pop animation */
    viewsBox.classList.remove('is-bumped');
    void viewsBox.offsetWidth;
    viewsBox.classList.add('is-bumped');
    setTimeout(() => viewsBox.classList.remove('is-bumped'), 750);
  };

  /* offline / blocked fallback: count locally on this device */
  const localCount = () => {
    let stored = parseInt(readStore('localStorage', LOCAL_KEY) || '0', 10);
    if (!Number.isFinite(stored) || stored < 0) stored = 0;

    if (readStore('sessionStorage', SESSION_KEY) !== '1') {
      stored += 1;
      writeStore('localStorage', LOCAL_KEY, String(stored));
    }

    return stored;
  };

  const loadViews = async () => {
    const alreadyCounted = readStore('sessionStorage', SESSION_KEY) === '1';

    try {
      const endpoint = `${VIEWS_API}/${alreadyCounted ? 'get' : 'hit'}/${VIEWS_NAMESPACE}/${VIEWS_KEY}`;
      const response = await fetch(endpoint, { cache: 'no-store' });
      if (!response.ok) throw new Error(`Counter request failed: ${response.status}`);

      const data = await response.json();
      const value = Number(data && data.value);
      if (!Number.isFinite(value)) throw new Error('Counter returned no value');

      writeStore('sessionStorage', SESSION_KEY, '1');
      paint(value, true);
      setLabel(value);
    } catch (_) {
      writeStore('sessionStorage', SESSION_KEY, '1');
      const value = localCount();
      paint(value, true);
      setLabel(value);
      viewsBox.dataset.local = 'true';
    }
  };

  loadViews();
}

/* ---------- 6. tip page (Discord webhook) ---------- */
const tipTitleEl = document.querySelector('[data-tip-title]');
const tipTextEl = document.querySelector('[data-tip-text]');
const tipForm = document.getElementById('tipForm');
const tipMessage = document.getElementById('tipMessage');
const tipStatus = document.getElementById('tipStatus');
const tipSend = document.getElementById('tipSend');
const tipReceipt = document.querySelector('[data-tip-receipt]');
const tipAgain = document.querySelector('[data-tip-again]');




if (tipForm && tipMessage && tipStatus && tipSend) {
  /* === حط رابط ويب هوك ديسكورد هنا === */
  const DISCORD_WEBHOOK_URL = 'https://discord.com/api/webhooks/1578426245325127791/2kTUezujsDz81-3gs8sKq1Iup9T7sUPo5EWKTakvEDn17jfRN7dVhA6e1O_QGlUUJaVO';

  const COOLDOWN_MS = 30 * 1000;
  const COOLDOWN_KEY = 'ta9i:tip-last-sent';

  const setStatus = (text, type) => {
    tipStatus.textContent = text;
    tipStatus.className = 'tip-status' + (type ? ` is-${type}` : '');
  };

  const readStore = (key) => {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  };

  const writeStore = (key, value) => {
    try { localStorage.setItem(key, value); } catch (_) {}
  };

  tipForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const message = tipMessage.value.trim();
    if (!message) {
      setStatus('اكتب رسالة الأول.', 'error');
      tipMessage.focus();
      return;
    }

    if (!DISCORD_WEBHOOK_URL || DISCORD_WEBHOOK_URL.includes('PASTE_YOUR_DISCORD_WEBHOOK_URL_HERE')) {
      setStatus('الويب هوك مش مضبوط لسه.', 'error');
      return;
    }

    const last = Number(readStore(COOLDOWN_KEY) || 0);
    const wait = COOLDOWN_MS - (Date.now() - last);
    if (wait > 0) {
      setStatus(`استنى ${Math.ceil(wait / 1000)} ثانية وبعدين ابعت تاني.`, 'error');
      return;
    }

    tipSend.disabled = true;
    setStatus('جاري الإرسال...');

    try {
      const response = await fetch(DISCORD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: `**📩 رسالة جديدة من الموقع**\n\n${message}`,
          allowed_mentions: { parse: [] }
        })
      });

      if (!response.ok) {
        throw new Error(`Webhook failed: ${response.status}`);
      }

      writeStore(COOLDOWN_KEY, String(Date.now()));
      tipMessage.value = '';
      setStatus('وصلت شكرا✅', 'ok');

      /* show the anonymous notice instead of the form */
      if (tipReceipt) {
        tipForm.hidden = true;
        tipReceipt.hidden = false;
      }
    } catch (_) {
      setStatus('ما وصلتش، جرّب تاني.', 'error');
    } finally {
      tipSend.disabled = false;
    }
  });

  /* "send another" — close the notice and bring the form back */
  if (tipAgain && tipReceipt) {
    tipAgain.addEventListener('click', () => {
      tipReceipt.hidden = true;
      tipForm.hidden = false;
      setStatus('');
      tipMessage.focus();
    });
  }
}


