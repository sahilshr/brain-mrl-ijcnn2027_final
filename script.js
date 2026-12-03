(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Mobile menu ---------- */
  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.primary-nav');
  const closeMenu = () => {
    nav.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
  };
  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('open');
      menuButton.setAttribute('aria-expanded', String(isOpen));
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
    document.addEventListener('click', e => {
      if (nav.classList.contains('open') && !nav.contains(e.target) && !menuButton.contains(e.target)) closeMenu();
    });
  }

  /* ---------- Header state + scroll progress ---------- */
  const header = document.querySelector('.site-header');
  const progress = document.querySelector('.scroll-progress');
  const onScroll = () => {
    const y = window.scrollY;
    header && header.classList.toggle('is-scrolled', y > 12);
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.setProperty('--progress', max > 0 ? Math.min(y / max, 1) : 0);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Active nav link (scrollspy) ---------- */
  const navLinks = [...document.querySelectorAll('.primary-nav a')];
  const sections = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const id = '#' + entry.target.id;
        navLinks.forEach(a => {
          const active = a.getAttribute('href') === id;
          a.classList.toggle('is-active', active);
          active ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => spy.observe(s));
  }

  /* ---------- Reveal on scroll ---------- */
  const revealEls = document.querySelectorAll('[data-reveal]');
  document.querySelectorAll('.topic-grid, .organizer-grid').forEach(grid => {
    [...grid.children].forEach((child, i) => child.style.setProperty('--delay', `${(i % 4) * 0.08}s`));
  });
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-visible'));
  }

  /* ---------- Topic card spotlight ---------- */
  document.querySelectorAll('.topic-card').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ---------- Timeline: mark past / next milestones ---------- */
  const now = new Date();
  const items = [...document.querySelectorAll('.timeline li')];
  let nextMarked = false;
  items.forEach(li => {
    const t = li.querySelector('time');
    if (!t) return;
    const end = new Date(t.getAttribute('datetime') + 'T23:59:59');
    if (end < now) li.classList.add('is-past');
    else if (!nextMarked) { li.classList.add('is-next'); nextMarked = true; }
  });

  /* ---------- Deadline countdown ---------- */
  const countdown = document.querySelector('.countdown');
  if (countdown) {
    const deadline = new Date(countdown.dataset.deadline).getTime();
    const units = {
      d: countdown.querySelector('[data-unit="d"]'),
      h: countdown.querySelector('[data-unit="h"]'),
      m: countdown.querySelector('[data-unit="m"]'),
      s: countdown.querySelector('[data-unit="s"]')
    };
    const pad = n => String(n).padStart(2, '0');
    const tick = () => {
      const diff = deadline - Date.now();
      if (diff <= 0) { countdown.hidden = true; clearInterval(timer); return; }
      countdown.hidden = false;
      units.d.textContent = Math.floor(diff / 864e5);
      units.h.textContent = pad(Math.floor(diff / 36e5) % 24);
      units.m.textContent = pad(Math.floor(diff / 6e4) % 60);
      units.s.textContent = pad(Math.floor(diff / 1e3) % 60);
    };
    const timer = setInterval(tick, 1000);
    tick();
  }

  /* ---------- Hero neural-network canvas ---------- */
  const canvas = document.getElementById('neural-canvas');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const hero = canvas.parentElement;
  const palette = ['154,217,208', '183,162,243', '243,183,155'];
  let w = 0, h = 0, dpr = 1, nodes = [], running = false, raf = 0;
  const mouse = { x: -9999, y: -9999 };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = hero.clientWidth; h = hero.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(90, Math.max(36, (w * h) / 13000)));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      r: Math.random() * 1.6 + 0.8,
      c: palette[Math.floor(Math.random() * palette.length)],
      phase: Math.random() * Math.PI * 2
    }));
  };

  const LINK = 130;
  const draw = (t = 0) => {
    ctx.clearRect(0, 0, w, h);
    for (const n of nodes) {
      if (!reduceMotion) {
        n.x += n.vx; n.y += n.vy;
        if (n.x < -20) n.x = w + 20; else if (n.x > w + 20) n.x = -20;
        if (n.y < -20) n.y = h + 20; else if (n.y > h + 20) n.y = -20;
        const dx = mouse.x - n.x, dy = mouse.y - n.y, d = Math.hypot(dx, dy);
        if (d < 180 && d > 1) { n.x += dx / d * 0.35; n.y += dy / d * 0.35; }
      }
    }
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < LINK * LINK) {
          const alpha = (1 - Math.sqrt(d2) / LINK) * 0.28;
          ctx.strokeStyle = `rgba(${a.c},${alpha})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      const md = Math.hypot(mouse.x - a.x, mouse.y - a.y);
      if (md < 200) {
        ctx.strokeStyle = `rgba(245,189,165,${(1 - md / 200) * 0.45})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
      }
    }
    for (const n of nodes) {
      const pulse = reduceMotion ? 0.8 : 0.55 + Math.sin(t / 900 + n.phase) * 0.35;
      ctx.fillStyle = `rgba(${n.c},${pulse})`;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
    }
  };

  const loop = t => { draw(t); raf = requestAnimationFrame(loop); };
  const start = () => { if (!running && !reduceMotion) { running = true; raf = requestAnimationFrame(loop); } };
  const stop = () => { running = false; cancelAnimationFrame(raf); };

  resize();
  draw();
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });
  hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { resize(); draw(); }, 150);
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => entry.isIntersecting ? start() : stop()).observe(hero);
  } else start();
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
})();
