/* work-strip.js — one reusable "more of our work" section for every site.
   Two view modes in the same section: a carousel (drag, swipe, trackpad,
   arrows) and paginated pages with numbered buttons. Cards are plain links.
   The list comes from the shared manifest on the portfolio, so a newly
   published site appears without editing this file. */
(function () {
  var MANIFEST = "https://mohamed-adel-portfolio-six.vercel.app/work.json";

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  /* four to a page on a desktop grid; fewer only when the screen cannot hold
     four legibly. The last page keeps the same card size and spreads across the
     full width instead of clustering left. */
  function pagesPerView() {
    var w = window.innerWidth;
    if (w >= 1180) return 4;
    if (w >= 760) return 2;
    return 1;
  }

  function card(p, i, imgBase) {
    var a = el("a", "ws-card");
    a.href = p.url;
    a.target = "_blank";
    a.rel = "noopener";
    a.setAttribute("aria-label", p.title + " — opens the live site");
    var shot = el("span", "ws-shot");
    var img = new Image();
    img.src = p.img || (imgBase + p.slug + ".jpg");
    img.alt = p.title + ", screenshot of the live site";
    img.loading = "lazy";
    img.decoding = "async";
    img.draggable = false;
    shot.appendChild(img);
    a.appendChild(shot);
    var meta = el("span", "ws-meta");
    meta.appendChild(el("span", "ws-no", String(i + 1).padStart(2, "0")));
    meta.appendChild(el("b", "ws-name", p.title));
    meta.appendChild(el("span", "ws-tag", p.tag || ""));
    a.appendChild(meta);
    return a;
  }

  function mount(root, opts) {
    var state = { mode: "carousel", page: 0, items: [], cards: [] };
    root.classList.add("ws");

    var head = el("div", "ws-head");
    var titles = el("div", "ws-titles");
    titles.appendChild(el("p", "ws-kicker", opts.kicker || ""));
    titles.appendChild(el("h2", "ws-title", opts.title || "More of our work"));
    if (opts.sub) titles.appendChild(el("p", "ws-sub", opts.sub));
    head.appendChild(titles);

    var tools = el("div", "ws-tools");
    var modes = el("div", "ws-modes");
    modes.setAttribute("role", "group");
    modes.setAttribute("aria-label", "View mode");
    var btnCarousel = el("button", "ws-mode", '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="1.5" y="4" width="6" height="12" rx="1.2"/><rect x="9" y="4" width="6" height="12" rx="1.2" opacity=".45"/><rect x="16" y="6" width="2.5" height="8" rx="1" opacity=".25"/></svg><span>Slide</span>');
    var btnPages = el("button", "ws-mode", '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2" y="3" width="7" height="6" rx="1"/><rect x="11" y="3" width="7" height="6" rx="1"/><rect x="2" y="11" width="7" height="6" rx="1"/><rect x="11" y="11" width="7" height="6" rx="1"/></svg><span>Pages</span>');
    btnCarousel.type = btnPages.type = "button";
    btnCarousel.setAttribute("aria-pressed", "true");
    btnPages.setAttribute("aria-pressed", "false");
    modes.appendChild(btnCarousel);
    modes.appendChild(btnPages);
    tools.appendChild(modes);

    var nav = el("div", "ws-nav");
    var prev = el("button", "ws-btn", "&#8592;");
    var next = el("button", "ws-btn", "&#8594;");
    prev.type = next.type = "button";
    prev.setAttribute("aria-label", "Previous");
    next.setAttribute("aria-label", "Next");
    nav.appendChild(prev);
    nav.appendChild(next);
    tools.appendChild(nav);
    head.appendChild(tools);

    var track = el("div", "ws-track");
    track.tabIndex = 0;
    track.setAttribute("role", "region");
    track.setAttribute("aria-label", opts.label || "More of our work");

    var pager = el("div", "ws-pager");
    pager.setAttribute("role", "group");
    pager.setAttribute("aria-label", "Pages");

    var bar = el("div", "ws-bar");
    var fill = el("i");
    bar.appendChild(fill);

    root.appendChild(head);
    root.appendChild(track);
    root.appendChild(pager);
    root.appendChild(bar);

    /* ---------- data ---------- */
    function paint(list) {
      var self = root.getAttribute("data-work-self");
      var items = list.filter(function (p) { return p.slug !== self; })
                      .sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
      state.items = items;
      state.cards = items.map(function (p, i) { return card(p, i, opts.imgBase || "assets/work/"); });
      render();
    }

    function render() {
      track.innerHTML = "";
      pager.innerHTML = "";
      if (state.mode === "carousel") {
        state.cards.forEach(function (c) { track.appendChild(c); });
        track.hidden = false;
        pager.hidden = true;
        bar.hidden = false;
        prev.hidden = false;
        next.hidden = false;
      } else {
        var per = pagesPerView();
        var pages = Math.max(1, Math.ceil(state.cards.length / per));
        if (state.page >= pages) state.page = pages - 1;
        var slice = state.cards.slice(state.page * per, state.page * per + per);
        var grid = el("div", "ws-grid");
        if (slice.length < per) {
          grid.className = "ws-grid is-partial";
          grid.style.setProperty("--ws-per", per);
        }
        slice.forEach(function (c) { grid.appendChild(c); });
        track.appendChild(grid);
        track.hidden = false;
        pager.hidden = false;
        bar.hidden = true;
        prev.hidden = pages < 2;
        next.hidden = pages < 2;
        for (var i = 0; i < pages; i++) {
          (function (n) {
            var b = el("button", "ws-page" + (n === state.page ? " is-current" : ""), String(n + 1));
            b.type = "button";
            b.setAttribute("aria-label", "Page " + (n + 1));
            b.setAttribute("aria-current", n === state.page ? "true" : "false");
            b.addEventListener("click", function () { state.page = n; render(); });
            pager.appendChild(b);
          })(i);
        }
      }
      paintBar();
    }

    function paintBar() {
      var max = track.scrollWidth - track.clientWidth;
      var p = max > 0 ? track.scrollLeft / max : 0;
      fill.style.width = (12 + p * 88) + "%";
      if (state.mode === "carousel") {
        prev.disabled = track.scrollLeft < 4;
        next.disabled = track.scrollLeft > max - 4;
      }
    }

    /* ---------- carousel behaviour ---------- */
    var down = false, startX = 0, startLeft = 0, moved = 0;
    track.addEventListener("pointerdown", function (e) {
      if (state.mode !== "carousel" || e.pointerType === "touch") return;
      down = true; moved = 0; startX = e.clientX; startLeft = track.scrollLeft;
      track.classList.add("is-dragging");
    });
    track.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > moved) moved = Math.abs(dx);
      if (moved > 4) { e.preventDefault(); track.scrollLeft = startLeft - dx; }
    });
    function endDrag() { if (!down) return; down = false; track.classList.remove("is-dragging"); }
    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);
    track.addEventListener("pointerleave", endDrag);
    track.addEventListener("click", function (e) {
      if (moved > 6) { e.preventDefault(); e.stopPropagation(); }
      moved = 0;
    }, true);
    track.addEventListener("scroll", paintBar, { passive: true });

    function step(dir) {
      if (state.mode === "carousel") {
        var c = track.querySelector(".ws-card");
        var w = c ? c.getBoundingClientRect().width + 20 : track.clientWidth * 0.8;
        track.scrollBy({ left: dir * w, behavior: "smooth" });
      } else {
        var per = pagesPerView();
        var pages = Math.max(1, Math.ceil(state.cards.length / per));
        state.page = Math.min(pages - 1, Math.max(0, state.page + dir));
        render();
      }
    }
    prev.addEventListener("click", function () { step(-1); });
    next.addEventListener("click", function () { step(1); });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    });

    function setMode(mode) {
      state.mode = mode;
      state.page = 0;
      btnCarousel.setAttribute("aria-pressed", mode === "carousel" ? "true" : "false");
      btnPages.setAttribute("aria-pressed", mode === "pages" ? "true" : "false");
      btnCarousel.classList.toggle("is-on", mode === "carousel");
      btnPages.classList.toggle("is-on", mode === "pages");
      render();
      try { localStorage.setItem("ws-mode", mode); } catch (err) {}
    }
    btnCarousel.addEventListener("click", function () { setMode("carousel"); });
    btnPages.addEventListener("click", function () { setMode("pages"); });

    var saved = null;
    try { saved = localStorage.getItem("ws-mode"); } catch (err) {}
    setMode(saved === "pages" ? "pages" : "carousel");

    window.addEventListener("resize", function () {
      if (state.mode === "pages") render(); else paintBar();
    });

    /* ---------- data: baked fallback first, then the shared manifest ---------- */
    paint((window.WORK_DATA && window.WORK_DATA.projects) || []);

    fetch(MANIFEST, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.projects || !data.projects.length) return;
        if (JSON.stringify(data.projects) !== JSON.stringify((window.WORK_DATA || {}).projects || [])) {
          paint(data.projects);
        }
      })
      .catch(function () { /* offline or blocked: the baked list stands */ });
  }

  function boot() {
    document.querySelectorAll("[data-work-strip]").forEach(function (root) {
      var name = root.getAttribute("data-work-strip");
      var opts = (window.WorkStripConfig && window.WorkStripConfig[name]) || {};
      mount(root, opts);
    });
  }

  window.WorkStrip = { mount: mount, boot: boot };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
