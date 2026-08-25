'use strict';

/* ============================================================
   UTILITY
============================================================ */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ============================================================
   1. FOOTER — AUTO YEAR
============================================================ */
const yearEl = $('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ============================================================
   2. NAVBAR — SCROLL SHADOW
============================================================ */
const header = $('#site-header');

if (header) {
  const onScroll = () => {
    header.classList.toggle('scrolled', window.scrollY > 20);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ============================================================
   3. MOBILE NAV TOGGLE
============================================================ */
const navToggle = $('#nav-toggle');
const navLinks  = $('#nav-links');

if (navToggle && navLinks) {

  function openNav() {
    navLinks.classList.add('open');
    navToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeNav() {
    navLinks.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  navToggle.addEventListener('click', () => {
    navLinks.classList.contains('open') ? closeNav() : openNav();
  });

  $$('.nav-link', navLinks).forEach(link => link.addEventListener('click', closeNav));

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && navLinks.classList.contains('open')) closeNav();
  });

  document.addEventListener('click', e => {
    if (
      navLinks.classList.contains('open') &&
      !navLinks.contains(e.target) &&
      !navToggle.contains(e.target)
    ) closeNav();
  });
}

/* ============================================================
   4. ACTIVE NAV LINK — HIGHLIGHT BASED ON SCROLL
============================================================ */
(function () {
  const sections = $$('section[id]');
  const links    = $$('.nav-link');
  if (!sections.length || !links.length) return;

  function setActive() {
    const threshold = window.scrollY + window.innerHeight / 3;
    let current = sections[0].id;
    sections.forEach(sec => { if (sec.offsetTop <= threshold) current = sec.id; });
    links.forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
    });
  }

  window.addEventListener('scroll', setActive, { passive: true });
  setActive();
})();

/* ============================================================
   5. SCROLL REVEAL — IntersectionObserver (bidirectional)
   Elements fade in when scrolled into view and fade out when
   scrolled past — both upward and downward directions.
============================================================ */
(function () {
  const items = $$('.reveal');
  if (!items.length) return;

  if (reducedMotion) {
    items.forEach(el => el.classList.add('visible'));
    // Still need to trigger dependent states immediately
    triggerTimelineLine();
    triggerContactLinks();
    triggerStatCounters(true); // instant — no count-up
    return;
  }

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        const el = entry.target;

        if (entry.isIntersecting) {
          // Entering viewport — remove exit class, add visible
          el.classList.remove('exit-up');
          el.classList.add('visible');
        } else {
          // Leaving viewport — determine direction
          const goingUp = entry.boundingClientRect.top > 0;
          el.classList.remove('visible');
          if (goingUp) {
            // Scrolled back above — return to enter-from-below state
            el.classList.remove('exit-up');
          } else {
            // Scrolled past upward — exit upward
            el.classList.add('exit-up');
          }
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  items.forEach(el => observer.observe(el));
})();

/* ============================================================
   6. TIMELINE — draw line + pop markers bidirectionally
============================================================ */
function triggerTimelineLine() {
  const timelines = $$('.timeline');

  timelines.forEach(timeline => {
    if (reducedMotion) {
      timeline.classList.add('line-drawn');
      $$('.timeline-item', timeline).forEach(item => item.classList.add('visible'));
      return;
    }

    const lineObserver = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('line-drawn');
            $$('.timeline-item', entry.target).forEach((item, i) => {
              setTimeout(() => item.classList.add('visible'), 200 + i * 120);
            });
          } else {
            // Reset so it replays on re-entry
            entry.target.classList.remove('line-drawn');
            $$('.timeline-item', entry.target).forEach(item => item.classList.remove('visible'));
          }
        });
      },
      { threshold: 0.1 }
    );

    lineObserver.observe(timeline);
  });
}

triggerTimelineLine();

/* ============================================================
   7. CONTACT LINKS — staggered slide-in, resets on scroll away
============================================================ */
function triggerContactLinks() {
  const contactSection = $('#contact');
  if (!contactSection) return;

  const links = $$('.contact-link', contactSection);
  if (!links.length) return;

  if (reducedMotion) {
    links.forEach(link => link.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          links.forEach((link, i) => {
            setTimeout(() => link.classList.add('visible'), i * 120);
          });
        } else {
          // Reset so stagger replays on re-entry
          links.forEach(link => link.classList.remove('visible'));
        }
      });
    },
    { threshold: 0.2 }
  );

  observer.observe(contactSection);
}

triggerContactLinks();

