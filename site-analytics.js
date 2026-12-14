(() => {
  const analytics = window.portfolioEngagement;
  if (location.protocol === "file:" || !analytics || !window.crypto?.getRandomValues) return;
  const { settings, contentKinds, matchesWorkId } = window.portfolioSite;
  const switches = settings.tracking;
  const file = location.pathname.split("/").pop() || "index.html";
  const params = new URLSearchParams(location.search);
  const entryId = params.get("id");
  const pageByFile = { "index.html": "home", "knowledge.html": "knowledge", "articles.html": entryId ? "article-detail" : "articles" };
  let page = pageByFile[file];
  if (file === "projects.html") {
    const { projects, works } = contentKinds(window.portfolioContent);
    const design = params.get("view") === "design" || (entryId && !projects.some(entry => entry.id === entryId) && works.some(entry => matchesWorkId(entry, entryId)));
    page = entryId ? (design ? "work-detail" : "project-detail") : (design ? "works" : "projects");
  }
  if (!page) return;

  const trackPage = switches.pageDwell !== false;
  const trackModules = page === "home" && switches.moduleDwell !== false;
  if (switches.visitorAnalytics === false && !trackPage && !trackModules) return;
  const sections = trackModules ? [...document.querySelectorAll("#main > section[id], #main > section[data-analytics-module]")] : [];
  const visit = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("");
  const buffers = new Map();
  const dayLength = 86_400_000;
  const timezoneOffset = 8 * 3600_000;
  let started = false, pending = false, last = 0, interval = 0, lastFlush = 0, lastModule = "";

  function send(action, details = {}) {
    return fetch("/api/analytics", {
      method: "POST", credentials: "same-origin", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visit, page, action, ...details })
    });
  }

  function activeModule() {
    if (!sections.length) return "";
    let largest = 0, active = "";
    const top = document.querySelector(".header")?.getBoundingClientRect().bottom || 0;
    for (const section of sections) {
      if (section.hidden) continue;
      const rect = section.getBoundingClientRect();
      const overlap = Math.min(innerHeight, rect.bottom) - Math.max(top, rect.top);
      if (overlap > largest) {
        largest = overlap;
        active = section.dataset.analyticsModule || section.id;
      }
    }
    return active;
  }

  function addDuration(now, elapsed, module) {
    let cursor = now - elapsed;
    while (cursor < now) {
      const shifted = cursor + timezoneOffset;
      const day = new Date(shifted).toISOString().slice(0, 10);
      const end = Math.min(now, (Math.floor(shifted / dayLength) + 1) * dayLength - timezoneOffset);
      const milliseconds = end - cursor;
      const bucket = buffers.get(day) || { pageMs: 0, sent: 0, modules: {} };
      bucket.pageMs += milliseconds;
      if (module) bucket.modules[module] = (bucket.modules[module] || 0) + milliseconds;
      buffers.set(day, bucket);
      cursor = end;
    }
  }

  function sample() {
    if (!last) return;
    const now = performance.now();
    const elapsed = Math.round(Math.min(2000, now - last));
    if (elapsed > 0) addDuration(Date.now(), elapsed, lastModule);
    last = now;
    lastModule = activeModule();
    if (now - lastFlush >= 10_000) flush();
  }

  function flush() {
    lastFlush = performance.now();
    for (const [day, bucket] of buffers) {
      if (bucket.pageMs <= bucket.sent) continue;
      const { pageMs, modules } = bucket;
      send("duration", { day, pageMs, modules }).then(response => {
        if (response.ok) bucket.sent = Math.max(bucket.sent, pageMs);
        if (response.status === 400 || response.status === 409) buffers.delete(day);
      }).catch(() => {});
    }
  }

  function pause() {
    if (!last) return;
    sample();
    last = 0;
    clearInterval(interval);
    flush();
  }

  async function resume() {
    if (document.hidden || pending || last) return;
    if (!started) {
      pending = true;
      try {
        if (!await analytics.analyticsReady()) return;
        const response = await send("start");
        started = response.ok && (await response.json()).ok === true;
      } catch {} finally { pending = false; }
    }
    if (!started || document.hidden || (!trackPage && !trackModules)) return;
    last = lastFlush = performance.now();
    lastModule = activeModule();
    interval = setInterval(sample, 500);
  }

  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); else resume(); });
  window.addEventListener("pagehide", pause);
  window.addEventListener("pageshow", resume);
  resume();
})();
