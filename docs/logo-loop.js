// LogoLoop's horizontal layout with continuous motion, edge fades and drag.
(() => {
  const strip = document.querySelector(".logo-strip");
  const track = strip.querySelector(".logo-track");
  const group = track.querySelector(".logo-group");
  if (!group.childElementCount) return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const speed = 50;
  let offset = 0;
  let width = 0;
  let frame = 0;
  let last = 0;
  let visible = false;
  let focused = false;
  let pointer;
  let drag;
  let velocity = 0;

  function draw() {
    if (!width) return;
    offset = ((offset % width) + width) % width;
    track.style.transform = `translateX(${-offset}px)`;
  }

  function idle() {
    if (motion.matches || focused) return true;
    if (!pointer) return false;
    const box = strip.getBoundingClientRect();
    return pointer.x >= box.left && pointer.x <= box.right && pointer.y >= box.top && pointer.y <= box.bottom;
  }

  function wake() {
    if (!frame && visible && !document.hidden && !drag &&
        (!idle() || Math.abs(velocity) > 1)) {
      last = 0;
      frame = requestAnimationFrame(advance);
    }
  }

  function advance(now) {
    frame = 0;
    if (!visible || document.hidden || drag) return;
    const elapsed = last ? Math.min((now - last) / 1000, .05) : 0;
    last = now;
    if (Math.abs(velocity) > 1 && !motion.matches) {
      offset += velocity * elapsed;
      velocity *= Math.exp(-elapsed * 5);
    } else {
      velocity = 0;
      if (idle()) return;
      offset += speed * elapsed;
    }
    draw();
    frame = requestAnimationFrame(advance);
  }

  function size() {
    const nextWidth = group.getBoundingClientRect().width;
    if (!nextWidth) return;
    offset = width ? offset / width * nextWidth : 0;
    width = nextWidth;
    const copies = Math.ceil(strip.clientWidth / width) + 2;
    while (track.children.length < copies) {
      const clone = group.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      track.append(clone);
    }
    while (track.children.length > copies) track.lastElementChild.remove();
    draw();
    wake();
  }

  window.addEventListener("pointermove", event => {
    pointer = event.pointerType === "mouse" ? { x: event.clientX, y: event.clientY } : null;
    wake();
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { pointer = null; wake(); });
  window.addEventListener("scroll", wake, { passive: true });
  strip.addEventListener("focus", () => { focused = strip.matches(":focus-visible"); });
  strip.addEventListener("blur", () => { focused = false; wake(); });
  strip.addEventListener("dragstart", event => event.preventDefault());
  strip.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    velocity = 0;
    focused = false;
    drag = { id: event.pointerId, x: event.clientX, time: performance.now(), moved: false };
    strip.setPointerCapture(event.pointerId);
  });
  strip.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const distance = drag.x - event.clientX;
    if (!drag.moved && Math.abs(distance) < 3) return;
    drag.moved = true;
    const now = performance.now();
    velocity = Math.min(1400, Math.max(-1400, distance * 1000 / Math.max(12, now - drag.time)));
    drag.x = event.clientX;
    drag.time = now;
    strip.classList.add("is-dragging");
    offset += distance;
    draw();
  });

  function endDrag(event) {
    if (drag?.id !== event.pointerId) return;
    if (event.type !== "pointerup" || !drag.moved || performance.now() - drag.time > 95 || motion.matches) velocity = 0;
    drag = null;
    strip.classList.remove("is-dragging");
    wake();
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) strip.addEventListener(type, endDrag);
  strip.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    offset += (event.key === "ArrowRight" ? 1 : -1) * group.children[0].offsetWidth;
    draw();
  });

  new ResizeObserver(size).observe(strip);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  }).observe(strip);
  document.addEventListener("visibilitychange", wake);
  motion.addEventListener("change", wake);
  size();
})();
