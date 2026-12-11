(() => {
  const gallery = document.querySelector(".video-gallery");
  const { projectReel, coverPlaceholder } = window.portfolioContent;
  const clips = window.portfolioSite.settings.videos.map(({ title, video, poster }) => ({
    src: video, poster: poster || coverPlaceholder, label: title
  }));
  if (projectReel.video) clips.push({ src: projectReel.video, poster: projectReel.poster, label: "精选项目动效" });
  if (!clips.length) {
    gallery.closest("section").hidden = true;
    return;
  }

  function create(tag, className) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    return element;
  }

  let active = -1;
  let playing = null;
  const panels = clips.map(clip => {
    const panel = create("div", "video-panel");
    const button = create("button", "video-preview");
    button.type = "button";
    button.setAttribute("aria-label", `播放${clip.label}`);
    const poster = create("img", "video-poster");
    poster.src = clip.poster || coverPlaceholder;
    poster.alt = "";
    poster.loading = "lazy";
    const caption = create("span", "video-caption");
    const label = create("span", "video-caption-title");
    label.textContent = clip.label;
    const icon = create("img", "video-play-icon");
    icon.src = "svg/play.svg";
    icon.alt = "";
    caption.append(label, icon);
    button.append(poster, caption);
    panel.append(button);
    gallery.append(panel);
    return { panel, button, clip };
  });

  gallery.style.setProperty("--expanded-grow", Math.max(1, .64 * (panels.length - 1) / .36));
  function open(index) {
    if (index === active) return;
    active = index;
    for (const [offset, { panel }] of panels.entries()) {
      panel.classList.toggle("is-expanded", offset === index);
      panel.style.setProperty("--panel-direction", Math.sign(index - offset));
      panel.style.setProperty("--panel-drift", Math.max(-1.5, Math.min(1.5, index - offset)));
    }
  }

  const player = create("div", "video-player");
  const video = create("video");
  video.controls = true;
  video.playsInline = true;
  const close = create("button", "video-close");
  close.type = "button";
  close.textContent = "×";
  close.setAttribute("aria-label", "返回视频封面");
  player.append(video, close);

  function stop() {
    if (!playing) return;
    video.pause();
    player.remove();
    video.removeAttribute("src");
    video.load();
    playing.button.hidden = false;
    playing = null;
  }

  function play(index) {
    stop();
    open(index);
    playing = panels[index];
    video.poster = playing.clip.poster;
    video.src = playing.clip.src;
    video.setAttribute("aria-label", playing.clip.label);
    playing.panel.append(player);
    playing.button.hidden = true;
    video.focus({ preventScroll: true });
    video.play().catch(() => {});
  }

  close.addEventListener("click", () => {
    const button = playing?.button;
    stop();
    button?.focus({ preventScroll: true });
  });
  player.addEventListener("keydown", event => {
    if (event.key === "Escape" && !document.fullscreenElement) close.click();
  });
  for (const [index, { button }] of panels.entries()) {
    button.addEventListener("pointermove", event => {
      if (event.pointerType === "mouse" && !playing) open(index);
    });
    button.addEventListener("focus", () => { if (!playing) open(index); });
    button.addEventListener("click", () => play(index));
  }
  open(panels.length - 1);
})();
