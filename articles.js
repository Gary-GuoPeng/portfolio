(() => {
  if (!window.portfolioSite || !Array.isArray(window.portfolioContent?.articles)) return;
  const { defaults, articleTags, displayTagDefinitions, displayTags, richFragment, appendRich, dateLabel, detailAudio, documentCover } = window.portfolioSite;
  const engagement = window.portfolioEngagement;
  const pageSize = 10;
  const preview = document.querySelector("#article-preview");
  const archive = document.querySelector("#article-archive");
  const params = new URLSearchParams(location.search);
  function articleData(content) {
    const articles = content.articles || [];
    const filters = content.settings?.articleFilters || defaults.articleFilters;
    const tags = displayTagDefinitions(articles, content.settings?.articleDisplayTags);
    const ordered = [...articles].sort((first, second) => (second.date || "").localeCompare(first.date || "")
      || (second.time || "").localeCompare(first.time || ""));
    return { filters, tags, ordered };
  }

  function listingPosition(filters) {
    const query = new URLSearchParams(location.search);
    const category = query.get("category");
    const page = Number(query.get("page"));
    return {
      category: filters.find(({ id, legacyId }) => category === id || category === legacyId)?.id || "",
      page: Number.isSafeInteger(page) && page > 0 ? page : 1
    };
  }

  let data = articleData(window.portfolioContent);

  function create(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function refreshCounts() {
    engagement?.refresh();
  }

  function articleSummary(article) {
    if (typeof article.summaryHtml !== "string") return article.summary;
    const summary = richFragment(article.summaryHtml, { forEditor: true });
    for (const block of summary.querySelectorAll("br, p, div, h2, h3, h4, li, blockquote, pre")) block.after(" ");
    return summary.textContent.replace(/\s+/g, " ").trim();
  }

  function authorLabel(article) {
    const author = create("span", "article-stat");
    const icon = create("img", "article-icon");
    icon.src = "svg/user.svg";
    icon.alt = "作者";
    icon.width = icon.height = 14;
    author.append(icon, create("span", "", article.author?.trim() || "郭鹏 Gary"));
    return author;
  }

  function metadata(article, includeViews = true) {
    const meta = create("span", "article-meta");
    const date = create("time", "", dateLabel(article));
    date.dateTime = article.time ? `${article.date}T${article.time}` : article.date;
    meta.append(date, authorLabel(article));
    if (includeViews && engagement) meta.append(engagement.statistic(article.id, "article", "views"));
    return meta;
  }

  function appendDisplayTags(container, article, limit) {
    const tags = displayTags(article, data.tags).slice(0, limit);
    if (!tags.length) return;
    const labels = create("span", "display-tags");
    labels.append(...tags.map(({ title }) => create("span", "display-tag", title)));
    container.append(labels);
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

  function renderRows(container, items, latest, home, category, page) {
    for (const article of items) {
      const row = create("article", `article-row chroma-card${home ? " article-row-home" : ""}`);
      const link = create("a", "article-row-link");
      link.href = articleUrl(home, category, page, article.id);
      const copy = create("span", "");
      const heading = create("span", "article-heading");
      heading.append(create("strong", "article-name", article.title));
      if (article.pinned) heading.append(create("span", "article-badge is-pinned", "置顶"));
      if (latest.has(article)) heading.append(create("span", "article-badge", "最新"));
      const line = create("span", "article-subline");
      line.append(metadata(article, !home), create("span", "article-summary", articleSummary(article)));
      copy.append(heading);
      appendDisplayTags(copy, article, 3);
      copy.append(line);
      const detail = create("span", "article-action", "阅读详情");
      link.append(copy);
      if (home) {
        const tail = create("span", "article-row-tail");
        if (engagement) tail.append(engagement.iconCounts(article.id));
        tail.append(detail);
        link.append(tail);
        row.append(link);
      } else if (engagement) {
        const counts = engagement.iconCounts(article.id);
        counts.classList.add("phone-card-counts");
        link.append(detail, counts);
        row.append(link, engagement.mount(article.id, article.title));
      } else {
        link.append(detail);
        row.append(link);
      }
      container.append(row);
    }
  }

  function renderListing(container, home) {
    const { filters: definitions, ordered } = data;
    const latest = new Set(ordered.filter(article => !article.pinned).slice(0, 2));
    const filters = create("div", "article-filters");
    const results = create("div", "article-results");
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "文章分类");
    const links = [{ id: "", title: "全部" }, ...definitions].map(({ id: category, title }) => {
      const link = create("a", "article-control", title);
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
    container.replaceChildren(filters, results);

    function update(category, requested) {
      for (const [tag, link] of links) {
        if (tag === category) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      }
      const filtered = category ? ordered.filter(article => articleTags(article, definitions).some(({ id }) => id === category)) : ordered;
      const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
      const currentPage = Math.min(requested, pageCount);
      const start = (currentPage - 1) * pageSize;
      results.style.removeProperty("min-height");
      results.replaceChildren();
      renderRows(results, filtered.slice(start, start + pageSize), latest, home, category, currentPage);
      if (filtered.length) results.append(renderPagination(home, category, currentPage, pageCount));
      else results.append(create("p", "article-summary", category ? "该分类暂无文章" : "暂无文章"));
      refreshCounts();
    }
    const { category, page } = listingPosition(definitions);
    update(category, page);
  }

  function mountListing(container, home) {
    renderListing(container, home);
    if (location.protocol === "file:") return;
    let pending = false;
    let version = JSON.stringify(data);
    async function refreshListing() {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const response = await fetch("content.js", { cache: "no-store" });
        if (!response.ok) return;
        const saved = (await response.text()).match(/^window\.portfolioContent\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
        if (!saved) return;
        const content = JSON.parse(saved[1]);
        if (!Array.isArray(content.articles)) return;
        const updated = articleData(content);
        const next = JSON.stringify(updated);
        if (version === next) return;
        const focusedHref = container.contains(document.activeElement) ? document.activeElement.getAttribute("href") : null;
        data = updated;
        version = next;
        renderListing(container, home);
        if (focusedHref) {
          const link = [...container.querySelectorAll("a")].find(link => link.getAttribute("href") === focusedHref);
          link?.focus({ preventScroll: true });
        }
      } catch {
        // Keep the rendered article list if the preview server is temporarily unavailable.
      } finally {
        pending = false;
      }
    }
    window.addEventListener("focus", refreshListing);
    window.addEventListener("pageshow", event => { if (event.persisted) refreshListing(); });
    document.addEventListener("visibilitychange", refreshListing);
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

  function renderOutline(body, intro) {
    const outline = document.querySelector("#article-outline");
    const headings = [...body.querySelectorAll("h2, h3, h4")]
      .filter(heading => heading.textContent.trim());
    const entries = headings.length ? headings.map(heading => [heading, heading.textContent.trim()])
      : [[intro, "摘要"], [body, "正文"]].filter(([section]) => section.hasChildNodes());
    if (!entries.length) return;
    const list = create("ol", "");
    for (const [index, [section, title]] of entries.entries()) {
      section.id = `article-section-${index + 1}`;
      const item = create("li", "");
      const link = create("a", "");
      link.href = `#${section.id}`;
      const number = create("span", "", String(index + 1).padStart(2, "0"));
      number.setAttribute("aria-hidden", "true");
      link.append(number, document.createTextNode(title));
      item.append(link);
      list.append(item);
    }
    outline.append(list);
    outline.hidden = false;
  }

  window.addEventListener("pageshow", refreshCounts);
  window.addEventListener("storage", refreshCounts);

  if (preview) mountListing(preview, true);
  if (archive) {
    const id = params.get("id");
    if (id === null) {
      mountListing(document.querySelector("#article-list"), false);
      document.querySelector("#content-loading")?.remove();
      refreshCounts();
      return;
    }
    const article = data.ordered.find((item) => item.id === id);
    const reading = document.querySelector("#article-reading");
    const home = params.get("from") === "home";
    const back = create("a", "back-link", "返回思考与摘抄");
    const { category, page } = listingPosition(data.filters);
    back.href = articleUrl(home, category, page);
    const icon = create("img", "");
    icon.src = "svg/arrow-back.svg";
    icon.alt = "";
    back.prepend(icon);
    reading.append(back, create("h1", "", article?.title || "文章未找到"));

    if (article) {
      engagement?.view(article.id);
      const body = create("div", "reading-body");
      appendRich(body, article.bodyHtml, article.body);
      const tags = displayTags(article, data.tags).map(({ title }) => title);
      if (engagement) {
        reading.append(engagement.detailMeta({ id: article.id, date: dateLabel(article), tags, author: authorLabel(article) }),
          engagement.mount(article.id, article.title));
      } else reading.append(metadata(article, false));
      const player = detailAudio(article.audio);
      if (player) reading.append(player);
      const intro = appendRich(create("div", "reading-intro rich-content"), article.summaryHtml, article.summary);
      reading.append(intro);
      const cover = documentCover(article);
      if (cover) reading.append(cover);
      reading.append(body);
      renderOutline(body, intro);
    }
    document.title = `${article?.title || "文章未找到"} · 郭鹏 Gary`;
    archive.hidden = true;
    reading.hidden = false;
    document.querySelector("#content-loading")?.remove();
  }
  refreshCounts();
})();
