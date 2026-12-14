(() => {
  const key = "portfolio-theme";
  const panel = document.querySelector("#site-preferences");
  const options = [...document.querySelectorAll("[data-palette]")];
  const groups = [...document.querySelectorAll("[data-palette-group]")];
  const palettePanels = [...document.querySelectorAll("[data-palette-panel]")];
  const languages = [...document.querySelectorAll("[data-language]")];
  const languageKey = "portfolio-language";
  const originals = new WeakMap();
  const attributes = new WeakMap();
  const dictionaries = {
    fr: window.PORTFOLIO_FR,
    es: window.PORTFOLIO_ES,
    ja: window.PORTFOLIO_JA,
    ru: window.PORTFOLIO_RU,
    ar: window.PORTFOLIO_AR,
  };
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const themes = new Set(options.map((option) => option.dataset.palette));
  let saved;
  let language = "en";

  try {
    saved = localStorage.getItem(key);
    if (saved === "patina") saved = "fallout";
    if (saved === "ivory") saved = "cuphead";
    const preferred = localStorage.getItem(languageKey);
    if (Object.hasOwn(dictionaries, preferred)) language = preferred;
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
    const dictionary = dictionaries[language];
    if (!dictionary) return value;
    const key = value.replace(/\s+/g, " ").trim();
    let translated = Object.hasOwn(dictionary, key) ? dictionary[key] : undefined;
    if (!translated && key.includes(" / ")) {
      translated = key.split(" / ").map((part) => translate(part)).join(" / ");
    }
    if (!translated && key.startsWith("Open ")) {
      const title = key.slice(5);
      const localizedTitle = translate(title);
      translated = language === "ja" ? localizedTitle + "を開く"
        : ({ es: "Abrir ", fr: "Ouvrir ", ru: "Открыть ", ar: "فتح " })[language] + localizedTitle;
    }
    return translated ? value.replace(/\S[\s\S]*\S|\S/, translated) : value;
  }

  function applyLanguage() {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement.closest("script, style, [data-language], [data-contact-status]")) continue;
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
      : translate(page || "Résumé") + " · " + name;
    for (const status of document.querySelectorAll("[data-contact-status]")) {
      status.textContent = translate(status.dataset.contactStatus);
    }
    for (const option of languages) {
      option.setAttribute("aria-pressed", String(option.dataset.language === language));
    }
  }
  window.translatePortfolioText = translate;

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

  document.addEventListener("DOMContentLoaded", applyLanguage, { once: true });
  document.addEventListener("portfolio:route", applyLanguage);
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    try {
      const preferred = localStorage.getItem(languageKey);
      language = Object.hasOwn(dictionaries, preferred) ? preferred : "en";
    } catch {}
    applyLanguage();
  });

  for (const option of options) {
    option.addEventListener("click", () => {
      const theme = option.dataset.palette;
      if (theme === document.body.dataset.theme) return;
      applyTheme(theme);
      document.dispatchEvent(new Event("portfolio:palette-change"));
      try {
        localStorage.setItem(key, theme);
      } catch {
        // Keep the selected theme for this page.
      }
    });
  }

  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-open-preferences]")) panel?.showModal();
  });
})();
