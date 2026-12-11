/* ── HELPERS ── */
var REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function countUp(el, to, duration) {
  if (isNaN(to)) return;
  if (REDUCED_MOTION) { el.textContent = to; return; }
  duration = duration || 1200;
  var t0 = performance.now();
  (function frame(now) {
    var p = Math.min((now - t0) / duration, 1);
    el.textContent = Math.round((1 - Math.pow(1 - p, 3)) * to);
    if (p < 1) requestAnimationFrame(frame);
  })(t0);
}

/* ── THEME TOGGLE ── */
(function () {
  var btn = document.getElementById('theme-toggle');
  if (!btn) return;
  var root = document.documentElement;

  function apply(next) {
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  }

  btn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';

    // Fallback: quick colour cross-fade
    if (!document.startViewTransition || REDUCED_MOTION) {
      document.body.classList.add('theme-transitioning');
      apply(next);
      setTimeout(function () { document.body.classList.remove('theme-transitioning'); }, 300);
      return;
    }

    // Circular reveal expanding from the toggle button
    var r = btn.getBoundingClientRect();
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    var radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    var t = document.startViewTransition(function () { apply(next); });
    t.ready.then(function () {
      root.animate(
        { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 600, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    });
  });
})();

/* ── NAVBAR BORDER ON SCROLL ── */
(function () {
  var navbar = document.getElementById('navbar');
  if (!navbar) return;
  function update() { navbar.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', update, { passive: true });
  update();
})();

/* ── MOBILE MENU ── */
(function () {
  var toggleBtn = document.getElementById('nav-toggle');
  var mobileMenu = document.getElementById('mobile-menu');
  if (!toggleBtn || !mobileMenu) return;
  function setMenu(open) {
    mobileMenu.classList.toggle('open', open);
    toggleBtn.setAttribute('aria-expanded', String(open));
    toggleBtn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    toggleBtn.textContent = open ? 'Close' : 'Menu';
  }
  toggleBtn.addEventListener('click', function () { setMenu(!mobileMenu.classList.contains('open')); });
  mobileMenu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && mobileMenu.classList.contains('open')) setMenu(false);
  });
})();

/* ── SCROLL REVEAL ── */
// Elements are only hidden after layout settles (double rAF), and anything
// already on screen is shown immediately, so content never gets stuck hidden.
var revealObs = new IntersectionObserver(function (entries) {
  var n = 0;
  entries.forEach(function (entry) {
    if (!entry.isIntersecting) return;
    var el = entry.target;
    revealObs.unobserve(el);
    // Stagger items that enter together; clear the delay afterwards so
    // it doesn't slow down hover transitions.
    var delay = Math.min(n++, 6) * 70;
    if (delay) {
      el.style.transitionDelay = delay + 'ms';
      setTimeout(function () { el.style.transitionDelay = ''; }, delay + 800);
    }
    el.classList.add('visible');
  });
}, { threshold: 0.05, rootMargin: '0px 0px -40px 0px' });

// One-shot "add a class when this scrolls into view" helper
function onEnter(selector, cls, threshold) {
  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      obs.unobserve(entry.target);
      entry.target.classList.add(cls);
    });
  }, { threshold: threshold || 0, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll(selector).forEach(function (el) { obs.observe(el); });
}

var RULE_SELECTORS = '.entries, .work, .skills, .contact-links';

function observeReveal(el) {
  var r = el.getBoundingClientRect();
  if (r.top < window.innerHeight - 20 && r.bottom > 0) el.classList.add('visible');
  else revealObs.observe(el);
}

function initReveal() {
  if (REDUCED_MOTION) return;
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      document.querySelectorAll('.sec-title').forEach(function (el) { el.classList.add('reveal'); });
      document.querySelectorAll(RULE_SELECTORS).forEach(function (el) { el.classList.add('rule-draw'); });
      document.body.classList.add('js-ready');
      document.querySelectorAll('.reveal').forEach(observeReveal);
      onEnter('.rule-draw, .sub-title', 'drawn');
      onEnter('.gpa-bars', 'grown', 0.4);
    });
  });
}

if (document.readyState === 'complete') initReveal();
else window.addEventListener('load', initReveal);

