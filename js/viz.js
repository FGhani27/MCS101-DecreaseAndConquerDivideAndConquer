(function (root) {
  "use strict";

  const players = [];

  function colorOf(name, fallback) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return value || fallback;
  }

  function palette() {
    return {
      ink: colorOf("--ink", "#1a1916"),
      muted: colorOf("--muted", "#5c574e"),
      line: colorOf("--line", "#e0dbd0"),
      accent: colorOf("--accent", "#0c6b5e"),
      accent2: colorOf("--accent-2", "#c4472c"),
      blue: colorOf("--blue", "#1d4e89"),
      bg: colorOf("--bg-elev", "#fff"),
      mark: colorOf("--mark", "#e5f3ef")
    };
  }

  function withAlpha(hex, alpha) {
    if (!hex || hex.charAt(0) !== "#") return hex;
    const full = hex.length === 4
      ? "#" + hex.charAt(1) + hex.charAt(1) + hex.charAt(2) + hex.charAt(2) + hex.charAt(3) + hex.charAt(3)
      : hex;
    const n = parseInt(full.slice(1), 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + alpha + ")";
  }

  function fit(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function speedMs(level) {
    return [480, 280, 160, 90, 48][Number(level) - 1] || 160;
  }

  function makePlayer(canvas, caption, stepNo, playBtn, build, draw) {
    let frames = [];
    let index = 0;
    let timer = null;
    let speed = 160;

    function stop() {
      if (timer) clearInterval(timer);
      timer = null;
      if (playBtn) playBtn.dataset.state = "play";
    }

    function render() {
      const frame = frames[index];
      if (!frame) return;
      draw(canvas, frame);
      if (caption) caption.textContent = I18n.t(frame.key, frame.vars || {});
      if (stepNo) stepNo.textContent = (index + 1) + " / " + frames.length;
    }

    function play() {
      if (!frames.length) return;
      if (index >= frames.length - 1) index = 0;
      stop();
      if (playBtn) playBtn.dataset.state = "pause";
      timer = setInterval(function () {
        if (index >= frames.length - 1) {
          stop();
          render();
          return;
        }
        index += 1;
        render();
      }, speed);
    }

    const api = {
      rebuild: function () {
        stop();
        try {
          frames = build();
        } catch (err) {
          frames = [];
          if (caption) caption.textContent = err && err.message ? err.message : String(err);
          return;
        }
        index = 0;
        render();
      },
      toggle: function () {
        if (timer) stop();
        else play();
      },
      step: function () {
        stop();
        if (!frames.length) return;
        index = Math.min(frames.length - 1, index + 1);
        render();
      },
      reset: function () {
        stop();
        index = 0;
        render();
      },
      setSpeed: function (ms) {
        speed = ms;
        if (timer) play();
      },
      redraw: render
    };
    players.push(api);
    return api;
  }

  function buildSort(n, seed) {
    const values = Algos.randomInts(n, seed).map(function (v) { return (v % 70) + 8; });
    const a = values.slice();
    const frames = [];

    function push(key, vars, extra) {
      const frame = {
        key: key,
        vars: vars,
        array: a.slice(),
        lo: 0,
        hi: a.length,
        mid: 0,
        phase: "start",
        source: null,
        writeAt: -1,
        fromIndex: -1
      };
      if (extra) Object.keys(extra).forEach(function (name) { frame[name] = extra[name]; });
      frames.push(frame);
    }

    function sort(lo, hi) {
      if (hi - lo <= 1) {
        push("viz.sort.base", { from: lo, to: Math.max(lo, hi - 1) }, { lo: lo, hi: hi, phase: "base" });
        return;
      }
      const mid = (lo + hi) >> 1;
      push("viz.sort.divide", { from: lo, to: hi - 1, leftTo: mid - 1, mid: mid }, {
        lo: lo, hi: hi, mid: mid, phase: "divide"
      });
      sort(lo, mid);
      sort(mid, hi);
      const source = a.slice();
      push("viz.sort.combine", { from: lo, to: hi - 1 }, {
        lo: lo, hi: hi, mid: mid, phase: "combine", source: source
      });
      const temp = [];
      let i = lo;
      let j = mid;
      while (i < mid || j < hi) {
        let fromIndex;
        if (i < mid && (j >= hi || a[i] <= a[j])) fromIndex = i++;
        else fromIndex = j++;
        temp.push(source[fromIndex]);
        const writeAt = lo + temp.length - 1;
        const next = source.slice();
        for (let t = 0; t < temp.length; t++) next[lo + t] = temp[t];
        frames.push({
          key: "viz.sort.pick",
          vars: { value: source[fromIndex], at: writeAt },
          array: next,
          source: source,
          lo: lo,
          hi: hi,
          mid: mid,
          phase: "pick",
          writeAt: writeAt,
          fromIndex: fromIndex
        });
      }
      for (let t = 0; t < temp.length; t++) a[lo + t] = temp[t];
      push("viz.sort.merged", { from: lo, to: hi - 1 }, {
        lo: lo, hi: hi, mid: mid, phase: "merged", source: source
      });
    }

    push("viz.sort.start", { n: a.length }, { phase: "start" });
    sort(0, a.length);
    push("viz.sort.done", { n: a.length }, { phase: "done", lo: 0, hi: a.length });
    return frames;
  }

  function drawBars(ctx, data, frame, y, rowH, mode, colors) {
    const n = data.length;
    const maxV = data.reduce(function (m, v) { return Math.max(m, v); }, 1);
    const innerW = mode.width - 20;
    const slot = innerW / n;
    const bw = Math.max(2, slot - Math.min(5, slot * 0.22));
    for (let i = 0; i < n; i++) {
      const bh = Math.max(2, (data[i] / maxV) * (rowH - 6));
      const x = 10 + i * slot + (slot - bw) / 2;
      const y0 = y + rowH - bh;
      const inRange = i >= frame.lo && i < frame.hi;
      let color = withAlpha(colors.muted, 0.45);
      if (frame.phase === "done") color = colors.accent;
      else if (mode.output && i === frame.writeAt) color = colors.accent2;
      else if (mode.source && i === frame.fromIndex) color = colors.accent2;
      else if (inRange && frame.phase === "divide") color = i < frame.mid ? colors.accent : colors.blue;
      else if (inRange && (frame.phase === "pick" || frame.phase === "combine" || frame.phase === "merged")) {
        color = mode.source ? withAlpha(colors.ink, 0.75) : (i < frame.mid ? colors.accent : colors.blue);
      } else if (inRange) color = colors.accent;
      ctx.fillStyle = color;
      roundRect(ctx, x, y0, bw, bh, 3);
      ctx.fill();
    }
  }

  function drawSort(canvas, frame) {
    const view = fit(canvas);
    const ctx = view.ctx;
    const colors = palette();
    ctx.clearRect(0, 0, view.w, view.h);
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, view.w, view.h);
    const dual = frame.source && (frame.phase === "combine" || frame.phase === "pick" || frame.phase === "merged");
    ctx.font = "12px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = colors.muted;
    if (!dual) {
      drawBars(ctx, frame.array, frame, 16, view.h - 28, { width: view.w, output: true }, colors);
      return;
    }
    const rowH = (view.h - 52) / 2;
    ctx.fillText(I18n.t("viz.row.source"), 12, 16);
    drawBars(ctx, frame.source, frame, 22, rowH, { width: view.w, source: true }, colors);
    ctx.fillStyle = colors.muted;
    ctx.fillText(I18n.t("viz.row.output"), 12, 22 + rowH + 16);
    drawBars(ctx, frame.array, frame, 22 + rowH + 22, rowH, { width: view.w, output: true }, colors);
  }

  function buildHull(n, seed) {
    const points = Algos.pointsInSquare(n, seed).map(function (p, i) {
      return { x: p.x, y: p.y, id: i };
    });
    const all = points.slice().sort(function (a, b) { return a.x - b.x || a.y - b.y; });
    const frames = [];

    function push(key, vars, extra) {
      const frame = {
        key: key,
        vars: vars,
        points: all,
        focus: all,
        hull: null,
        leftHull: null,
        rightHull: null,
        upper: null,
        lower: null,
        splitX: null,
        phase: "divide"
      };
      Object.keys(extra).forEach(function (name) { frame[name] = extra[name]; });
      frames.push(frame);
    }

    function rec(subset) {
      const splitting = subset.length > 3;
      const split = splitting ? Algos.splitSorted(subset, 0, subset.length) : -1;
      const splitX = split > 0 ? (subset[split - 1].x + subset[split].x) / 2 : null;
      push("viz.hull.divide", { n: subset.length }, { focus: subset, phase: "divide", splitX: splitX });
      if (!splitting || split < 0) {
        const hull = Algos.convexHullMonotone(subset);
        push("viz.hull.base", { n: subset.length }, { focus: subset, hull: hull, phase: "base" });
        return hull;
      }
      const leftPts = subset.slice(0, split);
      const rightPts = subset.slice(split);
      const left = rec(leftPts);
      const right = rec(rightPts);
      const merged = Algos.mergeHullsDetailed(left, right);
      push("viz.hull.merge", { ln: left.length, rn: right.length }, {
        focus: subset,
        hull: merged.hull,
        leftHull: left,
        rightHull: right,
        upper: merged.upper,
        lower: merged.lower,
        splitX: (leftPts[leftPts.length - 1].x + rightPts[0].x) / 2,
        phase: "merge"
      });
      return merged.hull;
    }

    const hull = rec(all);
    push("viz.hull.done", { h: hull.length, n: all.length }, { focus: all, hull: hull, phase: "done" });
    return frames;
  }

  function boundsOf(points) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    points.forEach(function (p) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });
    if (!isFinite(minX)) return { minX: 0, maxX: 1, minY: 0, maxY: 1 };
    if (minX === maxX) { minX -= 1; maxX += 1; }
    if (minY === maxY) { minY -= 1; maxY += 1; }
    const px = (maxX - minX) * 0.1;
    const py = (maxY - minY) * 0.1;
    return { minX: minX - px, maxX: maxX + px, minY: minY - py, maxY: maxY + py };
  }

  function projector(bounds, w, h) {
    const s = Math.min(w / (bounds.maxX - bounds.minX), h / (bounds.maxY - bounds.minY));
    const usedW = s * (bounds.maxX - bounds.minX);
    const usedH = s * (bounds.maxY - bounds.minY);
    const ox = (w - usedW) / 2;
    const oy = (h - usedH) / 2;
    return function (p) {
      return {
        x: ox + (p.x - bounds.minX) * s,
        y: oy + (bounds.maxY - p.y) * s
      };
    };
  }

  function drawPoly(ctx, pts, map, stroke, width, dash) {
    if (!pts || !pts.length) return;
    ctx.save();
    ctx.beginPath();
    pts.forEach(function (p, i) {
      const q = map(p);
      if (i === 0) ctx.moveTo(q.x, q.y);
      else ctx.lineTo(q.x, q.y);
    });
    if (pts.length > 2) ctx.closePath();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.setLineDash(dash ? [5, 4] : []);
    ctx.stroke();
    ctx.restore();
  }

  function drawSegment(ctx, a, b, map, stroke) {
    if (!a || !b) return;
    const p = map(a);
    const q = map(b);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([2, 3]);
    ctx.stroke();
    ctx.restore();
  }

  function drawHull(canvas, frame) {
    const view = fit(canvas);
    const ctx = view.ctx;
    const colors = palette();
    ctx.clearRect(0, 0, view.w, view.h);
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, view.w, view.h);
    const bounds = boundsOf(frame.points);
    const map = projector(bounds, view.w, view.h);
    if (frame.splitX != null) {
      const top = map({ x: frame.splitX, y: bounds.maxY });
      const bot = map({ x: frame.splitX, y: bounds.minY });
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(bot.x, bot.y);
      ctx.strokeStyle = withAlpha(colors.muted, 0.7);
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
    drawPoly(ctx, frame.leftHull, map, colors.accent, 1.7, false);
    drawPoly(ctx, frame.rightHull, map, colors.blue, 1.7, false);
    if (frame.upper) drawSegment(ctx, frame.upper.left, frame.upper.right, map, colors.accent2);
    if (frame.lower && frame.upper && (frame.lower.left !== frame.upper.left || frame.lower.right !== frame.upper.right)) {
      drawSegment(ctx, frame.lower.left, frame.lower.right, map, colors.accent2);
    }
    const hullWidth = frame.phase === "done" ? 2.6 : 2.1;
    drawPoly(ctx, frame.hull, map, frame.phase === "merge" ? colors.ink : colors.accent, hullWidth, false);

    const focus = new Set(frame.focus || []);
    const onHull = new Set(frame.hull || []);
    frame.points.forEach(function (p) {
      const q = map(p);
      const active = focus.has(p);
      ctx.beginPath();
      ctx.arc(q.x, q.y, onHull.has(p) ? 5 : 3.4, 0, Math.PI * 2);
      ctx.fillStyle = !active ? withAlpha(colors.muted, 0.35) : (onHull.has(p) ? colors.accent2 : colors.ink);
      ctx.fill();
    });
  }

  function buildMinMax(n, seed) {
    const values = Algos.randomInts(n, seed).map(function (v) { return (v % 90) + 10; });
    const naive = Algos.minMaxScan(values).comparisons;
    const frames = [];
    let comparisons = 0;

    function snap(key, vars, extra) {
      frames.push(Object.assign({
        key: key,
        vars: vars,
        values: values,
        lo: 0,
        hi: values.length - 1,
        phase: "range",
        comparisons: comparisons,
        naive: naive,
        min: null,
        max: null,
        compared: null
      }, extra));
    }

    function rec(lo, hi) {
      snap("viz.mm.range", { lo: lo, hi: hi, dc: comparisons, naive: naive }, { lo: lo, hi: hi, phase: "range" });
      if (lo === hi) {
        snap("viz.mm.single", { value: values[lo], dc: comparisons, naive: naive }, {
          lo: lo, hi: hi, phase: "single", min: values[lo], max: values[lo], index: lo
        });
        return { min: values[lo], max: values[lo] };
      }
      if (hi === lo + 1) {
        comparisons += 1;
        const min = Math.min(values[lo], values[hi]);
        const max = Math.max(values[lo], values[hi]);
        snap("viz.mm.pair", { dc: comparisons, naive: naive, min: min, max: max }, {
          lo: lo, hi: hi, phase: "pair", comparisons: comparisons, min: min, max: max, compared: [lo, hi]
        });
        return { min: min, max: max };
      }
      const mid = (lo + hi) >> 1;
      const left = rec(lo, mid);
      const right = rec(mid + 1, hi);
      comparisons += 2;
      const min = Math.min(left.min, right.min);
      const max = Math.max(left.max, right.max);
      snap("viz.mm.combine", { lo: lo, hi: hi, dc: comparisons, naive: naive, min: min, max: max }, {
        lo: lo, hi: hi, mid: mid, phase: "combine", comparisons: comparisons, min: min, max: max
      });
      return { min: min, max: max };
    }

    const result = rec(0, values.length - 1);
    snap("viz.mm.done", { min: result.min, max: result.max, dc: comparisons, naive: naive }, {
      lo: 0, hi: values.length - 1, phase: "done", comparisons: comparisons, min: result.min, max: result.max
    });
    return frames;
  }

  function drawMinMax(canvas, frame) {
    const view = fit(canvas);
    const ctx = view.ctx;
    const colors = palette();
    ctx.clearRect(0, 0, view.w, view.h);
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, view.w, view.h);
    const values = frame.values;
    const n = values.length;
    const gap = 6;
    const cellW = Math.min(72, (view.w - 24 - gap * (n - 1)) / n);
    const totalW = n * cellW + (n - 1) * gap;
    const x0 = (view.w - totalW) / 2;
    const y0 = 36;
    const cellH = Math.min(54, view.h * 0.28);
    const compared = new Set(frame.compared || []);

    if (frame.lo != null) {
      const rx = x0 + frame.lo * (cellW + gap) - 4;
      const rw = (frame.hi - frame.lo + 1) * (cellW + gap) - gap + 8;
      ctx.fillStyle = colors.mark;
      roundRect(ctx, rx, y0 - 6, rw, cellH + 12, 10);
      ctx.fill();
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 " + (cellW < 40 ? 12 : 15) + "px Segoe UI, sans-serif";
    for (let i = 0; i < n; i++) {
      const x = x0 + i * (cellW + gap);
      let fill = colors.bg;
      let stroke = colors.line;
      if (frame.phase === "done") {
        if (values[i] === frame.min && values[i] === frame.max) stroke = colors.accent;
        else if (values[i] === frame.min) stroke = colors.accent;
        else if (values[i] === frame.max) stroke = colors.accent2;
      } else if (compared.has(i)) {
        stroke = colors.accent2;
        fill = withAlpha(colors.accent2, 0.14);
      }
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      roundRect(ctx, x, y0, cellW, cellH, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = colors.ink;
      ctx.fillText(String(values[i]), x + cellW / 2, y0 + cellH / 2);
    }

    const barY = y0 + cellH + 36;
    const barW = Math.min(420, view.w - 48);
    const barX = (view.w - barW) / 2;
    const scale = Math.max(frame.naive, frame.comparisons, 1);
    function meter(label, value, y, color) {
      ctx.fillStyle = colors.muted;
      ctx.font = "12px Segoe UI, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(label + "  " + value, barX, y);
      ctx.fillStyle = colors.line;
      roundRect(ctx, barX, y + 6, barW, 8, 99);
      ctx.fill();
      ctx.fillStyle = color;
      roundRect(ctx, barX, y + 6, Math.max(4, barW * (value / scale)), 8, 99);
      ctx.fill();
    }
    meter(I18n.t("viz.mm.dc"), frame.comparisons, barY, colors.accent);
    meter(I18n.t("viz.mm.scan"), frame.naive, barY + 32, colors.accent2);
  }

  function fmtDist(dist2) {
    if (!isFinite(dist2)) return "—";
    return Math.sqrt(dist2).toFixed(3);
  }

  function buildClosest(n, seed) {
    const points = Algos.pointsInSquare(n, seed).map(function (p, i) {
      return { x: p.x, y: p.y, id: i };
    });
    const frames = [];

    function brute(ps) {
      let best = { dist2: Infinity, pair: null };
      for (let i = 0; i < ps.length; i++) {
        for (let j = i + 1; j < ps.length; j++) {
          const d = Algos.dist2(ps[i], ps[j]);
          if (d < best.dist2) best = { dist2: d, pair: [ps[i], ps[j]] };
        }
      }
      return best;
    }

    function rec(ps) {
      const sorted = ps.slice().sort(function (a, b) { return a.x - b.x || a.y - b.y; });
      if (sorted.length <= 3) {
        const best = brute(sorted);
        frames.push({
          key: "viz.closest.base",
          vars: { d: fmtDist(best.dist2), n: sorted.length },
          points: points,
          active: sorted,
          phase: "base",
          best: best,
          midX: null,
          delta: 0,
          strip: []
        });
        return best;
      }
      const mid = sorted.length >> 1;
      const midX = sorted[mid].x;
      const left = sorted.slice(0, mid);
      const right = sorted.slice(mid);
      frames.push({
        key: "viz.closest.divide",
        vars: { n: sorted.length },
        points: points,
        active: sorted,
        phase: "divide",
        best: null,
        midX: midX,
        delta: 0,
        strip: []
      });
      const a = rec(left);
      const b = rec(right);
      let best = a.dist2 <= b.dist2 ? a : b;
      const strip = sorted.filter(function (p) {
        const dx = p.x - midX;
        return dx * dx < best.dist2;
      });
      frames.push({
        key: "viz.closest.strip",
        vars: { d: fmtDist(best.dist2), s: strip.length },
        points: points,
        active: sorted,
        phase: "strip",
        best: best,
        midX: midX,
        delta: Math.sqrt(best.dist2),
        strip: strip
      });
      const ordered = strip.slice().sort(function (p, q) { return p.y - q.y; });
      for (let i = 0; i < ordered.length; i++) {
        for (let j = i + 1; j < ordered.length; j++) {
          const dy = ordered[j].y - ordered[i].y;
          if (dy * dy >= best.dist2) break;
          const d = Algos.dist2(ordered[i], ordered[j]);
          if (d < best.dist2) best = { dist2: d, pair: [ordered[i], ordered[j]] };
        }
      }
      frames.push({
        key: "viz.closest.return",
        vars: { d: fmtDist(best.dist2), n: sorted.length },
        points: points,
        active: sorted,
        phase: "return",
        best: best,
        midX: midX,
        delta: Math.sqrt(best.dist2),
        strip: strip
      });
      return best;
    }

    const result = rec(points);
    frames.push({
      key: "viz.closest.done",
      vars: { d: fmtDist(result.dist2) },
      points: points,
      active: points,
      phase: "done",
      best: result,
      midX: null,
      delta: 0,
      strip: []
    });
    return frames;
  }

  function drawClosest(canvas, frame) {
    const view = fit(canvas);
    const ctx = view.ctx;
    const colors = palette();
    ctx.clearRect(0, 0, view.w, view.h);
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, view.w, view.h);
    const bounds = boundsOf(frame.points);
    const map = projector(bounds, view.w, view.h);
    if (frame.midX != null && frame.delta > 0) {
      const left = map({ x: frame.midX - frame.delta, y: bounds.maxY });
      const right = map({ x: frame.midX + frame.delta, y: bounds.minY });
      ctx.fillStyle = withAlpha(colors.blue, 0.13);
      ctx.fillRect(Math.min(left.x, right.x), Math.min(left.y, right.y), Math.abs(right.x - left.x), Math.abs(right.y - left.y));
    }
    if (frame.midX != null) {
      const top = map({ x: frame.midX, y: bounds.maxY });
      const bot = map({ x: frame.midX, y: bounds.minY });
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(bot.x, bot.y);
      ctx.strokeStyle = colors.blue;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
    }
    if (frame.best && frame.best.pair) {
      const a = map(frame.best.pair[0]);
      const b = map(frame.best.pair[1]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = colors.accent2;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    const active = new Set(frame.active || []);
    const strip = new Set(frame.strip || []);
    frame.points.forEach(function (p) {
      const q = map(p);
      ctx.beginPath();
      ctx.arc(q.x, q.y, strip.has(p) ? 5.2 : 3.6, 0, Math.PI * 2);
      ctx.fillStyle = active.has(p) ? colors.ink : withAlpha(colors.muted, 0.35);
      if (frame.best && frame.best.pair && (p === frame.best.pair[0] || p === frame.best.pair[1])) {
        ctx.fillStyle = colors.accent2;
      } else if (strip.has(p)) ctx.fillStyle = colors.blue;
      ctx.fill();
    });
  }

  function buildInsert(n, seed) {
    const values = Algos.randomInts(n, seed).map(function (v) { return (v % 70) + 8; });
    const a = values.slice();
    const frames = [];

    function push(key, vars, extra) {
      const frame = {
        key: key,
        vars: vars,
        array: a.slice(),
        sorted: 0,
        keyIndex: -1,
        span: a.length,
        phase: "start"
      };
      Object.keys(extra || {}).forEach(function (name) { frame[name] = extra[name]; });
      frames.push(frame);
    }

    function rec(len) {
      if (len <= 1) {
        push("viz.ins.base", { n: 1 }, { sorted: 1, keyIndex: -1, span: 1, phase: "base" });
        return;
      }
      push("viz.ins.decrease", { n: len, smaller: len - 1 }, {
        sorted: 0, keyIndex: len - 1, span: len, phase: "decrease"
      });
      rec(len - 1);
      const key = a[len - 1];
      let j = len - 2;
      push("viz.ins.conquer", { key: key, n: len, smaller: len - 1 }, {
        sorted: len - 1, keyIndex: len - 1, span: len, phase: "conquer"
      });
      while (j >= 0 && a[j] > key) {
        a[j + 1] = a[j];
        push("viz.ins.shift", { value: key, from: j }, {
          sorted: j, keyIndex: j + 1, span: len, phase: "shift"
        });
        j--;
      }
      a[j + 1] = key;
      push("viz.ins.placed", { key: key, at: j + 1, n: len }, {
        sorted: len, keyIndex: j + 1, span: len, phase: "placed"
      });
    }

    push("viz.ins.start", { n: a.length }, { span: a.length, phase: "start" });
    rec(a.length);
    push("viz.ins.done", { n: a.length }, { sorted: a.length, span: a.length, phase: "done" });
    return frames;
  }

  function drawInsert(canvas, frame) {
    const view = fit(canvas);
    const ctx = view.ctx;
    const colors = palette();
    ctx.clearRect(0, 0, view.w, view.h);
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, view.w, view.h);
    const data = frame.array;
    const n = data.length;
    const maxV = data.reduce(function (m, v) { return Math.max(m, v); }, 1);
    const slot = (view.w - 20) / n;
    const bw = Math.max(2, slot * 0.72);
    const rowH = view.h - 28;
    for (let i = 0; i < n; i++) {
      const bh = Math.max(2, (data[i] / maxV) * (rowH - 10));
      const x = 10 + i * slot + (slot - bw) / 2;
      const y0 = 12 + rowH - bh;
      let color = withAlpha(colors.muted, 0.35);
      if (frame.phase === "done") color = colors.accent;
      else if (i === frame.keyIndex) color = colors.accent2;
      else if (i < frame.sorted) color = colors.accent;
      else if (i < frame.span) color = colors.ink;
      ctx.fillStyle = color;
      roundRect(ctx, x, y0, bw, bh, 3);
      ctx.fill();
    }
  }

  function buildBinary(n, seed) {
    const raw = Algos.randomInts(n, seed).map(function (v) { return (v % 40) + 1; });
    raw.sort(function (a, b) { return a - b; });
    const values = raw.map(function (v, i) { return v + i * 2; });
    const foundAt = seed % n;
    const target = values[foundAt];
    const frames = [];
    let lo = 0;
    let hi = n - 1;

    function snap(key, vars, extra) {
      frames.push(Object.assign({
        key: key,
        vars: vars,
        values: values,
        target: target,
        lo: lo,
        hi: hi,
        mid: -1,
        phase: "start",
        found: -1
      }, extra));
    }

    snap("viz.bin.start", { target: target, n: n }, { phase: "start" });
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      snap("viz.bin.decrease", { lo: lo, hi: hi, mid: mid, value: values[mid], target: target }, {
        mid: mid, phase: "decrease"
      });
      if (values[mid] === target) {
        snap("viz.bin.found", { mid: mid, target: target }, { mid: mid, phase: "found", found: mid });
        return frames;
      }
      if (values[mid] < target) {
        snap("viz.bin.right", { mid: mid, target: target }, { mid: mid, phase: "discard-left", fadeLo: lo, fadeHi: mid });
        lo = mid + 1;
      } else {
        snap("viz.bin.left", { mid: mid, target: target }, { mid: mid, phase: "discard-right", fadeLo: mid, fadeHi: hi });
        hi = mid - 1;
      }
    }
    return frames;
  }

  function drawBinary(canvas, frame) {
    const view = fit(canvas);
    const ctx = view.ctx;
    const colors = palette();
    ctx.clearRect(0, 0, view.w, view.h);
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, view.w, view.h);
    const values = frame.values;
    const count = values.length;
    const gap = 6;
    const cellW = Math.min(64, (view.w - 24 - gap * (count - 1)) / count);
    const totalW = count * cellW + (count - 1) * gap;
    const x0 = (view.w - totalW) / 2;
    const y0 = Math.max(28, (view.h - 54) / 2);
    const cellH = 48;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 " + (cellW < 36 ? 11 : 14) + "px Segoe UI, sans-serif";
    for (let i = 0; i < count; i++) {
      const x = x0 + i * (cellW + gap);
      const inside = frame.phase === "start" || (i >= frame.lo && i <= frame.hi);
      const faded = frame.fadeLo != null && i >= frame.fadeLo && i <= frame.fadeHi && i !== frame.mid;
      let fill = colors.bg;
      let stroke = colors.line;
      ctx.globalAlpha = faded ? 0.28 : (inside ? 1 : 0.35);
      if (frame.found === i || (frame.phase === "found" && i === frame.mid)) {
        stroke = colors.accent;
        fill = colors.mark;
        ctx.globalAlpha = 1;
      } else if (i === frame.mid && frame.phase !== "start") {
        stroke = colors.accent2;
        fill = withAlpha(colors.accent2, 0.16);
        ctx.globalAlpha = 1;
      } else if (inside && !faded) {
        stroke = colors.accent;
      }
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      roundRect(ctx, x, y0, cellW, cellH, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = colors.ink;
      ctx.fillText(String(values[i]), x + cellW / 2, y0 + cellH / 2);
      ctx.globalAlpha = 1;
    }
  }

  function buildGcd(which, seed) {
    const presets = [[48, 18], [1071, 462], [55, 34]];
    let a;
    let b;
    if (which < 0) {
      const s = seed >>> 0;
      a = 24 + (s % 70);
      b = 2 + ((s >>> 8) % (a - 2));
    } else {
      const pair = presets[which] || presets[0];
      a = pair[0];
      b = pair[1];
    }
    const startA = a;
    const startB = b;
    const frames = [];
    const history = [[a, b]];
    frames.push({
      key: "viz.gcd.start",
      vars: { a: a, b: b },
      a: a,
      b: b,
      remainder: null,
      phase: "start",
      history: history.slice()
    });
    while (b !== 0) {
      const r = a % b;
      frames.push({
        key: "viz.gcd.decrease",
        vars: { a: a, b: b, r: r, nextA: b, nextB: r },
        a: a,
        b: b,
        remainder: r,
        phase: "decrease",
        history: history.slice()
      });
      a = b;
      b = r;
      history.push([a, b]);
    }
    frames.push({
      key: "viz.gcd.conquer",
      vars: { g: a, startA: startA, startB: startB },
      a: a,
      b: 0,
      remainder: 0,
      phase: "conquer",
      history: history.slice()
    });
    return frames;
  }

  function drawGcd(canvas, frame) {
    const view = fit(canvas);
    const ctx = view.ctx;
    const colors = palette();
    ctx.clearRect(0, 0, view.w, view.h);
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = colors.ink;
    ctx.font = "600 42px Segoe UI, sans-serif";
    ctx.fillText(String(frame.a), view.w * 0.3, 78);
    ctx.fillText(String(frame.b), view.w * 0.7, 78);
    ctx.font = "14px Segoe UI, sans-serif";
    ctx.fillStyle = colors.muted;
    ctx.fillText("a", view.w * 0.3, 112);
    ctx.fillText("b", view.w * 0.7, 112);
    ctx.font = "600 18px Segoe UI, sans-serif";
    if (frame.phase === "decrease") {
      ctx.fillStyle = colors.accent2;
      ctx.fillText(I18n.t("viz.gcd.mod", { r: frame.remainder }), view.w / 2, 156);
    } else if (frame.phase === "conquer") {
      ctx.fillStyle = colors.accent;
      ctx.fillText(I18n.t("viz.gcd.answer", { g: frame.a }), view.w / 2, 156);
    }
    const history = frame.history || [];
    let x = 16;
    const y = view.h - 36;
    ctx.font = "13px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    history.forEach(function (pair, index) {
      const label = pair[0] + ", " + pair[1];
      const width = ctx.measureText(label).width + 16;
      if (x + width > view.w - 12) return;
      ctx.fillStyle = index === history.length - 1 ? colors.mark : colors.bg;
      ctx.strokeStyle = index === history.length - 1 ? colors.accent : colors.line;
      roundRect(ctx, x, y - 12, width, 26, 99);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = colors.ink;
      ctx.fillText(label, x + 8, y + 1);
      x += width + 8;
    });
  }

  const builders = {
    sort: buildSort,
    hull: buildHull,
    minmax: buildMinMax,
    closest: buildClosest,
    insert: buildInsert,
    binary: buildBinary,
    gcd: buildGcd
  };
  const drawers = {
    sort: drawSort,
    hull: drawHull,
    minmax: drawMinMax,
    closest: drawClosest,
    insert: drawInsert,
    binary: drawBinary,
    gcd: drawGcd
  };

  function mount(stage) {
    const kind = stage.dataset.studio;
    const canvas = stage.querySelector("canvas");
    const caption = stage.querySelector(".caption");
    const stepNo = stage.querySelector(".step-no");
    const playBtn = stage.querySelector('[data-act="play"]');
    const sizeInput = stage.querySelector("[data-size]");
    const speedInput = stage.querySelector("[data-speed]");
    let seed = { sort: 11, hull: 29, minmax: 47, closest: 71, insert: 13, binary: 19, gcd: 23 }[kind] || 11;
    let gcdRandom = false;

    const player = makePlayer(canvas, caption, stepNo, playBtn, function () {
      if (kind === "gcd" && gcdRandom) return buildGcd(-1, seed);
      return builders[kind](Number(sizeInput.value), seed);
    }, drawers[kind]);

    stage.addEventListener("click", function (event) {
      const btn = event.target.closest("[data-act]");
      if (!btn || !stage.contains(btn)) return;
      const act = btn.dataset.act;
      if (act === "shuffle") {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        if (kind === "gcd") gcdRandom = true;
        player.rebuild();
      } else if (act === "play") player.toggle();
      else if (act === "step") player.step();
      else if (act === "reset") player.reset();
    });
    sizeInput.addEventListener("change", function () {
      gcdRandom = false;
      player.rebuild();
    });
    speedInput.addEventListener("input", function () { player.setSpeed(speedMs(speedInput.value)); });
    player.setSpeed(speedMs(speedInput.value));
    player.rebuild();
  }

  function init() {
    document.querySelectorAll(".stage[data-studio]").forEach(mount);
    if (typeof ResizeObserver === "function") {
      const observer = new ResizeObserver(function () {
        players.forEach(function (player) { player.redraw(); });
      });
      document.querySelectorAll(".stage canvas").forEach(function (canvas) { observer.observe(canvas); });
    }
  }

  function redraw() {
    players.forEach(function (player) { player.redraw(); });
  }

  root.Viz = { init: init, redraw: redraw };
})(typeof globalThis !== "undefined" ? globalThis : this);