/* ============================================================
   8. STAT COUNTER — count up numbers when About enters view
============================================================ */
function triggerStatCounters(instant = false) {
  const chips = $$('.stat-chip');
  if (!chips.length) return;

  // Parse the target number and suffix (e.g. "4+" → { num: 4, suffix: '+' })
  function parseValue(str) {
    const match = String(str).match(/^(\d+)(.*)$/);
    return match ? { num: parseInt(match[1], 10), suffix: match[2] } : null;
  }

  function countUp(el, target, suffix, duration) {
    const start = performance.now();
    function frame(now) {
      const progress = Math.min((now - start) / duration, 1);
      // ease-out quad
      const eased = 1 - (1 - progress) * (1 - progress);
      el.textContent = Math.round(eased * target) + suffix;
      if (progress < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  const aboutSection = $('#about');
  if (!aboutSection) return;

  if (instant || reducedMotion) {
    // Just show final values
    chips.forEach(chip => {
      const valueEl = $('.stat-value', chip);
      if (valueEl) valueEl.textContent = valueEl.dataset.target || valueEl.textContent;
    });
    return;
  }

  // Store original values before first run
  chips.forEach(chip => {
    const valueEl = $('.stat-value', chip);
    if (!valueEl) return;
    if (!valueEl.dataset.target) valueEl.dataset.target = valueEl.textContent.trim();
    // Reset display so observer can re-trigger cleanly
    const parsed = parseValue(valueEl.dataset.target);
    if (parsed) valueEl.textContent = '0' + parsed.suffix;
  });

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          chips.forEach((chip, i) => {
            const valueEl = $('.stat-value', chip);
            if (!valueEl || !valueEl.dataset.target) return;
            const parsed = parseValue(valueEl.dataset.target);
            if (!parsed) return;
            setTimeout(() => countUp(valueEl, parsed.num, parsed.suffix, 900), i * 150);
          });
        } else {
          // Reset to 0 so the count-up replays on re-entry
          chips.forEach(chip => {
            const valueEl = $('.stat-value', chip);
            if (!valueEl || !valueEl.dataset.target) return;
            const parsed = parseValue(valueEl.dataset.target);
            if (parsed) valueEl.textContent = '0' + parsed.suffix;
          });
        }
      });
    },
    { threshold: 0.3 }
  );

  observer.observe(aboutSection);
}

triggerStatCounters();

/* ============================================================
   9. IMAGE CAROUSEL — About Section
============================================================ */
(function () {
  const track   = $('.carousel-track');
  const slides  = $$('.carousel-slide');
  const dots    = $$('.dot');
  const prevBtn = $('.carousel-btn--prev');
  const nextBtn = $('.carousel-btn--next');

  if (!track || slides.length === 0) return;

  let current = 0;
  let autoplayTimer = null;

  function goTo(index) {
    current = (index + slides.length) % slides.length;
    track.style.transform = `translateX(-${current * 100}%)`;

    dots.forEach((dot, i) => {
      if (i === current) {
        dot.classList.remove('active');
        void dot.offsetWidth;
        dot.classList.add('active');
        dot.setAttribute('aria-selected', 'true');
      } else {
        dot.classList.remove('active');
        dot.setAttribute('aria-selected', 'false');
      }
    });
  }

  function startAutoplay() {
    stopAutoplay();
    autoplayTimer = setInterval(() => goTo(current + 1), 4000);
  }

  function stopAutoplay() {
    if (autoplayTimer) { clearInterval(autoplayTimer); autoplayTimer = null; }
  }

  function resetAutoplay() { stopAutoplay(); startAutoplay(); }

  prevBtn.addEventListener('click', () => { goTo(current - 1); resetAutoplay(); });
  nextBtn.addEventListener('click', () => { goTo(current + 1); resetAutoplay(); });

  dots.forEach(dot => {
    dot.addEventListener('click', () => { goTo(Number(dot.dataset.index)); resetAutoplay(); });
  });

  track.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft')  { goTo(current - 1); resetAutoplay(); }
    if (e.key === 'ArrowRight') { goTo(current + 1); resetAutoplay(); }
  });

  let touchStartX = 0;
  track.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });

  track.addEventListener('touchend', e => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) { goTo(diff > 0 ? current + 1 : current - 1); resetAutoplay(); }
  }, { passive: true });

  const carouselEl = $('.carousel');
  if (carouselEl) {
    carouselEl.addEventListener('mouseenter', stopAutoplay);
    carouselEl.addEventListener('mouseleave', startAutoplay);
  }

  if (!reducedMotion) startAutoplay();
})();

/* ============================================================
   10. FLIP FLASHCARDS — Skills Section
============================================================ */
(function () {
  const cards = $$('.flashcard');
  if (!cards.length) return;

  cards.forEach(card => {
    card.addEventListener('click', () => card.classList.toggle('flipped'));

    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.classList.toggle('flipped');
      }
    });
  });
})();

