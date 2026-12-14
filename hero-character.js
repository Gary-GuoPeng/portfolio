(() => {
  const banner = document.querySelector("#home");
  const video = banner.querySelector("#home-banner-video");
  const canvas = banner.querySelector(".hero-character");
  const context = canvas.getContext("2d", { alpha: false });
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(any-pointer: fine)");
  const narrowScreen = matchMedia("(max-width: 640px)");
  const originalSource = video.getAttribute("src");
  const isDefaultVideo = originalSource === window.portfolioSite.defaults.homeVideo.video;
  const mobileSource = "video/site/previews/home-mobile.m4v";
  const frameRoot = "image/hero-character-cbe38a8d/";
  const atlasColumns = 4;
  const atlasCapacity = 16;
  const frameCount = 80;
  const neutral = 0;
  const blinkStart = 3;
  const blinkEnd = 11;
  const directionFrames = [28, 36, 46, 53, 62, 69, 78, 15];
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const wrap = value => (value % frameCount + frameCount) % frameCount;
  const distanceTo = (from, to) => wrap(to - from + frameCount / 2) - frameCount / 2;
  let atlases;
  let loading;
  let failed = false;
  let mobileFailed = false;
  let visible = false;
  let pointer;
  let target = neutral;
  let targetDirty = false;
  let position = neutral;
  let painted = -1;
  let animation = 0;
  let previousTime = 0;
  let blinkRequested = false;
  let blinkTime = 0;

  function paint(index) {
    if (painted === index) return;
    const tile = index % atlasCapacity;
    const { width, height } = canvas;
    context.drawImage(atlases[Math.floor(index / atlasCapacity)],
      (tile % atlasColumns) * width, Math.floor(tile / atlasColumns) * height,
      width, height, 0, 0, width, height);
    painted = index;
  }

  function updateTarget() {
    targetDirty = false;
    target = neutral;
    const rect = banner.getBoundingClientRect();
    if (!pointer || !rect.width || !rect.height ||
      pointer.x < rect.left || pointer.x > rect.right || pointer.y < rect.top || pointer.y > rect.bottom) {
      pointer = undefined;
      return;
    }
    const scale = Math.max(rect.width / canvas.width, rect.height / canvas.height);
    const faceX = rect.left + (rect.width - canvas.width * scale) * .6 + canvas.width * .64 * scale;
    const faceY = rect.top + (rect.height - canvas.height * scale) * .5 + canvas.height * .39 * scale;
    const horizontal = (pointer.x - faceX) / Math.max(1, (pointer.x < faceX ? faceX - rect.left : rect.right - faceX));
    const vertical = (pointer.y - faceY) / Math.max(1, (pointer.y < faceY ? faceY - rect.top : rect.bottom - faceY));
    const radius = Math.hypot(horizontal, vertical);
    if (radius < .12) return;
    const sector = (Math.atan2(vertical, horizontal) * 4 / Math.PI + 8) % 8;
    const start = Math.floor(sector);
    const first = directionFrames[start];
    const last = directionFrames[(start + 1) % directionFrames.length];
    target = wrap(first + distanceTo(first, last) * (sector - start));
  }

  function draw(now) {
    if (targetDirty) updateTarget();
    const elapsed = previousTime ? Math.min(now - previousTime, 34) : 16;
    previousTime = now;
    if (blinkTime) {
      position = Math.min(blinkEnd, blinkStart + (now - blinkTime) * .008);
      paint(Math.round(position));
      if (position === blinkEnd) blinkTime = 0;
      animation = requestAnimationFrame(draw);
      return;
    }
    const distance = distanceTo(position, blinkRequested ? blinkStart : target);
    const speed = Math.min(68, 14 + Math.abs(distance) * 4);
    position = wrap(position + clamp(distance, -elapsed * speed / 1000, elapsed * speed / 1000));
    paint(wrap(Math.round(position)));
    if (Math.abs(distance) < .05) {
      if (blinkRequested) {
        blinkRequested = false;
        blinkTime = now;
      } else {
        animation = previousTime = 0;
        return;
      }
    }
    animation = requestAnimationFrame(draw);
  }

  function scheduleDraw() {
    targetDirty = true;
    if (!animation && canvas.classList.contains("is-current")) animation = requestAnimationFrame(draw);
  }

  function allowFrames() {
    return isDefaultVideo && context && finePointer.matches && !reducedMotion.matches && !failed;
  }

  function syncPlayback() {
    const active = visible && !document.hidden && !reducedMotion.matches;
    const interactive = active && allowFrames() && atlases;
    if (interactive) {
      video.pause();
      paint(wrap(Math.round(position)));
      canvas.classList.add("is-current");
      scheduleDraw();
      return;
    }
    cancelAnimationFrame(animation);
    animation = previousTime = blinkTime = 0;
    blinkRequested = false;
    position = neutral;
    canvas.classList.remove("is-current");
    if (!active) {
      pointer = undefined;
      targetDirty = false;
    }
    if (active && !allowFrames() && !navigator.connection?.saveData) {
      const source = isDefaultVideo && narrowScreen.matches && !finePointer.matches && !mobileFailed
        ? mobileSource : originalSource;
      if (source && source !== video.getAttribute("src")) video.setAttribute("src", source);
      if (source) video.play().catch(() => {});
    } else video.pause();
  }
  video.addEventListener("error", () => {
    if (video.getAttribute("src") !== mobileSource) return;
    mobileFailed = true;
    syncPlayback();
  });

  function loadFrames() {
    if (loading) return;
    loading = Promise.all(Array.from({ length: Math.ceil(frameCount / atlasCapacity) }, (_, index) => {
      const image = new Image();
      image.fetchPriority = "low";
      image.src = `${frameRoot}frames-${index}.jpg`;
      return image.decode().then(() => image);
    })).then(images => {
      atlases = images;
      syncPlayback();
    }).catch(() => {
      failed = true;
      syncPlayback();
    });
  }

  function resetPointer() {
    pointer = undefined;
    blinkRequested = false;
    blinkTime = 0;
    scheduleDraw();
  }

  banner.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || !allowFrames()) return;
    pointer = { x: event.clientX, y: event.clientY };
    if (visible) loadFrames();
    scheduleDraw();
  }, { passive: true });
  banner.addEventListener("pointerleave", resetPointer);
  banner.addEventListener("click", event => {
    if (!pointer || !event.detail || !canvas.classList.contains("is-current") || event.target.closest("a, button, .hero-text-loop")) return;
    if (!blinkTime) blinkRequested = true;
    scheduleDraw();
  });
  window.addEventListener("scroll", () => { if (pointer) scheduleDraw(); }, { passive: true });
  new ResizeObserver(() => { if (pointer) scheduleDraw(); }).observe(banner);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  }).observe(banner);
  reducedMotion.addEventListener("change", syncPlayback);
  finePointer.addEventListener("change", syncPlayback);
  narrowScreen.addEventListener("change", syncPlayback);
  document.addEventListener("visibilitychange", syncPlayback);
})();
