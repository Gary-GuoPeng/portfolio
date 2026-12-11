(() => {
  const section = document.querySelector("#project-banner:not([hidden])");
  if (!section) return;

  const { hero, projectReel, coverPlaceholder } = window.portfolioContent;
  const { projects } = window.portfolioSite.contentKinds(window.portfolioContent);
  const slotCount = 8;
  const dwellTime = 20_000;
  const selected = (window.portfolioMedia || []).filter(source => source.banner);
  const candidates = [
    ...selected,
    { src: projectReel.video, type: "video", poster: projectReel.poster, caption: ["MOTION / DESIGN", "精选项目动效"] },
    ...projects.filter(project => project.cover && project.cover !== coverPlaceholder)
      .map(project => ({ src: project.cover, type: "image", caption: [project.category, project.title] }))
  ];
  const sources = new Map();
  for (const source of candidates) {
    if (source.src && !sources.has(source.src)) sources.set(source.src, source);
  }
  const slots = [...sources.values()].slice(0, slotCount);
  if (!slots.length) return;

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
    const isVideo = source.type === "video";
    button.setAttribute("aria-label", `显示第 ${offset + 1} 张背景${isVideo ? "视频" : "图片"}`);
    const thumb = document.createElement(isVideo && !source.poster ? "video" : "img");
    thumb.src = source.poster || source.src;
    thumb.draggable = false;
    if (thumb instanceof HTMLVideoElement) {
      thumb.preload = "metadata";
      thumb.muted = true;
      thumb.playsInline = true;
      thumb.setAttribute("aria-hidden", "true");
    } else {
      thumb.alt = "";
      thumb.loading = offset < 3 ? "eager" : "lazy";
      thumb.decoding = "async";
    }
    button.append(thumb);
    if (isVideo) {
      button.classList.add("is-video");
      const badge = document.createElement("img");
      badge.src = "svg/play.svg";
      badge.alt = "";
      badge.className = "video-badge";
      button.append(badge);
    }
    button.addEventListener("click", () => select(Math.round(position + wrapDistance(offset - position)), true));
    track.append(button);
    return button;
  });

  function caption(source, offset) {
    if (source.caption) return source.caption;
    const filename = decodeURIComponent(source.src.split("/").pop());
    return hero.slideCopy?.[filename] || [
      source.type === "video" ? "MOTION / DESIGN" : "VISUAL / DESIGN",
      `视觉探索 ${String(offset + 1).padStart(2, "0")}`
    ];
  }

  async function showBackground(offset) {
    const version = ++renderVersion;
    const source = slots[offset];
    const current = backdrop.querySelector(".is-current");
    if (current?.getAttribute("src") === source.src) return;

    const isVideo = source.type === "video";
    const media = isVideo ? document.createElement("video") : new Image();
    if (isVideo) {
      media.muted = true;
      media.playsInline = true;
      media.loop = true;
      media.preload = "auto";
      if (source.poster) media.poster = source.poster;
      media.setAttribute("aria-hidden", "true");
    } else {
      media.alt = "";
    }

    try {
      if (isVideo) {
        await new Promise((resolve, reject) => {
          media.addEventListener("loadeddata", resolve, { once: true });
          media.addEventListener("error", reject, { once: true });
          media.src = source.src;
        });
      } else {
        media.src = source.src;
        await media.decode();
      }
    } catch {
      return;
    }
    if (version !== renderVersion) return;

    const width = isVideo ? media.videoWidth : media.naturalWidth;
    const height = isVideo ? media.videoHeight : media.naturalHeight;
    if (width && height) section.style.setProperty("--banner-ratio", `${width} / ${height}`);
    backdrop.querySelector(":not(.is-current)")?.remove();
    backdrop.append(media);
    backdrop.classList.add("has-photo");
    // Commit the transparent starting frame before crossfading.
    media.getBoundingClientRect();
    if (current instanceof HTMLVideoElement) current.pause();
    current?.classList.remove("is-current");
    media.classList.add("is-current");
    const [role, name] = caption(source, offset);
    roleLine.textContent = role;
    nameLine.textContent = name;
    heading.dispatchEvent(new Event("captionchange"));
    schedule();
  }

  function schedule() {
    clearTimeout(timer);
    const activeVideo = backdrop.querySelector("video.is-current");
    const canPlay = !paused && inView && !document.hidden;
    if (activeVideo) {
      if (canPlay) activeVideo.play().catch(() => {});
      else activeVideo.pause();
    }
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
    if (announce) status.textContent = `已显示第 ${index + 1} 张背景${slots[index].type === "video" ? "视频" : "图片"}`;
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
