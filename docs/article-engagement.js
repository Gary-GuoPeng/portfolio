(() => {
  const endpoint = "/api/stats";
  const legacyEndpoint = "/api/articles/stats";
  const windowLength = 60_000;
  const limit = 5;
  const quotaKey = "gary.article.likeTimes";
  const memory = new Map();
  const shared = new Map();
  const tracking = { ...window.portfolioSite.settings.tracking };
  let connection = "local";
  const isShared = scope => connection === "all" || (connection === "article" && scope === "article");
  const countKey = (id, scope) => scope === "article" ? id : `${scope}/${id}`;
  const localKey = (id, scope, metric) => `gary.${scope}.${metric}.${id}`;
  const enabled = (scope, action) => tracking[`${scope}${action === "like" ? "Likes" : "Views"}`] !== false;

  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? memory.get(key) ?? fallback; }
    catch { return memory.get(key) ?? fallback; }
  }

  function write(key, value) {
    memory.set(key, value);
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }

  async function snapshot() {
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

  const connected = location.protocol === "file:" ? Promise.resolve(false) : snapshot();
  window.addEventListener("pageshow", event => { if (event.persisted && connection !== "local") snapshot(); });

  function counts(id, scope) {
    if (isShared(scope)) return shared.get(countKey(id, scope)) || { views: 0, likes: 0 };
    return { views: Number(read(localKey(id, scope, "views"), 0)) || 0, likes: Number(read(localKey(id, scope, "likes"), 0)) || 0 };
  }

  function refresh() {
    for (const label of document.querySelectorAll("[data-article-stat]")) {
      const { articleStat, articleId, engagementScope = "article" } = label.dataset;
      label.textContent = counts(articleId, engagementScope)[articleStat].toLocaleString("zh-CN");
      if (articleStat === "views") label.parentElement.title = isShared(engagementScope) ? "累计浏览次数" : "当前浏览器的浏览次数";
    }
    for (const button of document.querySelectorAll(".article-like[data-engagement-scope]")) {
      button.disabled = !enabled(button.dataset.engagementScope, "like");
      button.title = button.disabled ? "点赞已暂停" : "";
    }
  }

  function merge(key, value) {
    const previous = shared.get(key) || { views: 0, likes: 0 };
    shared.set(key, { views: Math.max(previous.views, value.views), likes: Math.max(previous.likes, value.likes) });
  }

  function localRecord(id, action, scope) {
    if (action === "like") {
      const now = Date.now();
      const timestamps = read(quotaKey, []).filter(time => Number.isFinite(time) && now - time < windowLength);
      if (timestamps.length >= limit) {
        return { retryAfter: Math.max(1, Math.ceil((timestamps[0] + windowLength - now) / 1000)) };
      }
      write(quotaKey, [...timestamps, now]);
    }
    const key = action === "like" ? "likes" : "views";
    write(localKey(id, scope, key), counts(id, scope)[key] + 1);
    return {};
  }

  async function record(id, action, scope) {
    await connected;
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
    if (scope === "page") return {};
    const update = () => localRecord(id, action, scope);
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
    const count = document.createElement("span");
    count.dataset.articleId = id;
    count.dataset.articleStat = "likes";
    count.dataset.engagementScope = scope;
    count.textContent = counts(id, scope).likes.toLocaleString("zh-CN");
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

  function viewCount(id, scope) {
    const label = document.createElement("span");
    label.className = "article-stat";
    const count = document.createElement("span");
    count.dataset.articleId = id;
    count.dataset.articleStat = "views";
    count.dataset.engagementScope = scope;
    count.textContent = counts(id, scope).views.toLocaleString("zh-CN");
    label.append("浏览 ", count);
    return label;
  }

  const view = (id, scope = "article") => record(id, "view", scope).catch(() => {});
  window.portfolioEngagement = { mount, refresh, view, viewCount,
    analyticsReady: () => connected.then(() => connection === "all") };
  const page = location.pathname.split("/").pop();
  const params = new URLSearchParams(location.search);
  if (!page || page === "index.html") view("home", "page");
  else if (page === "knowledge.html") view("knowledge", "page");
  else if (page === "articles.html" && !params.has("id")) view("articles", "page");
  else if (page === "projects.html" && !params.has("id")) view(params.get("view") === "design" ? "works" : "projects", "page");
})();
