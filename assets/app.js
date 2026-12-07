/* Side A Records: cart, orders and account, kept in localStorage. No dependencies. */
(function () {
  var KEY = { cart: "sidea.cart", orders: "sidea.orders", user: "sidea.user" };
  var SHIPPING = 4.95, FREE_OVER = 50, DISCOUNTS = { SIDEA10: 0.1, FIRSTPRESS: 0.15 };

  function read(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function money(n) {
    return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(n);
  }
  function record(id) {
    return (window.RECORDS || []).filter(function (r) { return r.id === id; })[0] || null;
  }

  var Store = {
    money: money,
    record: record,
    cart: function () { return read(KEY.cart, {}); },
    lines: function () {
      var cart = Store.cart();
      return Object.keys(cart).map(function (id) {
        var r = record(id);
        return r ? { record: r, qty: cart[id], line: r.price * cart[id] } : null;
      }).filter(Boolean);
    },
    count: function () {
      var cart = Store.cart();
      return Object.keys(cart).reduce(function (n, id) { return n + cart[id]; }, 0);
    },
    add: function (id, qty) {
      var r = record(id); if (!r) return;
      var cart = Store.cart();
      var next = (cart[id] || 0) + (qty || 1);
      cart[id] = Math.min(next, r.stock);
      write(KEY.cart, cart);
      Store.sync();
      Store.toast(r.title + " added to the cart");
    },
    setQty: function (id, qty) {
      var cart = Store.cart(), r = record(id);
      if (!r) return;
      if (qty <= 0) delete cart[id]; else cart[id] = Math.min(qty, r.stock);
      write(KEY.cart, cart); Store.sync();
    },
    remove: function (id) { var cart = Store.cart(); delete cart[id]; write(KEY.cart, cart); Store.sync(); },
    clear: function () { write(KEY.cart, {}); Store.sync(); },
    discountCode: function () { return read("sidea.discount", ""); },
    setDiscount: function (code) {
      var clean = String(code || "").trim().toUpperCase();
      if (DISCOUNTS[clean]) { write("sidea.discount", clean); return clean; }
      write("sidea.discount", ""); return "";
    },
    totals: function () {
      var subtotal = Store.lines().reduce(function (n, l) { return n + l.line; }, 0);
      var code = Store.discountCode();
      var discount = DISCOUNTS[code] ? subtotal * DISCOUNTS[code] : 0;
      var after = subtotal - discount;
      var shipping = subtotal === 0 || after >= FREE_OVER ? 0 : SHIPPING;
      return { subtotal: subtotal, discount: discount, shipping: shipping, total: after + shipping, code: code };
    },
    user: function () { return read(KEY.user, null); },
    signIn: function (email, name) {
      write(KEY.user, { email: email, name: name || email.split("@")[0] });
      Store.sync();
    },
    signOut: function () { write(KEY.user, null); Store.sync(); },
    orders: function () { return read(KEY.orders, []); },
    order: function (id) { return Store.orders().filter(function (o) { return o.id === id; })[0] || null; },
    placeOrder: function (details) {
      var totals = Store.totals();
      var order = {
        id: "SA-" + String(Date.now()).slice(-6),
        placed: new Date().toISOString(),
        items: Store.lines().map(function (l) {
          return { id: l.record.id, title: l.record.title, artist: l.record.artist, price: l.record.price, qty: l.qty };
        }),
        totals: totals,
        details: details
      };
      var orders = Store.orders(); orders.unshift(order); write(KEY.orders, orders);
      Store.clear();
      write("sidea.discount", "");
      return order;
    },
    sync: function () {
      var n = Store.count();
      Array.prototype.forEach.call(document.querySelectorAll("[data-cart-count]"), function (el) {
        el.textContent = n;
        el.setAttribute("data-empty", n === 0 ? "true" : "false");
      });
      document.dispatchEvent(new CustomEvent("cart:change"));
    },
    toast: function (message) {
      var el = document.querySelector("[data-toast]");
      if (!el) return;
      el.textContent = message;
      el.setAttribute("data-show", "true");
      clearTimeout(Store._t);
      Store._t = setTimeout(function () { el.setAttribute("data-show", "false"); }, 2600);
    }
  };

  window.Store = Store;

  document.addEventListener("DOMContentLoaded", function () {
    Store.sync();
    var year = document.querySelector("[data-year]");
    if (year) year.textContent = new Date().getFullYear();
  });
})();

/* Shared bits of markup, so every page draws a sleeve the same way. */
(function () {
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  window.esc = esc;
  window.sleeve = function (r) {
    var bg = "linear-gradient(152deg,hsl(" + r.hue + " 40% 27%) 0%," + r.second + " 100%)";
    return '<div class="sleeve" style="background:' + bg + '">' +
      '<div><b>' + esc(r.title) + '</b></div>' +
      '<div><span>' + esc(r.artist) + ' &middot; ' + r.year + '</span></div>' +
      '</div><i class="ring" aria-hidden="true"></i>';
  };
  window.recordCard = function (r) {
    var out = r.stock === 0;
    return '<article class="card">' +
      '<a class="cover" href="product.html?id=' + r.id + '" aria-label="' + esc(r.title) + ' by ' + esc(r.artist) + '">' +
        window.sleeve(r) +
        (out ? '<span class="badge out">Sold out</span>' : r.stock === 1 ? '<span class="badge">Last copy</span>' : '') +
      '</a>' +
      '<div class="card-body">' +
        '<span class="artist">' + esc(r.artist) + '</span>' +
        '<h3><a href="product.html?id=' + r.id + '">' + esc(r.title) + '</a></h3>' +
        '<div class="card-foot"><span class="price">' + window.Store.money(r.price) + '</span>' +
        '<span class="cond">' + esc(r.condition) + '</span></div>' +
      '</div></article>';
  };
  /* mobile menu + nav highlight */
  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.querySelector("[data-menu]"), nav = document.querySelector("[data-nav]");
    if (btn && nav) btn.addEventListener("click", function () {
      var open = nav.getAttribute("data-open") === "true";
      nav.setAttribute("data-open", String(!open));
      btn.setAttribute("aria-expanded", String(!open));
    });
  });
})();
