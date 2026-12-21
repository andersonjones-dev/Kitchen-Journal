/*!
 * MagicTabBar — a bottom tab bar whose bubble lifts out of its notch, arcs to the
 * tapped tab, and settles into a new notch. Vanilla JS, no dependencies.
 *
 *   const bar = new MagicTabBar(element, {
 *     items: [{ id: "home", label: "Home", icon: MagicTabBar.icons.pin }, ...],
 *     active: 0,
 *     onChange(index, item, info) { ... }
 *   });
 *
 * Options
 *   items        array of { id, label, icon }  – icon is SVG inner markup on a 24×24 grid
 *                (stroke-only; see MagicTabBar.icons). label is used for accessibility.
 *   active       index (or id) of the selected tab
 *   bubbleSize   bubble diameter in px (default 52)
 *   notchDepth   how deep the notch dips (default 34)
 *   lift         how high the bubble flies above its resting place (default 46)
 *   cornerRadius radius of the bar's top corners (default 28)
 *   onChange(index, item, { source })   fires when the selection changes
 *   onSettle(index, item)               fires when the bubble has landed
 *
 * Methods: select(indexOrId, {animate}), getActive(), destroy()
 * DOM event: "mtb:change" (bubbles), detail = { index, id, item, source }
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MagicTabBar = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";

  /* 24×24 outline icons (stroke is applied by the CSS) */
  var ICONS = {
    dumbbell:
      '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
    heart:
      '<path d="M20.4 5.9a5 5 0 0 0-7.1 0L12 7.2l-1.3-1.3a5 5 0 1 0-7.1 7.1L12 21l8.4-8a5 5 0 0 0 0-7.1z"/><path d="m9 11.8 2.1 2.1 4-4.2"/>',
    pin:
      '<path d="M12 21.2s-7-6-7-11.4a7 7 0 0 1 14 0c0 5.4-7 11.4-7 11.4z"/><circle cx="12" cy="9.8" r="2.5"/>',
    bell:
      '<path d="M6 8.5a6 6 0 0 1 12 0c0 6.5 2.8 8 2.8 8H3.2S6 15 6 8.5z"/><path d="M10.2 20.2a2 2 0 0 0 3.6 0"/>',
    user:
      '<circle cx="12" cy="8.2" r="3.7"/><path d="M4.6 20.6c.9-3.9 3.9-5.8 7.4-5.8s6.5 1.9 7.4 5.8"/>',
    home:
      '<path d="M4 11 12 4l8 7"/><path d="M6 9.8V20h12V9.8"/><path d="M10 20v-5.5h4V20"/>',
    search:
      '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    chat:
      '<path d="M4 5.5h16v10.5H9.5L5 20v-4H4z"/>',
    settings:
      '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.4M12 18.1v2.4M3.5 12h2.4M18.1 12h2.4M6 6l1.7 1.7M16.3 16.3 18 18M18 6l-1.7 1.7M7.7 16.3 6 18"/>'
  };

  var DEFAULT_ITEMS = [
    { id: "workout", label: "Workout", icon: ICONS.dumbbell },
    { id: "health", label: "Health", icon: ICONS.heart },
    { id: "places", label: "Places", icon: ICONS.pin },
    { id: "alerts", label: "Alerts", icon: ICONS.bell },
    { id: "profile", label: "Profile", icon: ICONS.user }
  ];

  var DEFAULTS = {
    items: DEFAULT_ITEMS,
    active: 0,
    bubbleSize: 52,
    notchDepth: 34,
    lift: 54,
    respectReducedMotion: false,
    showLabels: false,
    onAction: null,
    cornerRadius: 28,
    onChange: null,
    onSettle: null
  };

  /* ---- helpers ---------------------------------------------------------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function spring(s, target, k, c, dt) {
    s.v += (k * (target - s.x) - c * s.v) * dt;
    s.x += s.v * dt;
  }
  /* soft-bottomed bowl: 1 across the middle, easing to 0 at |u| = 1 */
  function bowl(u) {
    u = Math.abs(u);
    if (u >= 1) return 0;
    var flat = 0.26;
    if (u <= flat) return 1;
    return 0.5 * (1 + Math.cos(Math.PI * (u - flat) / (1 - flat)));
  }
  function svgIcon(inner) {
    var s = document.createElementNS(SVG_NS, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = inner;
    return s;
  }

  /* ======================================================================== */
  function MagicTabBar(el, options) {
    if (typeof el === "string") el = document.querySelector(el);
    if (!el) throw new Error("MagicTabBar: element not found");
    if (el._magicTabBar) el._magicTabBar.destroy();
    el._magicTabBar = this;

    this.el = el;
    this.o = Object.assign({}, DEFAULTS, options || {});
    this.items = this.o.items;
    this.active = this._indexOf(this.o.active);
    this._raf = 0;
    this._build();
    this._measure();
    this._bind();
    this._snapToActive();
    this._frame(0, true);
  }

  var P = MagicTabBar.prototype;

  P._indexOf = function (v) {
    if (typeof v === "number") return clamp(Math.round(v), 0, this.items.length - 1);
    var i = this.items.findIndex(function (it) { return it.id === v; });
    return i < 0 ? 0 : i;
  };

  /* ---- DOM -------------------------------------------------------------- */
  P._build = function () {
    var el = this.el, self = this;
    el.classList.add("mtb");
    el.innerHTML = "";
    el.style.setProperty("--mtb-bubble-size", this.o.bubbleSize + "px");

    this.svg = document.createElementNS(SVG_NS, "svg");
    this.svg.setAttribute("class", "mtb__bar");
    this.svg.setAttribute("aria-hidden", "true");
    this.path = document.createElementNS(SVG_NS, "path");
    this.svg.appendChild(this.path);

    this.tabsEl = document.createElement("div");
    this.tabsEl.className = "mtb__tabs";
    this.tabsEl.setAttribute("role", "tablist");
    if (this.o.showLabels) el.classList.add("mtb--labels");
    this.tabs = this.items.map(function (it, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "mtb__tab";
      b.setAttribute("aria-label", it.label || it.id || "Tab " + (i + 1));
      b.dataset.index = i;
      if (it.action) {
        b.classList.add("mtb__tab--action");
        var act = document.createElement("span");
        act.className = "mtb__act";
        act.appendChild(svgIcon(it.icon));
        b.appendChild(act);
      } else {
        b.setAttribute("role", "tab");
        b.appendChild(svgIcon(it.icon));
        if (self.o.showLabels) {
          var lb = document.createElement("span");
          lb.className = "mtb__label";
          lb.textContent = it.label || "";
          b.appendChild(lb);
        }
      }
      self.tabsEl.appendChild(b);
      return b;
    });

    this.bubble = document.createElement("div");
    this.bubble.className = "mtb__bubble";
    this.bubbleIcon = null;
    this._bubbleIdx = -1;

    el.appendChild(this.svg);
    el.appendChild(this.tabsEl);
    el.appendChild(this.bubble);
    this._setBubbleIcon(this.active);
    this._syncAria();
  };

  P._setBubbleIcon = function (i) {
    if (this._bubbleIdx === i) return;
    if (this.bubbleIcon) this.bubble.removeChild(this.bubbleIcon);
    this.bubbleIcon = svgIcon(this.items[i].icon);
    this.bubble.appendChild(this.bubbleIcon);
    this._bubbleIdx = i;
  };

  P._syncAria = function () {
    var self = this;
    this.tabs.forEach(function (b, i) {
      if (self.items[i].action) return;
      b.setAttribute("aria-selected", i === self.active ? "true" : "false");
      b.tabIndex = i === self.active ? 0 : -1;
    });
  };

  /* ---- geometry --------------------------------------------------------- */
  P._measure = function () {
    var el = this.el;
    this.W = el.clientWidth;
    this.H = el.clientHeight;
    var cs = getComputedStyle(el);
    var barH = parseFloat(cs.getPropertyValue("--mtb-bar-h")) || 76;
    var over = parseFloat(cs.getPropertyValue("--mtb-overhang"));
    if (isNaN(over)) over = 66;
    this.barTop = this.H - this.svg.getBoundingClientRect().height; // y of the bar's top edge inside the root
    if (!(this.barTop >= 0)) this.barTop = over;
    this.barH = barH;
    this.n = this.items.length;
    this.sp = this.W / this.n;
    this.r = this.o.bubbleSize / 2;
    this.hw = this.r * 2.2;                 // half-width of a notch
    this.restY = this.barTop + this.o.notchDepth - this.r - 2;
    this.svg.setAttribute("viewBox", "0 0 " + this.W + " " + (this.H - this.barTop));
    this.svg.setAttribute("width", this.W);
    var self = this;
    this.tabs.forEach(function (b, i) {
      b.style.left = i * self.sp + "px";
      b.style.width = self.sp + "px";
    });
  };
  P._cx = function (i) { return (i + 0.5) * this.sp; };

  /* ---- state ------------------------------------------------------------ */
  P._snapToActive = function () {
    var n = this.n, i;
    this.bx = { x: this._cx(this.active), v: 0 };
    this.lift = { x: 0, v: 0 };
    this.show = { x: 1, v: 0 };            // opacity of the icon inside the bubble
    this.depth = [];
    for (i = 0; i < n; i++) this.depth.push({ x: i === this.active ? this.o.notchDepth : 0, v: 0 });
    this._settled = true;
    this._setBubbleIcon(this.active);
  };

  P.select = function (target, opts) {
    var i = this._indexOf(target);
    opts = opts || {};
    if (this.items[i].action) {
      if (typeof this.o.onAction === "function") this.o.onAction(i, this.items[i]);
      return;
    }
    if (i === this.active) return;
    this.active = i;
    this._syncAria();
    var it = this.items[i];
    var info = { source: opts.source || "api" };
    if (!opts.silent) {
      if (typeof this.o.onChange === "function") this.o.onChange(i, it, info);
      this.el.dispatchEvent(new CustomEvent("mtb:change", {
        bubbles: true, detail: { index: i, id: it.id, item: it, source: info.source }
      }));
    }
    if (opts.animate === false || this._reduced()) {
      this._snapToActive();
      this._frame(0, true);
      this._announceSettle();
    } else {
      this._settled = false;
      this._kick();
    }
  };

  P.getActive = function () { return this.active; };

  P._reduced = function () {
    return !!this.o.respectReducedMotion && window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  };

  P._announceSettle = function () {
    if (typeof this.o.onSettle === "function") this.o.onSettle(this.active, this.items[this.active]);
  };

  /* ---- events ----------------------------------------------------------- */
  P._bind = function () {
    var self = this;
    this._onClick = function (e) {
      var b = e.target.closest(".mtb__tab");
      if (!b) return;
      self.select(+b.dataset.index, { source: "tap" });
    };
    this._onKey = function (e) {
      var d = 0;
      if (e.key === "ArrowRight") d = 1;
      else if (e.key === "ArrowLeft") d = -1;
      else if (e.key === "Home") d = -99;
      else if (e.key === "End") d = 99;
      else return;
      e.preventDefault();
      var i = clamp(d === -99 ? 0 : d === 99 ? self.n - 1 : self.active + d, 0, self.n - 1);
      var step = d === -99 || d < 0 ? -1 : 1;
      while (i >= 0 && i < self.n && self.items[i].action) i += step;
      if (i < 0 || i >= self.n) return;
      self.select(i, { source: "keyboard" });
      self.tabs[i].focus({ preventScroll: true });
    };
    this.tabsEl.addEventListener("click", this._onClick);
    this.tabsEl.addEventListener("keydown", this._onKey);

    this._onResize = function () {
      self._measure();
      self._snapToActive();
      self._frame(0, true);
    };
    if (typeof ResizeObserver !== "undefined") {
      this._ro = new ResizeObserver(this._onResize);
      this._ro.observe(this.el);
    } else {
      window.addEventListener("resize", this._onResize);
    }
  };

  /* ---- animation -------------------------------------------------------- */
  P._kick = function () {
    if (this._raf) return;
    var self = this, last = 0;
    this._raf = requestAnimationFrame(function tick(t) {
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
      last = t;
      self._frame(dt, false);
      if (!self._settled) self._raf = requestAnimationFrame(tick);
      else self._raf = 0;
    });
  };

  P._frame = function (dt, force) {
    var o = this.o, sp = this.sp, tx = this._cx(this.active), n = this.n, i;
    if (dt > 0) {
      var steps = Math.max(1, Math.ceil(dt / (1 / 180))), h = dt / steps;
      for (var s = 0; s < steps; s++) {
        var dist = Math.abs(this.bx.x - tx);
        // horizontal travel
        spring(this.bx, tx, 150, 19, h);
        // the bubble rises while it is away from its notch and drops back as it arrives
        var liftTarget = o.lift * smooth(0.12 * sp, 0.95 * sp, dist);
        // underdamped on purpose: it flies up, drops past its resting place, then bounces back
        spring(this.lift, liftTarget, 230, 8, h);
        if (this.lift.x < -22) { this.lift.x = -22; this.lift.v = Math.max(0, this.lift.v); }
        // notches: the active one opens once the bubble is near, all others close
        for (i = 0; i < n; i++) {
          var want = i === this.active ? o.notchDepth * (1 - smooth(0.12 * sp, 0.55 * sp, dist)) : 0;
          spring(this.depth[i], want, 240, 13, h);
        }
        // icon inside the bubble: only visible while docked
        var showTarget = dist < 0.1 * sp && this.lift.x < 7 ? 1 : 0;
        this.show.x += (showTarget - this.show.x) * (1 - Math.exp(-h / (showTarget ? 0.07 : 0.035)));
      }
      if (this.show.x < 0.04 && this._bubbleIdx !== this.active) this._setBubbleIcon(this.active);

      var moving = Math.abs(this.bx.x - tx) > 0.05 || Math.abs(this.bx.v) > 0.5 ||
                   Math.abs(this.lift.x) > 0.2 || Math.abs(this.lift.v) > 3;
      for (i = 0; i < n; i++) {
        var target = i === this.active ? o.notchDepth : 0;
        if (Math.abs(this.depth[i].x - target) > 0.2 || Math.abs(this.depth[i].v) > 3) moving = true;
      }
      if (!moving && Math.abs(this.show.x - 1) < 0.01) {
        this.bx.x = tx; this.bx.v = 0; this.lift.x = 0; this.lift.v = 0; this.show.x = 1;
        for (i = 0; i < n; i++) { this.depth[i].x = i === this.active ? o.notchDepth : 0; this.depth[i].v = 0; }
        this._setBubbleIcon(this.active);
        if (!this._settled) { this._settled = true; this._render(); this._announceSettle(); return; }
        this._settled = true;
      }
    }
    this._render();
  };

  P._render = function () {
    var W = this.W, R = this.o.cornerRadius, i;

    // --- the bar: top edge = rounded corners + one soft bowl per notch
    var cx = [], dp = [];
    for (i = 0; i < this.n; i++) if (this.depth[i].x > 0.01) { cx.push(this._cx(i)); dp.push(this.depth[i].x + (i === this.active ? Math.max(0, -this.lift.x) * 0.9 : 0)); }
    var hw = this.hw, h = this.H - this.barTop, d = "M0 " + h + "L";
    var pts = [];
    for (var x = 0; x <= W; x += 2) pts.push(x);
    if (pts[pts.length - 1] !== W) pts.push(W);
    for (var k = 0; k < pts.length; k++) {
      var px = pts[k], y = 0;
      if (px < R) y = R - Math.sqrt(R * R - (R - px) * (R - px));
      else if (px > W - R) { var q = W - px; y = R - Math.sqrt(R * R - (R - q) * (R - q)); }
      for (var j = 0; j < cx.length; j++) y += dp[j] * bowl((px - cx[j]) / hw);
      d += (k ? "L" : "") + px.toFixed(1) + " " + y.toFixed(2) + " ";
    }
    d += "L" + W + " " + h + "Z";
    this.path.setAttribute("d", d);

    // --- the bubble: stretched along its direction of travel
    var vx = this.bx.v, vy = -this.lift.v;
    var speed = Math.sqrt(vx * vx + vy * vy);
    var s = clamp(speed / 2300, 0, 0.42);
    var ang = Math.atan2(vy, vx) * 180 / Math.PI;
    // impact squash: flatten and widen while pressed below its resting place
    var q = clamp(-this.lift.x / 20, 0, 1) * 0.3;
    var bxp = this.bx.x - this.r, byp = this.restY - this.lift.x - this.r;
    this.bubble.style.transform =
      "translate3d(" + bxp.toFixed(2) + "px," + byp.toFixed(2) + "px,0) rotate(" + ang.toFixed(1) + "deg) scale(" +
      (1 + s + q).toFixed(3) + "," + (1 - s * 0.62 - q).toFixed(3) + ") rotate(" + (-ang).toFixed(1) + "deg)";
    this.bubbleIcon.style.opacity = this.show.x.toFixed(3);

    // --- bar icons: the active one hides under the bubble, others stay put
    for (i = 0; i < this.n; i++) {
      var ic = this.tabs[i].firstChild;
      ic.style.opacity = (i === this._bubbleIdx ? 1 - this.show.x : 1).toFixed(3);
    }
  };

  P.destroy = function () {
    if (this._raf) cancelAnimationFrame(this._raf);
    this.tabsEl.removeEventListener("click", this._onClick);
    this.tabsEl.removeEventListener("keydown", this._onKey);
    if (this._ro) this._ro.disconnect();
    window.removeEventListener("resize", this._onResize);
    this.el.innerHTML = "";
    this.el._magicTabBar = null;
  };

  MagicTabBar.icons = ICONS;
  MagicTabBar.defaults = DEFAULTS;
  return MagicTabBar;
});
