(() => {
  const uploadFormats = {
    image: ".png,.jpg,.jpeg,.gif,.webp,.avif,.svg",
    video: ".mp4,.mov,.m4v,.webm,.ogv",
    audio: ".mp3,.mav,.wav",
    pdf: ".pdf"
  };
  const trackingPoints = {
    pageViews: "页面浏览", articleViews: "文章阅读", articleLikes: "文章点赞", projectViews: "项目浏览",
    projectLikes: "项目点赞", workViews: "设计作品浏览", workLikes: "设计作品点赞",
    documentViews: "知识库文档浏览", documentLikes: "知识库文档点赞",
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
    homeStyles: {},
    footer: {
      copyrightText: "© 郭鹏 Gary", copyrightHref: "index.html#home",
      icpText: "蜀ICP备2022012973号-1", icpHref: "https://beian.miit.gov.cn/",
      topText: "返回顶部", topHref: "index.html#home"
    },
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
    homeBannerLoop: {
      text: "代替文字", separator: "✦", font: "", style: "normal", size: "",
      fill: false, fillColor: "#f97316", strokeColor: "#f97316", strokeWidth: "0.9"
    },
    designHall: { eyebrow: "GARY GUO · DESIGN PORTFOLIO", title: "DESIGN GALLERY", font: "", desktopSize: "", mobileSize: "" }
  };
  const designHallFonts = {
    "": { label: "默认 · Impact" },
    sans: { label: "系统黑体", family: 'system-ui, "PingFang SC", "Microsoft YaHei", sans-serif' },
    serif: { label: "衬线 / 宋体", family: 'Georgia, "Songti SC", SimSun, serif' },
    mono: { label: "等宽", family: 'ui-monospace, "SFMono-Regular", Consolas, monospace' }
  };
  const textWeights = {
    "": "默认粗细", 100: "100 极细", 200: "200 特细", 300: "300 细体", 400: "400 常规",
    500: "500 中等", 600: "600 半粗", 700: "700 粗体", 800: "800 特粗", 900: "900 极粗"
  };
  const designHallSize = { min: 12, max: 100 };
  const bannerLoopStyles = { normal: "常规", bold: "粗体", italic: "斜体", boldItalic: "粗斜体" };
  const settings = { ...defaults, ...window.portfolioContent?.settings };

  function bannerLoopSettings(record = {}) {
    const value = { ...defaults.homeBannerLoop, ...record };
    if (typeof value.text === "string" && !Object.hasOwn(record, "separator")) {
      value.text = value.text.split(/\s*✦\s*/).join("\n");
    }
    return value;
  }

  function moduleMoreSettings(record, id) {
    const original = defaults.modules[id];
    return {
      ...record,
      moreLabel: record.moreLabel ?? (original?.action ? record.action ?? original.action : ""),
      moreHref: record.moreHref ?? (original?.href ? record.href ?? original.href : "")
    };
  }

  function applyTextStyle(element, record, prefix) {
    const font = designHallFonts[record[`${prefix}Font`]]?.family;
    const size = Number(record[`${prefix}Size`]);
    const color = record[`${prefix}Color`];
    const weight = record[`${prefix}Weight`];
    element.style.fontFamily = font || "";
    element.style.fontSize = Number.isInteger(size) && size >= 8 && size <= 160 ? `${size}px` : "";
    element.style.color = /^#[\da-f]{6}$/i.test(color) ? color : "";
    element.style.fontWeight = Object.hasOwn(textWeights, weight) ? weight : "";
  }

  function setMoreLink(link, record, href = safeUrl(record.moreHref)) {
    const text = record.moreLabel?.trim() && (settings.homeStyles.moreLabel?.trim() || record.moreLabel.trim());
    link.hidden = !href || !text;
    if (link.hidden) {
      setLinkDestination(link, "");
      return false;
    }
    link.classList.add("section-more");
    const icon = document.createElement("img");
    icon.src = "svg/chevron-right.svg";
    icon.alt = "";
    link.replaceChildren(document.createTextNode(text), icon);
    applyTextStyle(link, settings.homeStyles, "more");
    setLinkDestination(link, href);
    return true;
  }

  function videoWorks(content) {
    if (Array.isArray(content.settings?.videoWorks)) return content.settings.videoWorks;
    const clips = content.settings?.videos || defaults.videos;
    const reel = content.projectReel;
    return reel?.video ? [...clips, { title: "精选项目动效", video: reel.video, poster: reel.poster || "" }] : clips;
  }

  function safeUrl(value) {
    const input = String(value || "").trim();
    if (!input || /[\\\x00-\x20\x7f]/.test(input) || input.startsWith("//")) return "";
    if (!/^[a-z][a-z\d+.-]*:/i.test(input)) return input;
    try {
      const url = new URL(input);
      if (location.protocol === "https:" && url.origin === "http://file.guopeng.work"
        && !url.username && !url.password && /\.(?:mp4|zip)$/i.test(url.pathname)) {
        return "/portfolio-media" + url.pathname + url.search + url.hash;
      }
      if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) return input;
    } catch {}
    return "";
  }

  function projectBannerCover(project, placeholder) {
    return project.showInBanner === false || project.cover === placeholder ? "" : safeUrl(project.cover);
  }

  const allowed = new Set("P DIV SPAN BR H2 H3 H4 B STRONG I EM U S UL OL LI BLOCKQUOTE PRE CODE HR A IMG".split(" "));
  const richTypography = {
    font: { label: "字体", property: "font-family", options: [["sans-serif", "无衬线"], ["serif", "衬线"], ["monospace", "等宽"], ["Arial", "Arial"], ["Georgia", "Georgia"], ["SimSun", "宋体"], ["SimHei", "黑体"], ["KaiTi", "楷体"]] },
    size: { label: "字号", property: "font-size", options: ["12px", "14px", "16px", "18px", "20px", "24px", "28px", "32px", "36px", "48px"] },
    lineHeight: { label: "行距", property: "line-height", block: true, options: ["1.2", "1.4", "1.6", "1.8", "2", "2.4"] },
    letterSpacing: { label: "字间距", property: "letter-spacing", options: ["0px", "0.5px", "1px", "1.5px", "2px", "3px", "4px"] },
    firstIndent: { property: "text-indent", block: true, options: ["2em"] },
    paragraphIndent: { property: "margin-inline-start", block: true, options: ["2em", "4em", "6em", "8em"] }
  };
  const discard = new Set("SCRIPT STYLE IFRAME OBJECT EMBED SVG MATH TEMPLATE FORM INPUT BUTTON LINK META".split(" "));

  function videoEmbed(url) {
    const host = url.hostname;
    const path = url.pathname.split("/");
    if (["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com"].includes(host)) {
      const id = host === "youtu.be" ? path[1] : url.searchParams.get("v") || path[2];
      if (/^[\w-]{11}$/.test(id || "")) return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
    }
    if (["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host)) {
      const id = path[1] === "video" ? path[2] : path[1];
      if (/^\d+$/.test(id || "")) {
        const embed = new URL(`https://player.vimeo.com/video/${id}?autoplay=1`);
        if (url.searchParams.has("h") || (path[1] !== "video" && path[2])) {
          embed.searchParams.set("h", url.searchParams.get("h") || path[2]);
        }
        return embed.href;
      }
    }
    if (["bilibili.com", "www.bilibili.com", "m.bilibili.com", "player.bilibili.com"].includes(host)) {
      const id = url.searchParams.get("bvid") || (path[1] === "video" ? path[2] : "");
      if (/^BV[a-z\d]+$/i.test(id)) {
        const embed = new URL(`https://player.bilibili.com/player.html?bvid=${id}&autoplay=1`);
        if (url.searchParams.has("p")) embed.searchParams.set("page", url.searchParams.get("p"));
        return embed.href;
      }
    }
    return "";
  }

  function mediaSource(href) {
    const source = safeUrl(href);
    if (!source) return null;
    const url = new URL(source, location.href);
    if (/\.(?:avif|bmp|gif|heic|ico|jpe?g|png|svg|webp)$/i.test(url.pathname)) return { type: "image", source };
    if (/\.(?:m4v|mov|mp4|ogv|webm)$/i.test(url.pathname)) return { type: "video", source };
    const embed = videoEmbed(url);
    return embed ? { type: "iframe", source: embed } : null;
  }

  function mediaElement({ type, source }, title, poster = "", autoplay = true) {
    const media = document.createElement(type === "image" ? "img" : type);
    if (type === "image") {
      media.alt = title;
    } else if (type === "video") {
      media.controls = true;
      media.playsInline = true;
      media.autoplay = autoplay;
      if (!autoplay) media.preload = "metadata";
      if (poster) media.poster = poster;
      media.setAttribute("aria-label", title);
    } else {
      media.title = title;
      media.setAttribute("sandbox", "allow-scripts allow-presentation");
      const host = new URL(source, location.href).hostname;
      if (["www.youtube-nocookie.com", "player.vimeo.com", "player.bilibili.com"].includes(host)) {
        media.sandbox.add("allow-same-origin");
      }
      media.allow = "autoplay; fullscreen; picture-in-picture";
      media.allowFullscreen = true;
      media.referrerPolicy = "strict-origin-when-cross-origin";
    }
    media.src = source;
    return media;
  }

  function videoPreviewSource(video, href) {
    if (video) return { type: "video", source: video };
    return mediaSource(href) || { type: "iframe", source: href, needsEmbed: true };
  }

  function loopingVideoSource(video, href) {
    const direct = safeUrl(video);
    if (direct) return { type: "video", source: direct };
    const source = mediaSource(href);
    if (source?.type === "video") return source;
    if (source?.type !== "iframe") return null;
    const url = new URL(source.source);
    if (url.hostname === "player.vimeo.com") {
      url.searchParams.set("background", "1");
    } else if (url.hostname === "www.youtube-nocookie.com") {
      for (const [key, value] of Object.entries({ controls: "0", mute: "1", loop: "1", playsinline: "1", disablekb: "1",
        playlist: url.pathname.split("/").at(-1) })) url.searchParams.set(key, value);
    } else return null;
    return { type: "iframe", source: url.href };
  }

  function richMediaValue(kind, href, title = "") {
    const source = safeUrl(href);
    if (!source || !["video", "pdf"].includes(kind)) return null;
    const url = new URL(source, location.href);
    if (kind === "pdf") {
      if (!/\.pdf$/i.test(url.pathname)) return null;
    } else {
      const media = mediaSource(source);
      if (media?.type === "image" || (!media && !/^https?:\/\//i.test(source))) return null;
    }
    return { kind, source, title: title.trim() || (kind === "pdf" ? "PDF 文档" : "视频") };
  }

  function richMediaNode(value) {
    const block = document.createElement("div");
    block.className = "rich-media-embed";
    block.dataset.richMedia = value.kind;
    block.dataset.src = value.source;
    block.dataset.title = value.title;
    return block;
  }

  function renderRichMedia(block, { kind, source, title }) {
    if (kind === "video") {
      const player = videoPreviewSource("", source);
      if (player.type === "video") {
        const media = mediaElement(player, title, "", false);
        const error = document.createElement("p");
        error.hidden = true;
        error.setAttribute("role", "status");
        error.textContent = "视频无法播放，请检查视频文件或直链。";
        media.addEventListener("error", () => { error.hidden = false; });
        block.append(media, error);
        return;
      }
      inlineMediaToggle(block, "播放外部视频", "关闭播放器", () => mediaElement(player, title));
      if (player.needsEmbed) {
        const note = document.createElement("small");
        note.textContent = "如播放器未显示，请使用平台的嵌入链接或视频直链。";
        block.append(note);
      }
      return;
    }
    inlineMediaToggle(block, `预览 ${title}`, "收起 PDF", () => {
      const frame = document.createElement("iframe");
      frame.title = title;
      const url = new URL(source, location.href);
      if (url.origin !== location.origin || !url.pathname.startsWith("/documents/")) {
        frame.setAttribute("sandbox", "");
      }
      frame.className = "rich-media-pdf";
      frame.src = source;
      return frame;
    });
    const link = document.createElement("a");
    link.href = source;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "打开 PDF 文件";
    block.querySelector(".rich-media-actions").append(link);
  }

  function inlineMediaToggle(block, openLabel, closeLabel, createPreview) {
    const actions = document.createElement("div");
    actions.className = "rich-media-actions";
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.textContent = openLabel;
    toggle.setAttribute("aria-expanded", "false");
    actions.append(toggle);
    block.append(actions);
    let preview;
    toggle.addEventListener("click", () => {
      if (preview) {
        preview.remove();
        preview = null;
      } else {
        preview = createPreview();
        actions.after(preview);
      }
      toggle.textContent = preview ? closeLabel : openLabel;
      toggle.setAttribute("aria-expanded", String(Boolean(preview)));
    });
  }

  function openMediaPreview(source, title) {
    const dialog = document.createElement("dialog");
    dialog.className = "media-preview-dialog";
    dialog.setAttribute("aria-label", title);
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "关闭预览";
    close.autofocus = true;
    close.addEventListener("click", () => dialog.close());
    const media = mediaElement(source, title);
    const status = document.createElement("p");
    status.hidden = true;
    status.setAttribute("role", "status");
    status.textContent = "无法预览，请确认媒体直链可访问。";
    media.addEventListener("error", () => { status.hidden = false; });
    if (source.type === "iframe") {
      status.hidden = false;
      status.textContent = "如果播放器没有显示，请使用平台提供的嵌入链接或视频直链。";
    }
    dialog.append(close, media, status);
    dialog.addEventListener("close", () => {
      if (media instanceof HTMLVideoElement) media.pause();
      dialog.remove();
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
  }

  function previewMediaLink(event) {
    const link = event.currentTarget;
    const media = mediaSource(link.getAttribute("href"));
    if (!media) return;
    event.preventDefault();
    if (event.type === "click") openMediaPreview(media, link.textContent.trim() || link.querySelector("img")?.alt || "媒体预览");
  }

  function setLinkDestination(link, href) {
    link.removeAttribute("target");
    link.removeAttribute("rel");
    link.removeEventListener("click", previewMediaLink);
    link.removeEventListener("auxclick", previewMediaLink);
    if (!href) {
      link.removeAttribute("href");
      return;
    }
    link.setAttribute("href", href);
    const url = new URL(href, location.href);
    if (["http:", "https:"].includes(url.protocol) && url.origin !== location.origin) {
      if (mediaSource(href)) {
        link.addEventListener("click", previewMediaLink);
        link.addEventListener("auxclick", previewMediaLink);
      } else {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
    }
  }

  function richFragment(html, { forEditor = false } = {}) {
    const template = document.createElement("template");
    template.innerHTML = html || "";
    const fragment = document.createDocumentFragment();
    function copy(source, destination) {
      for (const child of source.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) {
          destination.append(document.createTextNode(child.data));
        } else if (child.nodeType === Node.ELEMENT_NODE && !discard.has(child.tagName)) {
          if (child.tagName === "DIV" && child.hasAttribute("data-rich-media")) {
            const value = richMediaValue(child.dataset.richMedia, child.dataset.src, child.dataset.title);
            if (value) {
              const block = richMediaNode(value);
              if (!forEditor) renderRichMedia(block, value);
              destination.append(block);
            }
            continue;
          }
          if (!allowed.has(child.tagName)) {
            copy(child, destination);
            continue;
          }
          const element = document.createElement(child.localName);
          if (child.tagName === "A") {
            const href = safeUrl(child.getAttribute("href"));
            if (href) setLinkDestination(element, href);
          }
          if (child.tagName === "IMG") {
            const src = safeUrl(child.getAttribute("src"));
            if (!src) continue;
            element.setAttribute("src", src);
            element.alt = child.getAttribute("alt") || "";
            element.loading = "lazy";
          }
          if (child.matches("p, div, h2, h3, h4, li, blockquote, span, b, strong, i, em, u, s, a")) {
            for (const { property, options, block } of Object.values(richTypography)) {
              if (block && !child.matches("p, div, h2, h3, h4, li, blockquote")) continue;
              const value = child.style.getPropertyValue(property);
              if (options.some(option => (Array.isArray(option) ? option[0] : option) === value)) {
                element.style.setProperty(property, value);
              }
            }
            if (/^(?:#[0-9a-f]+|rgba?\([\d\s.,%]+\)|[a-z]+)$/i.test(child.style.color)) {
              element.style.color = child.style.color;
            }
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
    const tags = filters.filter(({ id, legacyId }) => assigned.includes(id) || (legacyId && assigned.includes(legacyId)));
    return tags.length ? tags : filters.filter(({ id, legacyId }) => id === "UI" || legacyId === "UI");
  }

  function displayTagDefinitions(entries, configured) {
    if (Array.isArray(configured)) return configured;
    const names = new Set(entries.flatMap(entry => Array.isArray(entry.tags) ? entry.tags : [])
      .filter(name => typeof name === "string").map(name => name.trim()).filter(Boolean));
    return [...names].map((title, index) => ({ id: `legacy-tag-${index + 1}`, title }));
  }

  function displayTags(entry, definitions) {
    return definitions.filter(({ id, title }) => Array.isArray(entry.tagIds)
      ? entry.tagIds.includes(id) : Array.isArray(entry.tags) && entry.tags.some(name => typeof name === "string" && name.trim() === title));
  }

  function workTags(work, filters = settings.workFilters) {
    const legacy = { ui: /\bUI\b|界面/i, data: /数据|报表|\bBI\b/i, interaction: /交互|交易体验/, commerce: /电商|商城/, "cross-platform": /多端/ };
    return filters.filter(({ id }) => Array.isArray(work.tagIds) ? work.tagIds.includes(id)
      : Object.hasOwn(legacy, id) && legacy[id].test(work.category || ""));
  }

  function workCategories(works, configured) {
    if (Array.isArray(configured)) return configured;
    const titles = new Set(works.map(work => work.category?.trim()).filter(Boolean));
    return Array.from(titles, (title, index) => ({ id: `SJFL-${String(index + 1).padStart(4, "0")}`, title }));
  }

  function workCategoryList(work, definitions) {
    if (Array.isArray(work.categoryIds)) return definitions.filter(({ id }) => work.categoryIds.includes(id));
    if (Object.hasOwn(work, "categoryId")) return definitions.filter(({ id }) => work.categoryId === id);
    return definitions.filter(({ title }) => work.category?.trim() === title);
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

  const matchesWorkId = (work, id) => work.id === id || (Boolean(work.legacyId) && work.legacyId === id);

  function dateLabel(entry) {
    const range = [entry.startDate, entry.endDate].filter(Boolean);
    const date = range.length ? range.join(" – ") : entry.date;
    return [date, entry.time].filter(Boolean).join(" ");
  }

  function entryMonths(entry) {
    if ("startDate" in entry || "endDate" in entry) {
      return { startDate: entry.startDate?.slice(0, 7) || "", endDate: entry.endDate?.slice(0, 7) || "" };
    }
    const legacy = entry.date?.match(/^(\d{4}[-.]\d{2})(?:[-.]\d{2})?(?:\s*[–—-]\s*(\d{4}[-.]\d{2})(?:[-.]\d{2})?)?$/);
    if (!legacy) return null;
    return { startDate: legacy[1].replace(".", "-"), endDate: legacy[2]?.replace(".", "-") || "" };
  }

  function monthRangeLabel(entry) {
    const months = entryMonths(entry);
    return months ? [months.startDate, months.endDate].filter(Boolean).map(value => value.replace("-", ".")).join(" – ")
      : entry.date || "";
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

  function detailAudio(source) {
    const src = safeUrl(source);
    if (!src || !/^audio\/.+\.(?:mp3|mav|wav)$/i.test(src)) return null;
    let name = src.split("/").pop();
    try { name = decodeURIComponent(name); } catch {}
    const player = document.createElement("div");
    player.className = "detail-audio";
    const label = document.createElement("p");
    label.className = "detail-audio-filename";
    label.textContent = name;
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.preload = "none";
    audio.src = src;
    audio.setAttribute("aria-label", `播放音频：${name}`);
    player.append(label, audio);
    return player;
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

  function renderFooter(record) {
    const options = { ...defaults.footer, ...record };
    for (const link of document.querySelectorAll("[data-footer-link]")) {
      const key = link.dataset.footerLink;
      const href = safeUrl(options[`${key}Href`]);
      const label = link.querySelector("[data-footer-label]") || link;
      label.textContent = options[`${key}Text`];
      const home = /\/(?:index\.html)?$/.test(location.pathname);
      const target = key === "top" && href === defaults.footer.topHref && !home ? "#"
        : home && href.startsWith("index.html#") ? href.slice("index.html".length)
        : !home && href.startsWith("#") ? `index.html${href}` : href;
      setLinkDestination(link, target);
    }
  }

  renderFooter(settings.footer);

  window.portfolioSite = { defaults, settings, uploadFormats, richTypography, trackingPoints, socialPlatforms, socialAccount, safeUrl, setLinkDestination, richFragment, appendRich, articleTags, displayTagDefinitions, displayTags, workTags, workCategories, workCategoryList, contentKinds, matchesWorkId, dateLabel, entryMonths, monthRangeLabel, knowledgeTree, detailAudio, documentCover, videoWorks, projectBannerCover, designHallFonts, designHallSize, videoPreviewSource, loopingVideoSource, mediaElement, openMediaPreview, richMediaValue, richMediaNode, renderRichMedia, bannerLoopSettings, bannerLoopStyles, moduleMoreSettings, applyTextStyle, setMoreLink, textWeights, renderFooter };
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
    && portfolio.works.some(entry => matchesWorkId(entry, entryId));
  const currentView = previouslyArt ? "design" : params.get("view");
  let navCurrent = false;
  nav.replaceChildren(...settings.navigation.flatMap(item => {
    const href = hrefForPage(item.href);
    if (!href) return [];
    const link = document.createElement("a");
    link.textContent = item.title;
    setLinkDestination(link, href);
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
  setLinkDestination(contact, contactHref);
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
    const options = bannerLoopSettings(window.portfolioContent.settings?.homeBannerLoop);
    const lines = String(options.text || "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    bannerLoop.hidden = !lines.length;
    bannerLoop.querySelector("[data-loop-label]").textContent = lines.join(" · ");
    const unit = bannerLoop.querySelector(".hero-text-loop-unit");
    const separator = String(options.separator || "").trim();
    unit.replaceChildren(...lines.flatMap(text => {
      const word = document.createElement("span");
      word.textContent = text;
      if (!separator) return [word];
      const symbol = document.createElement("span");
      symbol.className = "hero-text-loop-separator";
      symbol.textContent = separator;
      return [word, symbol];
    }));
    const font = designHallFonts[options.font]?.family;
    const size = Number(options.size);
    const strokeWidth = options.strokeWidth === "" ? Number(defaults.homeBannerLoop.strokeWidth) : Number(options.strokeWidth);
    if (font) bannerLoop.style.fontFamily = font;
    if (Number.isInteger(size) && size >= 8 && size <= 64) bannerLoop.style.fontSize = `${size}px`;
    bannerLoop.style.fontWeight = ["bold", "boldItalic"].includes(options.style) ? "700" : "450";
    bannerLoop.style.fontStyle = ["italic", "boldItalic"].includes(options.style) ? "italic" : "normal";
    const color = key => /^#[a-f\d]{6}$/i.test(options[key]) ? options[key] : defaults.homeBannerLoop[key];
    bannerLoop.style.setProperty("--hero-loop-fill", options.fill === true ? color("fillColor") : "transparent");
    bannerLoop.style.setProperty("--hero-loop-stroke-color", color("strokeColor"));
    if (strokeWidth >= 0 && strokeWidth <= 4) bannerLoop.style.setProperty("--hero-loop-stroke-width", `${strokeWidth}px`);
  }
  setMedia(document.querySelector("#home-banner-video"), settings.homeVideo);
  const talk = document.querySelector("#work-talk");
  setMedia(talk, settings.workTalk);
  talk.closest("figure").hidden = !settings.workTalk.video;

  for (const [id, module] of Object.entries(settings.modules)) {
    const section = document.getElementById(id);
    const heading = section?.querySelector(".section-heading");
    if (!heading) continue;
    const title = heading.querySelector("h2");
    title.textContent = module.title;
    applyTextStyle(title, settings.homeStyles, "title");
    const eyebrow = heading.querySelector(".eyebrow");
    eyebrow.replaceChildren(eyebrow.firstElementChild, document.createTextNode(` ${module.eyebrow || ""}`));
    eyebrow.hidden = !module.eyebrow;
    applyTextStyle(eyebrow, settings.homeStyles, "eyebrow");
    const description = heading.querySelector(".section-description") || document.createElement("p");
    description.className = "section-description";
    description.textContent = module.description || "";
    description.hidden = !module.description;
    if (!description.isConnected) title.after(description);
    applyTextStyle(description, settings.homeStyles, "description");
    const link = heading.querySelector("a.section-more") || document.createElement("a");
    const more = moduleMoreSettings(module, id);
    if (setMoreLink(link, more, hrefForPage(safeUrl(more.moreHref)))) {
      if (!heading.classList.contains("writing-heading")) {
        const copy = document.createElement("div");
        copy.append(eyebrow, title, description);
        heading.prepend(copy);
        heading.classList.add("writing-heading");
      }
      if (!link.isConnected) heading.append(link);
    }
    const sidebar = document.querySelector(`.line-sidebar a[href="#${id}"]`);
    if (sidebar) sidebar.replaceChildren(sidebar.firstElementChild, document.createTextNode(module.title));
  }
})();
