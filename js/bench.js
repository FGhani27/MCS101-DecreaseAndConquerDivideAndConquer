(function (root) {
  "use strict";

  const experiments = {
    sort: {
      sizes: [200, 500, 1000, 2000, 3500, 5000],
      make: function (n) { return Algos.randomInts(n, (n * 17 + 9) >>> 0); },
      dc: function (data) { return Algos.mergeSort(data); },
      base: function (data) { return Algos.insertionSort(data); },
      dcModel: function (n) { return n * Math.log2(n); },
      baseModel: function (n) { return n * n; }
    },
    hull: {
      sizes: [150, 300, 600, 1000, 1500],
      make: function (n) { return Algos.pointsOnCircle(n, (n * 13 + 5) >>> 0); },
      dc: function (data) { return Algos.convexHullDivide(data); },
      base: function (data) { return Algos.convexHullJarvis(data); },
      dcModel: function (n) { return n * Math.log2(n); },
      baseModel: function (n) { return n * n; }
    },
    closest: {
      sizes: [400, 800, 1400, 2200, 3200],
      make: function (n) { return Algos.pointsInSquare(n, (n * 19 + 3) >>> 0); },
      dc: function (data) { return Algos.closestPairDivide(data); },
      base: function (data) { return Algos.closestPairBrute(data); },
      dcModel: function (n) { return n * Math.log2(n); },
      baseModel: function (n) { return n * n; }
    },
    binary: {
      sizes: [4000, 16000, 60000, 200000, 600000],
      make: function (n) {
        const data = new Array(n);
        for (let i = 0; i < n; i++) data[i] = i;
        return data;
      },
      dc: function (data) { return Algos.binarySearch(data, data.length - 1); },
      base: function (data) { return Algos.linearSearch(data, data.length - 1); },
      dcModel: function (n) { return Math.log2(n); },
      baseModel: function (n) { return n; }
    },
    euclid: {
      sizes: [8000, 30000, 100000, 300000, 800000],
      make: function (n) { return [n, n - 1]; },
      dc: function (pair) { return Algos.gcdEuclid(pair[0], pair[1]); },
      base: function (pair) { return Algos.gcdSubtract(pair[0], pair[1]); },
      dcModel: function (n) { return Math.log2(n); },
      baseModel: function (n) { return n; }
    },
    minmax: {
      sizes: [8192, 16384, 32768, 65536, 131072],
      make: function (n) {
        const data = new Array(n);
        for (let i = 0; i < n; i++) data[i] = i;
        return data;
      },
      dc: function (data) { return Algos.minMaxDivide(data); },
      base: function (data) { return Algos.minMaxScan(data); },
      dcModel: function (n) { return n; },
      baseModel: function (n) { return n; }
    }
  };

  let current = "sort";
  let token = 0;
  let logY = false;
  let sink = 0;
  const cache = {};

  function $(id) { return document.getElementById(id); }

  function measure(fn) {
    sink = fn();
    let iters = 1;
    let elapsed = 0;
    while (iters < 262144) {
      const t0 = performance.now();
      for (let i = 0; i < iters; i++) sink = fn();
      elapsed = performance.now() - t0;
      if (elapsed >= 8) break;
      iters *= 2;
    }
    const samples = [];
    for (let round = 0; round < 3; round++) {
      const t0 = performance.now();
      for (let i = 0; i < iters; i++) sink = fn();
      samples.push((performance.now() - t0) / iters);
    }
    samples.sort(function (a, b) { return a - b; });
    return samples[1];
  }

  function fitGuide(points, model) {
    let num = 0;
    let den = 0;
    points.forEach(function (p) {
      const m = model(p.x);
      num += p.y * m;
      den += m * m;
    });
    const c = den ? num / den : 0;
    if (!points.length) return [];
    const min = points[0].x;
    const max = points[points.length - 1].x;
    const guide = [];
    for (let i = 0; i <= 28; i++) {
      const x = min + (max - min) * (i / 28);
      guide.push({ x: x, y: c * model(Math.max(x, 2)) });
    }
    return guide;
  }

  function palette() {
    const style = getComputedStyle(document.documentElement);
    return {
      dc: style.getPropertyValue("--accent").trim(),
      base: style.getPropertyValue("--accent-2").trim()
    };
  }

  function emptyModel() {
    return {
      yScale: logY ? "log" : "linear",
      yLabel: I18n.t("y.ms"),
      xLabel: I18n.t("x.n"),
      empty: I18n.t("lab.empty"),
      series: [],
      guides: []
    };
  }

  function timeModel(entry) {
    if (!entry) return emptyModel();
    const colors = palette();
    const exp = experiments[current];
    return {
      yScale: logY ? "log" : "linear",
      yLabel: I18n.t("y.ms"),
      xLabel: I18n.t("x.n"),
      empty: I18n.t("lab.empty"),
      series: [
        { name: I18n.t(current + ".dc"), color: colors.dc, points: entry.dc },
        { name: I18n.t(current + ".base"), color: colors.base, points: entry.base }
      ],
      guides: [
        { color: colors.dc, points: fitGuide(entry.dc, exp.dcModel) },
        { color: colors.base, points: fitGuide(entry.base, exp.baseModel) }
      ]
    };
  }

  function cmpModel(entry) {
    if (!entry) return null;
    const colors = palette();
    return {
      yScale: "linear",
      yLabel: I18n.t("y.cmp"),
      xLabel: I18n.t("x.n"),
      empty: I18n.t("lab.empty"),
      series: [
        { name: I18n.t("minmax.cmpDc"), color: colors.dc, points: entry.dcCmp },
        { name: I18n.t("minmax.cmpBase"), color: colors.base, points: entry.baseCmp }
      ],
      guides: []
    };
  }

  function draw() {
    const entry = cache[current];
    Charts.draw($("chart"), entry ? timeModel(entry) : emptyModel());
    const wrap = $("cmp-wrap");
    if (current === "minmax" && entry && entry.dcCmp.length) {
      wrap.hidden = false;
      Charts.draw($("chart-cmp"), cmpModel(entry));
    } else {
      wrap.hidden = true;
    }
  }

  function formatMs(value) {
    if (value < 0.01) return value.toExponential(1);
    if (value < 10) return value.toFixed(3);
    if (value < 100) return value.toFixed(2);
    return value.toFixed(1);
  }

  function formatRatio(base, dc) {
    if (!(dc > 0)) return "—";
    const ratio = base / dc;
    return ratio >= 10 ? ratio.toFixed(1) : ratio.toFixed(2);
  }

  function renderTable() {
    const entry = cache[current];
    const table = $("lab-table");
    const rows = entry ? entry.rows : [];
    const head = current === "minmax"
      ? [I18n.t("lab.col.n"), I18n.t("lab.col.dc"), I18n.t("lab.col.base"), I18n.t("lab.col.ratio"), I18n.t("lab.col.dcCmp"), I18n.t("lab.col.baseCmp")]
      : [I18n.t("lab.col.n"), I18n.t("lab.col.dc"), I18n.t("lab.col.base"), I18n.t("lab.col.ratio")];
    let html = "<thead><tr>" + head.map(function (cell) { return "<th>" + cell + "</th>"; }).join("") + "</tr></thead><tbody>";
    if (!rows.length) {
      html += '<tr><td colspan="' + head.length + '">' + I18n.t("lab.noData") + "</td></tr>";
    } else {
      rows.forEach(function (row) {
        html += "<tr><td class=\"num\">" + row.n.toLocaleString(I18n.lang() === "en" ? "en-US" : "id-ID") + "</td>";
        html += '<td class="num">' + formatMs(row.dc) + "</td>";
        html += '<td class="num">' + formatMs(row.base) + "</td>";
        html += '<td class="num">' + formatRatio(row.base, row.dc) + "</td>";
        if (current === "minmax") {
          html += '<td class="num">' + row.dcCmp.toLocaleString(I18n.lang() === "en" ? "en-US" : "id-ID") + "</td>";
          html += '<td class="num">' + row.baseCmp.toLocaleString(I18n.lang() === "en" ? "en-US" : "id-ID") + "</td>";
        }
        html += "</tr>";
      });
    }
    html += "</tbody>";
    table.innerHTML = html;
  }

  function renderLegend() {
    const items = [
      { key: current + ".dc", dash: false, swatch: "accent" },
      { key: current + ".base", dash: false, swatch: "accent-2" },
      { key: current + ".dcTheory", dash: true, swatch: "accent" },
      { key: current + ".baseTheory", dash: true, swatch: "accent-2" }
    ];
    $("legend").innerHTML = items.map(function (item) {
      return '<li class="' + (item.dash ? "is-dashed" : "") + '"><i class="swatch swatch-' + item.swatch + '"></i>' + I18n.t(item.key) + "</li>";
    }).join("");
  }

  function showExperiment(name) {
    current = name;
    document.querySelectorAll("[data-exp]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.dataset.exp === name));
    });
    document.querySelectorAll("[data-exp-panel]").forEach(function (panel) {
      panel.classList.toggle("is-active", panel.dataset.expPanel === name);
    });
    renderLegend();
    renderTable();
    const entry = cache[current];
    setStatus(entry && entry.status ? entry.status : { key: "lab.empty", vars: {} }, false);
    const progress = $("lab-progress");
    progress.hidden = true;
    draw();
  }

  function setStatus(status, busy) {
    if (!cache[current]) cache[current] = blankEntry();
    cache[current].status = status;
    $("lab-status").textContent = I18n.t(status.key, status.vars || {});
    $("lab-run").disabled = busy;
    $("lab-stop").disabled = !busy;
  }

  function blankEntry() {
    return { dc: [], base: [], dcCmp: [], baseCmp: [], rows: [], status: { key: "lab.empty", vars: {} } };
  }

  function yieldToBrowser() {
    return new Promise(function (resolve) { setTimeout(resolve, 30); });
  }

  async function run() {
    const my = ++token;
    const exp = experiments[current];
    cache[current] = blankEntry();
    const entry = cache[current];
    renderTable();
    draw();
    const progress = $("lab-progress");
    progress.hidden = false;
    $("lab-progress-bar").style.width = "0%";

    for (let index = 0; index < exp.sizes.length; index++) {
      if (my !== token) return;
      const n = exp.sizes[index];
      setStatus({ key: "lab.running", vars: { n: n.toLocaleString(I18n.lang() === "en" ? "en-US" : "id-ID"), index: index + 1, total: exp.sizes.length } }, true);
      $("lab-progress-bar").style.width = ((index / exp.sizes.length) * 100) + "%";
      await yieldToBrowser();
      if (my !== token) return;
      const data = exp.make(n);
      const dcTime = measure(function () { return exp.dc(data); });
      if (my !== token) return;
      await yieldToBrowser();
      const baseTime = measure(function () { return exp.base(data); });
      if (my !== token) return;
      const row = { n: n, dc: dcTime, base: baseTime };
      if (current === "minmax") {
        row.dcCmp = Algos.minMaxDivide(data).comparisons;
        row.baseCmp = Algos.minMaxScan(data).comparisons;
        entry.dcCmp.push({ x: n, y: row.dcCmp });
        entry.baseCmp.push({ x: n, y: row.baseCmp });
      }
      entry.dc.push({ x: n, y: dcTime });
      entry.base.push({ x: n, y: baseTime });
      entry.rows.push(row);
      renderTable();
      draw();
      await yieldToBrowser();
    }
    if (my !== token) return;
    $("lab-progress-bar").style.width = "100%";
    setStatus({ key: "lab.done", vars: {} }, false);
    progress.hidden = true;
  }

  function stop() {
    const running = $("lab-stop") && !$("lab-stop").disabled;
    token += 1;
    if (running) setStatus({ key: "lab.stopped", vars: {} }, false);
    else if ($("lab-run")) {
      $("lab-run").disabled = false;
      $("lab-stop").disabled = true;
    }
    const progress = $("lab-progress");
    if (progress) progress.hidden = true;
  }

  function bindTip(canvas) {
    const tip = $("chart-tip");
    const stack = $("chart-stack");
    canvas.addEventListener("mousemove", function (event) {
      const rect = canvas.getBoundingClientRect();
      const mx = event.clientX - rect.left;
      const my = event.clientY - rect.top;
      const hits = canvas._chartHits || [];
      let best = null;
      let bestD = 16;
      hits.forEach(function (hit) {
        const d = Math.hypot(hit.x - mx, hit.y - my);
        if (d < bestD) { best = hit; bestD = d; }
      });
      if (!best) {
        tip.hidden = true;
        return;
      }
      tip.hidden = false;
      tip.textContent = best.text;
      const wrap = stack.getBoundingClientRect();
      const left = event.clientX - wrap.left + 14;
      const top = event.clientY - wrap.top - 36;
      tip.style.left = Math.min(wrap.width - 12, Math.max(8, left)) + "px";
      tip.style.top = Math.max(8, top) + "px";
    });
    canvas.addEventListener("mouseleave", function () { tip.hidden = true; });
  }

  function init() {
    document.querySelectorAll("[data-exp]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (btn.dataset.exp === current) return;
        stop();
        showExperiment(btn.dataset.exp);
      });
    });
    $("lab-run").addEventListener("click", function () { run(); });
    $("lab-stop").addEventListener("click", stop);
    $("log-scale").addEventListener("change", function (event) {
      logY = event.target.checked;
      draw();
    });
    bindTip($("chart"));
    bindTip($("chart-cmp"));
    if (typeof ResizeObserver === "function") {
      const observer = new ResizeObserver(function () { draw(); });
      observer.observe($("chart").parentElement);
      observer.observe($("cmp-wrap"));
    }
    showExperiment("sort");
  }

  function refresh() {
    renderLegend();
    renderTable();
    const entry = cache[current];
    if (entry && entry.status) $("lab-status").textContent = I18n.t(entry.status.key, entry.status.vars || {});
    draw();
  }

  root.Bench = { init: init, refresh: refresh };
})(typeof globalThis !== "undefined" ? globalThis : this);
