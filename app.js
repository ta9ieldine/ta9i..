/* =========================================================
   me wybe — interactions
   1. mouse spotlight
   2. copy username buttons
   3. server invite preview
   4. video background
   5. avatar fallback (initials show if the image is missing)
   6. profile view counter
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

/* ---------- 3. server invite: animated flowchart ---------- */
const inviteModal = document.getElementById('serverInvite');
const invitePanel = inviteModal && inviteModal.querySelector('.invite__panel');
const inviteUrl = document.getElementById('inviteUrl');
const inviteJoin = document.getElementById('inviteJoin');
const inviteCopy = document.getElementById('inviteCopy');
const inviteLinkbox = document.getElementById('inviteLinkbox');
const inviteReplay = document.getElementById('inviteReplay');
const flowMap = document.getElementById('flowMap');
const flowNodes = document.getElementById('flowNodes');
const flowWires = document.getElementById('flowWires');
const flowCamera = document.getElementById('flowCamera');
const serverLink = document.querySelector('[data-server-invite]');
let lastFocused = null;
let flowTimers = [];

/* node coordinates are percentages of the flow map (x/y/w/h) */
const FLOW_NODES = [
  { id: 'n1', x: 47, y: 7,  w: 46, h: 18, label: 'STEP 1', title: 'Kravitz',       desc: 'سيرفر ديسكورد للتجمّع واللعب مع بعض.', accent: true },
  { id: 'n2', x: 7,  y: 34, w: 40, h: 18, label: 'STEP 2', title: 'وش نسوي بالسرفر؟', desc: 'جيمات يومية: MTA، Blood Strike، Roblox وValorant.' },
  { id: 'n3', x: 53, y: 34, w: 40, h: 18, label: 'STEP 3', title: 'هدفنا',        desc: 'نلعب جماعياً ونستمتع وقت أطول.' },
  { id: 'n4', x: 29, y: 65, w: 42, h: 19, label: 'JOIN',   title: 'انضم إلينا',    desc: 'اضغط الرابط تحت وكن معنا.', accent: true }
];

const FLOW_WIRES = [
  ['n1', 'n2', 1200],
  ['n1', 'n3', 1700],
  ['n2', 'n4', 2650],
  ['n3', 'n4', 3100]
];

function clearFlow() {
  flowTimers.forEach(clearTimeout);
  flowTimers = [];
  if (flowNodes) flowNodes.innerHTML = '';
  if (flowWires) flowWires.innerHTML = '';
  if (flowCamera) flowCamera.style.transform = '';
  if (inviteLinkbox) inviteLinkbox.classList.remove('is-revealed');
  if (inviteJoin) inviteJoin.classList.remove('is-revealed');
}

function flowPoint(id, side) {
  const n = FLOW_NODES.find((item) => item.id === id);
  if (!n) return { x: 50, y: 50 };
  if (side === 'top') return { x: n.x + n.w / 2, y: n.y };
  return { x: n.x + n.w / 2, y: n.y + n.h };
}

function drawFlowWire(from, to) {
  if (!flowWires) return;
  const a = flowPoint(from, 'bottom');
  const b = flowPoint(to, 'top');
  const mid = (a.y + b.y) / 2;

  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', `M ${a.x} ${a.y} C ${a.x} ${mid}, ${b.x} ${mid}, ${b.x} ${b.y}`);
  path.setAttribute('class', 'flow-wire');

  flowWires.appendChild(path);
  const length = path.getTotalLength();
  path.style.setProperty('--len', length);
  path.style.strokeDasharray = length;
  path.style.strokeDashoffset = length;
  requestAnimationFrame(() => path.classList.add('is-drawn'));
}

function revealFlowNode(id) {
  if (!flowNodes) return;
  const spec = FLOW_NODES.find((n) => n.id === id);
  if (!spec) return;

  const el = document.createElement('div');
  el.className = 'fnode' + (spec.accent ? ' fnode--accent' : '');
  el.style.left = spec.x + '%';
  el.style.top = spec.y + '%';
  el.style.setProperty('--w', spec.w + '%');
  el.style.setProperty('--h', spec.h + '%');
  el.style.setProperty('--slide', (spec.x >= 50 ? '18px' : '-18px'));
  el.innerHTML = `
    <span class="fnode__label">${spec.label}</span>
    <h3 class="fnode__title">${spec.title}</h3>
    <p class="fnode__desc">${spec.desc}</p>
  `;
  flowNodes.appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-in'));
}

/* chain: node -> wire -> node -> wire ... */
function startFlow() {
  if (!flowMap) return;
  clearFlow();

  revealFlowNode('n1');

  /* gentle pauses between every node and connector, like a silent narration */
  flowTimers.push(setTimeout(() => drawFlowWire('n1', 'n2'), 1150));
  flowTimers.push(setTimeout(() => revealFlowNode('n2'), 1850));

  flowTimers.push(setTimeout(() => drawFlowWire('n1', 'n3'), 2900));
  flowTimers.push(setTimeout(() => revealFlowNode('n3'), 3600));

  flowTimers.push(setTimeout(() => drawFlowWire('n2', 'n4'), 4650));
  flowTimers.push(setTimeout(() => drawFlowWire('n3', 'n4'), 5200));

  flowTimers.push(setTimeout(() => {
    revealFlowNode('n4');
    if (flowCamera) flowCamera.style.transform = 'scale(1.03) translateY(-1%)';
  }, 5850));

  flowTimers.push(setTimeout(() => {
    if (inviteLinkbox) inviteLinkbox.classList.add('is-revealed');
  }, 6750));

  flowTimers.push(setTimeout(() => {
    if (inviteJoin) inviteJoin.classList.add('is-revealed');
  }, 7250));
}

function openInvite() {
  if (!inviteModal) return;

  const url = serverLink && serverLink.dataset.serverInvite;
  if (url) {
    if (inviteUrl) inviteUrl.textContent = url;
    if (inviteJoin) inviteJoin.href = url;
  }

  lastFocused = document.activeElement;
  inviteModal.classList.remove('is-open');
  void inviteModal.offsetWidth;
  inviteModal.classList.add('is-open');
  inviteModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';

  const closeButton = inviteModal.querySelector('.invite__close');
  if (closeButton) closeButton.focus();
  startFlow();
}

function closeInvite() {
  if (!inviteModal) return;
  clearFlow();
  inviteModal.classList.remove('is-open');
  inviteModal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
}

if (serverLink) {
  serverLink.addEventListener('click', (event) => {
    event.preventDefault();
    openInvite();
  });
}

if (inviteModal) {
  inviteModal.querySelectorAll('[data-invite-close]').forEach((el) => {
    el.addEventListener('click', closeInvite);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && inviteModal.classList.contains('is-open')) {
      closeInvite();
    }
  });

  invitePanel && invitePanel.addEventListener('click', (event) => event.stopPropagation());
}

if (inviteReplay) {
  inviteReplay.addEventListener('click', startFlow);
}

if (inviteCopy) {
  inviteCopy.addEventListener('click', async () => {
    const text = inviteUrl ? inviteUrl.textContent.trim() : '';
    if (!text) return;
    const ok = await copyText(text);
    showToast(ok ? `Copied ${text}` : `Could not copy — ${text}`);
    if (ok) {
      inviteCopy.classList.add('is-done');
      setTimeout(() => inviteCopy.classList.remove('is-done'), 1400);
    }
  });
}

/* ---------- 4. video background ---------- */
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

/* ---------- 5. avatar fallback ---------- */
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

/* ---------- 6. profile view counter ---------- */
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
