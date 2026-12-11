(() => {
  const trackingPoints = {
    pageViews: "页面浏览", articleViews: "文章阅读", articleLikes: "文章点赞", projectViews: "项目浏览",
    projectLikes: "项目点赞", workViews: "设计作品浏览", workLikes: "设计作品点赞",
    visitorAnalytics: "去重访客与访问次数", pageDwell: "页面停留时长", moduleDwell: "首页模块浏览时长"
  };
  const socialPlatforms = { wechat: "微信", weibo: "微博", douyin: "抖音", xiaohongshu: "小红书" };
  const socialAccount = (contact, id) => ({ name: "Gary", href: "", qr: contact.socialQr?.[id] || "", ...contact.socialAccounts?.[id] });
  const defaults = {
    tracking: Object.fromEntries(Object.keys(trackingPoints).map(key => [key, true])),
    logos: [["UI / UX", "ui-ux"], ["AI DESIGN", "ai-design"], ["BRAND", "brand"],
      ["PRODUCT", "product"], ["DATA VISUAL", "data-visual"], ["MOTION", "motion"]].map(([title, file]) => ({
      title, image: `svg/logos/${file}.svg`, hoverImage: ""
    })),
    articleFilters: [{ id: "UI", title: "UI" }, { id: "PM", title: "PM" }, { id: "AI", title: "AI" }],
    projectFilters: [{ id: "PM", title: "PM 产品管理" }, { id: "UI", title: "UI 界面设计" }],
    workFilters: [{ id: "ui", title: "UI 设计" }, { id: "data", title: "数据可视化" },
      { id: "interaction", title: "交互设计" }, { id: "commerce", title: "电商设计" }, { id: "cross-platform", title: "多端设计" }],
    navigation: [
      { id: "home", title: "首页", href: "index.html#home" },
      { id: "projects", title: "产品经理", href: "projects.html" },
      { id: "design", title: "艺术设计", href: "projects.html?view=design" },
      { id: "articles", title: "思考与摘抄", href: "articles.html" },
      { id: "knowledge", title: "知识库", href: "knowledge.html" }
    ],
    contact: { title: "联系我", href: "index.html#contact" },
    modules: {
      about: { title: "个人经历", eyebrow: "ABOUT" },
      work: { title: "产品经理", eyebrow: "PRODUCT MANAGEMENT", description: "企业数字化 · 业务系统 · 数据可视化", action: "查看全部项目", href: "projects.html" },
      "design-work": { title: "艺术设计", eyebrow: "ART & DESIGN", action: "查看全部艺术设计", href: "projects.html?view=design" },
      videos: { title: "视频作品", eyebrow: "MOTION" },
      skills: { title: "个人优势", eyebrow: "CAPABILITIES" },
      articles: { title: "思考与摘抄", eyebrow: "THOUGHTS & EXCERPTS", action: "查看全部文章", href: "articles.html" }
    },
    videos: [
      { title: "星际漫游", video: "video/gemini_generated_video_39deab14.mp4", poster: "image/posters/gemini_generated_video_39deab14.poster.jpg" },
      { title: "星链物流", video: "video/gemini_generated_video_96faa2f4.mp4", poster: "image/posters/gemini_generated_video_96faa2f4.poster.jpg" },
      { title: "供应链实战", video: "video/gemini_generated_video_252856bd.mp4", poster: "image/posters/gemini_generated_video_252856bd.poster.jpg" }
    ],
    workTalk: { video: "http://file.guopeng.work/work_talk.mp4", poster: "image/posters/work-talk-luo-pengfei.jpg" },
    homeVideo: { video: "video/site/gemini_generated_video_cbe38a8d.mp4", poster: "image/hero-character-cbe38a8d/poster.jpg" },
    homeBannerOverlay: { image: "image/site/home-banner-lettering-v2.png" },
    homeBannerLoop: { text: "代替文字" }
  };
  const settings = { ...defaults, ...window.portfolioContent?.settings };

  function safeUrl(value) {
    const input = String(value || "").trim();
    if (!input || /[\\\x00-\x20\x7f]/.test(input) || input.startsWith("//")) return "";
    if (!/^[a-z][a-z\d+.-]*:/i.test(input)) return input;
    try {
      const url = new URL(input);
      if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) return input;
    } catch {}
    return "";
  }

  const allowed = new Set("P DIV BR H2 H3 H4 B STRONG I EM U S UL OL LI BLOCKQUOTE PRE CODE HR A IMG".split(" "));
  const discard = new Set("SCRIPT STYLE IFRAME OBJECT EMBED SVG MATH TEMPLATE FORM INPUT BUTTON LINK META".split(" "));

  function richFragment(html) {
    const template = document.createElement("template");
    template.innerHTML = html || "";
    const fragment = document.createDocumentFragment();
    function copy(source, destination) {
      for (const child of source.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) {
          destination.append(document.createTextNode(child.data));
        } else if (child.nodeType === Node.ELEMENT_NODE && !discard.has(child.tagName)) {
          if (!allowed.has(child.tagName)) {
            copy(child, destination);
            continue;
          }
          const element = document.createElement(child.localName);
          if (child.tagName === "A") {
            const href = safeUrl(child.getAttribute("href"));
            if (href) element.setAttribute("href", href);
          }
          if (child.tagName === "IMG") {
            const src = safeUrl(child.getAttribute("src"));
            if (!src) continue;
            element.setAttribute("src", src);
            element.alt = child.getAttribute("alt") || "";
            element.loading = "lazy";
          }
          copy(child, element);
          destination.append(element);
        }
      }
    }
    copy(template.content, fragment);
    return fragment;
  }

  function articleTags(article, filters = settings.articleFilters) {
    const legacy = { 产品设计: "PM", "AI 设计": "AI", 数据可视化: "UI", 品牌设计: "UI" };
    const assigned = Array.isArray(article.categories) ? article.categories
      : [legacy[article.category] || article.category?.trim().toUpperCase()];
    const tags = filters.filter(filter => assigned.includes(filter.id));
    return tags.length ? tags : filters.filter(filter => filter.id === "UI");
  }

  function workTags(work, filters = settings.workFilters) {
    const legacy = { ui: /\bUI\b|界面/i, data: /数据|报表|\bBI\b/i, interaction: /交互|交易体验/, commerce: /电商|商城/, "cross-platform": /多端/ };
    return filters.filter(({ id }) => Array.isArray(work.tagIds) ? work.tagIds.includes(id)
      : Object.hasOwn(legacy, id) && legacy[id].test(work.category || ""));
  }

  function appendRich(element, html, plain) {
    if (typeof html === "string") element.append(richFragment(html));
    else for (const text of Array.isArray(plain) ? plain : [plain]) {
      if (!text) continue;
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      element.append(paragraph);
    }
    return element;
  }

  function contentKinds(content) {
    if (Array.isArray(content.works)) return { projects: content.projects, works: content.works };
    const isWork = item => item.designFeatured || item.tracks.includes("UI");
    return {
      projects: content.projects.filter(item => !isWork(item) || item.tracks.includes("PM") || item.featured)
        .map(({ designFeatured, ...project }) => project),
      works: content.projects.filter(isWork).map(({ tracks, featured, ...work }) => work)
    };
  }

  function dateLabel(entry) {
    const range = [entry.startDate, entry.endDate].filter(Boolean);
    const date = range.length ? range.join(" – ") : entry.date;
    return [date, entry.time].filter(Boolean).join(" ");
  }

  function knowledgeTree(config, legacy) {
    const documents = config.knowledge || legacy.flatMap(folder =>
      folder.documents.map(entry => ({ ...entry, group: folder.title })));
    if (config.knowledgeGroups) return { groups: config.knowledgeGroups, documents };
    const groups = [...new Set(documents.map(entry => entry.group))].map((title, index) => ({
      id: `group-${index + 1}`, title, parentId: ""
    }));
    return { groups, documents: documents.map(entry => ({
      ...entry, groupId: groups.find(folder => folder.title === entry.group)?.id || ""
    })) };
  }

  function setMedia(element, media) {
    const src = safeUrl(media.video);
    if (src) element.setAttribute("src", src);
    else element.removeAttribute("src");
    const poster = safeUrl(media.poster);
    if (poster) element.setAttribute("poster", poster);
    else element.removeAttribute("poster");
  }

  function documentCover(entry) {
    const src = safeUrl(entry.cover);
    if (!src) return null;
    const figure = document.createElement("figure");
    figure.className = "document-cover";
    const image = document.createElement("img");
    image.alt = entry.coverAlt || "";
    image.loading = "lazy";
    image.src = src;
    figure.append(image);
    return figure;
  }

  window.portfolioSite = { defaults, settings, trackingPoints, socialPlatforms, socialAccount, safeUrl, richFragment, appendRich, articleTags, workTags, contentKinds, dateLabel, knowledgeTree, documentCover };
  if (!window.portfolioContent) return;
  const nav = document.querySelector(".header nav");
  if (!nav) return;
  const page = location.pathname.split("/").pop();
  const home = page === "" || page === "index.html";
  const root = new URL("index.html", location.href);
  const hrefForPage = value => {
    const href = safeUrl(value);
    if (!href) return "";
    if (!home && href.startsWith("#")) return `index.html${href}`;
    const target = new URL(href, root);
    return home && target.origin === root.origin && target.pathname === root.pathname && !target.search && target.hash
      ? target.hash : href;
  };
  const params = new URLSearchParams(location.search);
  const entryId = params.get("id");
  const portfolio = page === "projects.html" && entryId ? contentKinds(window.portfolioContent) : null;
  const previouslyArt = portfolio && !portfolio.projects.some(entry => entry.id === entryId)
    && portfolio.works.some(entry => entry.id === entryId);
  const currentView = previouslyArt ? "design" : params.get("view");
  let navCurrent = false;
  nav.replaceChildren(...settings.navigation.flatMap(item => {
    const href = hrefForPage(item.href);
    if (!href) return [];
    const link = document.createElement("a");
    link.textContent = item.title;
    link.setAttribute("href", href);
    const target = new URL(href, location.href);
    const samePage = target.origin === location.origin && target.pathname === location.pathname &&
      (page !== "projects.html" || new URLSearchParams(target.search).get("view") === currentView);
    if (samePage && (!home || target.hash === "#home") && !navCurrent) {
      link.setAttribute("aria-current", home ? "location" : "page");
      navCurrent = true;
    }
    return [link];
  }));
  const contact = document.querySelector(".header-contact");
  const contactHref = hrefForPage(settings.contact.href);
  contact.textContent = settings.contact.title;
  contact.hidden = !contactHref || !settings.contact.title;
  if (contactHref) contact.setAttribute("href", contactHref);
  else contact.removeAttribute("href");
  if (!home) return;

  const logoGroup = document.querySelector(".logo-group");
  if (logoGroup && Array.isArray(settings.logos)) {
    logoGroup.replaceChildren(...settings.logos.flatMap(logo => {
      const source = safeUrl(logo.image);
      if (!source) return [];
      const item = document.createElement("li");
      const createLogo = (url, alt, className) => {
        const image = document.createElement("img");
        image.src = url;
        image.alt = alt;
        image.className = className;
        return image;
      };
      item.append(createLogo(source, logo.title || "", "logo-default"));
      const hover = safeUrl(logo.hoverImage);
      if (hover) {
        item.dataset.hoverLogo = "";
        const hoverImage = createLogo(hover, "", "logo-hover");
        hoverImage.addEventListener("error", () => { delete item.dataset.hoverLogo; hoverImage.remove(); }, { once: true });
        item.append(hoverImage);
      }
      return [item];
    }));
    logoGroup.closest(".logo-section").hidden = !logoGroup.childElementCount;
  }

  const bannerOverlay = document.querySelector(".hero-banner-copy");
  if (bannerOverlay) {
    const source = safeUrl(settings.homeBannerOverlay?.image ?? defaults.homeBannerOverlay.image);
    bannerOverlay.hidden = !source;
    bannerOverlay.toggleAttribute("data-default-art", source === defaults.homeBannerOverlay.image);
    const image = bannerOverlay.querySelector("img");
    if (source && image.getAttribute("src") !== source) image.src = source;
  }
  const bannerLoop = document.querySelector(".hero-text-loop");
  if (bannerLoop) {
    const text = String(settings.homeBannerLoop?.text ?? defaults.homeBannerLoop.text).trim();
    bannerLoop.hidden = !text;
    bannerLoop.querySelector("[data-loop-label]").textContent = text;
    bannerLoop.querySelector("[data-loop-text]").textContent = text;
  }
  setMedia(document.querySelector("#home-banner-video"), settings.homeVideo);
  const talk = document.querySelector("#work-talk");
  setMedia(talk, settings.workTalk);
  talk.closest("figure").hidden = !settings.workTalk.video;

  for (const [id, module] of Object.entries(settings.modules)) {
    const section = document.getElementById(id);
    const heading = section?.querySelector(".section-heading");
    if (!heading) continue;
    heading.querySelector("h2").textContent = module.title;
    const eyebrow = heading.querySelector(".eyebrow");
    eyebrow.replaceChildren(eyebrow.firstElementChild, document.createTextNode(` ${module.eyebrow || ""}`));
    eyebrow.hidden = !module.eyebrow;
    const description = heading.querySelector(".section-description") || document.createElement("p");
    description.className = "section-description";
    description.textContent = module.description || "";
    description.hidden = !module.description;
    if (!description.isConnected) heading.querySelector("h2").after(description);
    const link = heading.querySelector("a.button") || document.createElement("a");
    link.className = "button secondary";
    const button = defaults.modules[id];
    link.textContent = button.action || "";
    const href = hrefForPage(button.href);
    link.hidden = !href || !button.action;
    if (href) link.setAttribute("href", href);
    else link.removeAttribute("href");
    if (!link.isConnected) heading.append(link);
    const sidebar = document.querySelector(`.line-sidebar a[href="#${id}"]`);
    if (sidebar) sidebar.replaceChildren(sidebar.firstElementChild, document.createTextNode(module.title));
  }
})();
