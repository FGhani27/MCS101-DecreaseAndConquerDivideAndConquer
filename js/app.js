(function () {
  "use strict";

  function applyTheme(theme) {
    const next = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("dac-theme", next); } catch (err) { /* ignore quota */ }
    if (window.Viz) Viz.redraw();
    if (window.Bench) Bench.refresh();
  }

  function applyLang(lang) {
    const next = lang === "en" ? "en" : "id";
    document.documentElement.lang = next;
    try { localStorage.setItem("dac-lang", next); } catch (err) { /* ignore quota */ }
    document.querySelectorAll("[data-set-lang]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.dataset.setLang === next));
    });
    const nav = document.querySelector(".site-header .nav");
    const sub = document.querySelector(".subnav");
    if (nav) nav.setAttribute("aria-label", next === "en" ? "Sections" : "Bagian");
    if (sub) sub.setAttribute("aria-label", next === "en" ? "Applications" : "Penerapan");
    document.querySelectorAll("canvas[data-label-id]").forEach(function (canvas) {
      canvas.setAttribute("aria-label", next === "en" ? canvas.dataset.labelEn : canvas.dataset.labelId);
    });
    if (window.Viz) Viz.redraw();
    if (window.Bench) Bench.refresh();
  }

  function resetWizard() {
    document.querySelectorAll("[data-wiz-step]").forEach(function (el) {
      el.hidden = el.dataset.wizStep !== "1";
    });
    document.querySelectorAll("[data-wiz-result]").forEach(function (el) { el.hidden = true; });
  }

  function showWizard(choice) {
    document.querySelectorAll("[data-wiz-step]").forEach(function (el) { el.hidden = true; });
    document.querySelectorAll("[data-wiz-result]").forEach(function (el) {
      el.hidden = el.dataset.wizResult !== choice;
    });
  }

  function initWizard() {
    const wizard = document.getElementById("wizard");
    wizard.addEventListener("click", function (event) {
      const btn = event.target.closest("[data-wiz]");
      if (!btn) return;
      const choice = btn.dataset.wiz;
      if (choice === "one") {
        document.querySelector('[data-wiz-step="1"]').hidden = true;
        document.querySelector('[data-wiz-step="2"]').hidden = false;
        return;
      }
      if (choice === "back" || choice === "again") {
        resetWizard();
        return;
      }
      showWizard(choice);
    });
  }

  document.getElementById("theme-btn").addEventListener("click", function () {
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  });
  document.querySelectorAll("[data-set-lang]").forEach(function (btn) {
    btn.addEventListener("click", function () { applyLang(btn.dataset.setLang); });
  });

  initWizard();
  applyLang(document.documentElement.lang || "id");
  Viz.init();
  Bench.init();
})();
