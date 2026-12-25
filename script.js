// Nav background + floating WhatsApp once the page scrolls
const nav = document.querySelector('.nav');
const wa = document.querySelector('.wa-float');
const onScroll = () => {
  nav.classList.toggle('scrolled', window.scrollY > 40);
  wa.classList.toggle('show', window.scrollY > window.innerHeight * 0.8);
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Mobile menu
const menuBtn = document.querySelector('.menu-btn');
const setMenu = open => {
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};
menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.querySelectorAll('.nav-links a').forEach(a => a.addEventListener('click', () => setMenu(false)));

document.getElementById('year').textContent = new Date().getFullYear();

// Duplicate the credits so the marquee loops seamlessly
const track = document.querySelector('.marquee-track');
track.innerHTML += track.innerHTML;
track.querySelectorAll('img, span').forEach((el, i, all) => { if (i >= all.length / 2) el.setAttribute('aria-hidden', 'true'); });

// Lightbox player
const lb = document.getElementById('lightbox');
const lbVideo = document.getElementById('lb-video');
const lbTitle = document.getElementById('lb-title');
let lastFocus = null;

function openVideo(src, title) {
  lastFocus = document.activeElement;
  // Only one video with sound at a time
  document.querySelectorAll('video').forEach(v => { if (!v.muted && v !== lbVideo) v.pause(); });
  lbVideo.src = src;
  lbTitle.textContent = title || '';
  lb.hidden = false;
  document.body.style.overflow = 'hidden';
  lbVideo.play().catch(() => {});
  lb.querySelector('.lb-close').focus();
}
function closeVideo() {
  lbVideo.pause();
  lbVideo.removeAttribute('src');
  lbVideo.load();
  lb.hidden = true;
  document.body.style.overflow = '';
  if (lastFocus) lastFocus.focus();
}

document.querySelectorAll('[data-play]').forEach(el => {
  const open = () => openVideo(el.dataset.play, el.dataset.title);
  el.addEventListener('click', open);
  // Cards are opened from the keyboard through their focusable thumbnail
  const key = el.querySelector('[role="button"]');
  if (key) key.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
  });
});
lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-close')) closeVideo(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !lb.hidden) closeVideo(); });

// AI cards: play muted previews only while on screen
const previews = document.querySelectorAll('.card.ai .thumb video');
const io = new IntersectionObserver(entries => {
  entries.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) { target.preload = 'auto'; target.play().catch(() => {}); }
    else target.pause();
  });
}, { threshold: 0.4 });
previews.forEach(v => io.observe(v));

// Before/After sliders: two clips in step, with a divider the visitor drags
document.querySelectorAll('.ba-frame').forEach(frame => {
  const after = frame.querySelector('.ba-after');
  const before = frame.querySelector('.ba-before');
  const handle = frame.querySelector('.ba-handle');
  const [left, right] = frame.querySelectorAll('.badge');
  let pos = 50, visible = false, raf = 0;

  // Computers get the 4K clips; phones and tablets keep the lighter ones
  if (window.matchMedia('(min-width: 1001px) and (hover: hover)').matches) {
    [after, before].forEach(v => { if (v.dataset['4k']) v.src = v.dataset['4k']; });
  }

  const setPos = p => {
    pos = Math.min(100, Math.max(0, p));
    frame.style.setProperty('--x', pos + '%');
    handle.setAttribute('aria-valuenow', Math.round(pos));
    left.classList.toggle('off', pos < 14);
    right.classList.toggle('off', pos > 86);
  };
  const fromPointer = e => {
    const r = frame.getBoundingClientRect();
    setPos((e.clientX - r.left) / r.width * 100);
  };
  frame.addEventListener('pointerdown', e => {
    if (e.button) return;
    frame.setPointerCapture(e.pointerId);
    frame.classList.add('drag');
    fromPointer(e);
  });
  frame.addEventListener('pointermove', e => { if (frame.classList.contains('drag')) fromPointer(e); });
  ['pointerup', 'pointercancel'].forEach(t => frame.addEventListener(t, () => frame.classList.remove('drag')));
  handle.addEventListener('keydown', e => {
    const to = { ArrowLeft: pos - 5, ArrowRight: pos + 5, Home: 0, End: 100 }[e.key];
    if (to !== undefined) { e.preventDefault(); setPos(to); }
  });

  // "After" leads; "before" is nudged back into step whenever it drifts
  const sync = () => {
    raf = requestAnimationFrame(sync);
    if (after.seeking || before.seeking || before.ended) return;
    const drift = before.currentTime - after.currentTime;
    if (Math.abs(drift) > 0.25) { before.currentTime = after.currentTime; before.playbackRate = 1; }
    else before.playbackRate = Math.abs(drift) > 0.015 ? 1 - Math.sign(drift) * 0.08 : 1;
  };
  const start = () => {
    if (!visible || after.readyState < 3 || before.readyState < 3) return;
    after.play().catch(() => {});
    before.play().catch(() => {});
    cancelAnimationFrame(raf);
    sync();
  };
  [after, before].forEach(v => v.addEventListener('canplay', start));
  after.addEventListener('ended', () => { after.currentTime = before.currentTime = 0; start(); });
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) { after.preload = before.preload = 'auto'; start(); }
    else { after.pause(); before.pause(); cancelAnimationFrame(raf); }
  }, { threshold: 0.3 }).observe(frame);
});

// Fade sections in on scroll
const reveal = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); } });
}, { threshold: 0.12 });
document.querySelectorAll('.section-head, .reel, .card, .phone, .service, .tools, .about, .contact-inner').forEach(el => {
  el.classList.add('reveal');
  reveal.observe(el);
});
