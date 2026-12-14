(() => {
  if (!window.portfolioSite || !Array.isArray(window.portfolioContent?.projects)) return;
  const { coverPlaceholder } = window.portfolioContent;
  const { defaults, settings, appendRich, detailAudio, contentKinds, matchesWorkId, dateLabel, monthRangeLabel, displayTagDefinitions, displayTags, workTags, workCategories, workCategoryList, designHallFonts, designHallSize } = window.portfolioSite;
  const { projects, works } = contentKinds(window.portfolioContent);
  const projectTagDefinitions = displayTagDefinitions(projects, settings.projectTags);
  const trackLabels = new Map(settings.projectFilters.map(({ id, title }) => [id, title]));
  const categoryDefinitions = workCategories(works, settings.workCategories);
  const categoryIds = new Set(categoryDefinitions.map(({ id }) => id));
  const tagNames = (entry, design) => [...new Set(
    (design ? workTags(entry) : displayTags(entry, projectTagDefinitions)).map(({ title }) => title)
  )];
  const grid = document.querySelector("#projects");
  const filters = document.querySelector(".project-filters");
  const archive = document.querySelector("#project-archive");
  const cardPreviews = {
    "image/site/ACC财务管理系统重构实践.png": "image/site/card-previews/ACC财务管理系统重构实践.png.webp",
    "image/site/正新集团经营数字化项目封面.png": "image/site/card-previews/正新集团经营数字化项目封面.png.webp",
    "image/site/供应链-封面@1x.png": "image/site/card-previews/供应链-封面@1x.png.webp",
    "image/site/报表通封面.png": "image/site/card-previews/报表通封面.png.webp",
    "image/site/紫幻潮玩盲盒APP海报.png": "image/site/card-previews/紫幻潮玩盲盒APP海报.png.webp",
    "image/site/全电金App移动财务设计实践.png": "image/site/card-previews/全电金App移动财务设计实践.png.webp",
    "image/site/轮安行-封面@1x.png": "image/site/card-previews/轮安行-封面@1x.png.webp",
    "image/site/01-CRM.png": "image/site/card-previews/01-CRM.png.webp",
    "image/site/星核狐太空盲盒展示.png": "image/site/card-previews/星核狐太空盲盒展示.png.webp",
    "image/site/Gemini_Generated_Image_m934awm934awm934.jpeg": "image/site/card-previews/Gemini_Generated_Image_m934awm934awm934.jpeg.webp"
  };
  const cardSources = new WeakMap();
  const cardImages = !archive && "IntersectionObserver" in window ? new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.src = cardSources.get(target);
      cardImages.unobserve(target);
    }
  }, { rootMargin: "240px" }) : null;
  const params = new URLSearchParams(location.search);
  const oldTrack = params.get("track");
  const currentTrack = settings.projectFilters.find(({ id, legacyId }) => oldTrack === id || oldTrack === legacyId)?.id;
  if (currentTrack) params.set("track", currentTrack);
  const entryId = params.get("id");
  const design = params.get("view") === "design" ||
    (entryId && !projects.some(project => project.id === entryId) && works.some(work => matchesWorkId(work, entryId)));

  function create(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function projectCover(project, showNote = false, isTile = false) {
    const cover = create("span", "project-cover");
    const image = create("img", "");
    const original = project.cover || coverPlaceholder;
    let source = original;
    if (isTile && original) {
      try {
        const url = new URL(original, location.href);
        if (url.origin === location.origin && (!url.protocol.startsWith("http") || !url.search)) {
          source = cardPreviews[decodeURIComponent(url.pathname).replace(/^.*?\/image\//, "image/")] || original;
        }
      } catch { /* Keep the original URL if it cannot be decoded. */ }
      if (source !== original) image.addEventListener("error", () => { image.src = original; }, { once: true });
    }
    if (isTile) image.decoding = "async";
    if (isTile && cardImages) {
      cardSources.set(image, source);
      cardImages.observe(image);
    } else {
      if (isTile) image.loading = "lazy";
      image.src = source;
    }
    image.alt = project.coverAlt || "";
    cover.append(image);
    if (showNote && project.coverNote) cover.append(create("span", "cover-note", project.coverNote));
    return cover;
  }

  function tileCover(project, title, isDesign = false) {
    const cover = projectCover(project, false, true);
    const info = create("span", "project-info");
    info.append(create("strong", "project-title", title));
    const tags = tagNames(project, isDesign).slice(0, 3);
    if (tags.length) {
      const pills = create("span", "project-pills");
      pills.append(...tags.map(tag => create("span", "card-pill", tag)));
      const labels = create("span", "display-tags mobile-card-tags");
      labels.append(...tags.map(tag => create("span", "display-tag", tag)));
      info.append(pills, labels);
    }
    cover.append(info);
    return cover;
  }

  function archiveUrl({ id, from, track, category, design = false }) {
    const query = new URLSearchParams();
    if (id) query.set("id", id);
    if (design) query.set("view", "design");
    if (from) query.set("from", from);
    if (design && categoryIds.has(category)) query.set("category", category);
    if (!design && trackLabels.has(track)) query.set("track", track);
    return query.size ? `projects.html?${query}` : "projects.html";
  }

  function showDetail(project) {
    const reading = document.querySelector("#project-reading");
    const from = params.get("from");
    const back = create("a", "back-link", design ? "返回艺术设计" : "返回项目列表");
    back.href = from === "work" || from === "design-work"
      ? `index.html#${from}`
      : archiveUrl({ design, track: params.get("track"), category: params.get("category") });
    if (from === "work") back.textContent = "返回首页产品经理";
    if (from === "design-work") back.textContent = "返回首页艺术设计";
    if (design && from === "design-list") {
      back.href += "#design-list";
      back.textContent = "返回作品列表";
    }
    const icon = create("img", "");
    icon.src = "svg/arrow-back.svg";
    icon.alt = "";
    back.prepend(icon);
    const title = project?.title || (design ? "作品未找到" : "项目未找到");
    reading.append(back, create("h1", "", title));
    if (project) {
      const scope = design ? "work" : "project";
      const engagement = window.portfolioEngagement;
      const date = design ? monthRangeLabel(project) : dateLabel(project);
      if (engagement) {
        reading.append(engagement.detailMeta({ id: project.id, scope, date, tags: tagNames(project, design) }));
        engagement.view(project.id, scope);
      }
      const player = detailAudio(project.audio);
      if (player) reading.append(player);
      if (project.summary || project.summaryHtml) reading.append(
        appendRich(create("div", "reading-intro rich-content"), project.summaryHtml, project.summary));
      if (project.cover) reading.append(projectCover(project, true));
      const body = create("div", "reading-body");
      const sections = design ? [["作品说明", "detail"], ["设计过程与成果", "outcome"]]
        : [["项目工作", "detail"], ["项目成果", "outcome"]];
      for (const [heading, key] of sections) {
        const section = appendRich(create("div", "rich-content"), project[`${key}Html`], project[key]);
        if (section.childNodes.length) body.append(create("h2", "", heading), section);
      }
      reading.append(body);
      if (engagement) reading.append(engagement.mount(project.id, title, scope));
    }
    document.title = `${title} · 郭鹏 Gary`;
    archive.hidden = true;
    reading.hidden = false;
  }

  function setupDesignList(list) {
    const toggle = document.querySelector(".hall-list-link");
    const arrow = toggle.querySelector("span");
    function setExpanded(expanded) {
      list.hidden = !expanded;
      toggle.setAttribute("aria-expanded", String(expanded));
      toggle.firstChild.nodeValue = expanded ? "收起作品列表 " : "浏览作品列表 ";
      arrow.textContent = expanded ? "↖" : "↘";
    }
    const compact = matchMedia("(max-width: 640px), (hover: none) and (pointer: coarse) and (max-width: 950px) and (max-height: 500px)");
    const sync = () => setExpanded(location.hash === "#design-list" ||
      (!location.hash && (compact.matches || categoryIds.has(params.get("category")))));
    sync();
    compact.addEventListener("change", sync);
    window.addEventListener("hashchange", sync);
    toggle.addEventListener("click", () => {
      const expanded = list.hidden;
      setExpanded(expanded);
      location.hash = expanded ? "design-list" : "gallery";
    });
  }

  function render(target, items, context) {
    target.replaceChildren();
    for (const project of items) {
      const card = create("article", "project");
      const link = create("a", "project-tile project-button chroma-card");
      link.href = archiveUrl({ id: project.id, ...context });
      const cover = tileCover(project, project.title, context.design);
      const counts = window.portfolioEngagement?.iconCounts(project.id, context.design ? "work" : "project");
      if (counts) {
        cover.classList.add("has-tile-stats");
        cover.append(counts);
      }
      link.append(cover);
      card.append(link);
      target.append(card);
    }
    const reserved = Number(target.dataset.fill);
    for (let index = items.length; index < reserved; index += 1) {
      const card = create("article", "project project-tile project-placeholder chroma-card");
      card.append(tileCover({}, target.dataset.placeholder));
      target.append(card);
    }
  }

  if (!archive) {
    render(grid, projects.filter(project => project.featured), { from: "work" });
    const designGrid = document.querySelector("#design-projects");
    render(designGrid, works.filter(work => work.designFeatured).slice(0, Number(designGrid.dataset.fill)),
      { design: true, from: "design-work" });
    return;
  }

  if (params.has("id")) {
    showDetail(design ? works.find(entry => matchesWorkId(entry, entryId)) : projects.find(entry => entry.id === entryId));
    document.querySelector("#content-loading")?.remove();
    return;
  }

  const count = document.querySelector("#project-count");

  function setupArchiveFilters({ items, definitions, parameter, matches, context, unit, empty }) {
    const toggle = document.querySelector(".project-filter-toggle");
    const buttons = [{ id: "all", title: "全部" }, ...definitions].map(({ id, title }) => {
      const button = create("button", "", title);
      button.type = "button";
      button.dataset[parameter] = id;
      return button;
    });
    filters.replaceChildren(...buttons);
    if (parameter === "category") filters.setAttribute("aria-label", "按作品分类筛选");
    filters.hidden = !definitions.length;
    toggle.hidden = !definitions.length;
    const setOpen = open => {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "收起筛选" : "展开筛选");
    };
    toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
    toggle.parentElement.addEventListener("keydown", event => {
      if (event.key !== "Escape" || toggle.getAttribute("aria-expanded") !== "true" || !toggle.getClientRects().length) return;
      setOpen(false);
      toggle.focus();
    });
    function applyFilter(active) {
      const selected = active.dataset[parameter];
      toggle.classList.toggle("is-filtered", selected !== "all");
      for (const button of buttons) button.setAttribute("aria-pressed", String(button === active));
      const matching = selected === "all" ? items : items.filter(item => matches(item, selected));
      render(grid, matching, { ...context, [parameter]: selected });
      count.toggleAttribute("data-empty", !matching.length);
      count.textContent = matching.length ? `共 ${matching.length} ${unit}` : empty;
    }
    for (const button of buttons) button.addEventListener("click", () => applyFilter(button));
    applyFilter(buttons.find(button => button.dataset[parameter] === params.get(parameter)) || buttons[0]);
  }

  if (design) {
    document.title = "艺术设计 · 郭鹏 Gary";
    document.querySelector("main").classList.add("design-archive");
    const { eyebrow, title, font, desktopSize, mobileSize } = { ...defaults.designHall, ...settings.designHall };
    const kicker = document.querySelector(".hall-kicker");
    const eyebrowText = eyebrow.trim();
    const titleText = title.trim();
    const heading = document.querySelector("#hall-title");
    kicker.lastElementChild.textContent = eyebrowText;
    kicker.hidden = !eyebrowText;
    if (titleText && titleText !== defaults.designHall.title) {
      heading.textContent = titleText;
    }
    const fontFamily = designHallFonts[font]?.family;
    if (fontFamily) heading.style.fontFamily = fontFamily;
    for (const [property, value] of [["--hall-title-desktop", desktopSize], ["--hall-title-mobile", mobileSize]]) {
      const size = Number(value);
      if (value !== "" && Number.isInteger(size) && size >= designHallSize.min) {
        heading.style.setProperty(property, `${Math.min(size, designHallSize.max)}px`);
      }
    }
    const list = document.querySelector(".project-list");
    list.removeAttribute("aria-label");
    list.setAttribute("aria-labelledby", "hall-title");
    setupArchiveFilters({ items: works, definitions: categoryDefinitions, parameter: "category",
      matches: (work, id) => workCategoryList(work, categoryDefinitions).some(category => category.id === id), context: { design: true, from: "design-list" },
      unit: "件设计作品", empty: works.length ? "暂无匹配作品" : "暂无设计作品" });
    document.querySelector("#content-loading")?.remove();
    const hall = document.querySelector(".hall-banner");
    if (works.length && window.initDesignHall) {
      hall.hidden = false;
      setupDesignList(list);
      function initializeHall() {
        try {
          window.initDesignHall(works);
        } catch (error) {
          hall.hidden = true;
          list.hidden = false;
          console.warn("作品画廊暂不可用", error);
        }
      }
      if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(([entry]) => {
          if (!entry.isIntersecting || !entry.intersectionRect.width) return;
          observer.disconnect();
          initializeHall();
        }, { rootMargin: "160px" });
        observer.observe(hall);
      } else if (hall.clientWidth) {
        initializeHall();
      }
    } else {
      hall.hidden = true;
      list.hidden = false;
    }
    return;
  }
  archive.closest("main").classList.add("projects-archive");
  document.querySelector("#project-banner").hidden = false;
  setupArchiveFilters({ items: projects, definitions: settings.projectFilters, parameter: "track",
    matches: (project, id) => project.tracks.includes(id), unit: "个项目", empty: "暂无匹配项目" });
  document.querySelector("#content-loading")?.remove();
})();
