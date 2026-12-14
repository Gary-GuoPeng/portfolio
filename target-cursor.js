// TargetCursor's spinning reticle and target-lock interaction on pointer devices.
(() => {
  const root = document.documentElement;
  const policy = matchMedia("(any-pointer: fine) and (prefers-reduced-motion: no-preference)");
  const targets = "a[href], button:not(:disabled), summary, [data-cursor-target], .logo-group li";
  const native = "video, iframe, input, textarea, select, [contenteditable], dialog[open], [data-native-cursor]";
  const reticle = document.createElement("div");
  reticle.className = "target-cursor";
  reticle.setAttribute("aria-hidden", "true");
  const spin = document.createElement("div");
  spin.className = "target-cursor-reticle";
  for (let corner = 0; corner < 4; corner += 1) {
    const arm = document.createElement("span");
    arm.className = "target-cursor-corner";
    spin.append(arm);
  }
  reticle.append(spin);
  const dot = document.createElement("div");
  dot.className = "target-cursor-dot";
  dot.setAttribute("aria-hidden", "true");
  document.body.append(reticle, dot);

  let point;
  let frame = 0;

  function press(active) {
    reticle.classList.toggle("is-pressed", active);
    dot.classList.toggle("is-pressed", active);
  }

  function hide() {
    point = null;
    root.classList.remove("using-target-cursor");
    press(false);
  }

  function draw() {
    frame = 0;
    if (!point || !policy.matches) return;
    const hit = document.elementFromPoint(point.x, point.y);
    if (!hit || hit.closest(native) || document.fullscreenElement) {
      root.classList.remove("using-target-cursor");
      return;
    }
    const target = hit.closest(targets);
    let { x, y } = point;
    let width = 36;
    let height = 36;
    let radius = 1;
    if (target) {
      const box = target.getBoundingClientRect();
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      const lean = distance => Math.max(-5, Math.min(5, distance * .14));
      x = cx + lean(point.x - cx);
      y = cy + lean(point.y - cy);
      width = box.width + 12;
      height = box.height + 12;
      radius = Math.min(9, (parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0) + 3);
    }
    reticle.classList.toggle("is-locked", Boolean(target));
    reticle.style.width = `${width}px`;
    reticle.style.height = `${height}px`;
    reticle.style.setProperty("--cursor-radius", `${radius}px`);
    reticle.style.left = `${x}px`;
    reticle.style.top = `${y}px`;
    dot.style.left = `${point.x}px`;
    dot.style.top = `${point.y}px`;
    root.classList.add("using-target-cursor");
  }

  function wake() {
    if (!frame && point) frame = requestAnimationFrame(draw);
  }

  window.addEventListener("pointermove", event => {
    if (!policy.matches || event.pointerType !== "mouse") {
      hide();
      return;
    }
    point = { x: event.clientX, y: event.clientY };
    wake();
  }, { passive: true });
  window.addEventListener("pointerdown", event => {
    if (point && event.pointerType === "mouse" && event.button === 0) press(true);
  }, { passive: true });
  window.addEventListener("pointerup", () => press(false), { passive: true });
  window.addEventListener("pointercancel", hide);
  window.addEventListener("scroll", wake, { passive: true, capture: true });
  window.addEventListener("resize", wake);
  window.addEventListener("blur", hide);
  root.addEventListener("pointerleave", hide);
  document.addEventListener("fullscreenchange", hide);
  document.addEventListener("visibilitychange", () => { if (document.hidden) hide(); });
  policy.addEventListener("change", hide);
})();
