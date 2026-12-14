(() => {
  const key = "portfolio-theme";
  const panel = document.querySelector("#site-preferences");
  if (!panel) return;
  const options = [...panel.querySelectorAll("[data-palette]")];
  const groups = [...panel.querySelectorAll("[data-palette-group]")];
  const palettePanels = [...panel.querySelectorAll("[data-palette-panel]")];
  const languages = [...panel.querySelectorAll("[data-language]")];
  const languageKey = "portfolio-language";
  const originals = new WeakMap();
  const attributes = new WeakMap();
  const french = window.PORTFOLIO_FR || {};
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const themes = new Set(options.map((option) => option.dataset.palette));
  let saved;
  let language = "en";

  try {
    saved = localStorage.getItem(key);
    if (saved === "patina") saved = "fallout";
    if (saved === "ivory") saved = "cuphead";
    if (localStorage.getItem(languageKey) === "fr") language = "fr";
  } catch {
    // The theme still works when browser storage is disabled.
  }

  function applyTheme(theme) {
    document.body.dataset.theme = theme;
    for (const option of options) {
      const selected = option.dataset.palette === theme;
      option.setAttribute("aria-pressed", String(selected));
      if (selected) showGroup(option.closest("[data-palette-panel]").dataset.palettePanel);
    }
  }

  function showGroup(group) {
    for (const button of groups) {
      button.setAttribute("aria-pressed", String(button.dataset.paletteGroup === group));
    }
    for (const section of palettePanels) {
      section.hidden = section.dataset.palettePanel !== group;
    }
  }

  for (const button of groups) {
    button.addEventListener("click", () => showGroup(button.dataset.paletteGroup));
  }

  applyTheme(themes.has(saved) ? saved : "indigo");

  function translate(value) {
    if (language !== "fr") return value;
    const key = value.replace(/\s+/g, " ").trim();
    let translated = french[key];
    if (!translated && key.includes(" / ")) {
      translated = key.split(" / ").map((part) => french[part] || part).join(" / ");
    }
    if (!translated && key.startsWith("Open ")) {
      const title = key.slice(5);
      translated = "Ouvrir " + (french[title] || title);
    }
    return translated ? value.replace(/\S[\s\S]*\S|\S/, translated) : value;
  }

  function applyLanguage() {
    document.documentElement.lang = language;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement.closest("script, style, [data-language]")) continue;
      if (!originals.has(node)) originals.set(node, node.data);
      node.data = translate(originals.get(node));
    }
    for (const element of document.querySelectorAll("[aria-label], img[alt]")) {
      if (!attributes.has(element)) {
        attributes.set(element, ["aria-label", "alt"].map((name) => [name, element.getAttribute(name)]));
      }
      for (const [name, value] of attributes.get(element)) {
        if (value !== null) element.setAttribute(name, translate(value));
      }
    }
    const page = document.body.dataset.page;
    const name = document.querySelector(".brand [data-name]")?.textContent.trim() || "Yanis Essayh";
    document.title = page === "Home"
      ? name + " · " + translate("Game Developer")
      : translate(page) + " · " + name;
    for (const option of languages) {
      option.setAttribute("aria-pressed", String(option.dataset.language === language));
    }
  }

  let languageAnimation;
  for (const option of languages) {
    option.addEventListener("click", async () => {
      const next = option.dataset.language;
      if (next === language) return;
      language = next;
      try { localStorage.setItem(languageKey, language); } catch {}
      languageAnimation?.cancel();
      if (motion.matches) {
        languageAnimation = panel.animate([{ opacity: 1 }, { opacity: 0.45 }], { duration: 110, fill: "forwards" });
        try { await languageAnimation.finished; } catch { return; }
        languageAnimation.cancel();
      }
      applyLanguage();
      if (motion.matches) {
        languageAnimation = panel.animate([{ opacity: 0.45 }, { opacity: 1 }], 200);
        document.querySelector("main")?.animate([{ opacity: 0.55 }, { opacity: 1 }], 270);
      }
    });
  }

  function animatePage() {
    if (!motion.matches) return;
    const arrivals = {
      Home: "translateY(10px)",
      About: "translateX(-18px)",
      Projects: "translateY(20px)",
      Contact: "scale(.975)",
    };
    const from = arrivals[document.body.dataset.page] || "none";
    document.querySelector("main")?.animate(
      [{ opacity: 0.45, transform: from }, { opacity: 1, transform: "none" }],
      { duration: 340, easing: "cubic-bezier(.2,.75,.25,1)" },
    );
  }

  document.addEventListener("DOMContentLoaded", () => {
    applyLanguage();
    if (document.body.dataset.page !== "Home") animatePage();
  }, { once: true });

  document.addEventListener("portfolio:route", () => {
    applyLanguage();
    animatePage();
  });

  for (const option of options) {
    option.addEventListener("click", () => {
      const theme = option.dataset.palette;
      applyTheme(theme);
      try {
        localStorage.setItem(key, theme);
      } catch {
        // Keep the selected theme for this page.
      }
    });
  }

  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-open-preferences]")) panel.showModal();
  });
})();
