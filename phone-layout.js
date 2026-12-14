(() => {
  const root = document.documentElement;
  const tablet = /iPad/.test(navigator.userAgent) ||
    (/MacIntel/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  if (tablet) return;

  const phone = matchMedia("(max-width: 640px), (hover: none) and (pointer: coarse) and (max-width: 950px) and (max-height: 540px)");
  const scheme = matchMedia("(prefers-color-scheme: dark)");
  const page = location.pathname.split("/").pop();
  const home = !page || page === "index.html";
  const params = new URLSearchParams(location.search);
  const tabs = [
    ["ui", "UI作品", "projects.html?view=design", '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m3 15 5-5 4 4 3-3 6 6"/><circle cx="15.5" cy="8" r="1"/>'],
    ["pm", "PM作品", "projects.html", '<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18m-9-2v4"/>'],
    ["articles", "文章", "articles.html", '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8m-8 4h5"/>'],
    ["profile", "个人", "index.html#about", '<circle cx="12" cy="8" r="3.5"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>']
  ];
  if (phone.matches && home) {
    const destinations = { "": tabs[0][2], "#home": tabs[0][2], "#design-work": tabs[0][2],
      "#work": tabs[1][2], "#articles": tabs[2][2] + location.search };
    if (Object.hasOwn(destinations, location.hash)) {
      location.replace(destinations[location.hash]);
      return;
    }
  }

  let theme;
  try { theme = localStorage.getItem("portfolio-phone-theme"); } catch {}
  function applyTheme() {
    root.dataset.phoneTheme = theme === "light" || theme === "dark" ? theme : scheme.matches ? "dark" : "light";
  }
  const viewport = document.querySelector('meta[name="viewport"]');
  const originalViewport = viewport.content;
  const applyLayout = () => {
    root.classList.toggle("phone-layout", phone.matches);
    viewport.content = phone.matches ? `${originalViewport}, viewport-fit=cover` : originalViewport;
  };
  applyTheme();
  applyLayout();
  phone.addEventListener("change", applyLayout);

  const svg = paths => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  function setupScrollMotion() {
    const targets = [
      ".phone-heading", ".project-toolbar", ".project-grid > .project", ".article-results > *",
      ".writing-index .section-heading", ".about-grid > *", ".history-row", ".site-footer",
      ".reading > :not(.reading-body, .back-link)", ".reading-body > *", ".knowledge-intro",
      ".knowledge-sidebar", ".knowledge-document > :not(.back-link)", ".knowledge-outline"
    ].join(", ");
    let intersection;
    let mutations;
    function startOrStop() {
      if (!phone.matches || reducedMotion.matches || !("IntersectionObserver" in window)) {
        intersection?.disconnect();
        mutations?.disconnect();
        intersection = mutations = null;
        for (const item of document.querySelectorAll(".phone-scroll-item")) {
          item.classList.remove("phone-scroll-item", "phone-scroll-visible", "phone-scroll-above");
        }
        return;
      }
      if (intersection) return;
      intersection = new IntersectionObserver(entries => {
        for (const { target, isIntersecting, boundingClientRect, rootBounds } of entries) {
          target.classList.toggle("phone-scroll-above", !isIntersecting && boundingClientRect.top < (rootBounds?.top ?? 0));
          target.classList.toggle("phone-scroll-visible", isIntersecting);
          target.classList.add("phone-scroll-item");
        }
      }, { rootMargin: "-12px 0px -64px" });
      function track(branch, method) {
        if (!(branch instanceof Element)) return;
        if (branch.matches(targets)) intersection[method](branch);
        for (const item of branch.querySelectorAll(targets)) intersection[method](item);
      }
      track(document.body, "observe");
      mutations = new MutationObserver(records => {
        for (const { addedNodes, removedNodes } of records) {
          for (const branch of removedNodes) track(branch, "unobserve");
          for (const branch of addedNodes) track(branch, "observe");
        }
      });
      mutations.observe(document.body, { childList: true, subtree: true });
    }
    startOrStop();
    phone.addEventListener("change", startOrStop);
    reducedMotion.addEventListener("change", startOrStop);
  }

  function guardFilterSwipes(strip) {
    let start;
    let dragged = false;
    strip.addEventListener("pointerdown", event => {
      if (!phone.matches || !event.isPrimary) return;
      start = { id: event.pointerId, x: event.clientX, scrollLeft: strip.scrollLeft };
      dragged = false;
    });
    strip.addEventListener("pointermove", event => {
      if (start?.id === event.pointerId && Math.abs(event.clientX - start.x) > 8) dragged = true;
    });
    strip.addEventListener("pointercancel", () => {
      start = null;
      dragged = true;
    });
    strip.addEventListener("pointerup", event => {
      if (start?.id !== event.pointerId) return;
      dragged ||= Math.abs(event.clientX - start.x) > 8 || Math.abs(strip.scrollLeft - start.scrollLeft) > 4;
      start = null;
    });
    strip.addEventListener("click", event => {
      if (!phone.matches || !dragged || event.detail === 0) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, { capture: true });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const content = window.portfolioContent;
    const { contentKinds, matchesWorkId } = window.portfolioSite;
    let active = home ? "profile" : page === "articles.html" ? "articles" : "";
    if (page === "projects.html") {
      const { works, projects } = contentKinds(content);
      const id = params.get("id");
      const design = params.get("view") === "design" ||
        (id && !projects.some(project => project.id === id) && works.some(work => matchesWorkId(work, id)));
      active = design ? "ui" : "pm";
    }

    const header = document.createElement("div");
    header.className = "phone-header";
    const note = document.createElement("p");
    note.textContent = "建议使用电脑端查阅完整内容，体验更佳。";
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "phone-theme-toggle";
    function paintToggle() {
      const dark = root.dataset.phoneTheme === "dark";
      const title = dark ? "切换浅色" : "切换深色";
      toggle.title = title;
      toggle.setAttribute("aria-label", title);
      toggle.innerHTML = svg(dark
        ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'
        : '<path d="M20.5 15A8.6 8.6 0 0 1 9 3.5 8.6 8.6 0 1 0 20.5 15Z"/>');
    }
    toggle.addEventListener("click", () => {
      theme = root.dataset.phoneTheme === "dark" ? "light" : "dark";
      try { localStorage.setItem("portfolio-phone-theme", theme); } catch {}
      applyTheme();
      paintToggle();
    });
    scheme.addEventListener("change", () => {
      applyTheme();
      paintToggle();
    });
    paintToggle();
    header.append(note, toggle);
    document.body.prepend(header);

    const nav = document.createElement("nav");
    nav.className = "phone-nav";
    nav.setAttribute("aria-label", "手机端导航");
    for (const [key, label, href, icon] of tabs) {
      const link = document.createElement("a");
      link.href = href;
      if (key === active) link.setAttribute("aria-current", "page");
      link.innerHTML = svg(icon);
      link.append(label);
      nav.append(link);
    }
    document.body.append(nav);

    if (page === "projects.html" && !params.has("id")) {
      const heading = document.createElement("h1");
      heading.className = "phone-heading";
      heading.textContent = tabs.find(([key]) => key === active)[1];
      document.querySelector(".project-list").prepend(heading);
    }
    for (const strip of document.querySelectorAll(".project-filters, .article-filters")) guardFilterSwipes(strip);
    setupScrollMotion();

    if (home) {
      const bio = document.querySelector(".bio");
      const identity = document.createElement("section");
      identity.className = "phone-identity";
      const portrait = ["#portrait", "#contact-profile-portrait"]
        .map(selector => document.querySelector(selector))
        .find(image => image && !image.hidden && image.getAttribute("src"));
      if (portrait) {
        const avatar = portrait.cloneNode();
        avatar.removeAttribute("id");
        avatar.className = "phone-avatar";
        identity.append(avatar);
      }
      const info = document.createElement("div");
      info.className = "phone-identity-info";
      const heading = document.createElement("h1");
      heading.textContent = content.profile.contact.cardName || content.hero.name;
      const roles = document.createElement("p");
      roles.textContent = (content.profile.contact.cardRoles || content.profile.roles || []).join(" · ");
      info.append(heading, roles);
      identity.prepend(info);
      if (content.profile.metrics?.length) {
        const metrics = document.createElement("dl");
        metrics.className = "phone-profile-metrics";
        for (const { label, value } of content.profile.metrics) {
          const item = document.createElement("div");
          const name = document.createElement("dt");
          name.textContent = label;
          const number = document.createElement("dd");
          number.textContent = value;
          item.append(name, number);
          metrics.append(item);
        }
        identity.append(metrics);
      }
      const contacts = document.querySelector("#contact-profile-links").cloneNode(true);
      contacts.removeAttribute("id");
      if (contacts.childElementCount) identity.append(contacts);
      bio.before(identity);
      const experience = document.createElement("h2");
      experience.className = "phone-heading";
      experience.textContent = "个人经历";
      document.querySelector("#history").before(experience);
    }
  });
})();
