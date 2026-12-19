/*!
 * MeasureSlider — a vertical measurement slider. Vanilla JS, no dependencies.
 *
 *   const slider = new MeasureSlider(element, {
 *     min: 0, max: 36, value: 18, step: 1, unit: "lbs",
 *     onChange(value, info) { ... }
 *   });
 *
 * Options (all optional)
 *   min, max             range; min sits at the bottom, max at the top
 *   value                initial value (default: midpoint)
 *   step                 selectable increment (default 1)
 *   decimals             digits shown for the value (default: derived from step)
 *   unit                 unit text, e.g. "lbs"
 *   unitPlacement        "base"  – in the label column at the bottom tick (reference look)
 *                        "below" – centred beneath the ruler
 *   tickInterval         distance between ruler ticks, in value units (default = step)
 *   majorInterval        distance between long, bright ticks (default = 6 × tickInterval)
 *   labelInterval        distance between numeric labels   (default = majorInterval)
 *   labelDecimals        digits shown on labels (default: derived from labelInterval)
 *   colors               one colour, or an array of colours / {at, color} stops (0–1 across the range)
 *   formatValue(v)       custom text for the big number
 *   formatLabel(v)       custom text for ruler labels
 *   ariaLabel            accessible name
 *   onInput(value, info) fires on every value change while interacting
 *   onChange(value, info) fires whenever the value changes (any source)
 *   onCommit(value, info) fires when a drag / tap / key press finishes
 *
 *   info = { source: "drag" | "tap" | "keyboard" | "api", formatted, percent }
 *
 * Methods: getValue(), setValue(v, {animate, silent}), update(options), destroy()
 * DOM event: "ms:change" (bubbles) with detail = { value, ...info }
 * Any option can also be given as a data attribute: data-min, data-max, data-unit …
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MeasureSlider = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* ---- reference-derived geometry (CSS px) ------------------------------ */
  var PAD_Y = 24;            // room above/below the ruler for the handle
  var UNIT_BELOW_SPACE = 26; // extra bottom room when the unit sits underneath
  var TICK_LEN = 9;
  var TICK_TO_LINE = 7;
  var LABEL_TO_TICK = 11;
  var HANDLE_OFFSET = 17;    // handle centre → line
  var HANDLE_GAP = 6;        // handle edge → number
  var LINE_EXTENT = 30;      // vertical reach of the dent in the ruler line
  var BUMP_DEPTH = 11;       // how far the ruler dents toward the left
  var SHIFT_FLAT = 8;        // ticks/labels hold their full shift this close to the handle…
  var SHIFT_EXTENT = 46;     // …and ease back to rest by this distance
  var LABEL_GROW_EXTENT = 26;
  var LABEL_BUMP_SCALE = 0.38;
  var LABEL_FADE_DIST = 118;

  /* Default colour ramp, sampled from the reference recording (lime → amber → orange). */
  var DEFAULT_COLORS = [
    { at: 0.0, color: "#bff03c" },
    { at: 0.31, color: "#def840" },
    { at: 0.4, color: "#ecf942" },
    { at: 0.47, color: "#f7e141" },
    { at: 0.56, color: "#f6cb40" },
    { at: 0.64, color: "#f5b73f" },
    { at: 0.72, color: "#f4a23d" },
    { at: 1.0, color: "#f07832" }
  ];

  var DEFAULTS = {
    min: 0,
    max: 100,
    value: null,
    step: 1,
    decimals: null,
    unit: "",
    unitPlacement: "base",
    tickInterval: null,
    majorInterval: null,
    labelInterval: null,
    labelDecimals: null,
    colors: DEFAULT_COLORS,
    formatValue: null,
    formatLabel: null,
    ariaLabel: "Measurement",
    onInput: null,
    onChange: null,
    onCommit: null
  };

  /* ---- helpers ---------------------------------------------------------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function decimalsOf(n) {
    var s = String(+n);
    if (s.indexOf("e-") > -1) return parseInt(s.split("e-")[1], 10);
    var i = s.indexOf(".");
    return i < 0 ? 0 : s.length - i - 1;
  }
  function round(v, d) { var p = Math.pow(10, d); return Math.round(v * p) / p; }
  function isMultiple(x, base) {
    var r = x / base;
    return Math.abs(r - Math.round(r)) < 1e-6;
  }
  function parseColor(c) {
    if (Array.isArray(c)) return c;
    var s = String(c).trim();
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
    if (m) {
      var h = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1];
      return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
    }
    m = /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/i.exec(s);
    if (m) return [+m[1], +m[2], +m[3]];
    return [246, 203, 64];
  }
  function normalizeStops(colors) {
    if (!Array.isArray(colors)) colors = [colors];
    var n = colors.length;
    var stops = colors.map(function (c, i) {
      if (c && typeof c === "object" && !Array.isArray(c) && "color" in c) {
        return { at: c.at, rgb: parseColor(c.color) };
      }
      return { at: n === 1 ? 0 : i / (n - 1), rgb: parseColor(c) };
    });
    stops.sort(function (a, b) { return a.at - b.at; });
    return stops;
  }
  function colorAt(stops, t) {
    if (stops.length === 1 || t <= stops[0].at) return stops[0].rgb;
    var last = stops[stops.length - 1];
    if (t >= last.at) return last.rgb;
    for (var i = 1; i < stops.length; i++) {
      if (t <= stops[i].at) {
        var a = stops[i - 1], b = stops[i];
        var k = (t - a.at) / (b.at - a.at || 1);
        return [a.rgb[0] + (b.rgb[0] - a.rgb[0]) * k,
                a.rgb[1] + (b.rgb[1] - a.rgb[1]) * k,
                a.rgb[2] + (b.rgb[2] - a.rgb[2]) * k];
      }
    }
    return last.rgb;
  }
  function rgba(rgb, a) {
    return "rgba(" + Math.round(rgb[0]) + "," + Math.round(rgb[1]) + "," + Math.round(rgb[2]) + "," + a + ")";
  }
  function cosEase(t) { return t <= 0 ? 1 : t >= 1 ? 0 : 0.5 * (1 + Math.cos(Math.PI * t)); }
  function bumpLine(d) { return cosEase(d / LINE_EXTENT); }                                   // the dent in the line
  function bumpShift(d) { return cosEase((d - SHIFT_FLAT) / (SHIFT_EXTENT - SHIFT_FLAT)); }   // ticks + labels slide left
  function bumpGrow(d) { return cosEase(d / LABEL_GROW_EXTENT); }                             // labels enlarge
  function parseDataValue(v) {
    if (v === "true") return true;
    if (v === "false") return false;
    if (v !== "" && !isNaN(v)) return +v;
    return v;
  }
  var SVG_NS = "http://www.w3.org/2000/svg";

  /* ======================================================================== */
  function MeasureSlider(el, options) {
    if (typeof el === "string") el = document.querySelector(el);
    if (!el) throw new Error("MeasureSlider: element not found");
    if (el._measureSlider) el._measureSlider.destroy();
    el._measureSlider = this;

    this.el = el;
    var fromData = {};
    for (var k in el.dataset) if (k in DEFAULTS) fromData[k] = parseDataValue(el.dataset[k]);
    this._opts = Object.assign({}, DEFAULTS, fromData, options || {});

    this._dragging = false;
    this._raf = 0;
    this._lastT = 0;
    this._pos = 0;       // rendered position, 0..1 (animated)
    this._target = 0;    // target position, 0..1
    this._build();
    this._applyOptions(true);
    this._bind();
    this._layout();

    var start = this._opts.value == null ? (this._min + this._max) / 2 : this._opts.value;
    this.value = this._snap(start);
    this._pos = this._target = this._frac(this.value);
    this._syncText();
    this._syncAria();
    this._render();
  }

  var P = MeasureSlider.prototype;

  /* ---- DOM -------------------------------------------------------------- */
  P._build = function () {
    var el = this.el;
    el.classList.add("ms");
    el.setAttribute("role", "slider");
    el.setAttribute("aria-orientation", "vertical");
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");

    el.innerHTML = "";
    this.track = document.createElement("div");
    this.track.className = "ms__track";
    this.canvas = document.createElement("canvas");
    this.canvas.className = "ms__canvas";
    this.handle = document.createElement("div");
    this.handle.className = "ms__handle";
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 42 42");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML =
      '<path d="M21 13.4 23.9 19.2H18.1Z"/><path d="M21 28.6 18.1 22.8H23.9Z"/>';
    this.handle.appendChild(svg);
    this.track.appendChild(this.canvas);
    this.track.appendChild(this.handle);

    this.valueBox = document.createElement("div");
    this.valueBox.className = "ms__value";
    this.num = document.createElement("span");
    this.num.className = "ms__num";
    this.num.setAttribute("aria-hidden", "true");
    this.valueBox.appendChild(this.num);

    this.unitEl = document.createElement("div");
    this.unitEl.className = "ms__unit";
    this.unitEl.setAttribute("aria-hidden", "true");

    el.appendChild(this.track);
    el.appendChild(this.valueBox);
    el.appendChild(this.unitEl);
    this.ctx = this.canvas.getContext("2d");
  };

  P._applyOptions = function (initial) {
    var o = this._opts;
    this._min = +o.min;
    this._max = +o.max;
    if (!(this._max > this._min)) this._max = this._min + 1;
    this._step = +o.step > 0 ? +o.step : 1;
    this._decimals = o.decimals != null ? +o.decimals : decimalsOf(this._step);
    this._tick = +o.tickInterval > 0 ? +o.tickInterval : this._step;
    this._major = +o.majorInterval > 0 ? +o.majorInterval : this._tick * 6;
    this._labelEvery = +o.labelInterval > 0 ? +o.labelInterval : this._major;
    this._labelDecimals = o.labelDecimals != null ? +o.labelDecimals : decimalsOf(this._labelEvery);
    this._stops = normalizeStops(o.colors && (!Array.isArray(o.colors) || o.colors.length) ? o.colors : DEFAULT_COLORS);
    this._unit = o.unit || "";
    this._unitBelow = o.unitPlacement === "below" && !!this._unit;
    this.unitEl.textContent = this._unitBelow ? this._unit : "";
    this.unitEl.style.display = this._unitBelow ? "" : "none";
    this.el.setAttribute("aria-label", o.ariaLabel || "Measurement");
    this.el.setAttribute("aria-valuemin", this._min);
    this.el.setAttribute("aria-valuemax", this._max);
    if (!initial) this.el.classList.add("ms");
  };

  /* ---- formatting ------------------------------------------------------- */
  P._fmtValue = function (v) {
    return this._opts.formatValue ? String(this._opts.formatValue(v)) : v.toFixed(this._decimals);
  };
  P._fmtLabel = function (v) {
    return this._opts.formatLabel ? String(this._opts.formatLabel(v)) : v.toFixed(this._labelDecimals);
  };

  /* ---- value <-> position ----------------------------------------------- */
  P._snap = function (v) {
    v = clamp(+v, this._min, this._max);
    var idx = Math.round((v - this._min) / this._step);
    var out = round(this._min + idx * this._step, Math.max(this._decimals, decimalsOf(this._step), 8));
    if (out > this._max) out = round(this._min + Math.floor((this._max - this._min) / this._step + 1e-9) * this._step, 8);
    return out;
  };
  P._frac = function (v) { return (v - this._min) / (this._max - this._min); };
  P._yOf = function (f) { return this._top + (1 - f) * (this._bottom - this._top); };

  /* ---- layout ----------------------------------------------------------- */
  P._layout = function () {
    var el = this.el;
    var cs = getComputedStyle(el);
    var W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) { this._laidOut = false; return; }
    this._laidOut = true;
    this._W = W; this._H = H;
    this._dpr = Math.min(window.devicePixelRatio || 1, 4);

    var family = cs.fontFamily;
    this._family = family;
    this._labelSize = parseFloat(cs.getPropertyValue("--ms-label-size")) || 16;
    this._labelWeight = (cs.getPropertyValue("--ms-label-weight") || "300").trim();
    this._lineWidth = parseFloat(cs.getPropertyValue("--ms-line-width")) || 1.6;
    this._cTick = cs.getPropertyValue("--ms-tick").trim() || "rgba(255,255,255,.2)";
    this._cMajor = cs.getPropertyValue("--ms-tick-major").trim() || "rgba(255,255,255,.62)";
    this._cLabel = parseColor(cs.getPropertyValue("--ms-label").trim() || "#ecece8");
    this._cUnit = parseColor(cs.getPropertyValue("--ms-unit").trim() || "#eeeeea");
    this._cIdle = cs.getPropertyValue("--ms-line-idle").trim() || "#595955";

    this._top = PAD_Y;
    this._bottom = H - PAD_Y - (this._unitBelow ? UNIT_BELOW_SPACE : 0);
    if (this._bottom - this._top < 40) this._bottom = this._top + 40;

    // label column width from the widest label (at its largest, near-handle size)
    var mctx = this.ctx;
    mctx.font = this._labelWeight + " " + this._labelSize * (1 + LABEL_BUMP_SCALE) + "px " + family;
    var lw = Math.max(
      mctx.measureText(this._fmtLabel(this._min)).width,
      mctx.measureText(this._fmtLabel(this._max)).width,
      this._unitBelow ? 0 : mctx.measureText(this._unit).width
    );
    var labelCol = Math.max(50, Math.ceil(lw) + 18);
    this._labelRight = labelCol;
    this._lineX = labelCol + LABEL_TO_TICK + TICK_LEN + TICK_TO_LINE;
    var handleR = (parseFloat(cs.getPropertyValue("--ms-handle-size")) || 42) / 2;
    var handleCx = this._lineX + HANDLE_OFFSET;
    var numLeft = handleCx + handleR + HANDLE_GAP;
    this._handleCx = handleCx;
    this._handleR = handleR;

    el.style.setProperty("--ms-line-x", this._lineX + "px");
    el.style.setProperty("--ms-handle-cx", handleCx + "px");
    el.style.setProperty("--ms-number-left", numLeft + "px");
    el.style.setProperty("--ms-track-width", Math.min(W, handleCx + handleR + 26) + "px");

    // canvas
    var cw = Math.ceil(this._lineX + 14);
    this._cw = cw;
    this.canvas.width = Math.round(cw * this._dpr);
    this.canvas.height = Math.round(H * this._dpr);
    this.canvas.style.width = cw + "px";
    this.canvas.style.height = H + "px";

    // big number: shrink to fit the room that is left
    var base = parseFloat(cs.getPropertyValue("--ms-value-size")) || 66;
    var vw = cs.getPropertyValue("--ms-value-weight").trim() || "200";
    mctx.font = vw + " 100px " + family;
    var widest = Math.max(
      mctx.measureText(this._fmtValue(this._min)).width,
      mctx.measureText(this._fmtValue(this._max)).width,
      mctx.measureText(this._fmtValue((this._min + this._max) / 2)).width
    );
    var avail = Math.max(20, W - numLeft - 2);
    var fit = widest > 0 ? Math.min(base, (avail / widest) * 100) : base;
    el.style.setProperty("--ms-value-fit", fit.toFixed(2) + "px");
  };

  /* ---- events ----------------------------------------------------------- */
  P._bind = function () {
    var self = this, track = this.track, el = this.el;

    this._onDown = function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      try { track.setPointerCapture(e.pointerId); } catch (_) {}
      self._pointerId = e.pointerId;
      var r = track.getBoundingClientRect();
      var px = e.clientX - r.left, py = e.clientY - r.top;
      var hy = self._yOf(self._pos);
      var onHandle = Math.abs(px - self._handleCx) <= self._handleR + 10 && Math.abs(py - hy) <= self._handleR + 10;
      self._grab = onHandle ? py - hy : 0;   // keep the handle under the finger where it was grabbed
      self._dragging = true;
      self._moved = false;
      self._startY = py;
      el.classList.add("is-active");
      try { el.focus({ preventScroll: true }); } catch (_) {}
      self._pointTo(py - self._grab, onHandle ? "drag" : "tap");
    };
    this._onMove = function (e) {
      if (!self._dragging || e.pointerId !== self._pointerId) return;
      e.preventDefault();
      var r = track.getBoundingClientRect();
      var py = e.clientY - r.top;
      if (Math.abs(py - self._startY) > 3) self._moved = true;
      self._pointTo(py - self._grab, "drag");
    };
    this._onUp = function (e) {
      if (!self._dragging || e.pointerId !== self._pointerId) return;
      self._dragging = false;
      el.classList.remove("is-active");
      try { track.releasePointerCapture(e.pointerId); } catch (_) {}
      self._commit(self._lastSource || "tap");
      self._kick(); // switch to the relaxed easing for the final settle
    };
    this._onTouchMove = function (e) { if (self._dragging) e.preventDefault(); };
    this._onCtx = function (e) { e.preventDefault(); };
    this._onKey = function (e) {
      var s = self._step, v = self.value, big = s * Math.max(1, Math.round((self._max - self._min) / s / 10));
      var nv = null;
      switch (e.key) {
        case "ArrowUp": case "ArrowRight": nv = v + s; break;
        case "ArrowDown": case "ArrowLeft": nv = v - s; break;
        case "PageUp": nv = v + big; break;
        case "PageDown": nv = v - big; break;
        case "Home": nv = self._min; break;
        case "End": nv = self._max; break;
        default: return;
      }
      e.preventDefault();
      self._select(self._snap(nv), "keyboard");
      self._commit("keyboard");
    };
    this._onResize = function () { self._layout(); self._render(); };

    track.addEventListener("pointerdown", this._onDown);
    track.addEventListener("pointermove", this._onMove);
    track.addEventListener("pointerup", this._onUp);
    track.addEventListener("pointercancel", this._onUp);
    track.addEventListener("lostpointercapture", this._onUp);
    track.addEventListener("touchmove", this._onTouchMove, { passive: false });
    track.addEventListener("contextmenu", this._onCtx);
    el.addEventListener("keydown", this._onKey);

    if (typeof ResizeObserver !== "undefined") {
      this._ro = new ResizeObserver(this._onResize);
      this._ro.observe(el);
    } else {
      window.addEventListener("resize", this._onResize);
    }
    window.addEventListener("orientationchange", this._onResize);

    // Re-layout once web fonts finish loading so measurements are right.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { if (self.el) self._onResize(); });
    }
  };

  /* ---- selection -------------------------------------------------------- */
  P._pointTo = function (y, source) {
    var f = 1 - (y - this._top) / (this._bottom - this._top);
    this._lastSource = source;
    this._select(this._snap(this._min + clamp(f, 0, 1) * (this._max - this._min)), source);
  };

  P._select = function (v, source) {
    this._target = this._frac(v);
    if (v !== this.value) {
      this.value = v;
      this._syncText();
      this._syncAria();
      var info = this._info(source);
      if (typeof this._opts.onInput === "function") this._opts.onInput(v, info);
      if (typeof this._opts.onChange === "function") this._opts.onChange(v, info);
      this.el.dispatchEvent(new CustomEvent("ms:change", { bubbles: true, detail: Object.assign({ value: v }, info) }));
    }
    this._kick();
  };

  P._commit = function (source) {
    if (typeof this._opts.onCommit === "function") this._opts.onCommit(this.value, this._info(source));
  };

  P._info = function (source) {
    return { source: source, formatted: this._fmtValue(this.value), percent: this._frac(this.value) * 100 };
  };

  P._syncText = function () {
    var t = this._fmtValue(this.value);
    if (this.num.textContent !== t) this.num.textContent = t;
  };
  P._syncAria = function () {
    this.el.setAttribute("aria-valuenow", this.value);
    this.el.setAttribute("aria-valuetext", this._fmtValue(this.value) + (this._unit ? " " + this._unit : ""));
  };

  /* ---- animation loop --------------------------------------------------- */
  P._kick = function () {
    if (this._raf) return;
    var self = this;
    this._lastT = 0;
    this._raf = requestAnimationFrame(function tick(t) {
      var dt = self._lastT ? Math.min(64, t - self._lastT) : 16;
      self._lastT = t;
      var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      var tc = reduce ? 0 : self._dragging ? 34 : 105; // ms – tight while dragging, relaxed on tap
      var diff = self._target - self._pos;
      var k = tc ? 1 - Math.exp(-dt / tc) : 1;
      self._pos += diff * k;
      var px = Math.abs(self._target - self._pos) * (self._bottom - self._top);
      if (px < 0.04) self._pos = self._target;
      self._render();
      if (self._pos !== self._target) self._raf = requestAnimationFrame(tick);
      else self._raf = 0;
    });
  };

  /* ---- rendering -------------------------------------------------------- */
  P._render = function () {
    if (!this._laidOut) return;
    var f = this._pos;
    var y = this._yOf(f);
    var rgb = colorAt(this._stops, clamp(f, 0, 1));
    var css = "rgb(" + Math.round(rgb[0]) + "," + Math.round(rgb[1]) + "," + Math.round(rgb[2]) + ")";

    this.el.style.setProperty("--ms-color", css);
    this.handle.style.transform = "translate3d(0," + y.toFixed(2) + "px,0)" + (this._dragging ? " scale(1.05)" : "");
    this.valueBox.style.transform = "translate3d(0," + y.toFixed(2) + "px,0)";
    this._draw(y, rgb);
  };

  P._draw = function (hy, rgb) {
    var ctx = this.ctx, dpr = this._dpr, H = this._H, L = this._lineX;
    var top = this._top, bottom = this._bottom;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this._cw, H);

    // --- ticks
    var n = Math.floor((this._max - this._min) / this._tick + 1e-9);
    var xr = L - TICK_TO_LINE;
    var half = 0.25 / dpr;
    for (var t = 0; t <= n; t++) {
      var v = this._min + t * this._tick;
      var ty = Math.round(this._yOf(this._frac(v)) * dpr) / dpr;
      var d = Math.abs(ty - hy);
      var shift = bumpShift(d);
      var major = isMultiple(v - this._min, this._major);
      var x2 = xr - BUMP_DEPTH * shift, x1 = x2 - TICK_LEN;
      ctx.beginPath();
      if (major) {
        ctx.lineWidth = 0.85;
        ctx.strokeStyle = this._cMajor;
        ctx.globalAlpha = 1;
      } else {
        ctx.lineWidth = 0.5;
        ctx.strokeStyle = this._cTick;
        ctx.globalAlpha = 1 - 0.9 * cosEase(d / 40); // minor ticks melt into the glow
      }
      ctx.moveTo(x1, ty + half);
      ctx.lineTo(x2, ty + half);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // --- labels (slide left, grow and brighten right next to the handle)
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    var labelX = xr - TICK_LEN - LABEL_TO_TICK;
    var ln = Math.floor((this._max - this._min) / this._labelEvery + 1e-9);
    for (var j = 0; j <= ln; j++) {
      var lv = this._min + j * this._labelEvery;
      var isBase = j === 0 && this._unit && !this._unitBelow;
      var ly = this._yOf(this._frac(lv));
      var ld = Math.abs(ly - hy);
      var grow = bumpGrow(ld), lshift = bumpShift(ld);
      var text, size, weight, alpha, col;
      if (isBase) {
        text = this._unit; weight = this._labelWeight;
        size = this._labelSize * (1 + 0.1 * grow);
        alpha = 0.92; col = this._cUnit;
      } else {
        text = this._fmtLabel(lv); weight = this._labelWeight;
        size = this._labelSize * (1 + LABEL_BUMP_SCALE * grow);
        alpha = 0.85 * Math.pow(Math.max(0, 1 - ld / LABEL_FADE_DIST), 1.6) * (1 - 0.35 * cosEase(ld / 22));
        col = this._cLabel;
      }
      if (!text || alpha < 0.01) continue;
      ctx.font = weight + " " + size.toFixed(2) + "px " + this._family;
      ctx.fillStyle = rgba(col, alpha.toFixed(3));
      ctx.fillText(text, labelX - BUMP_DEPTH * 1.15 * lshift, ly + 0.5);
    }

    // --- line geometry (dents toward the left around the handle)
    var yEnd = bottom + 1;
    var pts = [];
    for (var yy = top; yy < yEnd; yy += 2) pts.push([L - BUMP_DEPTH * bumpLine(Math.abs(yy - hy)), yy]);
    pts.push([L - BUMP_DEPTH * bumpLine(Math.abs(yEnd - hy)), yEnd]);

    // --- glow, drawn over ticks and labels, clipped to the lit side of the line
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, top);
    for (var i = 0; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.lineTo(0, yEnd);
    ctx.closePath();
    ctx.clip();
    var gi = this._dragging ? 1.12 : 1;
    ctx.translate(L - 4, hy);
    ctx.scale(1.12, 1);
    var R = 44;
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, rgba(rgb, 0.92 * gi));
    g.addColorStop(0.3, rgba(rgb, 0.58 * gi));
    g.addColorStop(0.62, rgba(rgb, 0.2 * gi));
    g.addColorStop(1, rgba(rgb, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-R, -R, R * 2, R * 2);
    ctx.restore();

    // --- line: grey above the handle, value colour from the handle downward
    var lg = ctx.createLinearGradient(0, top, 0, yEnd);
    var p0 = clamp((hy - 62 - top) / (yEnd - top), 0, 1);
    var p1 = clamp((hy - 12 - top) / (yEnd - top), p0, 1);
    lg.addColorStop(0, this._cIdle);
    lg.addColorStop(p0, this._cIdle);
    lg.addColorStop(p1, rgba(rgb, 1));
    lg.addColorStop(1, rgba(rgb, 1));
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var q = 1; q < pts.length; q++) ctx.lineTo(pts[q][0], pts[q][1]);
    ctx.lineWidth = this._lineWidth;
    ctx.lineJoin = "round";
    ctx.lineCap = "butt";
    ctx.strokeStyle = lg;
    ctx.stroke();
  };

  /* ---- public API ------------------------------------------------------- */
  P.getValue = function () { return this.value; };

  P.setValue = function (v, opts) {
    opts = opts || {};
    var s = this._snap(v);
    if (opts.silent) {
      this.value = s; this._target = this._frac(s);
      this._syncText(); this._syncAria();
      if (opts.animate === false) { this._pos = this._target; this._render(); } else this._kick();
      return s;
    }
    this._select(s, "api");
    if (opts.animate === false) { this._pos = this._target; this._render(); }
    return s;
  };

  P.update = function (options) {
    Object.assign(this._opts, options || {});
    this._applyOptions();
    this._layout();
    this.value = this._snap(this.value);
    this._pos = this._target = this._frac(this.value);
    this._syncText(); this._syncAria();
    this._render();
  };

  P.destroy = function () {
    var t = this.track;
    if (this._raf) cancelAnimationFrame(this._raf);
    t.removeEventListener("pointerdown", this._onDown);
    t.removeEventListener("pointermove", this._onMove);
    t.removeEventListener("pointerup", this._onUp);
    t.removeEventListener("pointercancel", this._onUp);
    t.removeEventListener("lostpointercapture", this._onUp);
    t.removeEventListener("touchmove", this._onTouchMove);
    t.removeEventListener("contextmenu", this._onCtx);
    this.el.removeEventListener("keydown", this._onKey);
    if (this._ro) this._ro.disconnect();
    window.removeEventListener("resize", this._onResize);
    window.removeEventListener("orientationchange", this._onResize);
    this.el.innerHTML = "";
    this.el._measureSlider = null;
  };

  /** Initialise every element matching a selector (default: [data-measure-slider]). */
  MeasureSlider.init = function (selector, options) {
    return Array.prototype.map.call(document.querySelectorAll(selector || "[data-measure-slider]"), function (el) {
      return new MeasureSlider(el, options);
    });
  };

  MeasureSlider.defaults = DEFAULTS;
  return MeasureSlider;
});