/* ── ACTIVE NAV LINK ── */
(function () {
  var sections = document.querySelectorAll('section[id]');
  var navLinks = document.querySelectorAll('.nav-links a');
  if (!sections.length || !navLinks.length) return;
  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      navLinks.forEach(function (a) { a.classList.remove('nav-active'); });
      var link = document.querySelector('.nav-links a[href="#' + entry.target.id + '"]');
      if (link) link.classList.add('nav-active');
    });
  }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
  sections.forEach(function (s) { obs.observe(s); });
})();

/* ── DEGREE PROGRESS BAR ── */
(function () {
  document.querySelectorAll('.progress-fill[data-width]').forEach(function (bar) {
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          bar.style.width = bar.dataset.width + '%';
          obs.unobserve(bar);
        }
      });
    }, { threshold: 0.5 });
    obs.observe(bar);
  });
})();

/* ── GITHUB REPO COUNT (hero) ── */
var GH_PROFILE = 'https://github.com/nikhil-karthik-avvss';
(function () {
  var countEl = document.getElementById('gh-repos');
  if (!countEl) return;
  fetch('https://api.github.com/users/nikhil-karthik-avvss').then(function (res) {
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }).then(function (user) {
    if (user.public_repos) countUp(countEl, user.public_repos);
  }).catch(function (e) {
    console.warn('GitHub API unavailable, keeping default count:', e.message);
  });
})();

/* ── CERTIFICATE LIGHTBOX ── */
(function () {
  var lightbox = document.getElementById('cert-lightbox');
  var lbImg = document.getElementById('clb-img');
  var closeBtn = document.getElementById('clb-close');
  if (!lightbox || !lbImg || !closeBtn) return;
  var lastFocused = null;

  function open(src, alt) {
    lastFocused = document.activeElement;
    lbImg.src = src;
    lbImg.alt = alt || 'Certificate';
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  }
  function close() {
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
    setTimeout(function () { lbImg.src = ''; }, 300);
    if (lastFocused) { lastFocused.focus(); lastFocused = null; }
  }

  document.querySelectorAll('.cert-thumb').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var img = btn.querySelector('img');
      open(btn.dataset.cert, img && img.alt);
    });
  });
  closeBtn.addEventListener('click', close);
  lightbox.addEventListener('click', function (e) { if (e.target === lightbox) close(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && lightbox.classList.contains('open')) close();
  });
})();

