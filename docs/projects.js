(() => {
  const { coverPlaceholder } = window.portfolioContent;
  const { settings, appendRich, contentKinds, dateLabel, workTags } = window.portfolioSite;
  const { projects, works } = contentKinds(window.portfolioContent);
  const trackLabels = new Map(settings.projectFilters.map(({ id, title }) => [id, title]));
  const workLabels = new Set(settings.workFilters.map(({ id }) => id));
  const displayCategories = (entry, isDesign) => [...new Set([
    ...(isDesign ? workTags(entry).map(({ title }) => title) : (entry.tracks || []).map(track => trackLabels.get(track) || track)),
    entry.category
  ].filter(Boolean))];
  const grid = document.querySelector("#projects");
  const filters = document.querySelector(".project-filters");
  const archive = document.querySelector("#project-archive");
  const params = new URLSearchParams(location.search);
  const entryId = params.get("id");
  const design = params.get("view") === "design" ||
    (entryId && !projects.some(project => project.id === entryId) && works.some(work => work.id === entryId));

  function create(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function projectCover(project, showNote = false) {
    const cover = create("span", "project-cover");
    const image = create("img", "");
    image.src = project.cover || coverPlaceholder;
    image.alt = project.coverAlt || "";
    cover.append(image);
    if (showNote && project.coverNote) cover.append(create("span", "cover-note", project.coverNote));
    return cover;
  }

  function tileCover(project, title, showTracks = true, isDesign = false) {
    const cover = projectCover(project);
    const info = create("span", "project-info");
    const categories = displayCategories(project, isDesign);
    if (categories.length) {
      info.append(create("span", "project-category", showTracks ? categories.join(" · ") : project.category || categories[0]));
      const pills = create("span", "project-pills");
      pills.setAttribute("aria-hidden", "true");
      pills.append(...categories.map(category => create("span", "card-pill", category)));
      info.append(pills);
    }
    info.append(create("strong", "project-title", title));
    cover.append(info);
    return cover;
  }

  function archiveUrl({ id, from, track, tag, design = false }) {
    const query = new URLSearchParams();
    if (id) query.set("id", id);
    if (design) query.set("view", "design");
    if (from) query.set("from", from);
    if (design && workLabels.has(tag)) query.set("tag", tag);
    if (!design && trackLabels.has(track)) query.set("track", track);
    return query.size ? `projects.html?${query}` : "projects.html";
  }

  function showDetail(project) {
    const reading = document.querySelector("#project-reading");
    const from = params.get("from");
    const back = create("a", "back-link", design ? "返回艺术设计" : "返回项目列表");
    back.href = from === "work" || from === "design-work"
      ? `index.html#${from}`
      : archiveUrl({ design, track: params.get("track"), tag: params.get("tag") });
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
      const meta = create("p", "article-meta");
      meta.append(create("span", "article-category", displayCategories(project, design).join(" · ")));
      if (dateLabel(project)) meta.append(create("span", "", dateLabel(project)));
      if (engagement) {
        meta.append(engagement.viewCount(project.id, scope));
        engagement.view(project.id, scope);
      }
      reading.append(meta);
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
      (!location.hash && (compact.matches || workLabels.has(params.get("tag")))));
    sync();
    compact.addEventListener("change", sync);
    window.addEventListener("hashchange", sync);
    toggle.addEventListener("click", () => {
      const expanded = list.hidden;
      setExpanded(expanded);
      location.hash = expanded ? "design-list" : "gallery";
    });
  }

  function render(target, items, { showTracks = true, ...context } = {}) {
    target.replaceChildren();
    for (const project of items) {
      const card = create("article", "project");
      const link = create("a", "project-tile project-button chroma-card");
      link.href = archiveUrl({ id: project.id, ...context });
      link.append(tileCover(project, project.title, showTracks, context.design));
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
    render(grid, projects.filter(project => project.featured), { showTracks: false, from: "work" });
    const designGrid = document.querySelector("#design-projects");
    render(designGrid, works.filter(work => work.designFeatured).slice(0, Number(designGrid.dataset.fill)),
      { showTracks: false, design: true, from: "design-work" });
    return;
  }

  if (params.has("id")) {
    showDetail((design ? works : projects).find(entry => entry.id === entryId));
    return;
  }

  const count = document.querySelector("#project-count");

  function setupArchiveFilters({ items, definitions, parameter, matches, context, unit, empty }) {
    const buttons = [{ id: "all", title: "全部" }, ...definitions].map(({ id, title }) => {
      const button = create("button", "", title);
      button.type = "button";
      button.dataset[parameter] = id;
      return button;
    });
    filters.replaceChildren(...buttons);
    if (parameter === "tag") filters.setAttribute("aria-label", "按作品标签筛选");
    filters.hidden = !definitions.length;
    function applyFilter(active) {
      const selected = active.dataset[parameter];
      for (const button of buttons) button.setAttribute("aria-pressed", String(button === active));
      const matching = selected === "all" ? items : items.filter(item => matches(item, selected));
      render(grid, matching, { ...context, [parameter]: selected });
      count.textContent = matching.length ? `共 ${matching.length} ${unit}` : empty;
    }
    for (const button of buttons) button.addEventListener("click", () => applyFilter(button));
    applyFilter(buttons.find(button => button.dataset[parameter] === params.get(parameter)) || buttons[0]);
  }

  if (design) {
    document.title = "艺术设计 · 郭鹏 Gary";
    document.querySelector("main").classList.add("design-archive");
    const list = document.querySelector(".project-list");
    list.removeAttribute("aria-label");
    list.setAttribute("aria-labelledby", "hall-title");
    if (works.length) window.initDesignHall(works);
    else document.querySelector(".hall-banner").hidden = false;
    setupArchiveFilters({ items: works, definitions: settings.workFilters, parameter: "tag",
      matches: (work, id) => workTags(work).some(tag => tag.id === id), context: { design: true, from: "design-list" },
      unit: "件设计作品", empty: works.length ? "暂无匹配作品" : "暂无设计作品" });
    setupDesignList(list);
    return;
  }
  archive.closest("main").classList.add("projects-archive");
  document.querySelector("#project-banner").hidden = false;
  setupArchiveFilters({ items: projects, definitions: settings.projectFilters, parameter: "track",
    matches: (project, id) => project.tracks.includes(id), unit: "个项目", empty: "暂无匹配项目" });
})();
