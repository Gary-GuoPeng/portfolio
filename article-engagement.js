(() => {
  const endpoint = "/api/stats";
  const legacyEndpoint = "/api/articles/stats";
  const articleSyncInterval = 15_000;
  const memory = new Map();
  const shared = new Map();
  const emptyCounts = { views: 0, likes: 0 };
  const tracking = { ...window.portfolioSite.settings.tracking };
  let connection = "local";
  let pendingSnapshot;
  const isShared = scope => connection === "all" || (connection === "article" && scope === "article");
  const needsShared = (scope, action) => scope === "article" || action === "like";
  const countKey = (id, scope) => scope === "article" ? id : `${scope}/${id}`;
  const localKey = (id, scope, metric) => `gary.${scope}.${metric}.${id}`;
  const articleCacheKey = id => `gary.article.confirmedCounts.${id}`;
  const enabled = (scope, action) => tracking[`${scope}${action === "like" ? "Likes" : "Views"}`] !== false;

  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? memory.get(key) ?? fallback; }
    catch { return memory.get(key) ?? fallback; }
  }

  function write(key, value) {
    memory.set(key, value);
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }

  async function fetchSnapshot() {
    try {
      const options = { credentials: "same-origin", cache: "no-store" };
      let response = await fetch(endpoint, options);
      let available = "all";
      if (response.status === 404) {
        response = await fetch(legacyEndpoint, options);
        available = "article";
      }
      if (!response.ok) return;
      const payload = await response.json();
      if (!payload.counts || typeof payload.counts !== "object") return;
      connection = available;
      Object.assign(tracking, payload.tracking);
      for (const [key, value] of Object.entries(payload.counts)) merge(key, value);
      refresh();
    } catch {}
  }

  function snapshot() {
    pendingSnapshot ??= fetchSnapshot().finally(() => { pendingSnapshot = undefined; });
    return pendingSnapshot;
  }

  const connected = location.protocol === "file:" ? Promise.resolve(false) : snapshot();
  window.addEventListener("pageshow", event => { if (event.persisted && connection !== "local") snapshot(); });

  function counts(id, scope) {
    if (isShared(scope)) return shared.get(countKey(id, scope)) || emptyCounts;
    if (scope === "article") return read(articleCacheKey(id), emptyCounts);
    return { views: Number(read(localKey(id, scope, "views"), 0)) || 0, likes: 0 };
  }

  function refresh() {
    for (const label of document.querySelectorAll("[data-article-stat]")) {
      const { articleStat, articleId, engagementScope = "article" } = label.dataset;
      label.textContent = counts(articleId, engagementScope)[articleStat].toLocaleString("zh-CN");
      if (articleStat === "views") {
        label.parentElement.title = isShared(engagementScope) ? "累计浏览次数"
          : engagementScope === "article" ? "上次同步的累计阅读量" : "当前浏览器的浏览次数";
      }
    }
    for (const button of document.querySelectorAll(".article-like[data-engagement-scope]")) {
      button.disabled = !enabled(button.dataset.engagementScope, "like");
      button.title = button.disabled ? "点赞已暂停" : "";
    }
  }

  function merge(key, value) {
    const previous = shared.get(key) || emptyCounts;
    const total = { views: Math.max(previous.views, value.views), likes: Math.max(previous.likes, value.likes) };
    shared.set(key, total);
    if (!key.includes("/")) write(articleCacheKey(key), total);
  }

  function localView(id, scope) {
    write(localKey(id, scope, "views"), counts(id, scope).views + 1);
    return {};
  }

  async function record(id, action, scope) {
    await connected;
    if (needsShared(scope, action) && !isShared(scope) && location.protocol !== "file:") await snapshot();
    if (!enabled(scope, action)) return { disabled: true };
    if (isShared(scope)) {
      const response = await fetch(connection === "all" ? endpoint : legacyEndpoint, {
        method: "POST", credentials: "same-origin", keepalive: true, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, scope })
      });
      const result = await response.json();
      if (response.status === 429) return { retryAfter: result.retryAfter };
      if (!response.ok) throw new Error(result.error || "暂时无法记录");
      if (result.disabled) return result;
      merge(countKey(id, scope), result.counts);
      refresh();
      return {};
    }
    if (action === "like") throw new Error("点赞服务暂不可用，请稍后重试。");
    if (scope === "article" || scope === "page") return {};
    const update = () => localView(id, scope);
    const result = navigator.locks ? await navigator.locks.request("portfolio-article-counts", update).catch(update) : update();
    refresh();
    return result;
  }

  function spark(x, y) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const burst = document.createElement("span");
    burst.className = "like-spark";
    burst.setAttribute("aria-hidden", "true");
    burst.style.left = `${x}px`;
    burst.style.top = `${y}px`;
    for (let index = 0; index < 8; index++) {
      const ray = document.createElement("span");
      ray.style.setProperty("--spark-angle", `${index * 45}deg`);
      burst.append(ray);
    }
    document.body.append(burst);
    setTimeout(() => burst.remove(), 520);
  }

  function countLabel(id, scope, metric) {
    const count = document.createElement("span");
    count.dataset.articleId = id;
    count.dataset.articleStat = metric;
    count.dataset.engagementScope = scope;
    count.textContent = counts(id, scope)[metric].toLocaleString("zh-CN");
    return count;
  }

  function statistic(id, scope, metric, iconOnly = false) {
    const stat = document.createElement("span");
    stat.className = "article-stat";
    const icon = document.createElement("img");
    icon.className = "article-icon";
    const isView = metric === "views";
    const label = isView ? "阅读" : "点赞";
    icon.src = isView ? "svg/eye.svg" : "svg/heart.svg";
    icon.alt = iconOnly ? `${label}量` : "";
    icon.width = icon.height = 14;
    stat.title = `${label}量`;
    stat.append(icon);
    if (!iconOnly) stat.append(label);
    stat.append(countLabel(id, scope, metric));
    return stat;
  }

  function iconCounts(id, scope = "article") {
    const group = document.createElement("span");
    group.className = "engagement-counts";
    group.append(statistic(id, scope, "views", true), statistic(id, scope, "likes", true));
    return group;
  }

  function mount(id, title, scope = "article") {
    const control = document.createElement("div");
    control.className = "article-like-control";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "article-like";
    button.dataset.engagementScope = scope;
    button.disabled = !enabled(scope, "like");
    button.setAttribute("aria-label", `点赞：${title}`);
    const heart = document.createElement("span");
    heart.setAttribute("aria-hidden", "true");
    heart.textContent = "♡";
    const label = document.createElement("span");
    label.textContent = "点赞";
    const count = countLabel(id, scope, "likes");
    const status = document.createElement("span");
    status.className = "article-like-status";
    status.setAttribute("role", "status");
    button.append(heart, label, count);
    control.append(button, status);
    let busy = false;
    let clear;
    button.addEventListener("click", async event => {
      if (busy) return;
      busy = true;
      const rect = button.getBoundingClientRect();
      const point = event.detail ? [event.clientX, event.clientY] : [rect.left + rect.width / 2, rect.top + rect.height / 2];
      clearTimeout(clear);
      status.textContent = "";
      try {
        const result = await record(id, "like", scope);
        if (result.retryAfter) status.textContent = `1 分钟最多 5 次，请在 ${result.retryAfter} 秒后再试。`;
        else if (result.disabled) {
          status.textContent = "点赞已暂停";
          button.disabled = true;
        }
        else {
          heart.textContent = "♥";
          status.textContent = "已点赞";
          spark(...point);
        }
      } catch (error) { status.textContent = error.message || "暂时无法点赞"; }
      finally {
        busy = false;
        clear = setTimeout(() => { status.textContent = ""; }, 4000);
      }
    });
    return control;
  }

  function detailMeta({ id, scope = "article", date, tags = [], author }) {
    const row = document.createElement("div");
    row.className = "article-meta detail-meta";
    if (date) {
      const item = document.createElement("span");
      item.className = "article-stat";
      const icon = document.createElement("img");
      icon.className = "article-icon";
      icon.src = "svg/calendar.svg";
      icon.alt = "时间";
      icon.width = icon.height = 14;
      item.append(icon, date);
      row.append(item);
    }
    if (id) row.append(iconCounts(id, scope));
    if (tags.length) {
      const labels = document.createElement("span");
      labels.className = "display-tags";
      for (const tag of tags) {
        const item = document.createElement("span");
        item.className = "display-tag";
        item.textContent = tag;
        labels.append(item);
      }
      row.append(labels);
    }
    if (author) row.append(author);
    return row;
  }

  const view = (id, scope = "article") => record(id, "view", scope).catch(() => {});
  window.portfolioEngagement = { mount, refresh, view, detailMeta, statistic, iconCounts,
    analyticsReady: () => connected.then(() => connection === "all") };
  const page = location.pathname.split("/").pop();
  const params = new URLSearchParams(location.search);
  if (location.protocol !== "file:" && (!page || page === "index.html" || page === "articles.html")) {
    const refreshWhileVisible = () => { if (!document.hidden) snapshot(); };
    setInterval(refreshWhileVisible, articleSyncInterval);
    document.addEventListener("visibilitychange", refreshWhileVisible);
  }
  if (!page || page === "index.html") view("home", "page");
  else if (page === "knowledge.html") view("knowledge", "page");
  else if (page === "articles.html" && !params.has("id")) view("articles", "page");
  else if (page === "projects.html" && !params.has("id")) view(params.get("view") === "design" ? "works" : "projects", "page");
})();
