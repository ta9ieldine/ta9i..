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
