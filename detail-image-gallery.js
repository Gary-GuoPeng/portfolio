(() => {
  const contentByDetail = {
    "#project-reading": ".project-cover > img, .rich-content img",
    "#article-reading": ".document-cover img, .reading-intro img, .reading-body img",
    "#knowledge-document": ".document-cover img, .rich-content img",
    "#project-detail": ".rich-content img"
  };
  const { safeUrl } = window.portfolioSite;

  for (const [selector, imageSelector] of Object.entries(contentByDetail)) {
    const detail = document.querySelector(selector);
    if (!detail) continue;

    const detailImages = () => [...detail.querySelectorAll(imageSelector)]
      .filter(image => safeUrl(image.getAttribute("src")));

    function prepareImages() {
      for (const image of detailImages()) {
        image.dataset.detailPreview = "";
        image.dataset.nativeCursor = "";
        if (image.closest("a[href]")) continue;
        image.tabIndex = 0;
        image.setAttribute("role", "button");
        image.setAttribute("aria-haspopup", "dialog");
        image.setAttribute("aria-label", image.alt ? `放大图片：${image.alt}` : "放大图片");
      }
    }

    const observer = new MutationObserver(prepareImages);
    observer.observe(detail, { childList: true, subtree: true });
    prepareImages();

    function openImage(image, trigger, pointer = false) {
      const images = detailImages();
      const index = images.indexOf(image);
      if (index < 0) return false;
      const heading = detail.querySelector("#dialog-title, #knowledge-title, h1");
      showGallery(images, index, heading?.textContent.trim() || "图片预览", trigger, pointer);
      return true;
    }

    detail.addEventListener("click", event => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest("a[href]");
      const image = event.target instanceof HTMLImageElement ? event.target
        : event.detail === 0 && link && !link.textContent.trim() ? link.querySelector("img") : null;
      if (image && openImage(image, link || image, event.detail > 0 || Boolean(event.pointerType))) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);

    detail.addEventListener("keydown", event => {
      const image = event.target;
      if ((event.key === "Enter" || event.key === " ") && image.matches("img[data-detail-preview][role=button]")) {
        event.preventDefault();
        openImage(image, image);
      }
    });
  }

  function showGallery(images, index, title, trigger, pointer) {
    const dialog = document.createElement("dialog");
    dialog.className = "detail-image-gallery";
    dialog.setAttribute("aria-label", title);
    if (pointer) dialog.dataset.previewPointer = "";
    const viewport = document.createElement("div");
    viewport.className = "detail-image-viewport";
    const stage = document.createElement("button");
    stage.className = "detail-image-stage";
    stage.type = "button";
    stage.autofocus = true;
    stage.setAttribute("aria-label", "关闭图片预览");
    const enlarged = document.createElement("img");
    enlarged.draggable = false;
    stage.append(enlarged);
    viewport.append(stage);
    if (images.length > 1) {
      for (const [step, direction, label, path] of [
        [-1, "previous", "上一张图片", "m15 5-7 7 7 7"],
        [1, "next", "下一张图片", "m9 5 7 7-7 7"]
      ]) {
        const arrow = document.createElement("button");
        arrow.type = "button";
        arrow.className = `detail-image-arrow detail-image-${direction}`;
        arrow.setAttribute("aria-label", label);
        arrow.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
        arrow.addEventListener("click", () => stepImage(step));
        viewport.append(arrow);
      }
    }

    const sidebar = document.createElement("aside");
    sidebar.className = "detail-image-sidebar";
    const heading = document.createElement("h2");
    heading.textContent = title;
    const close = document.createElement("button");
    close.type = "button";
    close.className = "detail-image-close";
    close.setAttribute("aria-label", "关闭图片预览");
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
    close.addEventListener("click", () => dialog.close());
    const grid = document.createElement("div");
    grid.className = "detail-image-thumbnails";
    grid.setAttribute("role", "group");
    grid.setAttribute("aria-label", "图片缩略图");
    const thumbs = images.map((image, position) => {
      const thumb = document.createElement("button");
      thumb.type = "button";
      thumb.setAttribute("aria-label", `第 ${position + 1} 张图片${image.alt ? `：${image.alt}` : ""}`);
      const preview = document.createElement("img");
      preview.src = image.currentSrc || image.src;
      preview.alt = "";
      preview.loading = "lazy";
      thumb.append(preview);
      thumb.addEventListener("click", () => selectImage(position));
      grid.append(thumb);
      return thumb;
    });
    sidebar.append(heading, grid);
    dialog.append(viewport, sidebar, close);

    let selected = -1;
    function selectImage(position) {
      if (position === selected) return;
      thumbs[selected]?.removeAttribute("aria-current");
      selected = position;
      const image = images[position];
      enlarged.alt = image.alt;
      enlarged.src = image.currentSrc || image.src;
      thumbs[position].setAttribute("aria-current", "true");
      thumbs[position].scrollIntoView({ block: "nearest", inline: "nearest" });
    }

    function stepImage(step) {
      selectImage((selected + step + images.length) % images.length);
    }

    let swipe;
    let suppressTap = false;
    stage.addEventListener("pointerdown", event => {
      suppressTap = false;
      if (!event.isPrimary || event.pointerType === "mouse") return;
      swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    stage.addEventListener("pointerup", event => {
      if (swipe?.id !== event.pointerId) return;
      const x = event.clientX - swipe.x;
      const y = event.clientY - swipe.y;
      swipe = undefined;
      suppressTap = Math.hypot(x, y) > 12;
      if (Math.abs(x) >= 40 && Math.abs(x) > Math.abs(y) * 1.25) stepImage(x < 0 ? 1 : -1);
    });
    stage.addEventListener("pointercancel", () => { swipe = undefined; });
    stage.addEventListener("click", () => {
      if (!suppressTap) dialog.close();
      suppressTap = false;
    });
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("keydown", event => {
      delete dialog.dataset.previewPointer;
      if (event.key === "Enter" || event.key === " ") suppressTap = false;
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      stepImage(event.key === "ArrowLeft" ? -1 : 1);
      if (grid.contains(document.activeElement)) thumbs[selected].focus({ preventScroll: true });
    });
    dialog.addEventListener("close", () => {
      dialog.remove();
      if (dialog.hasAttribute("data-preview-pointer")) {
        trigger.dataset.previewPointer = "";
        const focusEvents = new AbortController();
        const restoreKeyboardOutline = () => {
          delete trigger.dataset.previewPointer;
          focusEvents.abort();
        };
        trigger.addEventListener("blur", restoreKeyboardOutline, { signal: focusEvents.signal });
        trigger.addEventListener("keydown", restoreKeyboardOutline, { signal: focusEvents.signal });
      }
      trigger.focus({ preventScroll: true });
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
    selectImage(index);
  }
})();
