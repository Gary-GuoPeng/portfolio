(() => {
  const gallery = document.querySelector(".video-gallery");
  const content = window.portfolioContent;
  const { safeUrl, videoWorks, videoPreviewSource, mediaElement } = window.portfolioSite;
  const clips = videoWorks(content).map(({ title, video, poster, href }) => ({
    src: safeUrl(video), href: safeUrl(href), poster: safeUrl(poster) || content.coverPlaceholder, label: title
  })).filter(clip => clip.src || clip.href);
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
    poster.src = clip.poster;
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
  const close = create("button", "video-close");
  close.type = "button";
  close.textContent = "×";
  close.setAttribute("aria-label", "返回视频封面");
  let media;

  function stop() {
    if (!playing) return;
    if (media instanceof HTMLVideoElement) media.pause();
    media.remove();
    media = null;
    player.replaceChildren();
    player.remove();
    playing.button.hidden = false;
    playing = null;
  }

  function play(index) {
    stop();
    open(index);
    playing = panels[index];
    const { src, href, label, poster } = playing.clip;
    const source = videoPreviewSource(src, href);
    media = mediaElement(source, label, poster);
    const status = create("p", "video-playback-message");
    status.hidden = !source.needsEmbed;
    status.setAttribute("role", "status");
    status.textContent = "若播放器未显示，请使用平台嵌入链接或视频直链。";
    media.addEventListener("error", () => {
      status.textContent = "视频无法播放，请检查视频地址。";
      status.hidden = false;
    });
    player.append(media, status, close);
    playing.panel.append(player);
    playing.button.hidden = true;
    close.focus({ preventScroll: true });
    if (media instanceof HTMLVideoElement) media.play().catch(() => {});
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
