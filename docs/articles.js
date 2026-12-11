(() => {
  const { articles = [] } = window.portfolioContent;
  const ordered = [...articles].sort((first, second) => second.date.localeCompare(first.date)
    || (second.time || "").localeCompare(first.time || ""));
  const latest = new Set(ordered.filter(article => !article.pinned).slice(0, 2));
  const { settings, articleTags, appendRich, dateLabel, documentCover } = window.portfolioSite;
  const engagement = window.portfolioEngagement;
  const categories = settings.articleFilters.map(filter => filter.id);
  const categoryLabels = new Map(settings.articleFilters.map(({ id, title }) => [id, title]));
  const pageSize = 10;
  const preview = document.querySelector("#article-preview");
  const archive = document.querySelector("#article-archive");
  const params = new URLSearchParams(location.search);
  const initialCategory = categories.find(category => category === params.get("category")) || "";
  const requestedPage = Number(params.get("page"));
  const validPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  function create(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function refreshCounts() {
    engagement.refresh();
  }

  function articleCategories(article) {
    return articleTags(article).map(({ id }) => id);
  }

  function metadata(article) {
    const meta = create("span", "article-meta");
    const date = create("time", "", dateLabel(article));
    date.dateTime = article.time ? `${article.date}T${article.time}` : article.date;
    const author = create("span", "article-stat");
    const views = create("span", "article-stat");
    const count = create("span", "");
    count.dataset.articleId = article.id;
    count.dataset.articleStat = "views";
    for (const [stat, name] of [[author, "user"], [views, "eye"]]) {
      const icon = create("img", "article-icon");
      icon.src = `svg/${name}.svg`;
      icon.alt = name === "user" ? "作者" : "";
      icon.width = icon.height = 14;
      stat.append(icon);
    }
    author.append(create("span", "", article.author?.trim() || "郭鹏 Gary"));
    views.append(create("span", "", "阅读"), count);
    meta.append(
      ...articleCategories(article).map(category => create("span", "article-category", categoryLabels.get(category))),
      date,
      author,
      views
    );
    return meta;
  }

  function articleUrl(home, category, page, id) {
    const query = new URLSearchParams();
    if (id) query.set("id", id);
    if (id && home) query.set("from", "home");
    if (category) query.set("category", category);
    if (page > 1) query.set("page", String(page));
    const search = query.size ? `?${query}` : "";
    return home && !id ? `index.html${search}#articles` : `articles.html${search}`;
  }

  function renderRows(container, items, home, category, page) {
    for (const article of items) {
      const row = create("article", "article-row chroma-card");
      const link = create("a", "article-row-link");
      link.href = articleUrl(home, category, page, article.id);
      const copy = create("span", "");
      const heading = create("span", "article-heading");
      heading.append(create("strong", "article-name", article.title));
      if (article.pinned) heading.append(create("span", "article-badge is-pinned", "置顶"));
      if (latest.has(article)) heading.append(create("span", "article-badge", "最新"));
      const line = create("span", "article-subline");
      line.append(metadata(article), create("span", "article-summary", article.summary));
      copy.append(heading, line);
      link.append(copy, create("span", "article-action", "阅读详情"));
      row.append(link, engagement.mount(article.id, article.title));
      container.append(row);
    }
  }

  function renderListing(container, home) {
    const filters = create("div", "article-filters");
    const results = create("div", "article-results");
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "文章分类");
    const links = ["", ...categories].map(category => {
      const link = create("a", "article-control", categoryLabels.get(category) || "全部");
      link.href = articleUrl(home, category, 1);
      link.addEventListener("click", event => {
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const top = window.scrollY;
        update(category, 1);
        const deficit = top + window.innerHeight - document.documentElement.scrollHeight;
        if (deficit > 0 && top > 0) {
          results.style.minHeight = `${Math.ceil(results.getBoundingClientRect().height + deficit)}px`;
        }
        if (window.scrollY !== top) window.scrollTo({ top, behavior: "instant" });
        try {
          history.replaceState(history.state, "", link.href);
        } catch (error) {
          if (error.name !== "SecurityError" || location.protocol !== "file:") throw error;
        }
      });
      return [category, link];
    });
    filters.append(...links.map(([, link]) => link));
    container.append(filters, results);

    function update(category, requested) {
      for (const [tag, link] of links) {
        if (tag === category) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      }
      const filtered = category ? ordered.filter(article => articleCategories(article).includes(category)) : ordered;
      const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
      const currentPage = Math.min(requested, pageCount);
      const start = (currentPage - 1) * pageSize;
      results.style.removeProperty("min-height");
      results.replaceChildren();
      renderRows(results, filtered.slice(start, start + pageSize), home, category, currentPage);
      if (filtered.length) results.append(renderPagination(home, category, currentPage, pageCount));
      else results.append(create("p", "article-summary", category ? "该分类暂无文章" : "暂无文章"));
      refreshCounts();
    }
    update(initialCategory, validPage);
  }

  function renderPagination(home, category, currentPage, pageCount) {
    const pagination = create("div", "article-pagination");
    pagination.setAttribute("role", "navigation");
    pagination.setAttribute("aria-label", "思考与摘抄分页");
    function pageControl(target, label, direction = "") {
      const available = target >= 1 && target <= pageCount;
      const current = !direction && target === currentPage;
      const control = create(available && !current ? "a" : "span", "article-page", direction ? "" : String(target));
      control.setAttribute("aria-label", label);
      if (current) control.setAttribute("aria-current", "page");
      else if (available) control.href = articleUrl(home, category, target);
      else control.setAttribute("aria-disabled", "true");
      if (direction) {
        const icon = create("img", direction === "previous" ? "page-chevron is-previous" : "page-chevron");
        icon.src = "svg/chevron-right.svg";
        icon.alt = "";
        icon.width = icon.height = 16;
        control.append(icon);
      }
      return control;
    }

    const firstPage = Math.max(1, Math.min(currentPage - 2, pageCount - 4));
    pagination.append(pageControl(currentPage - 1, "上一页", "previous"));
    for (let page = firstPage; page <= Math.min(firstPage + 4, pageCount); page++) {
      pagination.append(pageControl(page, `第 ${page} 页`));
    }
    pagination.append(pageControl(currentPage + 1, "下一页", "next"));
    return pagination;
  }

  window.addEventListener("pageshow", refreshCounts);
  window.addEventListener("storage", refreshCounts);

  if (preview) renderListing(preview, true);
  if (archive) {
    const id = params.get("id");
    if (id === null) {
      renderListing(document.querySelector("#article-list"), false);
      refreshCounts();
      return;
    }
    const article = ordered.find((item) => item.id === id);
    const reading = document.querySelector("#article-reading");
    const home = params.get("from") === "home";
    const back = create("a", "back-link", "返回思考与摘抄");
    back.href = articleUrl(home, initialCategory, validPage);
    const icon = create("img", "");
    icon.src = "svg/arrow-back.svg";
    icon.alt = "";
    back.prepend(icon);
    reading.append(back, create("h1", "", article?.title || "文章未找到"));

    if (article) {
      engagement.view(article.id);
      const body = create("div", "reading-body");
      appendRich(body, article.bodyHtml, article.body);
      reading.append(metadata(article), engagement.mount(article.id, article.title),
        appendRich(create("div", "reading-intro rich-content"), article.summaryHtml, article.summary));
      const cover = documentCover(article);
      if (cover) reading.append(cover);
      reading.append(body);
    }
    document.title = `${article?.title || "文章未找到"} · 郭鹏 Gary`;
    archive.hidden = true;
    reading.hidden = false;
  }
  refreshCounts();
})();
