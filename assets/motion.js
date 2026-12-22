(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  const root = document.documentElement;
  root.classList.add('vx-js');
  const hover = matchMedia('(hover: hover)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // 1. Scroll progress bar
  const bar = document.createElement('div');
  bar.className = 'vx-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  // 2. 3D hero board: the first figure on the page
  const hero = document.querySelector('main figure, #top figure, section figure');
  let board = null;
  if (hero) {
    board = hero.querySelector('img') ? hero.querySelector('img') : hero;
    hero.parentElement.classList.add('vx-stage');
    board.classList.add('vx-board');
    // rota cells pop in, row by row
    const cells = [...hero.querySelectorAll('div[style*="border-radius: 6px"]')];
    cells.forEach((c) => c.classList.add('vx-cell'));
    cells.forEach((c, i) => setTimeout(() => c.classList.add('vx-on'), 250 + i * 18));
    // the "appointments left" figures count up
    [...hero.querySelectorAll('div,span')].filter((el) => el.children.length === 0 && /^\d{2,3}$/.test(el.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) >= 24)
      .forEach((el) => {
        const end = +el.textContent.trim(), t0 = performance.now() + 500, dur = 1100;
        el.textContent = '0';
        const step = (now) => { const k = clamp((now - t0) / dur, 0, 1); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
    if (hover) {
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        board.style.setProperty('--vx-py', (((e.clientX - r.left) / r.width) - 0.5) * 4 + 'deg');
      });
      hero.addEventListener('pointerleave', () => board.style.setProperty('--vx-py', '0deg'));
    }
  }

  const onScroll = () => {
    const max = root.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')';
    if (board) {
      const t = clamp(scrollY / 380, 0, 1);  // flat once you have scrolled to it
      board.style.setProperty('--vx-rx', (16 * (1 - t)).toFixed(2) + 'deg');
      board.style.setProperty('--vx-rz', (-2.5 * (1 - t)).toFixed(2) + 'deg');
      board.style.setProperty('--vx-ty', (24 * (1 - t)).toFixed(1) + 'px');
      board.style.setProperty('--vx-sh', (0.35 - 0.2 * t).toFixed(2));
    }
  };
  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { onScroll(); ticking = false; }); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // 3. Scroll reveals, staggered within each group
  const groups = [];
  document.querySelectorAll('section h2').forEach((h) => groups.push([h]));
  document.querySelectorAll('.qa > div:last-child').forEach((col) => groups.push([...col.children].filter((c) => !c.matches('.plans, [role=status], ol, ul, table, .offer, .scroll-x'))));
  document.querySelectorAll('section ol, section ul').forEach((l) => groups.push([...l.children]));
  document.querySelectorAll('section table tbody tr, section table > tr').forEach((tr) => groups.push([tr]));
  document.querySelectorAll('.plans').forEach((p) => groups.push([...p.children]));
  document.querySelectorAll('.offer').forEach((o) => groups.push([...o.children]));
  const seen = new Set();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('vx-in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  groups.forEach((g) => g.forEach((el, i) => {
    if (!el || seen.has(el) || el.closest('header, footer, form, figure')) return;
    seen.add(el);
    el.classList.add('vx-r');
    el.style.setProperty('--vx-d', Math.min(i, 8) * 70 + 'ms');
    io.observe(el);
  }));
  // price cards that appear when switching monthly / annual
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-billing-btn]')) setTimeout(() => document.querySelectorAll('.plans .vx-r').forEach((c) => c.classList.add('vx-in')), 0);
  });

  // 4. Price cards tilt towards the pointer
  if (hover) document.querySelectorAll('.plans > div').forEach((card) => {
    card.classList.add('vx-tilt');
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--vx-tx2', (((e.clientX - r.left) / r.width) - 0.5) * 8 + 'deg');
      card.style.setProperty('--vx-ty2', -(((e.clientY - r.top) / r.height) - 0.5) * 8 + 'deg');
    });
    card.addEventListener('pointerleave', () => { card.style.setProperty('--vx-tx2', '0deg'); card.style.setProperty('--vx-ty2', '0deg'); });
  });

  // 5. FAQ answers open and close smoothly
  document.querySelectorAll('details').forEach((d) => {
    const s = d.querySelector('summary'); if (!s) return;
    d.classList.add('vx-anim');
    s.addEventListener('click', (e) => {
      e.preventDefault();
      const start = d.offsetHeight;
      const opening = !d.open;
      if (opening) d.open = true;
      const end = opening ? d.scrollHeight : s.offsetHeight;
      const a = d.animate({ height: [start + 'px', end + 'px'] }, { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
      a.onfinish = () => { if (!opening) d.open = false; };
    });
  });
})();
