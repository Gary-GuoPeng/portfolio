(() => {
  const animated = [
    ".hero-copy > *", ".hero-carousel", ".section-heading > *", ".about-grid > *",
    ".history-row", ".project-grid > *", ".video-gallery", ".skills-grid > *", ".skill-video-card",
    ".logo-strip", ".article-filters", ".article-row", ".article-pagination", ".contact-copy > *",
    ".contact-profile", ".contact-inner footer", ".project-toolbar", ".reading > :not(.reading-body)",
    ".reading-body > *", "#project-detail > :not(.dialog-content)", ".dialog-content > *"
  ].join(",");
  const cards = ".chroma-card, .logo-group li, .contact-socials li";
  const parallaxEnabled = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const driftingPills = new Map();
  let driftFrame = 0;
  let lastDriftTime = 0;

  function movePills(now) {
    driftFrame = 0;
    const seconds = lastDriftTime ? Math.min((now - lastDriftTime) / 1000, .032) : 1 / 60;
    lastDriftTime = now;
    let moving = false;
    for (const [pills, axes] of driftingPills) {
      if (!pills.isConnected) {
        driftingPills.delete(pills);
        continue;
      }
      let resting = true;
      for (const [axis, state] of Object.entries(axes)) {
        const spring = (state.target - state.position) * 116;
        state.velocity += (spring - state.velocity * 15) * seconds;
        state.position += state.velocity * seconds;
        const settled = Math.abs(state.target - state.position) < .06 && Math.abs(state.velocity) < .3;
        if (settled) {
          state.position = state.target;
          state.velocity = 0;
        } else {
          resting = false;
        }
        pills.style.setProperty(`--pills-${axis}`, `${state.position.toFixed(2)}px`);
      }
      if (resting && !axes.x.target && !axes.y.target) driftingPills.delete(pills);
      moving ||= !resting;
    }
    if (moving) {
      driftFrame = requestAnimationFrame(movePills);
    } else {
      lastDriftTime = 0;
    }
  }

  function setPillTargets(pills, x, y) {
    const axes = driftingPills.get(pills) || {
      x: { position: 0, velocity: 0 },
      y: { position: 0, velocity: 0 }
    };
    axes.x.target = x;
    axes.y.target = y;
    driftingPills.set(pills, axes);
    if (!driftFrame) driftFrame = requestAnimationFrame(movePills);
  }

  document.addEventListener("pointermove", event => {
    if (!parallaxEnabled.matches || event.pointerType !== "mouse") return;
    const card = event.target.closest(".project-tile");
    const pills = card?.querySelector(".project-pills");
    if (!pills) return;
    const bounds = card.getBoundingClientRect();
    const normalized = (position, start, size) => Math.max(-1, Math.min(1, 2 * (position - start) / size - 1));
    setPillTargets(pills, normalized(event.clientX, bounds.left, bounds.width) * 10,
      normalized(event.clientY, bounds.top, bounds.height) * 8);
  }, { passive: true });
  document.addEventListener("pointerout", event => {
    const card = event.target.closest(".project-tile");
    const pills = card?.querySelector(".project-pills");
    if (pills && driftingPills.has(pills) && !card.contains(event.relatedTarget)) {
      setPillTargets(pills, 0, 0);
    }
  });
  parallaxEnabled.addEventListener("change", () => {
    if (parallaxEnabled.matches) return;
    cancelAnimationFrame(driftFrame);
    driftFrame = lastDriftTime = 0;
    for (const pills of driftingPills.keys()) {
      pills.style.removeProperty("--pills-x");
      pills.style.removeProperty("--pills-y");
    }
    driftingPills.clear();
  });

  if (!("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver(entries => {
    const stagger = new Map();
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || !target.isConnected) continue;
      const siblings = target.parentElement;
      const step = stagger.get(siblings) || 0;
      target.style.setProperty("--enter-delay", `${Math.min(step, 3) * 120}ms`);
      stagger.set(siblings, step + 1);
      target.classList.add("is-revealed");
      observer.unobserve(target);
    }
  });

  function observe(node) {
    if (!(node instanceof Element)) return;
    const elements = [...node.querySelectorAll(animated)];
    if (node.matches(animated)) elements.unshift(node);
    for (const element of elements) {
      if (element.classList.contains("enter-view")) continue;
      element.classList.add("enter-view");
      observer.observe(element);
    }
  }

  const additions = new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) observe(node);
  });
  for (const root of document.querySelectorAll("main, dialog")) {
    observe(root);
    additions.observe(root, { childList: true, subtree: true });
  }

  function setOrigin(card, x, y) {
    card.style.setProperty("--card-x", x);
    card.style.setProperty("--card-y", y);
  }

  document.addEventListener("pointerover", event => {
    const card = event.target.closest(cards);
    if (!card || event.pointerType === "touch" || card.contains(event.relatedTarget)) return;
    const rect = card.getBoundingClientRect();
    setOrigin(card, `${100 * (event.clientX - rect.left) / rect.width}%`, `${100 * (event.clientY - rect.top) / rect.height}%`);
  });
  document.addEventListener("focusin", event => {
    const card = event.target.closest(cards);
    if (card && event.target.matches(":focus-visible")) setOrigin(card, "50%", "50%");
    const component = event.target.closest(".enter-view");
    if (component) {
      component.classList.add("is-revealed", "enter-immediate");
      observer.unobserve(component);
    }
  });

})();
