(() => {
  const loop = document.querySelector(".hero-text-loop");
  if (!loop || loop.hidden) return;

  const track = loop.querySelector(".hero-text-loop-track");
  const unit = track.firstElementChild;
  const speed = 70;
  let visible = false;

  function resize() {
    const period = unit.getBoundingClientRect().width;
    if (!period || !loop.clientWidth) return;
    const count = Math.ceil(loop.clientWidth / period) + 2;
    while (track.children.length < count) track.append(unit.cloneNode(true));
    while (track.children.length > count) track.lastElementChild.remove();
    loop.style.setProperty("--hero-loop-distance", `${period}px`);
    loop.style.setProperty("--hero-loop-duration", `${period / speed}s`);
    loop.dataset.ready = "";
  }

  function syncMotion() {
    loop.toggleAttribute("data-active", visible && !document.hidden);
  }

  document.addEventListener("visibilitychange", syncMotion);
  new ResizeObserver(resize).observe(loop);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; syncMotion(); }).observe(loop);
  document.fonts?.ready.then(resize);
})();