/* ============================================================
   11. CIRCUIT BOARD BACKGROUND
============================================================ */
(function () {
  const canvas = document.getElementById('circuit-bg');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');

  /* ── Responsive limits ── */
  function maxCircuits() {
    const w = window.innerWidth;
    if (w < 600)  return 4;   // mobile
    if (w < 1024) return 7;   // tablet
    return 10;                 // desktop
  }

  /* ── Resize handler ── */
  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  /* ── Color palette ── */
  const COLORS = {
    line:    'rgba(37, 99, 235,  0.55)',   // #2563EB
    lineHi:  'rgba(59, 130, 246, 0.75)',   // #3B82F6
    node:    'rgba(56, 189, 248, 1.0)',    // cyan node
    glow:    'rgba(56, 189, 248, 0.65)',   // node glow
  };

  /* ── Helpers ── */
  const rand     = (a, b) => a + Math.random() * (b - a);
  const randInt  = (a, b) => Math.floor(rand(a, b + 1));
  const coinFlip = ()     => Math.random() < 0.5;

  /* ── Build a random circuit path ──
     Returns an array of {x, y} waypoints with 90-degree turns.
     Each segment is horizontal or vertical, alternating.       */
  function buildPath() {
    const W = canvas.width;
    const H = canvas.height;
    const GRID = 24; // snap to 24px grid so lines stay crisp

    // Start anywhere on the canvas, snapped to grid
    let x = Math.round(rand(0.05 * W, 0.95 * W) / GRID) * GRID;
    let y = Math.round(rand(0.05 * H, 0.95 * H) / GRID) * GRID;

    const points = [{ x, y }];
    const turns  = randInt(2, 5);
    let   horiz  = coinFlip(); // first segment direction

    for (let i = 0; i < turns; i++) {
      const minLen = GRID * 3;
      const maxLen = GRID * (horiz ? 14 : 10);
      const len    = Math.round(rand(minLen, maxLen) / GRID) * GRID;
      const dir    = coinFlip() ? 1 : -1;

      if (horiz) x += dir * len;
      else       y += dir * len;

      // Clamp so the path stays on-canvas
      x = Math.max(GRID, Math.min(W - GRID, x));
      y = Math.max(GRID, Math.min(H - GRID, y));

      points.push({ x, y });
      horiz = !horiz; // alternate H / V
    }

    return points;
  }

  /* ── Compute total path length and per-segment distances ── */
  function pathMeta(pts) {
    const segs = [];
    let total  = 0;
    for (let i = 1; i < pts.length; i++) {
      const dx  = pts[i].x - pts[i - 1].x;
      const dy  = pts[i].y - pts[i - 1].y;
      const len = Math.abs(dx) + Math.abs(dy);
      segs.push({ dx, dy, len, start: total });
      total += len;
    }
    return { segs, total };
  }

  /* ── Circuit object ── */
  function createCircuit() {
    const pts      = buildPath();
    const meta     = pathMeta(pts);
    const speed    = rand(60, 160);         // px per second
    const travel   = meta.total / speed;    // seconds to traverse
    const fadeIn   = rand(0.4, 0.8);
    const hold     = rand(0.3, 0.8);
    const fadeOut  = rand(0.6, 1.4);
    const lifetime = fadeIn + travel + hold + fadeOut;
    const lineW    = rand(1.5, 2.8);
    const alpha    = rand(0.75, 1.0);       // per-circuit opacity multiplier
    const color    = Math.random() < 0.3 ? COLORS.lineHi : COLORS.line;

    return {
      pts, meta, speed,
      travel, fadeIn, hold, fadeOut, lifetime,
      lineW, alpha, color,
      age:     0,   // seconds since spawn
      done:    false,
    };
  }

  /* ── Draw one circuit at its current age ── */
  function drawCircuit(c) {
    const { pts, meta, age, fadeIn, travel, hold, fadeOut, lifetime,
            lineW, alpha, color } = c;

    // Overall opacity envelope
    let envelope = 1;
    if (age < fadeIn) {
      envelope = age / fadeIn;
    } else if (age < fadeIn + travel + hold) {
      envelope = 1;
    } else {
      const outAge = age - fadeIn - travel - hold;
      envelope = Math.max(0, 1 - outAge / fadeOut);
    }

    const globalAlpha = envelope * alpha;
    if (globalAlpha <= 0.01) return;

    // How far has the dot traveled?
    const travelAge  = Math.max(0, age - fadeIn);
    const traveled   = Math.min(travelAge * c.speed, meta.total);
    const drawRatio  = traveled / meta.total; // 0→1: how much line to reveal

    ctx.save();
    ctx.globalAlpha = globalAlpha;
    ctx.lineWidth   = lineW;
    ctx.strokeStyle = color;
    ctx.lineCap     = 'round';
    ctx.lineJoin    = 'round';

    /* Draw the revealed portion of the path */
    if (drawRatio > 0) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);

      let distDrawn = 0;
      const target  = traveled;

      for (let i = 0; i < meta.segs.length; i++) {
        const seg  = meta.segs[i];
        const p0   = pts[i];
        const p1   = pts[i + 1];

        if (distDrawn >= target) break;

        if (distDrawn + seg.len <= target) {
          // Draw full segment
          ctx.lineTo(p1.x, p1.y);
          distDrawn += seg.len;
        } else {
          // Partial segment
          const remaining = target - distDrawn;
          const t = remaining / seg.len;
          ctx.lineTo(
            p0.x + (p1.x - p0.x) * t,
            p0.y + (p1.y - p0.y) * t
          );
          break;
        }
      }

      ctx.stroke();

      /* Small square nodes at each waypoint that has been passed */
      ctx.fillStyle = color;
      for (let i = 0; i < pts.length; i++) {
        const distToPoint = meta.segs.slice(0, i).reduce((s, sg) => s + sg.len, 0);
        if (distToPoint > traveled) break;
        const sz = 4;
        ctx.fillRect(pts[i].x - sz / 2, pts[i].y - sz / 2, sz, sz);
      }
    }

    /* Moving node — only while traveling */
    if (travelAge > 0 && traveled < meta.total) {
      // Find exact node position
      let distAcc = 0;
      let nx = pts[0].x, ny = pts[0].y;

      for (let i = 0; i < meta.segs.length; i++) {
        const seg = meta.segs[i];
        const p0  = pts[i];
        const p1  = pts[i + 1];

        if (distAcc + seg.len >= traveled) {
          const t = (traveled - distAcc) / seg.len;
          nx = p0.x + (p1.x - p0.x) * t;
          ny = p0.y + (p1.y - p0.y) * t;
          break;
        }
        distAcc += seg.len;
      }

      // Subtle pulse: 0.8→1.0 scale at ~3Hz
      const pulse = 0.9 + 0.1 * Math.sin(age * Math.PI * 6);
      const r     = 5.5 * pulse;

      // Glow
      const grd = ctx.createRadialGradient(nx, ny, 0, nx, ny, r * 4.5);
      grd.addColorStop(0,   COLORS.glow);
      grd.addColorStop(1,   'rgba(56,189,248,0)');
      ctx.globalAlpha = globalAlpha * 0.75;
      ctx.beginPath();
      ctx.arc(nx, ny, r * 4.5, 0, Math.PI * 2);
      ctx.fillStyle = grd;
      ctx.fill();

      // Core dot
      ctx.globalAlpha = globalAlpha;
      ctx.beginPath();
      ctx.arc(nx, ny, r, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.node;
      ctx.fill();
    }

    ctx.restore();
  }

  /* ── Main loop ── */
  const circuits    = [];
  let   lastTime    = null;
  let   rafId       = null;

  function spawnCircuit() {
    if (circuits.length < maxCircuits()) {
      circuits.push(createCircuit());
    }
  }

  // Stagger initial spawns
  const INIT_COUNT = Math.min(5, maxCircuits());
  for (let i = 0; i < INIT_COUNT; i++) {
    setTimeout(spawnCircuit, i * rand(150, 400));
  }

  function loop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min((timestamp - lastTime) / 1000, 0.1); // seconds, capped
    lastTime = timestamp;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Update and draw
    for (let i = circuits.length - 1; i >= 0; i--) {
      const c = circuits[i];
      c.age += dt;

      if (c.age >= c.lifetime) {
        circuits.splice(i, 1);
        // Spawn a replacement after a random delay
        setTimeout(spawnCircuit, rand(100, 600));
        continue;
      }

      drawCircuit(c);
    }

    // Ensure we always have circuits running
    if (circuits.length < maxCircuits() && Math.random() < 0.012) {
      spawnCircuit();
    }

    rafId = requestAnimationFrame(loop);
  }

  /* ── Reduced motion: skip animation entirely ── */
  if (reducedMotion) {
    // Draw a single static low-opacity circuit pattern and stop
    ctx.save();
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.06)';
    ctx.lineWidth   = 0.8;
    const W = canvas.width;
    const H = canvas.height;
    // Draw a sparse static grid of short segments
    for (let i = 0; i < 8; i++) {
      const pts = buildPath();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y);
      ctx.stroke();
    }
    ctx.restore();
    return; // no rAF loop
  }

  rafId = requestAnimationFrame(loop);

  /* ── Pause when tab is hidden (performance) ── */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(rafId);
      lastTime = null;
    } else {
      rafId = requestAnimationFrame(loop);
    }
  });
})();
