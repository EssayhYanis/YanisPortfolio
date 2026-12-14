(() => {
  "use strict";
  const profile = window.PORTFOLIO || {};
  if (profile.name && profile.name.trim()) {
    document.querySelectorAll("[data-name]").forEach((node) => {
      node.textContent = profile.name.trim();
    });
    document.title =
      document.body.dataset.page === "Home"
        ? `${profile.name.trim()} · Game Developer`
        : `${document.body.dataset.page || "Portfolio"} · ${profile.name.trim()}`;
  }
  const safeLink = (value, allowLocal = false) => {
    if (typeof value !== "string" || !value.trim()) return null;
    const input = value.trim();
    if (
      allowLocal &&
      !/^[a-z][a-z\d+.-]*:/i.test(input) &&
      !input.startsWith("//") &&
      !input.startsWith("/") &&
      !input.includes("..") &&
      !input.includes("\\")
    )
      return input;
    try {
      const url = new URL(input);
      return url.protocol === "https:" || url.protocol === "http:"
        ? url.href
        : null;
    } catch {
      return null;
    }
  };
  const makeLink = (label, href) => {
    const link = document.createElement("a");
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = label;
    const arrow = document.createElement("span");
    arrow.textContent = "↗";
    arrow.setAttribute("aria-hidden", "true");
    link.append(arrow);
    return link;
  };
  const contacts = document.querySelector("#contact-links");
  const links = [];
  for (const [key, label] of [
    ["resume", "Résumé"],
    ["github", "GitHub"],
    ["linkedin", "LinkedIn"],
    ["youtube", "YouTube"],
    ["itch", "itch.io"],
  ]) {
    const href = safeLink(profile[key], key === "resume");
    if (href) links.push([label, href, key]);
  }
  function renderContacts(container) {
    if (!container || !links.length) return;
    container.replaceChildren(...links.map(([label, href, key]) => {
      const link = makeLink(label, href);
      if (key === "resume") {
        link.className = "resume-link";
      }
      return link;
    }));
  }
  renderContacts(contacts);

  function prepareContactForm() {
    const form = document.querySelector("#contact-form");
    if (!form) return;
    form.hidden = false;
    const message = () => {
      const fields = new FormData(form);
      const name = fields.get("name").trim();
      const email = fields.get("email").trim();
      const body = fields.get("message").trim();
      return `${body}\n\n${name}\n${email}`;
    };
    const sendButton = form.querySelector('button[type="submit"]');
    const status = form.querySelector("[role=status]");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (sendButton.disabled) return;
      const french = document.documentElement.lang === "fr";
      const fields = new FormData(form);
      sendButton.disabled = true;
      status.textContent = french ? "Envoi en cours…" : "Sending…";
      try {
        const response = await fetch(form.action, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: fields,
        });
        const result = await response.json();
        if (!response.ok || ![true, "true"].includes(result.success) || /activat|confirm your email/i.test(result.message || "")) {
          throw new Error("Message delivery was not confirmed.");
        }
        form.reset();
        status.textContent = french ? "Message envoyé." : "Message sent.";
      } catch {
        status.textContent = french
          ? "L’envoi n’a pas été confirmé. Réessayez ou copiez votre message."
          : "Delivery couldn’t be confirmed. Try again or copy your message.";
      } finally {
        sendButton.disabled = false;
      }
    });
    form.querySelector("[data-copy-message]").addEventListener("click", async () => {
      if (!form.reportValidity()) return;
      const french = document.documentElement.lang === "fr";
      try {
        await navigator.clipboard.writeText(message());
        status.textContent = french ? "Message copié." : "Message copied.";
      } catch {
        status.textContent = french ? "Copiez le texte manuellement." : "Copy the text manually.";
      }
    });
  }
  prepareContactForm();
  const capstone = profile.capstone || {};
  function renderCapstoneLinks() {
    const projectLinks = document.querySelector("#capstone-links");
    if (!projectLinks) return;
    const buttons = [
      ["projectUrl", "View on Steam"],
      ["videoUrl", "Watch gameplay"],
    ].flatMap(([key, label]) => {
      const href = safeLink(capstone[key]);
      if (!href) return [];
      const link = makeLink(label, href);
      link.className = "button";
      if (key === "projectUrl") link.classList.add("steam-button");
      return [link];
    });
    if (buttons.length) projectLinks.replaceChildren(...buttons);
  }
  renderCapstoneLinks();
  const imageUrl = safeLink(capstone.image, true);
  if (
    imageUrl &&
    capstone.imageAlt &&
    document.querySelector("#capstone-image")
  ) {
    const image = document.querySelector("#capstone-image");
    image.addEventListener("load", () => {
      document.querySelector("#capstone-media").hidden = false;
    });
    image.src = imageUrl;
    image.alt = capstone.imageAlt;
    document.querySelector("#capstone-caption").textContent =
      capstone.imageCaption || "";
  }
  const portrait = profile.portrait || {};
  const portraitImage = document.querySelector("#portrait-image");
  const portraitUrl = safeLink(portrait.image, true);
  if (portraitImage && portraitUrl && portrait.alt) {
    portraitImage.addEventListener("load", () => {
      document.querySelector("#portrait").hidden = false;
    });
    portraitImage.src = portraitUrl;
    portraitImage.alt = portrait.alt;
    document.querySelector("#portrait-caption").textContent =
      portrait.caption || "";
  }
  // Preserve links shared before the site was split into separate pages.
  if (document.body.dataset.page === "Home") {
    const target = location.hash.slice(1);
    const routes = {
      about: "about.html",
      skills: "about.html#skills",
      contact: "contact.html",
      projects: "projects.html",
      "blood-and-lineage": "projects.html#blood-and-lineage",
      networking: "projects.html#networking",
      programming: "projects.html#programming",
      "design-art": "projects.html#design-art",
    };
    if (routes[target]) location.replace(routes[target]);
  }

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  if (!reducedMotion && finePointer) {
    const canvas = document.createElement("canvas");
    canvas.className = "ambient-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.prepend(canvas);

    const context = canvas.getContext("2d");
    const pointer = { x: 0, y: 0, active: false };
    const particles = [];
    const ripples = [];
    let width = 0;
    let height = 0;
    let pixelRatio = 1;

    const resetCanvas = () => {
      width = document.documentElement.clientWidth;
      height = window.innerHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      particles.length = 0;
      const count = Math.min(54, Math.max(28, Math.round(width / 28)));
      for (let index = 0; index < count; index += 1) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        particles.push({
          x,
          y,
          homeX: x,
          homeY: y,
          vx: (Math.random() - 0.5) * 0.12,
          vy: (Math.random() - 0.5) * 0.12,
          size: Math.random() * 1.3 + 0.7,
          color: Math.random() > 0.72 ? "92, 207, 191" : "241, 145, 99",
        });
      }
    };

    const drawFrame = () => {
      context.clearRect(0, 0, width, height);

      particles.forEach((particle, index) => {
        if (pointer.active) {
          const dx = particle.x - pointer.x;
          const dy = particle.y - pointer.y;
          const distance = Math.hypot(dx, dy) || 1;
          if (distance < 135) {
            const force = (135 - distance) / 135;
            particle.vx += (dx / distance) * force * 0.16;
            particle.vy += (dy / distance) * force * 0.16;
          }
        }

        particle.vx += (particle.homeX - particle.x) * 0.00015;
        particle.vy += (particle.homeY - particle.y) * 0.00015;
        particle.vx *= 0.982;
        particle.vy *= 0.982;
        particle.x += particle.vx;
        particle.y += particle.vy;

        context.beginPath();
        context.fillStyle = `rgba(${particle.color}, 0.24)`;
        context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        context.fill();

        for (let next = index + 1; next < particles.length; next += 1) {
          const other = particles[next];
          const distance = Math.hypot(
            particle.x - other.x,
            particle.y - other.y,
          );
          if (distance < 95) {
            context.beginPath();
            context.strokeStyle = `rgba(170, 180, 192, ${
              (1 - distance / 95) * 0.07
            })`;
            context.moveTo(particle.x, particle.y);
            context.lineTo(other.x, other.y);
            context.stroke();
          }
        }
      });

      for (let index = ripples.length - 1; index >= 0; index -= 1) {
        const ripple = ripples[index];
        ripple.radius += 2.2;
        ripple.alpha -= 0.018;
        context.beginPath();
        context.strokeStyle = `rgba(241, 145, 99, ${ripple.alpha})`;
        context.lineWidth = 1;
        context.arc(ripple.x, ripple.y, ripple.radius, 0, Math.PI * 2);
        context.stroke();
        if (ripple.alpha <= 0) ripples.splice(index, 1);
      }

      window.requestAnimationFrame(drawFrame);
    };

    window.addEventListener("resize", resetCanvas, { passive: true });
    window.addEventListener(
      "pointermove",
      (event) => {
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        pointer.active = true;
      },
      { passive: true },
    );
    document.documentElement.addEventListener("mouseleave", () => {
      pointer.active = false;
    });
    window.addEventListener("pointerdown", (event) => {
      if (event.button === 0)
        ripples.push({
          x: event.clientX,
          y: event.clientY,
          radius: 8,
          alpha: 0.34,
        });
    });
    resetCanvas();
    drawFrame();
  }

  const loadScript = (source) =>
    new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = source;
      script.addEventListener("load", resolve, { once: true });
      script.addEventListener("error", reject, { once: true });
      document.head.append(script);
    });

  const prepareProjectGallery = async () => {
    if (!document.querySelector("#college-media-grid")) return;
    if (!Array.isArray(window.COLLEGE_MEDIA))
      await loadScript("project-media.js?v=20261214");
    if (typeof window.renderCollegeGallery !== "function")
      await loadScript("project-gallery.js?v=20261214-2");
    window.renderCollegeGallery?.();
  };

  const hydrateRoutedPage = async () => {
    document.querySelectorAll("[data-name]").forEach((node) => {
      node.textContent = profile.name?.trim() || "Yanis Essayh";
    });

    renderContacts(document.querySelector("#contact-links"));
    prepareContactForm();

    renderCapstoneLinks();

    const routedCapstoneImage = document.querySelector("#capstone-image");
    if (routedCapstoneImage && imageUrl && capstone.imageAlt) {
      const revealCapstone = () => {
        document.querySelector("#capstone-media")?.removeAttribute("hidden");
      };
      routedCapstoneImage.addEventListener("load", revealCapstone, {
        once: true,
      });
      routedCapstoneImage.src = imageUrl;
      routedCapstoneImage.alt = capstone.imageAlt;
      document.querySelector("#capstone-caption").textContent =
        capstone.imageCaption || "";
      if (routedCapstoneImage.complete) revealCapstone();
    }

    const routedPortrait = document.querySelector("#portrait-image");
    if (routedPortrait && portraitUrl && portrait.alt) {
      const revealPortrait = () => {
        document.querySelector("#portrait")?.removeAttribute("hidden");
      };
      routedPortrait.addEventListener("load", revealPortrait, { once: true });
      routedPortrait.src = portraitUrl;
      routedPortrait.alt = portrait.alt;
      document.querySelector("#portrait-caption").textContent =
        portrait.caption || "";
      if (routedPortrait.complete) revealPortrait();
    }

    await prepareProjectGallery();
  };

  const updateCurrentNavigation = (destination) => {
    document.querySelectorAll("nav a").forEach((link) => {
      const linkUrl = new URL(link.href, location.href);
      if (linkUrl.pathname === destination.pathname)
        link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  };

  let routeInProgress = false;
  const navigateWithoutReload = async (href, pushHistory = true) => {
    if (routeInProgress) return;
    routeInProgress = true;
    const destination = new URL(href, location.href);
    try {
      const response = await fetch(destination.href, {
        headers: { "X-Portfolio-Navigation": "partial" },
      });
      if (!response.ok) throw new Error(`Navigation failed: ${response.status}`);
      const nextDocument = new DOMParser().parseFromString(
        await response.text(),
        "text/html",
      );
      const nextMain = nextDocument.querySelector("main");
      if (!nextMain) throw new Error("Navigation target has no main content");

      const currentMain = document.querySelector("main");
      if (motionAllowed.matches && currentMain.animate && document.body.dataset.page !== nextDocument.body.dataset.page) {
        const exit = currentMain.animate(
          [{ opacity: 1 }, { opacity: 0.35 }],
          { duration: 105, easing: "ease-in", fill: "forwards" },
        );
        await exit.finished;
      }
      currentMain.replaceWith(nextMain);
      const nextFooter = nextDocument.querySelector("footer");
      if (nextFooter) document.querySelector("footer")?.replaceWith(nextFooter);
      document.body.dataset.page = nextDocument.body.dataset.page || "";
      document.title = nextDocument.title;
      const nextDescription = nextDocument.querySelector(
        'meta[name="description"]',
      )?.content;
      if (nextDescription)
        document.querySelector('meta[name="description"]').content =
          nextDescription;
      updateCurrentNavigation(destination);
      if (pushHistory) history.pushState({}, "", destination.href);
      if (!destination.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      await hydrateRoutedPage();
      document.dispatchEvent(new Event("portfolio:route"));
      observeStudioSections();

      const target = destination.hash
        ? document.getElementById(decodeURIComponent(destination.hash.slice(1)))
        : null;
      if (target) target.scrollIntoView({ behavior: "instant" });
      else if (destination.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      updateScrollProgress();
    } catch {
      location.assign(destination.href);
    } finally {
      routeInProgress = false;
    }
  };

  let clickAudio;
  let activeCue;
  let lastClickTime = -Infinity;
  const audioDirectory = new URL("assets/audio/", document.currentScript.src);
  const cues = {
    navigation: { file: "menu-click.wav", volume: 0.18 },
    palette: { file: "palette-confirm.ogg", volume: 0.10 },
    media: { file: "media-click.wav", volume: 0.14 },
  };
  for (const cue of Object.values(cues)) {
    cue.bytes = fetch(new URL(cue.file, audioDirectory))
      .then((response) => response.ok ? response.arrayBuffer() : null)
      .catch(() => null);
  }

  const playCue = async (cue) => {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    try {
      const clickTime = performance.now();
      if (clickTime - lastClickTime < 90) return;
      lastClickTime = clickTime;
      clickAudio ??= new AudioContext();
      if (clickAudio.state !== "running") await clickAudio.resume();
      cue.buffer ??= cue.bytes.then((file) => file && clickAudio.decodeAudioData(file));
      const buffer = await cue.buffer;
      if (!buffer || clickTime !== lastClickTime) return;
      const click = clickAudio.createBufferSource();
      const volume = clickAudio.createGain();
      click.buffer = buffer;
      volume.gain.value = cue.volume;
      click.connect(volume).connect(clickAudio.destination);
      activeCue?.stop();
      activeCue = click;
      click.onended = () => {
        if (activeCue === click) activeCue = null;
      };
      click.start();
    } catch {
      // The site still works if the browser cannot play the click.
    }
  };

  document.addEventListener("portfolio:palette-change", () => void playCue(cues.palette));

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || !(event.target instanceof Element)) return;
    const control = event.target.closest("a[href], button:not(:disabled), summary");
    if (!control) return;
    const link = control.closest("a[href]");
    const isRegularClick =
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey;
    if (isRegularClick && !control.matches("[data-palette]")) {
      const opensMedia = control.matches(".project-image, .media-frame a, a[href*='#media-']");
      void playCue(opensMedia ? cues.media : cues.navigation);
    }
    if (!link) return;
    const destination = new URL(link.href, location.href);
    const isInternalPage =
      destination.origin === location.origin &&
      destination.pathname !== location.pathname &&
      (destination.pathname.endsWith(".html") ||
        destination.pathname.endsWith("/")) &&
      !link.hasAttribute("download") &&
      link.target !== "_blank";

    if (isInternalPage && isRegularClick) event.preventDefault();
    if (isInternalPage && isRegularClick)
      navigateWithoutReload(destination.href);
  });

  window.addEventListener("popstate", () => {
    navigateWithoutReload(location.href, false);
  });

  const motionAllowed = matchMedia("(prefers-reduced-motion: no-preference)");
  const progress = document.createElement("div");
  progress.className = "studio-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.append(progress);

  function updateScrollProgress() {
    const scrollRange = document.documentElement.scrollHeight - window.innerHeight;
    const fraction = scrollRange > 0 ? window.scrollY / scrollRange : 0;
    progress.style.setProperty("--progress", Math.min(1, Math.max(0, fraction)));
  }

  let scrollFrame;
  function queueScrollProgress() {
    if (scrollFrame !== undefined) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = undefined;
      updateScrollProgress();
    });
  }
  window.addEventListener("scroll", queueScrollProgress, { passive: true });
  window.addEventListener("resize", queueScrollProgress, { passive: true });
  window.addEventListener("load", updateScrollProgress);
  updateScrollProgress();

  let studioObserver;
  function observeStudioSections() {
    studioObserver?.disconnect();
    if (!motionAllowed.matches || !("IntersectionObserver" in window)) return;

    studioObserver = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("studio-arrived");
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -40px 0px" });

    const sections = document.querySelectorAll(
      ".studio-heading, .studio-stack, .studio-tile, .studio-contact > div, " +
      ".projects-page .feature-title, .projects-page .feature-body, " +
      ".projects-page .project-card, .projects-page .media-card, " +
      ".story-layout > *, .contact-page > *",
    );
    for (const section of sections) {
      if (!section.classList.contains("studio-arrived")) studioObserver.observe(section);
    }
  }
  observeStudioSections();
  motionAllowed.addEventListener("change", observeStudioSections);
})();
