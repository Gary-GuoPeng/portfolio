(() => {
  const gallery = document.querySelector(".design-gallery");
  if (!gallery) return;
  const { appendRich, contentKinds, safeUrl } = window.portfolioSite;
  const { works } = contentKinds(window.portfolioContent);
  const featured = works.filter(work => work.designFeatured);
  if (!featured.length) return;

  const stage = gallery.querySelector(".design-gallery-stage");
  const layer = stage.querySelector(".design-gallery-cards");
  const canvas = stage.querySelector("canvas");
  const title = gallery.querySelector(".design-gallery-title");
  const status = gallery.querySelector(".design-gallery-status");
  const dialog = document.querySelector(".design-gallery-detail");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  const wrap = (value, limit) => (value % limit + limit) % limit;
  const lerp = (start, end, ratio) => start + (end - start) * ratio;
  const smooth = value => { const ratio = clamp(value, 0, 1); return ratio * ratio * (3 - 2 * ratio); };
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const code = length => Array.from({ length }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  let renderer;
  try { renderer = window.createDesignGalleryRenderer?.(canvas); } catch { renderer = null; }
  let width = 0, height = 0, frame = 0, lastTime = 0, frameNumber = 0;
  let position = 0, target = 0, center = 0;
  let visible = false, dirty = true, pointer, skipClickUntil = 0;
  let infoTrigger;

  function poster(work, index) {
    const art = document.createElement("canvas");
    art.width = 520;
    art.height = 680;
    const ctx = art.getContext("2d");
    const glow = ctx.createRadialGradient(365, 205, 10, 365, 205, 500);
    glow.addColorStop(0, index % 2 ? "#623021" : "#743621");
    glow.addColorStop(1, "#170f13");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, art.width, art.height);
    ctx.save();
    ctx.translate(322, 217);
    ctx.rotate(index % 2 ? -.21 : .35);
    for (let ring = 0; ring < 11; ring += 1) {
      const size = 34 + ring * 13;
      ctx.lineWidth = ring % 3 ? 1 : 3;
      ctx.strokeStyle = ring % 3 ? "#ff9c6560" : "#ff9c65a0";
      ctx.strokeRect(-size, -size, size * 2, size * 2);
    }
    ctx.restore();
    ctx.fillStyle = "#ff9c65";
    ctx.font = "21px monospace";
    ctx.fillText(`${String(index + 1).padStart(2, "0")} / ${work.category || "设计作品"}`, 112, 415, 310);
    ctx.fillStyle = "#fff6f0";
    ctx.font = '600 42px "PingFang SC", sans-serif';
    const words = Array.from(work.title);
    for (let start = 0; start < words.length; start += 7) {
      ctx.fillText(words.slice(start, start + 7).join(""), 110, 483 + start / 7 * 52, 310);
    }
    return art;
  }

  const items = featured.map((work, index) => {
    const artwork = poster(work, index);
    const params = new URLSearchParams({ id: work.id, view: "design", from: "design-work" });
    return { work, href: `projects.html?${params}`, fallback: artwork.toDataURL(),
      source: safeUrl(work.cover), texture: renderer?.cover(artwork), domOnly: false };
  });

  const copies = items.length > 1 ? 3 : 1;
  const entries = Array.from({ length: items.length * copies }, (_, slot) => {
    const item = items[slot % items.length];
    const link = document.createElement("a");
    link.className = "design-gallery-card";
    link.href = item.href;
    const label = document.createElement("span");
    label.className = "design-gallery-card-label";
    label.textContent = item.work.title;
    const art = document.createElement("img");
    art.className = "design-gallery-card-art";
    art.alt = "";
    art.draggable = false;
    art.src = item.source || item.fallback;
    art.addEventListener("error", () => { if (art.getAttribute("src") !== item.fallback) art.src = item.fallback; });
    link.append(label, art);
    link.addEventListener("click", event => {
      if (performance.now() < skipClickUntil) { event.preventDefault(); return; }
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openDetail(item, link);
    });
    const entry = { slot, item, link, label, revealAt: 0, reveal: 0, shown: false, hover: 0 };
    for (const [event, value] of [["pointerenter", 1], ["pointerleave", 0]]) {
      link.addEventListener(event, () => { entry.hover = value; requestDraw(); });
    }
    layer.append(link);
    return entry;
  });

  function requestDraw() {
    dirty = true;
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }

  items.forEach(item => {
    if (!renderer || !item.source) return;
    const image = new Image();
    if (location.protocol !== "file:") image.crossOrigin = "anonymous";
    image.onload = () => {
      if (!renderer) return;
      const uploaded = renderer.cover(image);
      if (uploaded) {
        if (item.texture) renderer.remove(item.texture);
        item.texture = uploaded;
      } else item.domOnly = true;
      requestDraw();
    };
    image.onerror = () => { item.domOnly = true; requestDraw(); };
    image.src = item.source;
  });

  function geometry(entry, offset, now) {
    const mobile = width < 650;
    const gap = mobile ? 7 : 9;
    const pitch = width * (mobile ? .58 : .235);
    const wide = items.length === 1 ? Math.min(width * .78, 410) : pitch - gap;
    const stripCenter = width / 2 + offset * pitch;
    const side = smooth((Math.abs(stripCenter / width - .5) - .10) / .36);
    const y = Math.max(24, height * (.09 - side * .032));
    const tall = height * (.94 - side * .15) - y;
    const x = stripCenter - wide / 2;
    const tilt = Math.sign(offset) * side * height * .025;
    const scale = !reduced.matches && !pointer?.dragging ? entry.hover * .015 : 0;
    const closest = copies === 1 || (offset >= -items.length / 2 && offset < items.length / 2);
    const shown = x + wide > 0 && x < width;
    if (shown && !entry.shown) entry.revealAt = now + Math.min(120, Math.abs(offset) * 38);
    entry.shown = shown;
    if (!shown) { entry.link.hidden = true; return null; }

    entry.link.hidden = false;
    entry.link.tabIndex = closest ? 0 : -1;
    if (closest) entry.link.removeAttribute("aria-hidden");
    else entry.link.setAttribute("aria-hidden", "true");
    entry.link.classList.toggle("has-dom-cover", entry.item.domOnly);
    const angle = Math.atan2(tilt, wide);
    Object.assign(entry.link.style, { width: `${wide * (1 + scale)}px`, height: `${tall * (1 + scale)}px`,
      transform: `translate(${x - wide * scale / 2}px,${y - tall * scale / 2}px)` });
    entry.label.style.transform = `rotate(${angle}rad)`;
    entry.label.style.transformOrigin = "left bottom";
    entry.reveal = reduced.matches ? 1.12 : clamp((now - entry.revealAt) / 650, 0, 1.12);
    return { x: x - wide * scale / 2, y: y - tall * scale / 2, wide: wide * (1 + scale), tall: tall * (1 + scale),
      lift: [-tilt / 2, tilt / 2], poster: entry.item.domOnly ? null : entry.item.texture,
      reveal: entry.reveal, seed: entry.slot * 4.2, hover: entry.hover };
  }

  function draw(now) {
    frame = 0;
    if (!width || !height || !visible || document.hidden) return;
    const delta = lastTime ? Math.min((now - lastTime) / 1000, .20) : 1 / 60;
    lastTime = now;
    const moving = Math.abs(target - position) > .002;
    const easing = 1 - Math.pow(.88, delta * 60);
    position = reduced.matches || !moving ? target : lerp(position, target, easing);
    const index = wrap(Math.round(position), items.length);
    if (index !== center) {
      center = index;
      gallery.style.setProperty("--gallery-progress", `${index / Math.max(items.length - 1, 1) * 100}%`);
    }
    const scrambling = !reduced.matches && Math.abs(target - position) > .02;
    if (scrambling) {
      if (frameNumber++ % 3 === 0) title.textContent = `${code(3)} ${code(4)}`;
    } else if (title.textContent !== items[index].work.title) {
      title.textContent = items[index].work.title;
      status.textContent = `${index + 1} / ${items.length} · ${items[index].work.title}`;
    }
    const revealing = entries.some(entry => entry.shown && entry.reveal < 1.12);
    const updateScene = dirty || moving || (revealing && !reduced.matches);
    dirty = false;
    const shapes = updateScene ? entries.map(entry => {
      const offset = wrap(entry.slot - position + entries.length / 2, entries.length) - entries.length / 2;
      return geometry(entry, items.length === 1 ? 0 : offset, now);
    }).filter(Boolean) : [];
    if (renderer) renderer.render(shapes, width, height, reduced.matches ? 0 : now / 1000, updateScene);
    if (moving || (revealing && !reduced.matches) || (renderer && !reduced.matches)) frame = requestAnimationFrame(draw);
  }

  function step(amount) {
    if (items.length < 2) return;
    target = Math.round(target) + amount;
    requestDraw();
  }

  function openDetail(item, trigger) {
    if (dialog.open) return;
    const { work } = item;
    const image = new Image();
    image.alt = work.coverAlt || "";
    image.src = item.source || item.fallback;
    image.addEventListener("error", () => { if (image.getAttribute("src") !== item.fallback) image.src = item.fallback; });
    const blocks = document.createElement("span");
    blocks.className = "design-gallery-reveal";
    blocks.setAttribute("aria-hidden", "true");
    for (let cell = 0; cell < 35; cell += 1) {
      const tile = document.createElement("i");
      tile.style.setProperty("--reveal-delay", `${260 + Math.random() * 730}ms`);
      blocks.append(tile);
    }
    dialog.querySelector(".design-gallery-detail-cover").replaceChildren(image, blocks);
    dialog.querySelector(".design-gallery-detail-category").textContent = work.category || "艺术设计";
    dialog.querySelector("h3").textContent = work.title;
    const summary = dialog.querySelector(".design-gallery-detail-summary");
    summary.replaceChildren();
    appendRich(summary, work.summaryHtml, work.summary);
    summary.hidden = !summary.childNodes.length;
    dialog.querySelector(".design-gallery-detail-link").href = item.href;
    infoTrigger = trigger;
    dialog.showModal();
  }

  dialog.querySelector("button").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => infoTrigger?.focus({ preventScroll: true }));
  gallery.querySelectorAll("[data-gallery-step]").forEach(button => button.addEventListener("click", () => step(Number(button.dataset.galleryStep))));
  gallery.querySelector(".design-gallery-next").addEventListener("click", () => step(Math.min(4, Math.ceil(items.length / 2))));
  stage.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    stage.focus({ preventScroll: true });
    step(event.key === "ArrowLeft" ? -1 : 1);
  });
  stage.addEventListener("wheel", event => {
    if (items.length < 2 || event.ctrlKey) return;
    const delta = event.shiftKey ? event.deltaY || event.deltaX : Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : 0;
    if (!delta) return;
    event.preventDefault();
    target += delta * (event.deltaMode === 1 ? .11 : event.deltaMode === 2 ? 1 : .005);
    requestDraw();
  }, { passive: false });
  stage.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || items.length < 2) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, target, dragging: false };
  });
  stage.addEventListener("pointermove", event => {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    if (!pointer.dragging) {
      if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(event.clientY - pointer.y)) return;
      pointer.dragging = true;
      stage.setPointerCapture(event.pointerId);
      stage.classList.add("is-dragging");
    }
    target = pointer.target - dx / width / (width < 650 ? .58 : .235);
    requestDraw();
  });
  function finishPointer(event) {
    if (pointer?.id !== event.pointerId) return;
    if (pointer.dragging) skipClickUntil = performance.now() + 350;
    pointer = undefined;
    stage.classList.remove("is-dragging");
    requestDraw();
  }
  window.addEventListener("pointerup", finishPointer);
  window.addEventListener("pointercancel", finishPointer);
  canvas.addEventListener("webglcontextlost", () => {
    renderer = null;
    stage.classList.remove("is-rendered");
    requestDraw();
  });
  new ResizeObserver(() => {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (width && height && renderer) renderer.resize(width, height, Math.min(devicePixelRatio, 1.4, 4000 / Math.max(width, height)));
    requestDraw();
  }).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    gallery.classList.toggle("is-visible", visible);
    lastTime = 0;
    requestDraw();
  }).observe(stage);
  document.addEventListener("visibilitychange", requestDraw);
  reduced.addEventListener("change", requestDraw);
  if (items.length < 2) gallery.querySelectorAll(".design-gallery-next, .design-gallery-arrows").forEach(control => { control.hidden = true; });
  stage.classList.toggle("is-rendered", Boolean(renderer));
  title.textContent = items[0].work.title;
  status.textContent = `1 / ${items.length} · ${items[0].work.title}`;
  gallery.hidden = false;
})();
