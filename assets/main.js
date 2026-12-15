/* SI Business — interactions. Vanilla JS, no dependencies. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = mqReduce.matches;
  var hasIO = 'IntersectionObserver' in window;
  if (hasIO) root.classList.add('js');

  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- Header, mobile menu, scroll progress ---------- */
  var header = $('.site-header'), toggle = $('.nav-toggle'), nav = $('#nav'), bar = $('.scroll-progress');
  toggle.addEventListener('click', function () {
    var open = header.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) { header.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
  });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && header.classList.contains('open')) { header.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); }
  });

  /* ---------- Reveal on scroll (staggered) ---------- */
  $$('[data-stagger]').forEach(function (g) {
    $$('[data-reveal]', g).forEach(function (el, i) { el.style.setProperty('--d', (i % 3) * 0.1 + Math.floor(i / 3) * 0.06 + 's'); });
  });
  var revealEls = $$('[data-reveal]');
  if (hasIO) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- SVG (SMIL) animations: pause when off-screen or reduced motion ---------- */
  var animSvgs = $$('svg.anim');
  function pauseAll() { animSvgs.forEach(function (s) { if (s.pauseAnimations) s.pauseAnimations(); }); }
  if (reduce) pauseAll();
  else if (hasIO) {
    var svgIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var s = en.target; if (!s.pauseAnimations) return;
        if (en.isIntersecting) s.unpauseAnimations(); else s.pauseAnimations();
      });
    });
    animSvgs.forEach(function (s) { svgIO.observe(s); });
  }

  /* ---------- Expandable panels: service details + FAQ ---------- */
  function bindExpander(btn, holder) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      holder.classList.toggle('open', open);
      var label = btn.querySelector('span');
      if (label && btn.classList.contains('more')) label.textContent = open ? 'Скрий' : 'Какво включва';
    });
  }
  $$('.svc .more').forEach(function (b) { bindExpander(b, b.closest('.svc')); });
  $$('.faq-q').forEach(function (b) { bindExpander(b, b.closest('.faq-item')); });

  /* Spotlight following the pointer on service cards */
  if (window.matchMedia('(pointer: fine)').matches) {
    $$('.svc').forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ---------- Process: steps activate as you scroll ---------- */
  var proc = $('#proces'), steps = $$('.pstep'), railItems = $$('.rail li'), stepsList = $('.psteps');
  var lastActive = -1;
  function updateProcess() {
    if (!proc) return;
    var vh = window.innerHeight, mark = vh * 0.55;
    var r = stepsList.getBoundingClientRect();
    var p = clamp((mark - r.top) / r.height, 0, 1);
    proc.style.setProperty('--p', p.toFixed(4));
    var active = -1;
    steps.forEach(function (s, i) { if (s.getBoundingClientRect().top < mark) active = i; });
    if (active === lastActive) return;
    lastActive = active;
    steps.forEach(function (s, i) { s.classList.toggle('active', i === active); s.classList.toggle('done', i < active); });
    railItems.forEach(function (s, i) { s.classList.toggle('active', i === active); s.classList.toggle('done', i < active); });
  }

  /* ---------- Scroll loop ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.scrollY;
      header.classList.toggle('scrolled', y > 10);
      var h = root.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
      updateProcess();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Order flow: a dot travels station by station ---------- */
  var flow = $('[data-flow]');
  if (flow) {
    var stations = $$('.station', flow), caps = $$('.cap', flow), playBtn = $('.flow-play', flow);
    var cur = 0, timer = null, visible = false, playing = !reduce;
    var set = function (n) {
      var wrap = n === 0 && cur === stations.length - 1;
      if (wrap) flow.classList.add('no-tr');
      cur = n;
      flow.style.setProperty('--i', n);
      stations.forEach(function (s, k) {
        s.classList.toggle('active', k === n); s.classList.toggle('done', k < n);
        s.setAttribute('aria-pressed', k === n ? 'true' : 'false');
      });
      caps.forEach(function (c, k) { c.classList.toggle('show', k === n); });
      if (wrap) { void flow.offsetWidth; requestAnimationFrame(function () { flow.classList.remove('no-tr'); }); }
    };
    var run = function () {
      clearInterval(timer); timer = null;
      if (playing && visible) timer = setInterval(function () { set((cur + 1) % stations.length); }, 2600);
      playBtn.setAttribute('aria-pressed', playing ? 'false' : 'true');
    };
    stations.forEach(function (s, k) {
      s.addEventListener('click', function () { set(k); playing = false; run(); });
    });
    playBtn.addEventListener('click', function () { playing = !playing; if (playing) set((cur + 1) % stations.length); run(); });
    if (hasIO) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; run(); }, { threshold: 0.35 }).observe(flow);
    }
    set(0); run();
  }

  /* ---------- Compare: manual vs automatic ---------- */
  var cmp = $('[data-compare]');
  if (cmp) {
    var segBtns = $$('.seg button', cmp), touched = false;
    var setMode = function (auto) {
      cmp.classList.toggle('auto', auto);
      segBtns.forEach(function (b) { b.setAttribute('aria-pressed', (b.dataset.mode === 'auto') === auto ? 'true' : 'false'); });
    };
    segBtns.forEach(function (b) { b.addEventListener('click', function () { touched = true; setMode(b.dataset.mode === 'auto'); }); });
    // Show the "before", then flip to "after" once, the first time it comes into view
    if (hasIO && !reduce) {
      var cio = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) {
          cio.disconnect();
          setTimeout(function () { if (!touched) setMode(true); }, 1800);
        }
      }, { threshold: 0.6 });
      cio.observe(cmp);
    }
  }
})();
