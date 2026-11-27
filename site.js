(function () {
  'use strict';
  var d = document;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function toggle(btn, panel, open) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    panel.hidden = !open;
  }

  /* Meni */
  var ddBtn = $('.hb-dd > button'), dd = $('.hb-menu');
  var mobBtn = $('.hb-burger'), mob = $('.hb-mob');
  var svBtn = $('.hb-mob > button'), sv = $('.hb-msv');
  function closeMenus() {
    if (dd) toggle(ddBtn, dd, false);
    if (mob) toggle(mobBtn, mob, false);
    if (sv) toggle(svBtn, sv, false);
  }
  if (ddBtn) {
    ddBtn.addEventListener('click', function (e) { e.stopPropagation(); toggle(ddBtn, dd, dd.hidden); });
    mobBtn.addEventListener('click', function (e) { e.stopPropagation(); toggle(mobBtn, mob, mob.hidden); if (mob.hidden) toggle(svBtn, sv, false); });
    svBtn.addEventListener('click', function () { toggle(svBtn, sv, sv.hidden); });
    mob.addEventListener('click', function (e) { e.stopPropagation(); if (e.target.closest('a')) closeMenus(); });
    d.addEventListener('click', closeMenus);
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenus(); });
  }

  /* Navigacija: skriva se pri skrolovanju nadole, vraća pri skrolovanju nagore */
  var bar = $('.site-bar');
  if (bar) {
    var lastY = scrollY, ticking = false;
    var syncBar = function () {
      ticking = false;
      var y = Math.max(0, scrollY), diff = y - lastY;
      bar.classList.toggle('stuck', y > 0);
      if (y <= bar.offsetHeight) bar.classList.remove('away');
      else if (Math.abs(diff) < 6) return;
      else if (diff < 0) bar.classList.remove('away');
      else if (!bar.querySelector('[aria-expanded="true"]') && !bar.querySelector(":focus-visible")) bar.classList.add('away');
      lastY = y;
    };
    addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(syncBar); }
    }, { passive: true });
    bar.addEventListener('focusin', function () { bar.classList.remove('away'); });
    syncBar();
  }
  
  /* Radovi: karusel slučajeva — strelice, traka napretka i prekidač pre/posle */
  var track = $('.we-track');
  if (track) {
    var weBar = $('.we-bar i'), arrows = $$('.we-arrow');
    function progress() {
      /* traka samo pokazuje koji deo karusela se vidi; ne može da se vuče */
      var max = track.scrollWidth - track.clientWidth;
      weBar.style.width = (track.clientWidth / track.scrollWidth * 100) + '%';
      weBar.style.left = (track.scrollLeft / track.scrollWidth * 100) + '%';
      arrows[0].disabled = track.scrollLeft < 8;
      arrows[1].disabled = track.scrollLeft > max - 8;
    }
    arrows.forEach(function (btn) {
      btn.addEventListener('click', function () {
        glide(Number(btn.dataset.dir));
      });
    });
    track.addEventListener('scroll', progress, { passive: true });
    addEventListener('resize', progress);
    progress();
/* Glatko klizanje za ceo ekran kartica; snap se isključi dok animacija traje */
var glideRaf = 0;
function glide(dir) {
  var kids = Array.prototype.slice.call(track.children), base = kids[0].offsetLeft;
  var max = track.scrollWidth - track.clientWidth, x = track.scrollLeft, to;
  var stops = kids.map(function (c) { return Math.min(max, c.offsetLeft - base); });
  var goal = x + dir * track.clientWidth * 0.9;
  if (dir > 0) to = stops.filter(function (s) { return s > x + 2 && s <= goal; }).pop() || stops.filter(function (s) { return s > x + 2; })[0];
  else to = stops.filter(function (s) { return s < x - 2 && s >= goal; })[0];
  if (dir < 0 && to === undefined) to = stops.filter(function (s) { return s < x - 2; }).pop();
  if (to === undefined) to = dir > 0 ? max : 0;
  if (reduce) { track.scrollLeft = to; return; }
  cancelAnimationFrame(glideRaf);
  var from = x, dist = to - from, t0 = performance.now();
  track.style.scrollSnapType = 'none';
  (function tick(now) {
    var p = Math.min(1, (now - t0) / 800);
    var e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    track.scrollLeft = from + dist * e;
    if (p < 1) glideRaf = requestAnimationFrame(tick);
    else { glideRaf = 0; track.style.scrollSnapType = ''; }
  })(t0);
}
/* Pre/Posle: menja se samo na klik, oznaka klizi do izabranog */
$$('.we-seg', track).forEach(function (seg) {
  var card = seg.closest('.we-card'), opts = $$('.we-opt', seg);
  opts.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var pre = btn.dataset.v === 'pre';
      card.classList.toggle('pre', pre);
      opts.forEach(function (o) { o.setAttribute('aria-pressed', o === btn ? 'true' : 'false'); });
    });
  });
});
  }

  /* Usluge: kartica se širi na prelaz mišem, klik ili fokus */
  var panels = $$('.sg-p'), sgRow = $('.sg-row'), hoverT = 0;
  function openPanel(p) {
    if (p.classList.contains('on')) return;
    /* širina kolona (desktop) i visina redova (telefon) se animiraju u CSS-u */
    var k = panels.indexOf(p);
    sgRow.style.setProperty('--sg-cols', panels.map(function (_, i) { return i === k ? '7fr' : '1fr'; }).join(' '));
    sgRow.style.setProperty('--sg-rows', panels.map(function (_, i) { return i === k ? '440px' : '64px'; }).join(' '));
    panels.forEach(function (q) {
      var on = q === p;
      q.classList.toggle('on', on);
      $('.sg-hit', q).setAttribute('aria-expanded', on ? 'true' : 'false');
    });
  }
  panels.forEach(function (p) {
    var hit = $('.sg-hit', p);
    hit.addEventListener('click', function () { openPanel(p); });
    hit.addEventListener('focus', function () { openPanel(p); });
    /* kratko kašnjenje pri prelazu mišem, da prelaz preko više kartica ne otvara svaku redom */
    p.addEventListener('mouseenter', function () { if (!matchMedia('(hover: hover)').matches) return; clearTimeout(hoverT); hoverT = setTimeout(function () { openPanel(p); }, 100); });
    p.addEventListener('mouseleave', function () { clearTimeout(hoverT); });
  });

  /* Kolone recenzija: animacija je CSS (kompozitor), a JS pravi duplikat za petlju i pauzira van ekrana */
  var cols = $('.pb-cols');
  if (cols && !reduce && 'IntersectionObserver' in window) {
    var cloned = false;
    new IntersectionObserver(function (es) {
      var near = es[0].isIntersecting;
      /* Duplikati tek kad je sekcija blizu: kopirana slika bi se inače odmah učitala i pored loading="lazy" */
      if (near && !cloned) {
        cloned = true;
        $$('.pb-track', cols).forEach(function (track) {
          $$('.pb-card', track).forEach(function (card) {
            var c = card.cloneNode(true);
            c.setAttribute('aria-hidden', 'true');
            track.appendChild(c);
          });
        });
      }
      cols.classList.toggle('run', near);
    }, { rootMargin: '200px' }).observe(cols);
  }

  /* FAQ */
  var ind = $('.fq-ind'), big = $('.fq-big'), items = $$('.fq-item');
  function moveInd() {
    var b = $('.fq-q.on');
    if (ind && b) {
      ind.style.height = b.offsetHeight + 'px';
      ind.style.transform = 'translateY(' + b.closest('.fq-item').offsetTop + 'px)';
    }
  }
  items.forEach(function (item) {
    var b = $('.fq-q', item);
    b.addEventListener('click', function () {
      items.forEach(function (o) {
        var on = o === item;
        o.classList.toggle('open', on);
        $('.fq-q', o).classList.toggle('on', on);
        $('.fq-q', o).setAttribute('aria-expanded', on ? 'true' : 'false');
      });
      big.textContent = $('.fq-inl', item).textContent;
      moveInd();
    });
  });
  if (ind) {
    addEventListener('resize', moveInd, { passive: true });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(moveInd);
    moveInd();
  }

  if (reduce) return;

  /* Suptilno pojavljivanje pri skrolovanju; hero se nikad ne skriva da ne bi kasnio LCP */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    $$('[data-rv] > *').forEach(function (el) {
      var k = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.classList.add('rv');
      el.style.transitionDelay = Math.min(k * 90, 270) + 'ms';
      io.observe(el);
    });
  }

  /* Blago skrolovanje točkićem (samo miš, kao u dizajnu) */
  if (!matchMedia('(pointer: fine)').matches) return;
  var root = d.documentElement, target = scrollY, cur = scrollY, raf = 0;
  function max() { return Math.max(0, root.scrollHeight - innerHeight); }
  function loop() {
    cur += (target - cur) * 0.1;
    if (Math.abs(target - cur) < 0.5) { cur = target; scrollTo(0, cur); raf = 0; return; }
    scrollTo(0, cur);
    raf = requestAnimationFrame(loop);
  }
  function go() { if (!raf) raf = requestAnimationFrame(loop); }
  addEventListener('wheel', function (e) {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    target = Math.max(0, Math.min(max(), target + (e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY)));
    go();
  }, { passive: false });
  addEventListener('scroll', function () { if (!raf) target = cur = scrollY; }, { passive: true });
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    var el = a && a.hash.length > 1 && d.getElementById(a.hash.slice(1));
    if (!el) return;
    e.preventDefault();
    history.pushState(null, '', a.hash);
    cur = scrollY;
    target = Math.min(max(), el.getBoundingClientRect().top + scrollY);
    go();
  });
})();
