(function (root) {
  "use strict";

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

  function cssColor(name, fallback) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return value || fallback;
  }

  function withAlpha(hex, alpha) {
    if (!hex || hex.charAt(0) !== "#" || (hex.length !== 7 && hex.length !== 4)) {
      return hex;
    }
    let r;
    let g;
    let b;
    if (hex.length === 4) {
      r = parseInt(hex.charAt(1) + hex.charAt(1), 16);
      g = parseInt(hex.charAt(2) + hex.charAt(2), 16);
      b = parseInt(hex.charAt(3) + hex.charAt(3), 16);
    } else {
      const n = parseInt(hex.slice(1), 16);
      r = (n >> 16) & 255;
      g = (n >> 8) & 255;
      b = n & 255;
    }
    return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
  }

  function niceStep(span, count) {
    if (!(span > 0) || !isFinite(span)) return 1;
    const rough = span / Math.max(1, count);
    const mag = Math.pow(10, Math.floor(Math.log10(rough)));
    const residual = rough / mag;
    if (residual >= 7) return 10 * mag;
    if (residual >= 3) return 5 * mag;
    if (residual >= 1.5) return 2 * mag;
    return mag;
  }

  function draw(canvas, config) {
    const box = fit(canvas);
    const ctx = box.ctx;
    const w = box.w;
    const h = box.h;
    const ink = cssColor("--ink", "#1a1916");
    const muted = cssColor("--muted", "#5c574e");
    const line = cssColor("--line", "#e0dbd0");
    const bg = cssColor("--bg-elev", "#fff");
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const series = (config && config.series) || [];
    const guides = (config && config.guides) || [];
    const hasPoints = series.some(function (item) { return item.points && item.points.length; })
      || guides.some(function (item) { return item.points && item.points.length; });

    if (!hasPoints) {
      ctx.fillStyle = muted;
      ctx.font = "15px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      wrapText(ctx, (config && config.empty) || "", w / 2, h / 2, Math.max(120, w - 48));
      canvas._chartHits = [];
      return;
    }

    const pad = { l: 58, r: 16, t: 16, b: 36 };
    const all = [];
    series.forEach(function (item) { (item.points || []).forEach(function (p) { all.push(p); }); });
    guides.forEach(function (item) { (item.points || []).forEach(function (p) { all.push(p); }); });

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    all.forEach(function (p) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });
    if (minX === maxX) { minX -= 1; maxX += 1; }
    const log = config.yScale === "log";
    if (log) {
      const positive = all.map(function (p) { return p.y; }).filter(function (y) { return y > 0; });
      minY = Math.min.apply(null, positive) / 1.6;
      maxY = Math.max.apply(null, positive) * 1.35;
      if (!(minY > 0)) minY = 0.001;
      if (maxY <= minY) maxY = minY * 10;
    } else {
      minY = 0;
      if (maxY <= 0) maxY = 1;
      maxY *= 1.08;
    }

    function xMap(x) {
      const t = (x - minX) / (maxX - minX);
      return pad.l + t * (w - pad.l - pad.r);
    }
    function yMap(y) {
      const value = log ? Math.max(y, minY) : y;
      const t = log
        ? (Math.log10(value) - Math.log10(minY)) / (Math.log10(maxY) - Math.log10(minY))
        : (value - minY) / (maxY - minY);
      return h - pad.b - t * (h - pad.t - pad.b);
    }

    ctx.font = "12px Segoe UI, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 1;
    const yTicks = log ? logTicks(minY, maxY) : linearTicks(minY, maxY, 5);
    yTicks.forEach(function (tick) {
      const y = yMap(tick);
      ctx.strokeStyle = line;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(w - pad.r, y);
      ctx.stroke();
      ctx.fillStyle = muted;
      ctx.fillText(formatTick(tick), pad.l - 8, y);
    });

    const xTicks = (series[0] && series[0].points ? series[0].points : []).map(function (p) { return p.x; });
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    xTicks.forEach(function (x) {
      ctx.fillStyle = muted;
      ctx.fillText(String(x), xMap(x), h - pad.b + 8);
    });
    ctx.fillText((config && config.xLabel) || "n", w - pad.r, h - 14);

    function strokePath(points, color, width, dash) {
      if (!points || points.length === 0) return;
      ctx.save();
      ctx.beginPath();
      points.forEach(function (p, index) {
        const x = xMap(p.x);
        const y = yMap(p.y);
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash ? [5, 4] : []);
      ctx.stroke();
      ctx.restore();
    }

    guides.forEach(function (guide) {
      strokePath(guide.points, withAlpha(guide.color, 0.85), 1.5, true);
    });

    const hits = [];
    series.forEach(function (item) {
      strokePath(item.points, item.color, 2.25, false);
      (item.points || []).forEach(function (p) {
        const x = xMap(p.x);
        const y = yMap(p.y);
        ctx.beginPath();
        ctx.fillStyle = bg;
        ctx.strokeStyle = item.color;
        ctx.lineWidth = 2;
        ctx.arc(x, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        hits.push({
          x: x,
          y: y,
          text: item.name + "   n = " + p.x + "   " + formatTick(p.y) + " " + (config.yLabel || "")
        });
      });
    });
    canvas._chartHits = hits;
  }

  function linearTicks(min, max, count) {
    const step = niceStep(max - min, count);
    const start = Math.ceil(min / step) * step;
    const ticks = [];
    for (let value = start; value <= max + step * 0.001 && ticks.length < 8; value += step) {
      ticks.push(value);
    }
    if (!ticks.length) ticks.push(min);
    return ticks;
  }

  function logTicks(min, max) {
    const ticks = [];
    const start = Math.floor(Math.log10(min));
    const end = Math.ceil(Math.log10(max));
    for (let exp = start; exp <= end; exp++) {
      [1, 2, 5].forEach(function (mult) {
        const value = mult * Math.pow(10, exp);
        if (value >= min * 0.999 && value <= max * 1.001) ticks.push(value);
      });
    }
    return ticks.length ? ticks : [min, max];
  }

  function formatTick(value) {
    const abs = Math.abs(value);
    if (abs >= 1000) {
      return Math.round(value).toLocaleString(I18n.lang() === "en" ? "en-US" : "id-ID");
    }
    if (abs >= 10) return String(Math.round(value * 10) / 10);
    if (abs >= 1) return (Math.round(value * 100) / 100).toString();
    if (abs === 0) return "0";
    return value.toExponential(0);
  }

  function wrapText(ctx, text, x, y, maxWidth) {
    const words = String(text).split(" ");
    const lines = [];
    let line = "";
    words.forEach(function (word) {
      const trial = line ? line + " " + word : word;
      if (ctx.measureText(trial).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = trial;
      }
    });
    if (line) lines.push(line);
    const start = y - ((lines.length - 1) * 18) / 2;
    lines.forEach(function (item, index) {
      ctx.fillText(item, x, start + index * 18);
    });
  }

  root.Charts = { draw: draw, formatTick: formatTick };
})(typeof globalThis !== "undefined" ? globalThis : this);
