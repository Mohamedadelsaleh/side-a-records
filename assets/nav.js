/* nav.js — every click has to land immediately.
   Pages here are separate documents, so the browser keeps the old page on
   screen until the next one is parsed. This paints a progress bar the moment a
   link is clicked, marks the link that was clicked, and warms the next pages so
   the swap is quick. No dependencies. */
(function () {
  var prefetched = {};
  var bar = null;
  var safety = null;

  function isInternal(a) {
    if (!a || !a.getAttribute) return false;
    var href = a.getAttribute('href');
    if (!href) return false;
    if (a.target && a.target !== '_self') return false;
    if (a.hasAttribute('download')) return false;
    if (/^(mailto:|tel:|javascript:|#)/i.test(href)) return false;
    var url;
    try { url = new URL(a.href, location.href); } catch (e) { return false; }
    if (url.origin !== location.origin) return false;
    return true;
  }

  function prefetch(href) {
    if (!href || prefetched[href]) return;
    var url;
    try { url = new URL(href, location.href); } catch (e) { return; }
    if (url.origin !== location.origin) return;
    url.hash = '';
    var key = url.pathname + url.search;
    if (prefetched[key]) return;
    prefetched[key] = true;
    var link = document.createElement('link');
    link.rel = 'prefetch';
    link.as = 'document';
    link.href = url.href;
    document.head.appendChild(link);
  }

  function ensureBar() {
    if (bar) return bar;
    bar = document.createElement('div');
    bar.className = 'nav-progress';
    bar.setAttribute('aria-hidden', 'true');
    var inner = document.createElement('span');
    inner.className = 'nav-progress__bar';
    bar.appendChild(inner);
    document.body.appendChild(bar);
    return bar;
  }

  function start(a) {
    ensureBar().setAttribute('data-active', 'true');
    document.documentElement.setAttribute('data-nav-pending', 'true');
    var marked = document.querySelectorAll('a[data-nav-pending]');
    Array.prototype.forEach.call(marked, function (n) { n.removeAttribute('data-nav-pending'); });
    if (a) a.setAttribute('data-nav-pending', 'true');
    clearTimeout(safety);
    safety = setTimeout(function () {
      /* navigation was cancelled (a beforeunload prompt, a dead link) */
      ensureBar().setAttribute('data-active', 'false');
      document.documentElement.removeAttribute('data-nav-pending');
      var m = document.querySelectorAll('a[data-nav-pending]');
      Array.prototype.forEach.call(m, function (n) { n.removeAttribute('data-nav-pending'); });
    }, 8000);
  }

  function currentSection() {
    var here = location.pathname.replace(/\/$/, '/index.html');
    var links = document.querySelectorAll('[data-nav] a');
    Array.prototype.forEach.call(links, function (a) {
      var url;
      try { url = new URL(a.getAttribute('href'), location.href); } catch (e) { return; }
      var path = url.pathname.replace(/\/$/, '/index.html');
      if (path === here || (here === '/index.html' && /\/index\.html$/.test(path) && url.pathname === '/')) {
        a.setAttribute('aria-current', 'page');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    currentSection();

    /* warm the pages behind the header nav and the footer, then anything the
       pointer actually heads for */
    var navLinks = document.querySelectorAll('[data-nav] a, .ftr a, .hdr a');
    Array.prototype.forEach.call(navLinks, function (a) {
      if (isInternal(a)) prefetch(a.getAttribute('href'));
    });

    document.addEventListener('pointerover', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a') : null;
      if (isInternal(a)) prefetch(a.getAttribute('href'));
    }, { passive: true });

    document.addEventListener('touchstart', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a') : null;
      if (isInternal(a)) prefetch(a.getAttribute('href'));
    }, { passive: true });

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target && e.target.closest ? e.target.closest('a') : null;
      if (!isInternal(a)) return;
      var url;
      try { url = new URL(a.getAttribute('href'), location.href); } catch (err) { return; }
      if (url.pathname === location.pathname && url.search === location.search) return;
      start(a);
    }, true);
  });
})();
