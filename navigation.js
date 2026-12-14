// GooeyNav-style shared pill and droplets adapted to the existing anchor navigation.
(() => {
  const header = document.querySelector(".header");
  const nav = header.querySelector(".header-inner nav");
  const compact = matchMedia("(max-width: 640px), (hover: none) and (pointer: coarse) and (max-width: 950px) and (max-height: 500px)");
  nav.id = "main-navigation";
  nav.insertAdjacentHTML("beforebegin", `
    <button type="button" class="nav-toggle" aria-label="展开菜单" aria-controls="main-navigation" aria-expanded="false">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path d="M3 6h18M3 12h18M3 18h18"/>
      </svg>
      <span aria-hidden="true">菜单</span>
    </button>
  `);
  const toggle = header.querySelector(".nav-toggle");
  const toggleIcon = toggle.querySelector("path");
  const menuOpen = () => toggle.getAttribute("aria-expanded") === "true";

  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggleIcon.setAttribute("d", open ? "m5 5 14 14M19 5 5 19" : "M3 6h18M3 12h18M3 18h18");
    toggle.setAttribute("aria-label", open ? "关闭菜单" : "展开菜单");
  }

  toggle.addEventListener("click", () => setMenu(!menuOpen()));
  nav.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!menuOpen() || !link) return;
    if (link.getAttribute("href").startsWith("#")) toggle.focus({ preventScroll: true });
    setMenu(false);
  });
  document.addEventListener("pointerdown", event => {
    if (menuOpen() && !header.contains(event.target)) setMenu(false);
  });
  header.addEventListener("focusout", event => {
    if (menuOpen() && event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !menuOpen()) return;
    event.preventDefault();
    toggle.focus();
    setMenu(false);
  });

  const links = [...header.querySelectorAll("nav a, .header-contact")];
  const sidebar = document.querySelector(".line-sidebar");
  const sidebarLinks = [...(sidebar?.querySelectorAll("a") || [])];
  const sidebarEntries = sidebarLinks.map(link => ({
    link,
    section: link.getAttribute("href")?.startsWith("#") ? document.getElementById(link.hash.slice(1)) : null
  })).filter(entry => entry.section);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  header.insertAdjacentHTML("afterbegin", `
    <svg class="gooey-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <filter id="nav-goo" x="-20%" y="-80%" width="140%" height="260%" color-interpolation-filters="sRGB">
        <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur"/>
        <feColorMatrix in="blur" mode="matrix"
          values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -7" result="goo"/>
        <feBlend in="SourceGraphic" in2="goo"/>
      </filter>
    </svg>
    <div class="gooey-layer" aria-hidden="true"><span class="gooey-pill"></span></div>
  `);
  const layer = header.querySelector(".gooey-layer");
  const pill = layer.querySelector(".gooey-pill");
  let current = links.find(link => link.hasAttribute("aria-current"));
  let currentSidebar = sidebarLinks.find(link => link.hasAttribute("aria-current"));
  let frame = 0;

  function burst(from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    for (let index = 0; index < 10; index += 1) {
      const drop = document.createElement("span");
      drop.className = "gooey-drop";
      const offset = (index % 2 ? -1 : 1) * (8 + (index % 5) * 4);
      const startX = from.x + (index - 4.5) * 2;
      const startY = from.y;
      layer.append(drop);
      const flight = drop.animate([
        { transform: `translate(${startX}px, ${startY}px) scale(.65)`, opacity: 1 },
        { transform: `translate(${startX + dx * .46}px, ${startY + dy * .46 + offset}px) scale(${1 - (index % 4) * .13})`, opacity: 1, offset: .5 },
        { transform: `translate(${to.x}px, ${to.y}px) scale(.2)`, opacity: 0 }
      ], { duration: 480 + (index % 4) * 55, easing: "cubic-bezier(.24,.72,.42,1)" });
      flight.onfinish = () => drop.remove();
    }
  }

  function position(link, animate) {
    if (compact.matches) return;
    const origin = header.getBoundingClientRect();
    const previous = pill.getBoundingClientRect();
    const target = link.getBoundingClientRect();
    const x = target.left - origin.left;
    const y = target.top - origin.top;
    if (pill.animation) pill.animation.cancel();
    pill.style.transform = `translate(${x}px, ${y}px)`;
    pill.style.width = `${target.width}px`;
    pill.style.height = `${target.height}px`;
    if (animate && previous.width && !reducedMotion.matches) {
      pill.animation = pill.animate([
        { transform: `translate(${previous.left - origin.left}px, ${previous.top - origin.top}px) scale(${previous.width / target.width}, ${previous.height / target.height})` },
        { transform: `translate(${x}px, ${y}px) scale(1.06,.94)`, offset: .82 },
        { transform: `translate(${x}px, ${y}px) scale(1)` }
      ], { duration: 430, easing: "cubic-bezier(.22,.7,.31,1)" });
      for (const drop of layer.querySelectorAll(".gooey-drop")) drop.remove();
      burst(
        { x: previous.left - origin.left + previous.width / 2, y: previous.top - origin.top + previous.height / 2 },
        { x: x + target.width / 2, y: y + target.height / 2 }
      );
    }
  }

  function updateSidebar() {
    const threshold = header.getBoundingClientRect().bottom + 32;
    const atBottom = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const active = atBottom ? sidebarEntries.at(-1) :
      sidebarEntries.findLast(entry => entry.section.getBoundingClientRect().top <= threshold) || sidebarEntries[0];
    const sidebarLink = active?.link;
    if (sidebarLink && sidebarLink !== currentSidebar) {
      currentSidebar?.removeAttribute("aria-current");
      sidebarLink.setAttribute("aria-current", "location");
      currentSidebar = sidebarLink;
    }
  }

  function scheduleUpdate() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      updateSidebar();
    });
  }

  if (sidebarEntries.length) {
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("hashchange", scheduleUpdate);
    for (const link of links.filter(item => item.getAttribute("href")?.startsWith("#"))) {
      link.addEventListener("click", event => {
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link === current) return;
        current?.removeAttribute("aria-current");
        link.setAttribute("aria-current", "location");
        position(link, true);
        current = link;
      });
    }
  }
  sidebar?.addEventListener("pointermove", event => {
    if (reducedMotion.matches || event.pointerType === "touch") return;
    for (const link of sidebarLinks) {
      const { top, height } = link.getBoundingClientRect();
      const proximity = Math.max(0, 1 - Math.abs(event.clientY - top - height / 2) / 55);
      link.parentElement.style.setProperty("--proximity", proximity * proximity * (3 - 2 * proximity));
    }
  });
  sidebar?.addEventListener("pointerleave", () => {
    for (const link of sidebarLinks) link.parentElement.style.removeProperty("--proximity");
  });
  const syncLayout = () => {
    if (current) position(current, false);
    updateSidebar();
  };
  compact.addEventListener("change", () => {
    if (menuOpen()) setMenu(false);
    syncLayout();
  });
  new ResizeObserver(syncLayout).observe(header);
  window.addEventListener("pageshow", syncLayout);
  document.fonts?.ready.then(syncLayout);
  syncLayout();
  header.classList.add("gooey-ready");
})();
