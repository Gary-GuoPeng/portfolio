(() => {
  const section = document.querySelector("#project-banner:not([hidden])");
  if (!section) return;

  const content = window.portfolioContent;
  const { contentKinds, projectBannerCover, settings, displayTagDefinitions, displayTags } = window.portfolioSite;
  const { projects } = contentKinds(content);
  const tagDefinitions = displayTagDefinitions(projects, settings.projectTags);
  const dwellTime = 20_000;
  const slots = projects.flatMap(project => {
    const src = projectBannerCover(project, content.coverPlaceholder);
    return src ? [{ src, tags: displayTags(project, tagDefinitions).slice(0, 3).map(({ title }) => title).join(" · "), title: project.title }] : [];
  });
  if (!slots.length) {
    section.hidden = true;
    return;
  }

  const carousel = section.querySelector(".hero-carousel");
  const backdrop = section.querySelector(".hero-slides");
  const heading = section.querySelector("#hero-title");
  const roleLine = heading.querySelector("span");
  const nameLine = heading.querySelector("em");
  const track = carousel.querySelector(".hero-carousel-thumbs");
  const playback = carousel.querySelector(".hero-carousel-playback");
  const icon = playback.querySelector("img");
  const status = carousel.querySelector('[role="status"]');
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const wrap = value => ((value % slots.length) + slots.length) % slots.length;
  const wrapDistance = value => wrap(value + slots.length / 2) - slots.length / 2;
  let index = 0;
  let timer = 0;
  let wheelTimer = 0;
  let paused = reducedMotion.matches;
  let inView = true;
  let drag;
  let suppressClick = false;
  let renderVersion = 0;
  let position = reducedMotion.matches ? 0 : -1.5;
  let target = 0;
  let frame = 0;
  let lastFrame = 0;
  let spacing = 1;
  let halfWidth = 1;
  let radius = 1;

  const buttons = slots.map((source, offset) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", `显示项目：${source.title}`);
    const thumb = document.createElement("img");
    thumb.src = source.src;
    thumb.draggable = false;
    thumb.alt = "";
    thumb.loading = offset < 3 ? "eager" : "lazy";
    thumb.decoding = "async";
    button.append(thumb);
    button.addEventListener("click", () => select(Math.round(position + wrapDistance(offset - position)), true));
    track.append(button);
    return button;
  });

  function updateCaption(source) {
    roleLine.textContent = source.tags;
    nameLine.textContent = source.title;
    heading.dispatchEvent(new Event("captionchange"));
  }

  async function showBackground(offset) {
    const version = ++renderVersion;
    const source = slots[offset];
    const current = backdrop.querySelector(".is-current");
    if (current?.getAttribute("src") === source.src) {
      updateCaption(source);
      return;
    }

    const media = new Image();
    media.alt = "";
    media.src = source.src;
    try {
      await media.decode();
    } catch {
      return;
    }
    if (version !== renderVersion) return;

    const { naturalWidth: width, naturalHeight: height } = media;
    if (width && height) section.style.setProperty("--banner-ratio", `${width} / ${height}`);
    backdrop.querySelector(":not(.is-current)")?.remove();
    backdrop.append(media);
    backdrop.classList.add("has-photo");
    // Commit the transparent starting frame before crossfading.
    media.getBoundingClientRect();
    current?.classList.remove("is-current");
    media.classList.add("is-current");
    updateCaption(source);
  }

  function schedule() {
    clearTimeout(timer);
    const canPlay = !paused && inView && !document.hidden;
    if (!canPlay || slots.length < 2 || drag || wheelTimer ||
      track.matches(":hover") || track.querySelector(":focus-visible")) return;
    timer = setTimeout(() => select(target + 1), dwellTime);
  }

  function layout(now) {
    frame = 0;
    const delta = lastFrame ? Math.min(now - lastFrame, 48) : 16.67;
    lastFrame = now;
    const distance = target - position;
    const settled = reducedMotion.matches || Math.abs(distance) < .001;
    const movement = settled ? distance : distance * (1 - Math.pow(.85, delta / 16.67));
    position += movement;
    const wave = settled ? 0 : Math.min(Math.abs(movement) * 13, 1);

    buttons.forEach((button, offset) => {
      const slot = wrapDistance(offset - position);
      const x = slot * spacing;
      const reach = Math.max(-halfWidth, Math.min(halfWidth, x));
      const angle = Math.asin(reach / radius);
      const y = radius * (1 - Math.cos(angle));
      const ripple = Math.sin(slot * 1.2 - now / 160) * wave;
      const scale = 1 + .15 * Math.max(1 - Math.abs(slot), 0);
      button.style.transform = `translate(-50%, -50%) translate(${x}px, ${y + ripple * 4}px) rotate(${angle}rad) perspective(460px) rotateY(${ripple * 8}deg) scale(${scale})`;
    });
    if (!settled) wake();
    else lastFrame = 0;
  }

  function wake() {
    if (!frame) frame = requestAnimationFrame(layout);
  }

  function measure() {
    halfWidth = Math.max(track.clientWidth / 2, 1);
    spacing = buttons[0].offsetWidth * 1.24;
    const depth = Math.min(Math.max(1, track.clientHeight * .17), halfWidth / 2);
    radius = (halfWidth ** 2 + depth ** 2) / (2 * depth);
    wake();
  }

  function select(requested, announce = false) {
    clearTimeout(wheelTimer);
    wheelTimer = 0;
    target = requested;
    index = wrap(requested);
    buttons.forEach((button, offset) => {
      button.setAttribute("aria-pressed", String(index === offset));
      button.tabIndex = index === offset ? 0 : -1;
    });
    wake();
    showBackground(index);
    if (announce) status.textContent = `当前项目：${slots[index].title}`;
    schedule();
  }

  function updatePlayback() {
    playback.setAttribute("aria-label", paused ? "播放轮播" : "暂停轮播");
    icon.src = paused ? "svg/play.svg" : "svg/pause.svg";
    schedule();
  }

  playback.addEventListener("click", () => {
    paused = !paused;
    updatePlayback();
  });
  section.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    const onTrack = track.contains(event.target);
    if (!onTrack && event.target.closest(".hero-carousel, a, button, input, h1, p")) return;
    clearTimeout(wheelTimer);
    wheelTimer = 0;
    suppressClick = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: position,
      slot: Math.round(target), surface: onTrack ? track : section, samples: [], moved: false };
    schedule();
  });
  window.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const distance = event.clientX - drag.x;
    const vertical = event.clientY - drag.y;
    if (!drag.moved && Math.max(Math.abs(distance), Math.abs(vertical)) < 6) return;
    if (!drag.moved) {
      if ((drag.surface === section || event.pointerType !== "mouse") && Math.abs(vertical) > Math.abs(distance)) {
        drag = undefined;
        schedule();
        return;
      }
      drag.moved = true;
      suppressClick = true;
      drag.surface.setPointerCapture(event.pointerId);
      drag.surface.classList.add("is-dragging");
    }
    if (drag.surface === section) {
      drag.distance = distance;
      const travel = event.pointerType === "mouse" ? 52 : Math.max(90, section.clientWidth * .18);
      target = drag.slot - Math.max(-1, Math.min(1, distance / travel));
      wake();
      return;
    }
    target = drag.start - distance / spacing;
    drag.samples.push({ x: event.clientX, time: performance.now() });
    if (drag.samples.length > 6) drag.samples.shift();
    wake();
  }, { passive: true });

  function endDrag(event) {
    if (drag?.id !== event.pointerId) return;
    const { moved, samples, surface, slot, distance } = drag;
    drag = undefined;
    surface.classList.remove("is-dragging");
    if (!moved) {
      schedule();
      return;
    }
    if (surface === section) {
      const threshold = event.pointerType === "mouse" ? 14 : 34;
      const advance = event.type === "pointerup" && Math.abs(distance) >= threshold;
      select(advance ? slot - Math.sign(distance) : slot, advance);
      return;
    }
    const first = samples[0];
    const last = samples.at(-1);
    const velocity = event.type === "pointerup" && performance.now() - last.time < 90
      ? (last.x - first.x) / Math.max(last.time - first.time, 16) : 0;
    const coast = reducedMotion.matches ? 0 : Math.max(-2, Math.min(2, velocity * 130 / spacing));
    select(Math.round(target - coast), true);
  }

  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);
  section.addEventListener("lostpointercapture", event => {
    if (event.target === drag?.surface) endDrag(event);
  });
  track.addEventListener("click", event => {
    if (suppressClick && event.detail) {
      event.preventDefault();
      event.stopPropagation();
    }
    suppressClick = false;
  }, true);

  section.addEventListener("wheel", event => {
    if (event.ctrlKey || (!track.contains(event.target) && event.target.closest("a, button"))) return;
    const delta = event.shiftKey ? event.deltaX || event.deltaY : event.deltaX;
    if (!delta || (!event.shiftKey && Math.abs(delta) <= Math.abs(event.deltaY)) || drag) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? track.clientWidth : 1;
    target += delta * unit / spacing;
    wake();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => select(Math.round(target), true), 130);
    schedule();
  }, { passive: false });

  track.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const focused = buttons.indexOf(event.target);
    if (focused < 0) return;
    const direction = event.key === "ArrowLeft" ? -1 : 1;
    event.preventDefault();
    select(Math.round(target + wrapDistance(focused - target)) + direction, true);
    buttons[index].focus({ preventScroll: true });
  });
  for (const event of ["pointerenter", "pointerleave", "focusin", "focusout"]) {
    carousel.addEventListener(event, () => requestAnimationFrame(schedule));
  }
  reducedMotion.addEventListener("change", event => {
    paused = event.matches;
    wake();
    updatePlayback();
  });
  document.addEventListener("visibilitychange", schedule);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  }).observe(section);

  carousel.hidden = false;
  carousel.style.setProperty("--gallery-length", slots.length);
  playback.hidden = slots.length < 2;
  measure();
  new ResizeObserver(measure).observe(track);
  select(0);
  updatePlayback();
})();
