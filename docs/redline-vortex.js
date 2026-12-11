(() => {
  const root = document.querySelector(".redline");
  const campaigns = window.redlineCampaigns;
  if (!root || !campaigns?.length) return;
  const get = selector => root.querySelector(selector);
  const pin = get(".redline-pin"), stage = get(".redline-stage"), canvas = stage.querySelector("canvas");
  const caseDialog = get(".redline-case");
  const fallback = get(".redline-fallback"), follow = get(".redline-follow");
  const caption = get("[data-redline-title]"), meta = get("[data-redline-meta]");
  const shift = get("[data-redline-theme]"), slot = get(".redline-slot");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const last = campaigns.length - 1;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const wrap = value => (value + campaigns.length) % campaigns.length;
  const number = index => String(index + 1).padStart(2, "0");
  let scene, visible = false, frame = 0, previous = 0, caseIndex = -1, retainedSlot;
  let position = reduced.matches ? 0 : -5.5, active = -1, fallbackIndex = 0, picked = -1;
  let pointer, drag, skipClick = 0, lastWheel = 0, snapTimer = 0, light = false;
  let caseRevision = 0, focusAfterCase = stage;

  const element = (tag, text) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  };

  function theme(enabled) {
    light = enabled;
    root.dataset.theme = enabled ? "light" : "dark";
    shift.textContent = enabled ? "☀" : "☾";
    shift.setAttribute("aria-pressed", String(enabled));
    shift.setAttribute("aria-label", enabled ? "切换深色主题" : "切换浅色主题");
    requestDraw();
  }

  try { theme(localStorage.getItem("redline-theme") === "light"); } catch { theme(false); }
  shift.addEventListener("click", () => {
    theme(!light);
    try { localStorage.setItem("redline-theme", light ? "light" : "dark"); } catch {}
  });

  root.style.setProperty("--vortex-steps", String(last));
  const counter = get("[data-redline-counter]");
  const ticks = get(".redline-ticks");
  const controls = campaigns.map((campaign, index) => {
    counter.append(element("span", number(index)));
    const tick = element("button");
    tick.type = "button";
    tick.title = campaign.brand;
    tick.setAttribute("aria-label", `${number(index)} ${campaign.brand}`);
    tick.addEventListener("click", () => goTo(index));
    ticks.append(tick);
    return tick;
  });

  function announce(index) {
    const campaign = campaigns[index];
    root.style.setProperty("--vortex-index", String(index));
    root.style.setProperty("--vortex-accent", campaign.color);
    caption.textContent = campaign.brand;
    meta.textContent = `${campaign.role} · ${campaign.channels} · ${campaign.year}`;
    if (!reduced.matches && typeof caption.animate === "function") {
      caption.getAnimations().forEach(animation => animation.cancel());
      caption.animate([{ opacity: .1, transform: "translateY(.38em)" }, { opacity: 1, transform: "none" }],
        { duration: 470, easing: "cubic-bezier(.22,1,.36,1)" });
    }
    if (active >= 0) controls[active].removeAttribute("aria-current");
    controls[index].setAttribute("aria-current", "true");
    active = index;
  }

  function runway() {
    const top = Number.parseFloat(getComputedStyle(pin).top) || 0;
    return { distance: Math.max(0, root.offsetHeight - pin.offsetHeight), shift: top - root.getBoundingClientRect().top };
  }

  function value() {
    if (!scene) return fallbackIndex;
    const { shift: offset, distance } = runway();
    return distance ? clamp(offset / distance, 0, 1) * last : 0;
  }

  function goTo(index, instant = false) {
    index = clamp(index, 0, last);
    clearTimeout(snapTimer);
    if (scene) {
      const { shift: offset, distance } = runway();
      window.scrollTo({ top: window.scrollY - offset + distance * index / Math.max(last, 1), behavior: instant || reduced.matches ? "instant" : "smooth" });
    } else {
      fallbackIndex = index;
      const card = fallback.children[index];
      if (card) fallback.scrollTo({ left: card.offsetLeft - (fallback.clientWidth - card.offsetWidth) / 2, behavior: instant ? "instant" : "smooth" });
    }
    requestDraw();
  }

  function requestDraw() {
    if (!frame && (visible || caseDialog.open) && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    frame = 0;
    if ((!visible && !caseDialog.open) || document.hidden) return;
    const delta = previous ? clamp((now - previous) / 1000, .001, .10) : 1 / 60;
    previous = now;
    const goal = caseIndex < 0 ? value() : caseIndex;
    position += (goal - position) * (1 - Math.exp(-(reduced.matches ? 60 : 6) * delta));
    if (Math.abs(position - goal) < .002) position = goal;
    const index = Math.round(clamp(position, 0, last));
    if (index !== active) announce(index);
    if (goal > .07) root.classList.add("has-travelled");
    root.style.setProperty("--vortex-progress", String(clamp(position / Math.max(last, 1), 0, 1)));
    if (scene) {
      if (caseDialog.open) retainedSlot = slot.getBoundingClientRect();
      scene.render({ position, delta, time: now / 1000, pointer, picked, active: index,
        open: caseIndex, slot: retainedSlot, bounds: stage.getBoundingClientRect(), reduced: reduced.matches, light });
      picked = pointer && !drag?.moving && caseIndex < 0 ? scene.pick(pointer) : -1;
    }
    stage.classList.toggle("is-on-card", picked >= 0);
    follow.hidden = picked < 0;
    if (picked >= 0) {
      const name = `${campaigns[picked].brand} · View`;
      if (follow.textContent !== name) follow.textContent = name;
      const wide = follow.offsetWidth || 170;
      follow.style.left = `${Math.min(pointer.screenX + 16, innerWidth - wide - 8)}px`;
      follow.style.top = `${Math.min(pointer.screenY + 16, innerHeight - 44)}px`;
    }
    if ((scene && !reduced.matches) || position !== goal) requestDraw();
  }

  function describe(index) {
    const campaign = campaigns[index];
    const revision = ++caseRevision;
    get("[data-case-line]").textContent = `● CASE ${number(index)} / ${campaigns.length} · ${campaign.year}`;
    get("#redline-case-title").textContent = campaign.brand;
    get("[data-case-headline]").textContent = campaign.title;
    get("[data-case-description]").textContent = campaign.description;
    const photo = slot.querySelector("img");
    photo.src = campaign.photo;
    photo.alt = `${campaign.brand} 赛车广告概念图`;
    const stats = get("[data-case-stats]");
    stats.replaceChildren(...campaign.stats.map(stat => {
      const [full, prefix, raw, suffix, label] = stat.match(/^([+]?)([\d.]+)([^\d ]*)(?: (.*))?$/) || [stat, "", "", "", stat];
      const row = element("div");
      const count = element("dd", raw ? `${prefix}${raw}${suffix}` : full);
      row.append(element("dt", label || ""), count);
      if (raw && !reduced.matches) {
        const began = performance.now() + 260;
        const digits = raw.split(".")[1]?.length || 0;
        const animate = now => {
          if (revision !== caseRevision || !caseDialog.open) return;
          const progress = clamp((now - began) / 760, 0, 1);
          count.textContent = `${prefix}${(Number(raw) * (1 - (1 - progress) ** 3)).toFixed(digits)}${suffix}`;
          if (progress < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
      }
      return row;
    }));
    get("[data-case-meta]").replaceChildren(...[["Role", campaign.role], ["Channels", campaign.channels]].map(([label, content]) => {
      const row = element("div");
      row.append(element("dt", label), element("dd", content));
      return row;
    }));
  }

  function openCase(index, trigger = stage) {
    if (!caseDialog.open) focusAfterCase = trigger;
    caseIndex = index;
    goTo(index, true);
    if (!caseDialog.open) {
      caseDialog.showModal();
      alignCase();
    }
    describe(index);
    requestDraw();
  }

  caseDialog.addEventListener("close", () => {
    caseRevision += 1;
    caseIndex = -1;
    focusAfterCase.focus({ preventScroll: true });
    requestDraw();
  });
  caseDialog.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    openCase(wrap(caseIndex + (event.key === "ArrowLeft" ? -1 : 1)));
  });
  caseDialog.addEventListener("click", event => { if (event.target === caseDialog) caseDialog.close(); });
  caseDialog.querySelectorAll("[data-case-step]").forEach(button => button.addEventListener("click", () => openCase(wrap(caseIndex + Number(button.dataset.caseStep)))));
  caseDialog.querySelector(".redline-close").addEventListener("click", () => caseDialog.close());

  stage.addEventListener("keydown", event => {
    const jumps = { ArrowLeft: -1, ArrowUp: -1, PageUp: -1, ArrowRight: 1, ArrowDown: 1, PageDown: 1 };
    if (event.key in jumps) goTo(Math.round(value()) + jumps[event.key]);
    else if (event.key === "Home" || event.key === "End") goTo(event.key === "Home" ? 0 : last);
    else if (event.key === "Enter" || event.key === " ") openCase(Math.round(value()));
    else return;
    event.preventDefault();
  });

  function locationInStage(event) {
    const rect = stage.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * 2 / rect.width - 1, y: 1 - (event.clientY - rect.top) * 2 / rect.height,
      screenX: event.clientX, screenY: event.clientY };
  }

  stage.addEventListener("pointermove", event => {
    if (event.pointerType === "mouse") pointer = locationInStage(event);
    if (drag?.id === event.pointerId) {
      if (!drag.moving && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 5) {
        drag.moving = true;
        stage.setPointerCapture(event.pointerId);
        stage.classList.add("is-dragging");
      }
      if (drag.moving) window.scrollBy({ top: -((event.clientY - drag.y) * 2.2 + (event.clientX - drag.x) * 1.4), behavior: "instant" });
      if (drag.moving) { drag.x = event.clientX; drag.y = event.clientY; }
    }
    requestDraw();
  });
  stage.addEventListener("pointerleave", () => { pointer = undefined; picked = -1; follow.hidden = true; requestDraw(); });
  stage.addEventListener("pointerdown", event => {
    if (!scene || event.pointerType !== "mouse" || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moving: false };
  });
  for (const name of ["pointerup", "pointercancel"]) window.addEventListener(name, event => {
    if (drag?.id !== event.pointerId) return;
    if (drag.moving) skipClick = performance.now() + 220;
    drag = undefined;
    stage.classList.remove("is-dragging");
  });
  stage.addEventListener("click", event => {
    if (!scene || performance.now() < skipClick) return;
    const index = scene.pick(locationInStage(event));
    if (index >= 0) openCase(index);
  });
  stage.addEventListener("wheel", event => {
    if (!scene || event.ctrlKey || !event.deltaY) return;
    const { shift: offset, distance } = runway();
    const direction = Math.sign(event.deltaY);
    if (offset < -3 || offset > distance + 3 || (direction < 0 && offset < 4) || (direction > 0 && offset > distance - 4)) return;
    event.preventDefault();
    const now = performance.now();
    if (now - lastWheel < 370) return;
    lastWheel = now;
    goTo(Math.round(value()) + direction);
  }, { passive: false });
  window.addEventListener("scroll", () => {
    requestDraw();
    clearTimeout(snapTimer);
    if (!scene || caseDialog.open || drag?.moving) return;
    const { shift: offset, distance } = runway();
    if (offset <= 5 || offset >= distance - 5) return;
    snapTimer = setTimeout(() => {
      const exact = value();
      if (Math.abs(exact - Math.round(exact)) > .018) goTo(Math.round(exact));
    }, 180);
  }, { passive: true });

  function showFallback() {
    scene = undefined;
    root.classList.remove("is-ready");
    root.classList.add("is-fallback");
    canvas.hidden = true;
    fallback.hidden = false;
    if (fallback.childNodes.length) { requestDraw(); return; }
    campaigns.forEach((campaign, index) => {
      const card = element("button");
      card.type = "button";
      const photo = new Image();
      photo.src = campaign.photo;
      photo.alt = "";
      photo.loading = index > 2 ? "lazy" : "eager";
      card.append(photo, element("span", campaign.brand));
      card.addEventListener("click", () => openCase(index, card));
      fallback.append(card);
    });
    fallback.addEventListener("scroll", () => {
      if (caseDialog.open) return;
      const middle = fallback.clientWidth / 2 + fallback.scrollLeft;
      fallbackIndex = [...fallback.children].reduce((closest, card, index, cards) => {
        const distance = item => Math.abs(item.offsetLeft + item.offsetWidth / 2 - middle);
        return distance(card) < distance(cards[closest]) ? index : closest;
      }, 0);
      requestDraw();
    }, { passive: true });
    requestDraw();
  }

  function alignCase() {
    const { left, width } = stage.getBoundingClientRect();
    caseDialog.style.left = `${left}px`;
    caseDialog.style.width = `${width}px`;
  }

  const resize = () => {
    if (caseDialog.open) alignCase();
    if (scene && stage.clientWidth && stage.clientHeight) scene.resize(stage.clientWidth, stage.clientHeight);
    requestDraw();
  };
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; previous = 0; requestDraw(); }, { rootMargin: "100px" }).observe(stage);
  canvas.addEventListener("webglcontextlost", showFallback);
  document.addEventListener("visibilitychange", () => { previous = 0; requestDraw(); });
  const updateMotion = () => { root.classList.toggle("is-reduced", reduced.matches); requestDraw(); };
  reduced.addEventListener("change", updateMotion);
  updateMotion();
  announce(0);
  import("./redline-scene.js").then(({ createRedlineScene }) => {
    scene = createRedlineScene(canvas, campaigns, requestDraw);
    root.classList.add("is-ready");
    resize();
  }).catch(showFallback);
})();