/* ── COMMAND PALETTE (⌘K / Ctrl+K) ── */
(function () {
  var palette = document.getElementById('cmd-palette');
  var backdrop = document.getElementById('cmd-backdrop');
  var input = document.getElementById('cmd-input');
  var list = document.getElementById('cmd-list');
  var hintBtn = document.getElementById('cmd-hint-btn');
  if (!palette || !input || !list) return;

  var COMMANDS = [
    { label: 'About',        icon: '→', group: 'Sections', section: '#about' },
    { label: 'Education',    icon: '→', group: 'Sections', section: '#education' },
    { label: 'Experience',   icon: '→', group: 'Sections', section: '#experience' },
    { label: 'Projects',     icon: '→', group: 'Sections', section: '#projects' },
    { label: 'Research',     icon: '→', group: 'Sections', section: '#research' },
    { label: 'Achievements', icon: '→', group: 'Sections', section: '#achievements' },
    { label: 'Skills',       icon: '→', group: 'Sections', section: '#skills' },
    { label: 'Contact',      icon: '→', group: 'Sections', section: '#contact' },
    { label: 'GitHub profile', icon: '↗', group: 'Links', href: GH_PROFILE },
    { label: 'Send email',     icon: '@', group: 'Links', href: 'mailto:nikhilkarthik1avvss@gmail.com' },
    { label: 'LinkedIn',       icon: '↗', group: 'Links', href: 'https://www.linkedin.com/in/nikhil-karthik-avvss/' },
    { label: 'Toggle dark mode', icon: '◐', group: 'Actions', action: 'theme' }
  ];

  var activeIdx = -1;
  var filtered = COMMANDS.slice();
  var lastFocused = null;

  function openPalette() {
    lastFocused = document.activeElement;
    palette.classList.add('open');
    palette.removeAttribute('aria-hidden');
    input.value = '';
    renderList(COMMANDS);
    setTimeout(function () { input.focus(); }, 10);
  }
  function closePalette() {
    palette.classList.remove('open');
    palette.setAttribute('aria-hidden', 'true');
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }
  function execute(cmd) {
    closePalette();
    if (cmd.section) {
      var target = document.querySelector(cmd.section);
      if (target) target.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
    } else if (cmd.href) {
      window.open(cmd.href, cmd.href.indexOf('mailto') === 0 ? '_self' : '_blank', 'noopener');
    } else if (cmd.action === 'theme') {
      var btn = document.getElementById('theme-toggle');
      if (btn) btn.click();
    }
  }
  function setActive(idx) {
    var items = list.querySelectorAll('.cmd-item');
    items.forEach(function (el, i) {
      el.classList.toggle('cmd-active', i === idx);
      el.setAttribute('aria-selected', String(i === idx));
    });
    activeIdx = idx;
    if (items[idx]) items[idx].scrollIntoView({ block: 'nearest' });
  }
  function renderList(cmds) {
    filtered = cmds;
    activeIdx = cmds.length ? 0 : -1;
    list.innerHTML = '';
    if (!cmds.length) { list.innerHTML = '<div class="cmd-empty">Nothing matches.</div>'; return; }
    var lastGroup = null;
    cmds.forEach(function (cmd, i) {
      if (lastGroup !== null && cmd.group !== lastGroup) {
        var sep = document.createElement('div');
        sep.className = 'cmd-sep';
        list.appendChild(sep);
      }
      lastGroup = cmd.group;
      var item = document.createElement('div');
      item.className = 'cmd-item' + (i === 0 ? ' cmd-active' : '');
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(i === 0));
      item.innerHTML =
        '<span class="cmd-item-icon" aria-hidden="true">' + esc(cmd.icon) + '</span>' +
        '<span>' + esc(cmd.label) + '</span>' +
        '<span class="cmd-item-group">' + esc(cmd.group) + '</span>';
      item.addEventListener('click', function () { execute(cmd); });
      item.addEventListener('mouseenter', function () { setActive(i); });
      list.appendChild(item);
    });
  }

  input.addEventListener('input', function () {
    var q = input.value.toLowerCase().trim();
    renderList(!q ? COMMANDS : COMMANDS.filter(function (c) {
      return c.label.toLowerCase().indexOf(q) !== -1 || c.group.toLowerCase().indexOf(q) !== -1;
    }));
  });

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (palette.classList.contains('open')) closePalette(); else openPalette();
      return;
    }
    if (!palette.classList.contains('open')) return;
    if (e.key === 'Escape') closePalette();
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(activeIdx + 1, filtered.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(activeIdx - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (filtered[activeIdx]) execute(filtered[activeIdx]); }
  });

  if (backdrop) backdrop.addEventListener('click', closePalette);
  if (hintBtn) hintBtn.addEventListener('click', openPalette);
})();

/* ── ABBREVIATION INFO BOXES (hover on desktop, tap on touch) ── */
(function () {
  var abbrs = document.querySelectorAll('abbr[title]');
  if (!abbrs.length) return;
  var tip = document.createElement('div');
  tip.className = 'tip';
  tip.setAttribute('role', 'tooltip');
  document.body.appendChild(tip);
  var current = null;

  function hide() {
    if (!current) return;
    current.title = current.dataset.tip; // put the native title back
    current = null;
    tip.classList.remove('open');
  }

  function show(el) {
    if (current === el) return;
    hide();
    current = el;
    el.dataset.tip = el.title;
    el.removeAttribute('title'); // avoid a second, native tooltip
    // "Expansion: plain-language note" -> term, expansion and note on separate lines
    var text = el.dataset.tip, cut = text.indexOf(': ');
    var parts = [['tip-term', el.textContent.trim()], ['tip-full', cut > 0 ? text.slice(0, cut) : text]];
    if (cut > 0) { var note = text.slice(cut + 2); parts.push(['tip-note', note.charAt(0).toUpperCase() + note.slice(1) + '.']); }
    tip.textContent = '';
    parts.forEach(function (p) {
      var span = document.createElement('span');
      span.className = p[0];
      span.textContent = p[1];
      tip.appendChild(span);
    });
    var r = el.getClientRects()[0], w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, document.documentElement.clientWidth - w - 12));
    var top = r.top - h - 8;
    if (top < 72) top = r.bottom + 8; // keep clear of the navbar
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
    tip.classList.add('open');
  }

  abbrs.forEach(function (el) {
    el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(el); });
    el.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hide(); });
    el.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.pointerType === 'mouse') return;
      if (current === el) hide(); else show(el);
    });
  });
  document.addEventListener('click', hide);
  window.addEventListener('scroll', hide, { passive: true });
  window.addEventListener('resize', hide);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
})();
