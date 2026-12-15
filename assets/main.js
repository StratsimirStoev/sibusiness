/* SI Business — interactions. Vanilla JS, no dependencies. */
(function () {
  'use strict';
  var d = document, root = d.documentElement, NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  if (!hasIO) root.classList.remove('js');

  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- Intro: remove the overlay once it has played ---------- */
  var intro = $('.intro-screen');
  if (intro) {
    if (root.classList.contains('intro')) {
      setTimeout(function () { intro.remove(); root.classList.remove('intro-on'); }, 1600);
    } else intro.remove();
  }

  /* ---------- Header, mobile menu, scroll progress ---------- */
  var header = $('.site-header'), toggle = $('.nav-toggle'), nav = $('#nav'), bar = $('.scroll-progress');
  function closeMenu() { header.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
  toggle.addEventListener('click', function () {
    var open = header.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && header.classList.contains('open')) { closeMenu(); toggle.focus(); } });

  /* ---------- Reveal on scroll (staggered) ---------- */
  $$('[data-stagger]').forEach(function (g) {
    $$('[data-reveal]', g).forEach(function (el, i) { el.style.setProperty('--d', (i % 3) * 0.1 + Math.floor(i / 3) * 0.06 + 's'); });
  });
  var revealEls = $$('[data-reveal]');
  if (hasIO) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else revealEls.forEach(function (el) { el.classList.add('in'); });

  /* ---------- Graph: nodes placed around the core, sized by their own text ---------- */
  function Graph(el) {
    var svg = $('.g-lines', el), nodes = $$('.g-node', el);
    var rx = parseFloat(el.getAttribute('data-rx') || '0.4'), ry = parseFloat(el.getAttribute('data-ry') || '0.4');
    var start = parseFloat(el.getAttribute('data-start') || '-90');
    var withPackets = el.hasAttribute('data-packets') && !reduce;
    var lines = [], motions = [];
    nodes.forEach(function (n, i) {
      var l = d.createElementNS(NS, 'path'); l.setAttribute('class', 'g-line'); svg.appendChild(l); lines.push(l);
      if (withPackets) {
        var c = d.createElementNS(NS, 'circle'); c.setAttribute('r', '3.5'); c.setAttribute('class', 'g-pkt' + (i % 2 ? ' alt' : ''));
        var am = d.createElementNS(NS, 'animateMotion');
        am.setAttribute('dur', (2.4 + (i % 3) * 0.45) + 's'); am.setAttribute('repeatCount', 'indefinite'); am.setAttribute('begin', (-i * 0.41) + 's');
        if (i % 2) { am.setAttribute('keyPoints', '1;0'); am.setAttribute('keyTimes', '0;1'); am.setAttribute('calcMode', 'linear'); }
        c.appendChild(am); svg.appendChild(c); motions.push(am);
      }
    });
    function layout() {
      var w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      var cx = w / 2, cy = h / 2, N = nodes.length;
      nodes.forEach(function (n, i) {
        var a = (start + i * 360 / N) * Math.PI / 180;
        var px = cx + Math.cos(a) * rx * w, py = cy + Math.sin(a) * ry * h;
        var pw = n.offsetWidth, ph = n.offsetHeight;
        var left = clamp(px - pw / 2, 0, w - pw), top = clamp(py - ph / 2, 0, h - ph);
        n.style.left = left.toFixed(1) + 'px'; n.style.top = top.toFixed(1) + 'px';
        var dd = 'M' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' L' + (left + pw / 2).toFixed(1) + ' ' + (top + ph / 2).toFixed(1);
        lines[i].setAttribute('d', dd);
        if (motions[i]) motions[i].setAttribute('path', dd);
      });
      el.classList.add('is-ready');
    }
    layout();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(layout);
    window.addEventListener('load', layout);
    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(el); else window.addEventListener('resize', layout);
    return { lines: lines, nodes: nodes, svg: svg };
  }
  var graphs = $$('[data-graph]').map(Graph);

  /* hero graph: one spoke at a time shows a flowing line */
  var heroG = graphs[0];
  if (heroG && !reduce) {
    var hk = 0;
    setInterval(function () {
      heroG.lines.forEach(function (l, i) { l.classList.toggle('flow', i === hk); });
      hk = (hk + 1) % heroG.lines.length;
    }, 1400);
  }

  /* SMIL animations: pause when off-screen or with reduced motion */
  var animSvgs = $$('svg.anim');
  if (reduce) animSvgs.forEach(function (s) { if (s.pauseAnimations) s.pauseAnimations(); });
  else if (hasIO) {
    var svgIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { var s = en.target; if (!s.pauseAnimations) return; if (en.isIntersecting) s.unpauseAnimations(); else s.pauseAnimations(); });
    });
    animSvgs.forEach(function (s) { svgIO.observe(s); });
  }

  /* ---------- Expandable panels: solutions + FAQ ---------- */
  function bindExpander(btn, holder) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      holder.classList.toggle('open', open);
      var label = btn.querySelector('span');
      if (label && btn.classList.contains('more')) label.textContent = open ? 'Скрий' : 'Какво включва';
    });
  }
  $$('.pillar .more').forEach(function (b) { bindExpander(b, b.closest('.pillar')); });
  $$('.faq-q').forEach(function (b) { bindExpander(b, b.closest('.faq-item')); });


  /* ---------- One partner instead of three: broken links -> one connected hub ---------- */
  var isl = $('[data-islands]');
  if (isl) {
    var stage = $('.isl-stage', isl), isvg = $('.isl-lines', isl), client = $('.isl-client', isl), isles = $$('.isl', isl);
    var iBtns = $$('.seg button', isl), iTouched = false;
    var links = isles.map(function () {
      var g = d.createElementNS(NS, 'g'), pth = d.createElementNS(NS, 'path'), m = d.createElementNS(NS, 'g');
      pth.setAttribute('class', 'isl-line'); m.setAttribute('class', 'isl-break');
      var c = d.createElementNS(NS, 'circle'); c.setAttribute('r', '10');
      var x = d.createElementNS(NS, 'path'); x.setAttribute('d', 'M-3.5 -3.5 L3.5 3.5 M3.5 -3.5 L-3.5 3.5');
      m.appendChild(c); m.appendChild(x); g.appendChild(pth); g.appendChild(m); isvg.appendChild(g);
      return { p: pth, m: m };
    });
    var layoutIsl = function () {
      var sr = stage.getBoundingClientRect(); if (!sr.width) return;
      isvg.setAttribute('viewBox', '0 0 ' + sr.width + ' ' + sr.height);
      var cr = client.getBoundingClientRect(), cx = cr.left - sr.left + cr.width / 2, cy = cr.top - sr.top + cr.height / 2, rc = cr.width / 2;
      isles.forEach(function (el, i) {
        /* offsetWidth/Height ignore the small rotation, centre comes from the bounding box */
        var r = el.getBoundingClientRect(), ex = r.left - sr.left + r.width / 2, ey = r.top - sr.top + r.height / 2;
        var dx = ex - cx, dy = ey - cy, L = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / L, uy = dy / L;
        var hw = el.offsetWidth / 2, hh = el.offsetHeight / 2;
        var ri = Math.min(Math.abs(ux) > 1e-3 ? hw / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-3 ? hh / Math.abs(uy) : 1e9);
        var t = rc + Math.max(0, L - rc - ri) / 2;
        links[i].p.setAttribute('d', 'M' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' L' + ex.toFixed(1) + ' ' + ey.toFixed(1));
        links[i].m.setAttribute('transform', 'translate(' + (cx + ux * t).toFixed(1) + ' ' + (cy + uy * t).toFixed(1) + ')');
      });
    };
    var setIsl = function (one) {
      isl.classList.toggle('one', one);
      iBtns.forEach(function (b) { b.setAttribute('aria-pressed', (b.getAttribute('data-mode') === 'one') === one ? 'true' : 'false'); });
    };
    iBtns.forEach(function (b) { b.addEventListener('click', function () { iTouched = true; setIsl(b.getAttribute('data-mode') === 'one'); }); });
    layoutIsl();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(layoutIsl);
    window.addEventListener('load', layoutIsl);
    if ('ResizeObserver' in window) new ResizeObserver(layoutIsl).observe(stage); else window.addEventListener('resize', layoutIsl);
    if (reduce || !hasIO) setIsl(true);
    else {
      var iio = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { iio.disconnect(); setTimeout(function () { if (!iTouched) setIsl(true); }, 2400); }
      }, { threshold: 0.55 });
      iio.observe(stage);
    }
  }

  /* ---------- Industries tabs ---------- */
  var tabsWrap = $('[data-tabs]');
  var selectTab;
  if (tabsWrap) {
    var tabs = $$('[role="tab"]', tabsWrap), ind = $('.tab-ind', tabsWrap), scroller = $('.tabs-scroll', tabsWrap);
    var moveInd = function () {
      var t = tabs.filter(function (x) { return x.getAttribute('aria-selected') === 'true'; })[0];
      if (!t) return;
      ind.style.width = t.offsetWidth + 'px'; ind.style.transform = 'translateX(' + t.offsetLeft + 'px)';
    };
    selectTab = function (k, focus) {
      tabs.forEach(function (t, i) {
        var on = i === k, p = d.getElementById(t.getAttribute('aria-controls'));
        t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
        if (on) { p.hidden = false; p.classList.remove('enter'); void p.offsetWidth; p.classList.add('enter'); }
        else p.hidden = true;
      });
      moveInd();
      var t = tabs[k];
      if (scroller) scroller.scrollTo({ left: t.offsetLeft - 20, behavior: reduce ? 'auto' : 'smooth' });
      if (focus) t.focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { selectTab(i); });
      t.addEventListener('keydown', function (e) {
        var k = null;
        if (e.key === 'ArrowRight') k = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft') k = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') k = 0;
        if (e.key === 'End') k = tabs.length - 1;
        if (k !== null) { e.preventDefault(); selectTab(k, true); }
      });
    });
    moveInd();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(moveInd);
    window.addEventListener('resize', moveInd);
    /* hero industry chips open the matching tab */
    $$('[data-tab-link]').forEach(function (a) {
      a.addEventListener('click', function () { selectTab(parseInt(a.getAttribute('data-tab-link'), 10)); });
    });
  }

  /* ---------- Connected business: select a node, auto-tour when idle ---------- */
  var cb = $('[data-cb]');
  if (cb && graphs[1]) {
    var g = graphs[1], panels = $$('.cbp', cb), play = $('.cb-play', cb);
    var cur = 0, timer = null, visible = false, auto = !reduce;
    var setNode = function (k) {
      cur = k;
      g.nodes.forEach(function (n, i) { n.setAttribute('aria-pressed', i === k ? 'true' : 'false'); });
      g.lines.forEach(function (l, i) { l.classList.toggle('flow', i === k && !reduce); });
      panels.forEach(function (p, i) { p.classList.toggle('show', i === k); });
    };
    var run = function () {
      clearInterval(timer); timer = null;
      if (auto && visible) timer = setInterval(function () { setNode((cur + 1) % g.nodes.length); }, 3800);
      play.setAttribute('aria-pressed', auto ? 'false' : 'true');
    };
    g.nodes.forEach(function (n, i) {
      n.addEventListener('click', function () { setNode(i); auto = false; run(); });
      n.addEventListener('focus', function () { setNode(i); });
    });
    play.addEventListener('click', function () { auto = !auto; if (auto) setNode((cur + 1) % g.nodes.length); run(); });
    if (hasIO) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; run(); }, { threshold: 0.35 }).observe(cb);
    setNode(0); run();
  }

  /* ---------- Compare: manual vs connected ---------- */
  var cmp = $('[data-compare]');
  if (cmp) {
    var segBtns = $$('.seg button', cmp), touched = false;
    var setMode = function (on) {
      cmp.classList.toggle('auto', on);
      segBtns.forEach(function (b) { b.setAttribute('aria-pressed', (b.getAttribute('data-mode') === 'auto') === on ? 'true' : 'false'); });
    };
    segBtns.forEach(function (b) { b.addEventListener('click', function () { touched = true; setMode(b.getAttribute('data-mode') === 'auto'); }); });
    if (hasIO && !reduce) {
      var cio = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { cio.disconnect(); setTimeout(function () { if (!touched) setMode(true); }, 1800); }
      }, { threshold: 0.6 });
      cio.observe(cmp);
    }
  }

  /* ---------- Process: steps activate as you scroll ---------- */
  var proc = $('#proces'), steps = $$('.pstep'), railItems = $$('.rail li'), stepsList = $('.psteps');
  var lastActive = -2;
  function updateProcess() {
    if (!proc) return;
    var mark = window.innerHeight * 0.55, r = stepsList.getBoundingClientRect();
    proc.style.setProperty('--p', clamp((mark - r.top) / r.height, 0, 1).toFixed(4));
    var active = -1;
    steps.forEach(function (s, i) { if (s.getBoundingClientRect().top < mark) active = i; });
    if (active === lastActive) return;
    lastActive = active;
    steps.forEach(function (s, i) { s.classList.toggle('active', i === active); s.classList.toggle('done', i < active); });
    railItems.forEach(function (s, i) { s.classList.toggle('active', i === active); s.classList.toggle('done', i < active); });
  }

  /* ---------- Scroll loop ---------- */
  var ticking = false;
  function update() {
    ticking = false;
    var y = window.pageYOffset;
    header.classList.toggle('scrolled', y > 10);
    var h = root.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
    updateProcess();
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();
