(() => {
  const $ = selector => document.querySelector(selector);
  const login = $("#login-panel");
  const dashboard = $("#dashboard");
  const dashboardActions = $("#dashboard-actions");
  const editor = $("#editor");
  const sidebar = $("#admin-sidebar");
  const compactSidebar = matchMedia("(max-width: 760px)");
  const save = $("#save");
  const savePage = $("#save-page");
  const pageSaveBar = $("#page-save-bar");
  const status = $("#admin-status");
  const { defaults, uploadFormats: accept, trackingPoints, socialPlatforms, socialAccount, articleTags, displayTagDefinitions, displayTags, workTags, workCategories, workCategoryList, safeUrl, richFragment, contentKinds, dateLabel, entryMonths, monthRangeLabel, knowledgeTree, videoWorks, projectBannerCover, designHallFonts, designHallSize, bannerLoopSettings, bannerLoopStyles, moduleMoreSettings, textWeights, renderFooter } = window.portfolioSite;
  const fieldHelp = {
    font: "选择展廊主标题的字体。",
    desktopSize: "填写 12–100 像素。留空沿用桌面的响应式字号。",
    mobileSize: "填写 12–100 像素。留空沿用手机的响应式字号。",
    separator: "填入符号或短文字。留空时仅以空隙分隔。",
    size: "填写 8–64 像素。留空自动适配屏幕。",
    strokeWidth: "填写 0–4 像素。填 0 可关闭描边，留空使用默认粗细。",
    fill: "启用后使用下方设置的填充颜色。",
    id: "用于识别条目的唯一编号。已有链接依赖此编号。", title: "显示在对应页面或列表上的名称。",
    href: "点击该入口后打开的页面或网址。", category: "显示在封面卡片与详情中的类别说明。",
    startDate: "这段经历或项目的开始日期。", endDate: "这段经历或项目的结束日期。",
    date: "前台显示的发布日期。", time: "用于补充显示时间，可留空。",
    summaryHtml: "概括内容，帮助读者快速了解主题。", bodyHtml: "读者打开详情后看到的正文。",
    detailHtml: "说明实际工作、设计内容或实践方式。", outcomeHtml: "说明产出和结果。",
    cover: "用于列表卡片和详情的图片。", coverAlt: "描述图片内容，供辅助阅读使用。",
    coverNote: "补充说明封面的来源或用途。", portrait: "显示在个人介绍区域的图片。",
    portraitAlt: "描述个人形象图，供辅助阅读使用。", introTitle: "个人介绍区域的小标题。",
    portraitVideo: "上传本地视频或填写视频直链。填写后优先使用此视频。",
    portraitVideoPoster: "视频加载前显示的封面。留空使用原有图片。",
    moreLabel: "填写后统一替换首页各模块的查看更多文案。留空沿用各入口现有文案。",
    bioHtml: "显示在首页的个人介绍。", eyebrow: "显示在主标题上方的辅助文字。",
    description: "介绍这个模块的内容。", role: "前台显示的职位或身份。", name: "前台显示的人名或称呼。",
    email: "访客可用于联系你的邮箱。", phone: "访客可用于联系你的号码。", headline: "在联系区按两行显示。",
    company: "经历列表中显示的公司名称。", fullName: "经历详情中显示的公司全称。",
    focus: "补充说明工作的重点方向。", clients: "填写主要服务的客户或对象。",
    contextHtml: "介绍公司或业务背景。", dutiesHtml: "说明你负责的工作。",
    label: "前台数据卡片上显示的名称。", value: "前台数据卡片上显示的数值或单位。",
    video: "填写可播放的地址，也可上传文件。", poster: "视频播放前显示的封面。",
    groupId: "决定文档在知识库目录中的归属。", icon: "显示在优势卡片上的图标。",
    copy: "显示在卡片上的简短介绍。", tags: "每行填写一个标签。",
    tracks: "仅用于前台筛选。卡片胶囊使用项目标签。", categories: "决定文章归入哪些筛选类别。",
    categoryIds: "可选择多个分类或在此新增。作品会显示在各个已选分类中。",
    tagIds: "可多选或新增标签。标签用于展示，可在侧栏对应的标签管理中重命名或删除。",
    hoverImage: "鼠标悬浮、白底状态下显示的 Logo。留空时沿用默认图片。",
    qr: "有二维码时，鼠标移入或点击社交账号可打开二维码。",
    author: "文章署名。留空时显示站点作者。", pinned: "勾选后会在首页文章区标为置顶。",
    featured: "勾选后出现在首页产品经理模块。", designFeatured: "勾选后出现在首页艺术设计模块。",
    showInBanner: "勾选后使用该项目的封面、分类和标题，按项目列表顺序显示在产品经理页首屏。"
  };
  const panelHelp = {
    首屏叠图: "上传叠在首页背景视频上的整张图片。建议使用 16:9 透明 PNG 或 WebP，留空可隐藏叠图。",
    底部滚动文字: "每行填写一组文字。全部留空时隐藏滚动文字。",
    展廊标题: "设置艺术设计页展廊的上方小字和主标题。上方小字留空时隐藏。",
    个人介绍: "维护首页个人形象和简介。", 联系信息: "维护前台联系信息与联系区标题。",
    联系名片: "独立设置联系区名片的图片、姓名和身份。图片留空时只显示文字。",
    首页首屏视频: "设置首页首屏的背景视频。", 工作分享视频: "设置个人优势区的分享视频。",
    联系入口: "设置主导航中的联系入口。",
    媒体库: "选择图片或视频后可以先预览再上传。也可在编辑页直接填写媒体链接。",
    访客与停留分析: "访客按浏览器去重。时长仅统计页面在前台的时间，模块以画面中可见面积最大的区块为准。",
    埋点维护: "关闭埋点后停止新增对应计数，历史数据仍会保留。",
    页脚版权: "显示在全站页脚。文字与链接均可编辑。",
    网站备案: "显示在全站页脚。可填写备案号码及对应查询链接。",
    首页页脚链接: "编辑首页页脚右侧入口的文字和链接。",
    编辑分类: "修改知识库分类名称和上级。"
  };
  const label = (key, title, type = "text") => ({ key, title, type });
  const fontChoices = Object.entries(designHallFonts).map(([id, font]) => [id, font.label]);
  const selectChoices = {
    hallFont: fontChoices, loopFont: [["", "默认字体"], ...fontChoices.filter(([id]) => id)],
    loopStyle: Object.entries(bannerLoopStyles),
    icon: [["layout", "界面"], ["spark", "星芒"], ["brand", "菱形"], ["flow", "流程"]]
  };
  selectChoices.sectionFont = selectChoices.loopFont;
  selectChoices.sectionWeight = [["", textWeights[""]], ...Object.entries(textWeights).filter(([key]) => key)];
  const typeFields = prefix => [label(`${prefix}Font`, "字体", "sectionFont"),
    label(`${prefix}Weight`, "字体粗细", "sectionWeight"), label(`${prefix}Size`, "字号（px）", "sectionSize"),
    label(`${prefix}Color`, "颜色", "sectionColor")];
  const homeStyleTypes = [
    ["模块主标题", "title"], ["标题上方小字", "eyebrow"], ["模块说明与小标题", "description"], ["查看更多按钮", "more"]
  ];
  const footerSections = [["页脚版权", "copyright", "版权"], ["网站备案", "icp", "备案"], ["首页页脚链接", "top", "首页页脚"]];
  const footerFields = prefix => {
    const name = footerSections.find(([, key]) => key === prefix)[2];
    return [label(`${prefix}Text`, `${name}文字`), label(`${prefix}Href`, `${name}链接`, "link")];
  };
  const profileFields = [label("introTitle", "介绍标题"), label("portrait", "个人经历形象图", "image"),
    label("portraitAlt", "形象替代文字"), label("portraitVideo", "个人经历视频文件 / 直链", "video"),
    label("portraitVideoHref", "个人经历外部视频链接", "videoPage"), label("portraitVideoPoster", "个人经历视频封面", "image"),
    label("bioHtml", "介绍正文", "rich")];
  const contactFields = [label("email", "邮箱"), label("phone", "电话"),
    label("headline", "联系标题，共两行", "headline"), label("eyebrow", "标题上方小字")];
  const contactCardFields = [label("portrait", "联系名片图片", "image"), label("portraitAlt", "图片替代文字"),
    label("portraitVideo", "联系名片视频文件 / 直链", "video"), label("portraitVideoHref", "联系名片外部视频链接", "videoPage"),
    label("portraitVideoPoster", "联系名片视频封面", "image"),
    label("cardName", "名片姓名"), label("cardRoles", "名片身份（每行一项）", "lines")];
  const moduleFields = [label("title", "模块标题"), label("eyebrow", "标题上方小字"),
    label("description", "模块说明", "textarea")];
  const coverFields = [label("cover", "封面文件", "image"), label("coverAlt", "封面替代文字")];
  const dateRange = [label("startDate", "开始日期", "date"), label("endDate", "结束日期", "date"),
    label("time", "时间（可选）", "time")];
  const monthRange = [label("startDate", "开始月份", "month"), label("endDate", "结束月份", "month")];
  const audioField = label("audio", "详情音频", "audio");
  const related = [label("title", "标题"), audioField, label("summaryHtml", "摘要", "rich"), ...coverFields];
  const displayTagCollections = { projectTags: "projects", articleDisplayTags: "articles" };
  const tagRelations = { ...Object.fromEntries(Object.entries(displayTagCollections).map(([key, kind]) => [key, [kind, "tagIds"]])),
    workFilters: ["works", "tagIds"], workCategories: ["works", "categoryIds"] };
  const collections = {
    ...Object.fromEntries([["projectTags", "项目标签"], ["articleDisplayTags", "文章标签"]].map(([key, title]) => [key, {
      title, display: "title", items: () => draft.settings[key],
      fields: [label("id", "标签标识（保持固定）", "readonly"), label("title", "标签名称")]
    }])),
    history: {
      title: "个人经历", display: "company", items: () => draft.profile.history,
      fields: [label("company", "公司简称"), label("fullName", "公司全称"),
        ...monthRange, label("role", "角色"),
        label("focus", "方向"), label("clients", "服务客户"), label("contextHtml", "公司业务", "rich"), label("dutiesHtml", "职责", "rich")]
    },
    metrics: {
      title: "经历数据", display: "label", items: () => draft.profile.metrics,
      fields: [label("label", "名称"), label("value", "数值")]
    },
    projects: {
      title: "项目", display: "title", items: () => draft.projects,
      fields: [label("id", "链接 ID"), ...related, ...dateRange, label("tracks", "项目筛选分类", "tracks"), label("coverNote", "封面说明"),
        label("tagIds", "项目标签（可多选）", "projectTags"),
        label("featured", "首页产品经理精选", "check"), label("showInBanner", "显示在产品经理页首屏轮播", "check"),
        label("detailHtml", "项目工作", "rich"), label("outcomeHtml", "项目成果", "rich")]
    },
    works: {
      title: "作品", display: "title", items: () => draft.works,
      fields: [label("id", "链接 ID", "readonly"), ...related,
        ...monthRange, label("categoryIds", "作品分类（可多选）", "workCategories"), label("tagIds", "作品标签（可多选）", "workTags"), label("coverNote", "封面说明"), label("designFeatured", "首页艺术设计精选", "check"),
        label("detailHtml", "作品说明", "rich")]
    },
    articles: {
      title: "文章", display: "title", items: () => draft.articles,
      fields: [label("id", "链接 ID"), ...related,
        label("date", "发布日期", "date"), label("time", "发布时间", "time"),
        label("author", "作者"),
        label("categories", "文章分类", "articleCategories"), label("tagIds", "文章标签（可多选）", "articleDisplayTags"), label("pinned", "首页置顶", "check"), label("bodyHtml", "文章正文", "rich")]
    },
    knowledge: {
      title: "知识库", display: "title", items: () => draft.settings.knowledge,
      fields: [label("id", "文档链接 ID"), label("title", "文档标题"), label("groupId", "目录分类", "knowledgeGroup"),
        label("date", "发布日期", "date"), label("time", "发布时间", "time"), ...coverFields,
        audioField, label("summaryHtml", "摘要", "rich"), label("bodyHtml", "文档正文", "rich")]
    },
    skills: {
      title: "个人优势", display: "title", items: () => draft.skills,
      fields: [label("title", "能力名称"), label("icon", "图标", "icon"), ...coverFields,
        label("copy", "简介", "textarea"), label("detailHtml", "实践方式", "rich"), label("tags", "标签，每行一个", "lines")]
    },
    articleFilters: {
      title: "文章分类", display: "title", items: () => draft.settings.articleFilters,
      fields: [label("id", "分类标识（保持固定）", "readonly"), label("title", "筛选显示名称")]
    },
    projectFilters: {
      title: "项目分类", display: "title", items: () => draft.settings.projectFilters,
      fields: [label("id", "分类标识（保持固定）", "readonly"), label("title", "筛选显示名称")]
    },
    workCategories: {
      title: "作品分类", display: "title", items: () => draft.settings.workCategories,
      fields: [label("id", "分类标识（保持固定）", "readonly"), label("title", "筛选显示名称")]
    },
    workFilters: {
      title: "作品标签", display: "title", items: () => draft.settings.workFilters,
      fields: [label("id", "标签标识（保持固定）", "readonly"), label("title", "标签名称")]
    },
    navigation: {
      title: "主导航", display: "title", items: () => draft.settings.navigation,
      fields: [label("id", "导航标识", "readonly"), label("title", "导航名称"), label("href", "链接", "link")]
    },
    logos: {
      title: "Logo", display: "title", items: () => draft.settings.logos,
      fields: [label("title", "Logo 名称"), label("image", "默认图片（SVG / PNG）", "image"),
        label("hoverImage", "悬浮图片（SVG / PNG）", "image")]
    },
    videos: {
      title: "视频作品", display: "title", items: () => draft.settings.videoWorks,
      fields: [label("title", "视频名称"), label("video", "视频文件 / 直链", "video"),
        label("href", "外部视频页面", "videoPage"), label("poster", "封面", "image")]
    }
  };

  let draft;
  let saved;
  let savedRows = new WeakMap();
  let rowSources = new WeakMap();
  let revision;
  let tab = "site";
  let contentKind = "projects";
  let siteTab = 0;
  let aboutTab = "profile";
  let contactTab = 0;
  let selectedWorkCategory = "all";
  let moduleTab = "work";
  let entryTab = null;
  let activeEntry = null;
  let listScroll = 0;
  let returnEntry = null;
  let knowledgeFolder = "";
  let activeFolder = null;
  let dirty = false;
  let edits = 0;
  let saving = false;
  let media = [];
  let linkDrafts = new WeakMap();

  function node(tag, text = "", className = "") {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function caption(title, explanation) {
    const heading = node("span", "", "field-caption");
    heading.append(node("span", title));
    if (explanation) heading.append(window.createAdminHelpTip(explanation));
    return heading;
  }

  function sectionTitle(title, explanation) {
    const heading = node("div", "", "explained-heading");
    heading.append(node("h2", title));
    if (explanation) heading.append(window.createAdminHelpTip(explanation));
    return heading;
  }

  function action(text, handler) {
    const button = node("button", text);
    button.type = "button";
    button.addEventListener("click", handler);
    return button;
  }

  function addAction(title, handler) {
    const button = action(title, handler);
    button.classList.add("add-folder");
    const namespace = "http://www.w3.org/2000/svg";
    const icon = document.createElementNS(namespace, "svg");
    icon.setAttribute("viewBox", "0 0 16 16");
    icon.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(namespace, "path");
    path.setAttribute("d", "M8 3v10M3 8h10");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.5");
    path.setAttribute("stroke-linecap", "round");
    icon.append(path);
    button.prepend(icon);
    return button;
  }

  async function api(endpoint, options = {}) {
    const { method = "GET", data, file } = options;
    const response = await fetch(`/api/admin/${endpoint}`, {
      method,
      credentials: "same-origin",
      headers: data ? { "Content-Type": "application/json" } : undefined,
      body: data ? JSON.stringify(data) : file
    });
    const payload = await response.json();
    if (!response.ok) {
      const error = new Error(payload.error || "操作失败");
      error.status = response.status;
      error.location = payload.location;
      error.genericFieldError = payload.genericFieldError;
      throw error;
    }
    return payload;
  }

  function report(message, error = false, locate) {
    if (locate) {
      const button = action(`${message} · 点击定位`, locate);
      button.className = "locate-error";
      status.replaceChildren(button);
    } else status.textContent = message;
    status.toggleAttribute("data-error", error);
  }

  const collectionPaths = {
    ...Object.fromEntries(["projects", "works", "articles", "skills"].map(key => [key, [key]])),
    history: ["profile", "history"],
    metrics: ["profile", "metrics"],
    videos: ["settings", "videoWorks"],
    ...Object.fromEntries(["articleFilters", "projectFilters", ...Object.keys(displayTagCollections), "workCategories", "workFilters", "navigation", "logos", "knowledge", "knowledgeGroups"]
      .map(key => [key, ["settings", key]]))
  };
  const siteSections = ["homeBannerOverlay", "homeBannerLoop", "homeVideo", "workTalk"];
  const valueAt = (content, path) => path.reduce((value, key) => value?.[key], content);
  const sourceRow = row => rowSources.get(row) || row;

  function replaceValue(content, [key, ...path], value) {
    if (!path.length && value === undefined && !Object.hasOwn(content, key)) return content;
    return { ...content, [key]: path.length ? replaceValue(content[key], path, value) : value };
  }

  function sameContent(first, second) {
    if (first === second) return true;
    if (!first || !second || typeof first !== "object" || typeof second !== "object") return false;
    const keys = Object.keys(first);
    return keys.length === Object.keys(second).length && keys.every(key => Object.hasOwn(second, key) && sameContent(first[key], second[key]));
  }

  function captureRows(content) {
    return Object.values(collectionPaths).map(path => [path, valueAt(content, path).map(sourceRow)]);
  }

  function rememberSaved(content, rows) {
    saved = content;
    renderFooter(content.settings.footer);
    savedRows = new WeakMap();
    rowSources = new WeakMap();
    for (const [path, sources] of rows) {
      valueAt(content, path).forEach((row, i) => {
        rowSources.set(row, sources[i]);
        savedRows.set(sources[i], row);
      });
    }
  }

  function withCollectionDependencies(content, kind) {
    for (const [key, collection] of Object.entries(displayTagCollections)) {
      if (kind === collection) content = withDefinitions(content, kind, "tagIds", key);
    }
    if (kind === "works") content = withDefinitions(content, kind, "categoryIds", "workCategories");
    const dependency = {
      projects: ["tracks", "projectFilters"],
      works: ["tagIds", "workFilters"],
      articles: ["categories", "articleFilters"],
      knowledge: ["groupId", "knowledgeGroups"],
      knowledgeGroups: ["parentId", "knowledgeGroups"]
    }[kind];
    if (!dependency) return content;
    const [field, key] = dependency;
    return withDefinitions(content, kind, field, key);
  }

  function withDefinitions(content, kind, field, key) {
    const rows = valueAt(content, collectionPaths[kind]);
    const definitions = content.settings[key];
    const ids = new Set(definitions.map(({ id }) => id));
    const needed = new Set(rows.flatMap(row => row[field] || []));
    if (key === "knowledgeGroups") {
      const parents = new Map(draft.settings.knowledgeGroups.map(({ id, parentId }) => [id, parentId]));
      for (const id of needed) {
        const parent = parents.get(id);
        if (!ids.has(id) && parent) needed.add(parent);
      }
    }
    const added = draft.settings[key].filter(({ id }) => needed.has(id) && !ids.has(id));
    return added.length ? replaceValue(content, ["settings", key], [...definitions, ...added]) : content;
  }

  function withSequenceNumbers(content) {
    const current = content.settings.categorySequences;
    const counters = { ...current };
    for (const [key, pattern] of Object.entries({ projectFilters: /^PM-(\d+)$/, articleFilters: /^WZ-(\d+)$/, workCategories: /^SJFL-(\d+)$/, works: /^SJ(\d+)$/ })) {
      const ids = valueAt(content, collectionPaths[key]).map(({ id }) => Number(id.match(pattern)?.[1]) || 0);
      const last = Math.max(counters[key] || 0, ...ids);
      if (last) counters[key] = last;
    }
    return sameContent(current || {}, counters) ? content : replaceValue(content, ["settings", "categorySequences"], counters);
  }

  function currentPageContent() {
    let kind = tab === "content" ? contentKind : tab === "about" ? aboutTab : tab;
    if (tab === "knowledge" && activeFolder) kind = "knowledgeGroups";
    if (collectionPaths[kind] && !(tab === "knowledge" && !activeEntry && !activeFolder)) {
      const path = collectionPaths[kind];
      const entry = activeEntry || activeFolder;
      const previous = valueAt(saved, path);
      const items = valueAt(draft, path);
      let rows;
      if (entry) {
        rows = [...previous];
        const index = rows.indexOf(savedRows.get(entry));
        if (index < 0) rows.push(entry);
        else rows[index] = entry;
      } else {
        rows = items.map(item => savedRows.get(item)).filter(Boolean);
      }
      let content = replaceValue(saved, path, rows);
      if (Object.hasOwn(tagRelations, kind) && !entry && rows.length !== previous.length) {
        const [collection, field] = tagRelations[kind];
        const ids = new Set(rows.map(({ id }) => id));
        const updatedRows = saved[collection].map(row => {
          const kept = row[field].filter(id => ids.has(id));
          if (kept.length === row[field].length) return row;
          const updated = { ...row, [field]: kept };
          rowSources.set(updated, sourceRow(row));
          return updated;
        });
        content = replaceValue(content, [collection], updatedRows);
      }
      return withSequenceNumbers(withCollectionDependencies(content, kind));
    }
    const contactPaths = [
      contactFields.map(({ key }) => ["profile", "contact", key]),
      contactCardFields.map(({ key }) => ["profile", "contact", key]),
      [["settings", "contact"]],
      ...Object.keys(socialPlatforms).map(id => [["profile", "contact", "socialAccounts", id]])
    ];
    const paths = {
      site: [["settings", siteSections[siteTab]]],
      about: [["settings", "modules", "about"], ...profileFields.map(({ key }) => ["profile", key])],
      contact: contactPaths[contactTab],
      modules: [["settings", "modules", moduleTab]],
      designHall: [["settings", "designHall"]],
      homeStyles: [["settings", "homeStyles"]],
      footer: [["settings", "footer"]],
      stats: [["settings", "tracking"]]
    }[tab];
    if (tab === "knowledge") {
      const groups = draft.settings.knowledgeGroups.map(group => savedRows.get(group)).filter(Boolean);
      const documents = draft.settings.knowledge.map(document => savedRows.get(document)).filter(Boolean);
      return replaceValue(replaceValue(saved, ["settings", "knowledgeGroups"], groups), ["settings", "knowledge"], documents);
    }
    return paths?.reduce((content, path) => replaceValue(content, path, valueAt(draft, path)), saved) || saved;
  }

  function updateSaveControls() {
    dirty = !sameContent(draft, saved);
    pageSaveBar.hidden = tab === "media";
    save.disabled = saving || !dirty;
    savePage.disabled = saving || !dirty || sameContent(currentPageContent(), saved);
  }

  function edited() {
    edits += 1;
    updateSaveControls();
    report("有未保存的修改");
  }

  function showLogin(message = "") {
    dashboard.hidden = true;
    dashboardActions.hidden = true;
    login.hidden = false;
    $("#login-status").textContent = message;
  }

  function updateMediaOptions() {
    const append = (selector, entries) => {
      $(selector).replaceChildren(...entries.map(item => {
        const option = node("option");
        option.value = item.src;
        option.label = item.name;
        return option;
      }));
    };
    append("#image-options", media.filter(item => ["image", "svg"].includes(item.type)));
  }

  async function load() {
    const [snapshot, library] = await Promise.all([api("content"), api("media")]);
    ({ content: draft, revision } = snapshot);
    linkDrafts = new WeakMap();
    Object.assign(draft, contentKinds(draft));
    for (const project of draft.projects) {
      project.showInBanner ??= Boolean(projectBannerCover(project, draft.coverPlaceholder));
    }
    draft.settings = { ...structuredClone(defaults), ...draft.settings };
    draft.settings.modules = Object.fromEntries(Object.entries(draft.settings.modules)
      .map(([id, module]) => [id, moduleMoreSettings(module, id)]));
    draft.settings.videoWorks = structuredClone(videoWorks(draft));
    for (const [key, collection] of Object.entries(displayTagCollections)) {
      const rows = draft[collection];
      const definitions = draft.settings[key] = displayTagDefinitions(rows, draft.settings[key]);
      for (const row of rows) row.tagIds = displayTags(row, definitions).map(({ id }) => id);
    }
    draft.settings.workCategories = workCategories(draft.works, draft.settings.workCategories);
    for (const work of draft.works) {
      work.categoryIds = workCategoryList(work, draft.settings.workCategories).map(({ id }) => id);
      delete work.categoryId;
      if (!Array.isArray(work.tagIds)) work.tagIds = workTags(work, draft.settings.workFilters).map(({ id }) => id);
    }
    draft.settings.footer = { ...defaults.footer, ...draft.settings.footer };
    draft.settings.homeBannerOverlay = { ...defaults.homeBannerOverlay, ...draft.settings.homeBannerOverlay };
    draft.settings.homeBannerLoop = bannerLoopSettings(draft.settings.homeBannerLoop);
    draft.settings.designHall = { ...defaults.designHall, ...draft.settings.designHall };
    for (const key of ["desktopSize", "mobileSize"]) {
      if (Number(draft.settings.designHall[key]) > designHallSize.max) {
        draft.settings.designHall[key] = String(designHallSize.max);
      }
    }
    draft.settings.tracking = { ...defaults.tracking, ...draft.settings.tracking };
    draft.profile.contact.socialAccounts = Object.fromEntries(Object.keys(socialPlatforms).map(id => [id, socialAccount(draft.profile.contact, id)]));
    draft.profile.contact.cardName ??= draft.hero.name;
    draft.profile.contact.cardRoles ??= [...(draft.profile.roles || [])];
    draft.profile.contact.eyebrow ??= "CONTACT";
    const knowledge = knowledgeTree(draft.settings, window.portfolioKnowledge);
    draft.settings.knowledge = knowledge.documents;
    draft.settings.knowledgeGroups = knowledge.groups;
    activeEntry = activeFolder = null;
    knowledgeFolder = "";
    ({ media } = library);
    updateMediaOptions();
    rememberSaved(structuredClone(draft), captureRows(draft));
    login.hidden = true;
    dashboard.hidden = false;
    dashboardActions.hidden = false;
    render();
    report("已载入当前内容");
  }

  function mediaField(input, type) {
    if (type === "image") input.setAttribute("list", "image-options");
    if (type === "image" || type === "video") input.placeholder = type === "video" ? "https://…/video.mp4" : "选择本地素材或粘贴图片直链";
  }

  async function uploadAsset(file, kind = "image") {
    if (!accept[kind].split(",").some(suffix => file.name.toLowerCase().endsWith(suffix))) {
      const message = { image: "请选择支持的图片格式", video: "请选择 MP4、MOV、M4V、WebM 或 OGV 视频",
        audio: "请选择 MP3、MAV 或 WAV 音频", pdf: "请选择 PDF 文件" };
      throw new Error(message[kind]);
    }
    const query = new URLSearchParams({ name: file.name });
    const { src } = await api(`media?${query}`, { method: "POST", file });
    await refreshMedia();
    return src;
  }

  function mediaPreview() {
    const preview = node("div", "", "asset-preview");
    const image = node("img");
    image.alt = "图片预览";
    const video = node("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    const audio = node("audio");
    audio.controls = true;
    audio.preload = "metadata";
    const message = node("p", "无法预览，请确认文件或直链可访问。", "muted");
    let objectUrl;
    function show(type, value, file) {
      video.pause();
      audio.pause();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = file ? URL.createObjectURL(file) : undefined;
      const source = objectUrl || safeUrl(value);
      const current = { image, video, audio }[type];
      for (const element of [image, video, audio]) {
        element.hidden = element !== current || !source;
        if (element !== current || !source) element.removeAttribute("src");
      }
      preview.hidden = !source;
      message.hidden = true;
      if (source && current.getAttribute("src") !== source) current.src = source;
    }
    for (const element of [image, video, audio]) element.addEventListener("error", () => {
      if (!element.hidden) message.hidden = false;
    });
    preview.append(image, video, audio, message);
    show("image", "");
    return { preview, show };
  }

  function internalKey(href) {
    if (!href || /^[a-z][a-z\d+.-]*:/i.test(href) || href.startsWith("//")) return "";
    try {
      const url = new URL(href.startsWith("#") ? `index.html${href}` : href, "https://portfolio.invalid/");
      if (url.origin !== "https://portfolio.invalid") return "";
      url.searchParams.sort();
      if (url.pathname === "/") url.pathname = "/index.html";
      return url.pathname + url.search + url.hash;
    } catch { return ""; }
  }

  function availableLinks() {
    const names = new Map(draft.settings.navigation.map(entry => [internalKey(entry.href), entry.title]));
    const pages = defaults.navigation.map(({ id, title, href }) => ({
      id, title: names.get(internalKey(href)) || title, sections: [["页面入口", [{ title, href }]]]
    }));
    const page = id => pages.find(item => item.id === id).sections;
    const modules = Object.entries(draft.settings.modules).map(([id, module]) => ({ title: module.title, href: `index.html#${id}` }));
    modules.push({ title: draft.settings.contact.title || "联系我", href: "index.html#contact" });
    page("home").push(["首页模块", modules]);
    const details = (items, prefix) => items.map(({ title, id }) => ({
      title: title || "未命名", href: `${prefix}${encodeURIComponent(id)}`
    }));
    page("projects").push(["项目详情", details(draft.projects, "projects.html?id=")]);
    page("design").push(["作品详情", details(draft.works, "projects.html?view=design&id=")]);
    const articles = new Map(draft.settings.articleFilters.map(({ id, title }) => [id, [`文章 · ${title}`, []]]));
    for (const entry of draft.articles) {
      const [link] = details([entry], "articles.html?id=");
      const tags = articleTags(entry, draft.settings.articleFilters);
      if (!tags.length) {
        if (!articles.has("")) articles.set("", ["文章 · 未分类", []]);
        articles.get("")[1].push(link);
      }
      for (const tag of tags) articles.get(tag.id)?.[1].push(link);
    }
    page("articles").push(...articles.values());
    for (const folder of draft.settings.knowledgeGroups) {
      const documents = draft.settings.knowledge.filter(entry => entry.groupId === folder.id);
      page("knowledge").push([folderPath(folder), details(documents, "knowledge.html?doc=")]);
    }
    for (const group of pages) group.sections = group.sections.filter(([, links]) => links.length);
    return pages;
  }

  function fuzzyMatch(text, term) {
    if (text.includes(term)) return true;
    let position = 0;
    for (const character of text) if (character === term[position]) position++;
    return position === term.length;
  }

  function targetDropdown(value, onSelect) {
    const container = node("div", "", "link-cascade");
    const pages = availableLinks();
    const selectedKey = internalKey(value);
    let pageIndex = pages.findIndex(page => page.sections.some(([, links]) => links.some(item => internalKey(item.href) === selectedKey)));
    if (value && pageIndex < 0) {
      pages.push({ title: "当前设置", sections: [["原有链接", [{ title: `当前站内路径：${value}`, href: value }]]] });
      pageIndex = pages.length - 1;
    }
    let sectionIndex = pages[pageIndex]?.sections.findIndex(([, links]) => links.some(item => internalKey(item.href) === selectedKey)) ?? -1;
    let selected = value;
    let title = "";
    const pageLabel = node("label");
    pageLabel.append(caption("所属页面", "先选目标位于哪个前台页面。"));
    const pageSelect = node("select");
    pageSelect.setAttribute("aria-label", "所属页面");
    pageLabel.append(pageSelect);
    const sectionLabel = node("label");
    sectionLabel.append(caption("内容分类", "仅显示所选页面的模块、详情或分类。"));
    const sectionSelect = node("select");
    sectionSelect.setAttribute("aria-label", "内容分类");
    sectionLabel.append(sectionSelect);
    const resizePage = fitControl(pageSelect, 220);
    const resizeSection = fitControl(sectionSelect, 250);
    const dropdown = node("details", "", "link-picker");
    const trigger = node("summary");
    const popup = node("div", "", "link-picker-popup");
    const search = node("input");
    search.type = "search";
    search.placeholder = "在当前分类内搜索标题";
    search.setAttribute("aria-label", "搜索站内目标");
    const results = node("div", "", "link-picker-results");
    const current = node("p", "", "muted link-current");
    const clear = action("清除链接", () => {
      selected = title = "";
      pageIndex = sectionIndex = -1;
      pageSelect.value = "-1";
      onSelect("");
      refreshSections();
    });

    function setOptions(select, placeholder, options) {
      const option = node("option", placeholder);
      option.value = "-1";
      select.replaceChildren(option, ...options.map((label, index) => {
        const entry = node("option", label);
        entry.value = String(index);
        return entry;
      }));
    }
    const section = () => pages[pageIndex]?.sections[sectionIndex];
    function populate() {
      results.replaceChildren();
      const terms = search.value.toLowerCase().trim().split(/\\s+/).filter(Boolean);
      for (const item of section()?.[1] || []) {
        if (!terms.every(term => fuzzyMatch(`${item.title} ${item.href}`.toLowerCase(), term))) continue;
        const button = action(item.title, () => {
          selected = item.href;
          title = item.title;
          onSelect(item.href);
          refreshTarget();
          trigger.focus();
        });
        button.className = "link-option";
        if (internalKey(selected) === internalKey(item.href)) button.setAttribute("aria-current", "true");
        results.append(button);
      }
      if (!results.childElementCount) results.append(node("p", "没有匹配的站内目标", "muted"));
    }
    function refreshTarget() {
      const match = section()?.[1].find(item => internalKey(item.href) === internalKey(selected));
      if (match) title = match.title;
      dropdown.open = false;
      dropdown.hidden = !section();
      trigger.textContent = match?.title || "选择目标标题（可搜索）";
      clear.hidden = !selected;
      current.hidden = !selected;
      current.textContent = selected ? `当前链接：${title || selected}` : "";
    }
    function refreshSections() {
      setOptions(sectionSelect, "请选择内容分类", (pages[pageIndex]?.sections || []).map(([label]) => label));
      sectionSelect.disabled = pageIndex < 0;
      sectionSelect.value = String(sectionIndex);
      resizePage();
      resizeSection();
      refreshTarget();
    }
    setOptions(pageSelect, "请选择页面", pages.map(page => page.title));
    pageSelect.value = String(pageIndex);
    pageSelect.addEventListener("change", () => {
      pageIndex = Number(pageSelect.value);
      sectionIndex = -1;
      refreshSections();
    });
    sectionSelect.addEventListener("change", () => {
      sectionIndex = Number(sectionSelect.value);
      refreshTarget();
    });
    popup.append(search, results);
    dropdown.append(trigger, popup);
    dropdown.addEventListener("toggle", () => {
      if (dropdown.open) {
        search.value = "";
        populate();
        search.focus();
      }
    });
    dropdown.addEventListener("focusout", event => {
      if (event.relatedTarget && !dropdown.contains(event.relatedTarget)) dropdown.open = false;
    });
    search.addEventListener("input", populate);
    dropdown.addEventListener("keydown", event => {
      if (event.key === "Escape" && dropdown.open) {
        event.preventDefault();
        dropdown.open = false;
        trigger.focus();
      }
      if (event.target === search && ["ArrowDown", "Enter"].includes(event.key)) {
        const first = results.querySelector("button");
        if (!first) return;
        event.preventDefault();
        if (event.key === "Enter") first.click();
        else first.focus();
      }
    });
    container.append(pageLabel, sectionLabel, dropdown, current, clear);
    refreshSections();
    return container;
  }

  function externalValid(value) {
    return !value || (/^https?:\/\//i.test(value) && Boolean(safeUrl(value)));
  }

  function fitControl(control, minimum = 155, maximum = 650) {
    function resize() {
      const selected = control.selectedOptions?.[0]?.textContent;
      const text = selected || control.value || control.placeholder || "";
      const longest = text.split(/\r?\n/).reduce((width, line) =>
        Math.max(width, [...line].reduce((sum, character) => sum + (/[^\u0000-\u00ff]/.test(character) ? 14 : 8), 0)), 0);
      control.style.setProperty("--control-width", `${Math.min(maximum, Math.max(minimum, longest + 38))}px`);
    }
    control.classList.add("fit-control");
    control.addEventListener("input", resize);
    control.addEventListener("change", resize);
    resize();
    return resize;
  }

  function linkField(record, key, title, commit) {
    const original = record[key] || "";
    const external = Boolean(original && !internalKey(original));
    let state = linkDrafts.get(record);
    if (!state) linkDrafts.set(record, state = new Map());
    if (!state.has(key)) state.set(key, { mode: external ? "external" : "site",
      external: external ? original : "", site: external ? "" : original, title });
    const values = state.get(key);
    const fieldset = node("fieldset", "", "field link-field");
    const legend = node("legend");
    legend.append(caption(title, fieldHelp.href));
    fieldset.append(legend);
    const typeLabel = node("label");
    typeLabel.append(caption("链接类型", "选择站内目标或填写外部网址。"));
    const type = node("select");
    for (const [value, text] of [["site", "站内链接"], ["external", "超链接（外部）"]]) {
      const option = node("option", text);
      option.value = value;
      type.append(option);
    }
    type.value = values.mode;
    fitControl(type, 170);
    typeLabel.append(type);
    const siteLabel = node("div", "", "link-target");
    siteLabel.append(caption("站内目标", "依次选择页面、分类和具体标题。"),
      targetDropdown(values.site, next => { values.site = next; commit(next); }));
    const externalLabel = node("label");
    externalLabel.append(caption("外部网址", "填写完整的 HTTP 或 HTTPS 网址。"));
    const url = node("input");
    url.type = "url";
    url.placeholder = "https://";
    url.value = values.external;
    fitControl(url, 250);
    const error = node("span", "请输入以 HTTP 或 HTTPS 开头的完整网址。", "link-error");
    externalLabel.append(url, error);
    function show() {
      siteLabel.hidden = values.mode !== "site";
      externalLabel.hidden = values.mode !== "external";
      const invalid = !externalValid(values.external);
      error.hidden = !invalid;
      url.setAttribute("aria-invalid", String(invalid));
    }
    type.addEventListener("change", () => {
      values.mode = type.value;
      commit(values[values.mode]);
      show();
    });
    url.addEventListener("input", () => { values.external = url.value.trim(); commit(values.external); show(); });
    fieldset.append(typeLabel, siteLabel, externalLabel);
    show();
    return fieldset;
  }

  function invalidExternalLink(content) {
    const settings = draft.settings;
    const accounts = draft.profile.contact.socialAccounts;
    const paths = [
      ...settings.navigation.map((_, i) => ["settings", "navigation", i]),
      ...Object.keys(settings.modules).map(id => ["settings", "modules", id]),
      ["settings", "contact"],
      ["settings", "footer"],
      ...Object.keys(accounts).map(id => ["profile", "contact", "socialAccounts", id])
    ];
    for (const path of paths) {
      const record = valueAt(draft, path);
      const included = path[1] === "navigation" ? content.settings.navigation.includes(record) : valueAt(content, path) === record;
      if (!included) continue;
      for (const [key, state] of linkDrafts.get(record) || []) {
        if (state.mode === "external" && !externalValid(state.external)) return { ...state, location: [...path, key] };
      }
    }
    return null;
  }

  function fields(record, schema, onEdit = () => {}) {
    const form = node("div", "", "fields");
    for (const { key, title, type } of schema) {
      const append = element => {
        element.dataset.adminField = key;
        form.append(element);
      };
      const value = type === "month" ? entryMonths(record)?.[key] : record[key];
      const help = title === "联系名片图片" ? "仅用于首页联系名片，可在这里上传或填写图片直链。"
        : key === "portraitVideoHref" ? "填写视频直链或支持背景播放的 YouTube、Vimeo 链接。"
        : type === "videoPage" ? "填写视频直链、视频页面地址或平台提供的嵌入链接。访客可在卡片中播放支持嵌入的视频。"
        : title === "导航标识" ? "系统用它识别导航项，访客只会看到导航名称。"
        : title === "链接 ID" && type === "readonly" ? "编号自动生成，用于作品详情链接。"
        : type === "loopFont" ? "选择首页滚动文字的字体。"
        : type === "month" ? "填写年份和月份。"
        : type === "sectionFont" || type === "sectionWeight" ? "默认时沿用前台样式。"
        : type === "sectionColor" ? "选择文字颜色，也可恢复前台默认色。"
        : type === "sectionSize" ? "可填写 8–160 像素，留空使用默认字号。"
        : fieldHelp[key] || "保存后更新对应的前台内容。";
      const commit = next => {
        if (type === "month") Object.assign(record, entryMonths(record));
        record[key] = next;
        if (key === "summaryHtml") record.summary = [...richFragment(next, { forEditor: true }).childNodes]
          .map(child => child.textContent.trim()).filter(Boolean).join(" ");
        onEdit();
        edited();
      };
      if (type === "link") {
        append(linkField(record, key, title, commit));
        continue;
      }
      if (type === "audio") {
        const field = node("div", "", "field wide");
        const picker = node("input");
        picker.type = "file";
        picker.accept = accept.audio;
        picker.hidden = true;
        const controls = node("div", "", "actions");
        const preview = node("div");
        const upload = action("上传音频", () => picker.click());
        const remove = action("移除音频", () => {
          commit("");
          showAudio();
        });
        function showAudio() {
          const player = window.portfolioSite.detailAudio(record[key]);
          preview.replaceChildren(...(player ? [player] : []));
          remove.hidden = !player;
        }
        picker.addEventListener("change", async () => {
          const file = picker.files[0];
          if (!file) return;
          upload.disabled = remove.disabled = true;
          try {
            const src = await uploadAsset(file, "audio");
            commit(src);
            showAudio();
            report("音频已上传，请保存当前页");
          } catch (error) { report(error.message, true); }
          finally {
            picker.value = "";
            upload.disabled = remove.disabled = false;
          }
        });
        controls.append(upload, remove);
        field.append(caption(title, "上传 MP3、MAV 或 WAV。保存后在详情页摘要上方显示文件名和播放器。"), controls, picker, preview);
        showAudio();
        append(field);
        continue;
      }
      if (type === "rich") {
        let html = value;
        if (key === "bodyHtml" && html === undefined && record.sections) {
          const content = node("div");
          for (const section of record.sections) {
            content.append(node("h3", section.title), ...(section.paragraphs || []).map(text => node("p", text)));
            if (section.items?.length) {
              const list = node("ul");
              list.append(...section.items.map(text => node("li", text)));
              content.append(list);
            }
          }
          html = content.innerHTML;
        }
        append(window.createRichEditor({
          title, help, html, plain: record[key.slice(0, -4)], commit, upload: uploadAsset,
          listVideos: () => media.filter(item => item.type === "video"), report
        }));
        continue;
      }
      if (["tracks", "articleCategories", "workTags", "workCategories", "projectTags", "articleDisplayTags"].includes(type)) {
        const group = node("fieldset", "", "field wide");
        const legend = node("legend");
        legend.append(caption(title, help));
        group.append(legend);
        const isArticle = type === "articleCategories";
        const filterKind = { articleCategories: "articleFilters", workTags: "workFilters", tracks: "projectFilters" }[type] || type;
        const filters = draft.settings[filterKind];
        const selected = isArticle ? articleTags(record, filters).map(({ id }) => id) : value || [];
        const chips = node("div", "", "tag-chips");
        const buttons = new Map();
        const selection = new Set(selected);
        const putChip = ({ id, title: optionTitle }) => {
          const chip = action(optionTitle, () => {
            if (selection.has(id)) selection.delete(id);
            else selection.add(id);
            chip.setAttribute("aria-pressed", String(selection.has(id)));
            commit([...selection]);
          });
          chip.setAttribute("aria-pressed", String(selection.has(id)));
          chips.append(chip);
          buttons.set(id, chip);
        };
        filters.forEach(putChip);
        const addRow = node("div", "", "tag-add");
        const name = node("input");
        const addLabel = `新增${collections[filterKind].title}`;
        name.placeholder = "输入名称";
        name.setAttribute("aria-label", addLabel);
        const add = () => {
          const title = name.value.trim();
          if (!title) return name.focus();
          let option = filters.find(item => item.title.trim().toLowerCase() === title.toLowerCase());
          if (!option) {
            option = makeRecord(filterKind, collections[filterKind]);
            option.title = title;
            filters.push(option);
            putChip(option);
          }
          selection.add(option.id);
          buttons.get(option.id).setAttribute("aria-pressed", "true");
          commit([...selection]);
          name.value = "";
          name.focus();
        };
        name.addEventListener("keydown", event => {
          if (event.key !== "Enter" || event.isComposing) return;
          event.preventDefault();
          add();
        });
        addRow.append(name, action(addLabel, add));
        group.append(chips, addRow);
        append(group);
        continue;
      }
      const multiline = type === "textarea" || type === "lines" || type === "headline";
      const field = node("label", "", multiline ? "field wide" : "field");
      const options = selectChoices[type];
      const input = node(multiline ? "textarea" : options || type === "knowledgeGroup" ? "select" : "input");
      if (options) {
        for (const [id, name] of options) {
          const option = node("option", name);
          option.value = id;
          input.append(option);
        }
      } else if (type === "knowledgeGroup") {
        for (const folder of draft.settings.knowledgeGroups) {
          const option = node("option", folderPath(folder));
          option.value = folder.id;
          input.append(option);
        }
      } else if (["hallSize", "loopSize", "loopStroke", "sectionSize"].includes(type)) {
        const limits = { hallSize: designHallSize, loopSize: { min: 8, max: 64 },
          loopStroke: { min: 0, max: 4 }, sectionSize: { min: 8, max: 160 } }[type];
        input.type = "number";
        input.min = limits.min;
        input.max = limits.max;
        input.step = type === "loopStroke" ? 0.1 : 1;
        input.placeholder = type === "loopStroke" ? "0.9" : "自动";
      } else if (!multiline) {
        input.type = type === "check" ? "checkbox" : type === "sectionColor" ? "color"
          : ["date", "month", "time", "color"].includes(type) ? type : "text";
        if (type === "month" && input.type === "text") input.placeholder = "YYYY-MM";
        mediaField(input, type);
      }
      if (type === "check") {
        input.checked = Boolean(value);
        field.classList.add("check-row");
        field.append(input, caption(title, help));
      } else {
        input.value = Array.isArray(value) ? value.join("\n") : value || "";
        field.append(caption(title, help), input);
      }
      input.addEventListener("input", () => {
        commit(type === "check" ? input.checked
          : type === "lines" || type === "headline" ? input.value.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
          : input.value);
      });
      if (type === "readonly") input.readOnly = true;
      const resize = type === "check" ? () => {}
        : fitControl(input, multiline ? 280 : ["image", "video"].includes(type) ? 265 : 155, multiline ? 740 : 650);
      if (type === "sectionColor") {
        const defaultColor = key === "eyebrowColor" ? "#ff9f65" : key === "descriptionColor" ? "#c9bfb7" : "#ffffff";
        const controls = node("div", "", "section-color-control");
        input.value = value || defaultColor;
        const reset = action("恢复默认色", () => {
          input.value = defaultColor;
          reset.disabled = true;
          commit("");
        });
        reset.disabled = !value;
        input.addEventListener("input", () => { reset.disabled = false; });
        controls.append(field, reset);
        append(controls);
      } else if (type === "videoPage") {
        const preview = action("预览视频", () => {
          const href = safeUrl(input.value);
          if (href) window.portfolioSite.openMediaPreview(window.portfolioSite.videoPreviewSource("", href), "外部视频预览");
        });
        const syncPreview = () => {
          const href = safeUrl(input.value);
          preview.hidden = !/^https?:\/\//i.test(href);
        };
        syncPreview();
        input.addEventListener("input", syncPreview);
        field.append(preview);
        append(field);
      } else if (type === "image" || type === "video") {
        const holder = node("div", "", "asset-field");
        const controls = node("div", "", "image-field");
        const { preview, show } = mediaPreview();
        if (key === "cover" || (key === "poster" && tab !== "videos")) preview.classList.add("asset-cover-preview");
        const picker = node("input");
        picker.type = "file";
        picker.accept = accept[type];
        picker.hidden = true;
        const upload = action(type === "image" ? "上传图片" : "上传视频", () => picker.click());
        let timer;
        input.addEventListener("input", () => {
          clearTimeout(timer);
          timer = setTimeout(() => show(type, input.value), 220);
        });
        picker.addEventListener("change", async () => {
          const file = picker.files[0];
          if (!file) return;
          clearTimeout(timer);
          show(type, "", file);
          upload.disabled = true;
          try {
            input.value = await uploadAsset(file, type);
            resize();
            commit(input.value);
          } catch (error) { report(error.message, true); }
          finally { picker.value = ""; upload.disabled = false; show(type, holder.isConnected ? input.value : ""); }
        });
        show(type, input.value);
        controls.append(field, upload, picker);
        holder.append(controls, preview);
        append(holder);
      } else append(field);
    }
    return form;
  }

  function panel(title, ...children) {
    const section = node("section", "", "panel");
    section.append(sectionTitle(title, panelHelp[title] || "在此编辑该栏目的前台内容。"), ...children);
    return section;
  }

  function stylePanel(title, record, schema) {
    const form = fields(record, schema);
    form.classList.add("module-style-fields");
    return panel(title, form);
  }

  function renderHomeStyles() {
    for (const [title, prefix] of homeStyleTypes) {
      const schema = typeFields(prefix);
      if (prefix === "more") schema.unshift(label("moreLabel", "统一按钮文字"));
      editor.append(stylePanel(title, draft.settings.homeStyles, schema));
    }
  }

  function renderFooterSettings() {
    for (const [title, prefix] of footerSections) {
      editor.append(panel(title, fields(draft.settings.footer, footerFields(prefix))));
    }
  }

  function tabbed(name, items, selected, onSelect) {
    const bar = node("div", "", "content-tabs");
    const body = node("div");
    bar.setAttribute("role", "tablist");
    bar.setAttribute("aria-label", name);
    body.id = "admin-tab-panel";
    body.setAttribute("role", "tabpanel");
    items.forEach((item, index) => {
      const id = `admin-view-tab-${index}`;
      function activate(target) {
        onSelect(items[target].key);
        render();
        document.getElementById(`admin-view-tab-${target}`)?.focus();
      }
      const button = action(item.title, () => activate(index));
      button.id = id;
      button.setAttribute("aria-controls", body.id);
      button.setAttribute("role", "tab");
      button.setAttribute("aria-selected", String(item.key === selected));
      button.tabIndex = item.key === selected ? 0 : -1;
      if (button.tabIndex === 0) body.setAttribute("aria-labelledby", id);
      button.addEventListener("keydown", event => {
        const offset = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
        if (!offset) return;
        event.preventDefault();
        activate((index + offset + items.length) % items.length);
      });
      bar.append(button);
    });
    return { bar, panel: body };
  }

  function renderSite() {
    const videoFields = [label("video", "视频直链", "video"), label("poster", "视频封面", "image")];
    const sections = [
      ["首屏叠图", draft.settings.homeBannerOverlay, [label("image", "Banner 叠图", "image")]],
      ["底部滚动文字", draft.settings.homeBannerLoop, [
        label("text", "滚动文字内容", "textarea"), label("separator", "分隔符"),
        label("font", "字体", "loopFont"), label("style", "字形", "loopStyle"), label("size", "字号（px）", "loopSize"),
        label("fill", "启用填充", "check"), label("fillColor", "填充颜色", "color"),
        label("strokeColor", "描边颜色", "color"), label("strokeWidth", "描边粗细（px）", "loopStroke")
      ]],
      ["首页首屏视频", draft.settings.homeVideo, videoFields],
      ["工作分享视频", draft.settings.workTalk, videoFields]
    ];
    const tabs = tabbed("首屏与展示", sections.map(([title], key) => ({ title, key })), siteTab, key => { siteTab = key; });
    const [title, record, schema] = sections[siteTab];
    tabs.panel.append(panel(title, fields(record, schema)));
    editor.append(tabs.bar, tabs.panel);
  }

  function renderAbout() {
    if (activeEntry) return renderContentEditor(aboutTab, editor);
    const tabs = tabbed("个人经历", [
      { key: "profile", title: "标题、图片与简介" },
      { key: "metrics", title: "经历数据" },
      { key: "history", title: "任职时间线" }
    ], aboutTab, key => { aboutTab = key; });
    editor.append(tabs.bar, tabs.panel);
    if (aboutTab === "profile") {
      tabs.panel.append(panel("模块文案", fields(draft.settings.modules.about, moduleFields)),
        panel("个人介绍", fields(draft.profile, profileFields)));
    } else renderContentList(aboutTab, tabs.panel);
  }

  function renderContact() {
    const contact = draft.profile.contact;
    const sections = [
      ["联系信息", contact, contactFields],
      ["联系名片", contact, contactCardFields],
      ["导航联系入口", draft.settings.contact, [label("title", "按钮文字"), label("href", "按钮链接", "link")]],
      ...Object.entries(socialPlatforms).map(([id, name]) => [name, contact.socialAccounts[id],
        [label("name", "显示名称"), label("href", "账号链接", "link"), label("qr", "二维码图片", "image")]])
    ];
    const tabs = tabbed("联系我", sections.map(([title], key) => ({ title, key })), contactTab, key => { contactTab = key; });
    const [title, record, schema] = sections[contactTab];
    tabs.panel.append(panel(title, fields(record, schema)));
    editor.append(tabs.bar, tabs.panel);
  }

  function renderModules() {
    const modules = Object.keys(defaults.modules).filter(id => id !== "about")
      .map(id => ({ key: id, title: draft.settings.modules[id].title || defaults.modules[id].title }));
    const tabs = tabbed("首页模块", modules, moduleTab, key => { moduleTab = key; });
    editor.append(tabs.bar, tabs.panel);
    tabs.panel.append(panel("模块文案", fields(draft.settings.modules[moduleTab], moduleFields, () => {
      tabs.bar.querySelector('[aria-selected="true"]').textContent = draft.settings.modules[moduleTab].title || "未命名模块";
    })));
  }

  function makeRecord(kind, config) {
    const entry = Object.fromEntries(config.fields.map(({ key, type }) =>
      [key, type === "check" ? false : type === "tracks" ? draft.settings.projectFilters.slice(0, 1).map(({ id }) => id)
        : type === "articleCategories" ? draft.settings.articleFilters.slice(0, 1).map(({ id }) => id)
        : ["lines", "workTags", "workCategories", "projectTags", "articleDisplayTags"].includes(type) ? [] : type === "icon" ? "layout" : ""]
    ));
    const prefix = { projectFilters: "PM-", articleFilters: "WZ-", workCategories: "SJFL-", works: "SJ" }[kind];
    if (prefix) {
      const counters = draft.settings.categorySequences ??= {};
      const pattern = new RegExp(`^${prefix}(\\d+)$`);
      const existing = config.items().map(({ id }) => Number(id.match(pattern)?.[1]) || 0);
      counters[kind] = Math.max(counters[kind] || 0, ...existing) + 1;
      entry.id = `${prefix}${String(counters[kind]).padStart(4, "0")}`;
    } else if ("id" in entry) entry.id = `${kind}-${crypto.randomUUID().slice(0, 8)}`;
    if (kind === "works" && selectedWorkCategory !== "all") entry.categoryIds = [selectedWorkCategory];
    if (kind === "articles") entry.body = [];
    if (kind === "knowledge") {
      entry.sections = [];
      entry.groupId = knowledgeFolder || draft.settings.knowledgeGroups[0]?.id || "";
    }
    return entry;
  }

  function openEntry(entry) {
    listScroll = window.scrollY;
    returnEntry = entry;
    activeEntry = entry;
    render();
    $("#edit-title")?.focus({ preventScroll: true });
    editor.scrollIntoView({ block: "start", behavior: "instant" });
  }

  function renderContentEditor(kind, destination) {
    const config = collections[kind];
    const entry = activeEntry;
    const title = () => entry[config.display] || `新建${config.title}`;
    const section = node("section", "", "panel content-detail");
    const back = action("← 返回列表", () => {
      activeEntry = null;
      render();
      window.scrollTo({ top: listScroll, behavior: "instant" });
      editor.querySelector('[data-return-row] button[data-edit-entry]')?.focus({ preventScroll: true });
    });
    back.classList.add("back-to-list");
    const heading = sectionTitle(title(), "使用底部「保存当前页」保存这条内容。");
    const headingTitle = heading.querySelector("h2");
    headingTitle.id = "edit-title";
    headingTitle.tabIndex = -1;
    section.append(back, node("p", `${config.title} / 编辑详情`, "detail-context"), heading);
    if (kind === "history" && entry.date && !entryMonths(entry)) {
      section.append(node("p", `原任职时间：${entry.date}`, "muted legacy-date"));
    } else if (kind === "works" && entry.date && !entryMonths(entry)) {
      section.append(node("p", `原作品时间：${entry.date}`, "muted legacy-date"));
    } else if (kind === "projects" && entry.date && !entry.startDate) {
      section.append(node("p", `原日期：${entry.date}`, "muted legacy-date"));
    }
    section.append(fields(entry, config.fields, () => { headingTitle.textContent = title(); }));
    destination.append(section);
  }

  function tableText(text, className = "table-cell-text") {
    const value = node("span", String(text), className);
    value.title = value.textContent;
    return value;
  }

  function renderContentList(kind, destination, match = () => true) {
    const config = collections[kind];
    const items = config.items();
    const categories = draft.settings.workCategories;
    if (kind === "works" && !categories.some(({ id }) => id === selectedWorkCategory)) selectedWorkCategory = "all";
    const filterWorks = kind === "works" && selectedWorkCategory !== "all";
    const entries = items.filter(entry => match(entry) && (!filterWorks || entry.categoryIds.includes(selectedWorkCategory)));
    const featuredKey = { projects: "featured", works: "designFeatured" }[kind];
    const section = node("section", "", "panel");
    const heading = node("div", "", "panel-heading");
    const add = action(kind === "knowledge" ? "新建文档" : `新建${config.title}`, () => {
      const entry = makeRecord(kind, config);
      items.push(entry);
      entryTab = entry;
      edited();
      openEntry(entry);
      editor.querySelector(".content-detail input:not([readonly])")?.focus({ preventScroll: true });
    });
    add.disabled = kind === "knowledge" && !draft.settings.knowledgeGroups.length;
    heading.append(sectionTitle(kind === "knowledge" ? "文档" : config.title,
      kind === "videos" ? "调整视频顺序，或进入编辑页上传、填写链接和预览。没有视频来源的条目可保存为草稿。"
        : "在操作列排序、移除，或进入详情编辑。"), add);
    section.append(heading);
    if (kind === "works" && categories.length) {
      const filter = tabbed("按作品分类筛选", [{ key: "all", title: "全部" },
        ...categories.map(({ id, title }) => ({ key: id, title }))], selectedWorkCategory,
        key => { selectedWorkCategory = key; });
      destination.append(filter.bar, filter.panel);
      destination = filter.panel;
    }
    if (!entries.length) {
      section.append(node("p", "暂无内容", "muted"));
      destination.append(section);
      return;
    }
    const wrapper = node("div", "", "content-table-wrap");
    const table = node("table", "", "content-table editable-table");
    table.setAttribute("role", "table");
    const headers = node("tr");
    headers.setAttribute("role", "row");
    const columns = {
      history: ["公司", "任职时间", "角色"],
      videos: ["视频名称", "视频地址", "封面"],
      metrics: ["名称", "数值"],
      skills: ["能力名称", "简介"],
      articleFilters: ["筛选显示名称", "分类标识"],
      projectFilters: ["筛选显示名称", "分类标识"],
      workCategories: ["筛选显示名称", "分类标识"],
      workFilters: ["标签名称", "标签标识"],
      projectTags: ["标签名称", "标签标识"],
      articleDisplayTags: ["标签名称", "标签标识"],
      logos: ["Logo 名称", "默认图片", "悬浮图片"],
      works: ["标题", "日期与时间", "作品分类", "作品标签"],
      navigation: ["导航名称", "链接"]
    };
    const labels = [...(columns[kind] || ["标题", "日期与时间", "分类"]), ...(featuredKey ? ["精选"] : []), "操作"];
    for (const [index, text] of labels.entries()) {
      const cell = node("th", text);
      if (index === labels.length - 1) cell.className = "table-action-cell";
      else if (featuredKey && index === labels.length - 2) cell.className = "table-featured-cell";
      cell.scope = "col";
      cell.setAttribute("role", "columnheader");
      headers.append(cell);
    }
    const head = table.createTHead();
    head.setAttribute("role", "rowgroup");
    head.append(headers);
    const body = table.createTBody();
    body.setAttribute("role", "rowgroup");

    for (const entry of entries) {
      const row = body.insertRow();
      row.setAttribute("role", "row");
      const addCell = index => {
        const cell = row.insertCell();
        cell.dataset.column = labels[index];
        cell.setAttribute("role", "cell");
        return cell;
      };
      row.toggleAttribute("data-return-row", returnEntry === entry);
      const position = items.indexOf(entry);
      const sortable = (kind === "knowledge" && knowledgeFolder) || filterWorks ? entries : items;
      const rank = sortable.indexOf(entry);
      const title = () => entry[config.display] || "未命名";
      const values = () => {
        const category = kind === "articles" ? articleTags(entry, draft.settings.articleFilters).map(filter => filter.title).join(" · ")
          : kind === "knowledge" ? folderPath(draft.settings.knowledgeGroups.find(folder => folder.id === entry.groupId))
          : kind === "projects" ? draft.settings.projectFilters.filter(({ id }) => entry.tracks.includes(id)).map(({ title }) => title).join(" · ")
          : entry.category;
        const detail = {
          history: [monthRangeLabel(entry), entry.role], videos: [entry.video || entry.href, entry.poster], metrics: [entry.value],
          skills: [entry.copy], logos: [entry.image, entry.hoverImage], articleFilters: [entry.id], projectFilters: [entry.id], workCategories: [entry.id], workFilters: [entry.id], projectTags: [entry.id], articleDisplayTags: [entry.id], navigation: [entry.href],
          works: kind === "works" ? [monthRangeLabel(entry), workCategoryList(entry, categories).map(({ title }) => title).join(" · "), workTags(entry, draft.settings.workFilters).map(({ title }) => title).join(" · ")] : undefined
        };
        return [title(), ...(detail[kind] || [dateLabel(entry), category])];
      };
      values().forEach((value, index) => {
        const cell = addCell(index);
        cell.append(tableText(value === "" || value == null ? "—" : value));
        if (kind === "navigation" && index === 0) {
          cell.append(tableText(`标识：${entry.id}`, "heading-help table-identifier"));
        }
      });
      if (featuredKey) {
        const featured = addCell(labels.length - 2);
        featured.className = "table-featured-cell";
        featured.append(entry[featuredKey] ? node("span", "精选", "table-featured") : tableText("—"));
      }
      const actions = node("div", "", "actions table-actions");
      const move = offset => {
        const other = sortable[rank + offset];
        if (!other) return;
        const target = items.indexOf(other);
        [items[position], items[target]] = [items[target], items[position]];
        edited();
        render();
      };
      const up = action("上移", () => move(-1));
      const down = action("下移", () => move(1));
      up.disabled = rank === 0;
      down.disabled = rank === sortable.length - 1;
      actions.append(up, down);
      const open = action("编辑", () => openEntry(entry));
      open.dataset.editEntry = "";
      open.setAttribute("aria-label", `编辑 ${title()}`);
      actions.append(open);
      actions.append(action("移除", () => {
        const [collection, field] = tagRelations[kind] || [];
        const affected = draft[collection]?.filter(row => row[field].includes(entry.id)) || [];
        const consequence = affected.length ? `这会从 ${affected.length} 条内容中移除此项。` : "";
        if (!confirm(`移除「${title()}」？${consequence}保存后生效。`)) return;
        for (const row of affected) row[field] = row[field].filter(id => id !== entry.id);
        items.splice(position, 1);
        if (activeEntry === entry) activeEntry = null;
        if (entryTab === entry) entryTab = null;
        edited();
        render();
      }));
      const operations = addCell(labels.length - 1);
      operations.className = "table-action-cell";
      operations.append(actions);

    }
    wrapper.append(table);
    section.append(wrapper);
    destination.append(section);
  }

  function renderContent() {
    if (activeEntry) return renderContentEditor(contentKind, editor);
    const tabs = node("div", "", "content-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "内容类型");
    const types = ["projects", "works", "articles"];
    const content = node("div");
    content.id = "content-types-panel";
    content.setAttribute("role", "tabpanel");
    content.setAttribute("aria-labelledby", `content-type-${contentKind}`);
    for (const [index, kind] of types.entries()) {
      const select = () => {
        contentKind = kind;
        activeEntry = entryTab = null;
        render();
        document.getElementById(`content-type-${kind}`)?.focus();
      };
      const button = action(collections[kind].title, select);
      button.id = `content-type-${kind}`;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", content.id);
      button.setAttribute("aria-selected", String(contentKind === kind));
      button.tabIndex = contentKind === kind ? 0 : -1;
      button.addEventListener("keydown", event => {
        const offset = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
        if (!offset) return;
        event.preventDefault();
        contentKind = types[(index + offset + types.length) % types.length];
        activeEntry = entryTab = null;
        render();
        document.getElementById(`content-type-${contentKind}`)?.focus();
      });
      tabs.append(button);
    }
    editor.append(tabs, content);
    renderContentList(contentKind, content);
  }

  function folderPath(folder) {
    const titles = [];
    const visited = new Set();
    while (folder && !visited.has(folder.id)) {
      visited.add(folder.id);
      titles.unshift(folder.title || "未命名分类");
      folder = draft.settings.knowledgeGroups.find(entry => entry.id === folder.parentId);
    }
    return titles.join(" / ");
  }

  function renderKnowledge() {
    if (activeEntry) return renderContentEditor("knowledge", editor);
    const groups = draft.settings.knowledgeGroups;
    const documents = draft.settings.knowledge;
    const layout = node("div", "", "knowledge-admin-layout");
    const aside = node("section", "", "panel knowledge-admin-tree");
    const addFolder = parentId => {
      activeFolder = { id: `group-${crypto.randomUUID().slice(0, 8)}`, title: "新分类", parentId };
      groups.push(activeFolder);
      knowledgeFolder = activeFolder.id;
      edited();
      render();
    };
    function branch(parentId) {
      const list = node("ul");
      for (const folder of groups.filter(group => group.parentId === parentId)) {
        const row = node("li");
        const button = action(folder.title, () => {
          knowledgeFolder = folder.id;
          activeFolder = activeEntry = null;
          render();
        });
        if (folder.id === knowledgeFolder) button.setAttribute("aria-current", "true");
        row.append(button);
        if (groups.some(child => child.parentId === folder.id)) row.append(branch(folder.id));
        list.append(row);
      }
      return list;
    }
    const all = action("全部文档", () => { knowledgeFolder = ""; activeFolder = activeEntry = null; render(); });
    if (!knowledgeFolder) all.setAttribute("aria-current", "true");
    const folderActions = node("div", "", "actions folder-add");
    folderActions.append(addAction("新增一级分类", () => addFolder("")));
    aside.append(sectionTitle("树状分类", "选择分类以筛选右侧文档。"), all, branch(""), folderActions);
    const main = node("div");
    const selected = groups.find(group => group.id === knowledgeFolder);
    if (selected) {
      const tools = node("div", "", "actions folder-tools");
      folderActions.append(addAction("新增子分类", () => addFolder(selected.id)));
      tools.append(action("编辑分类", () => { activeFolder = selected; render(); }));
      main.append(tools);
    }
    if (activeFolder) {
      const folder = activeFolder;
      const name = node("label");
      name.dataset.adminField = "title";
      name.append(caption("分类名称", "显示在知识库目录中的分组名称。"));
      const input = node("input");
      input.value = folder.title;
      input.addEventListener("input", () => { folder.title = input.value; edited(); });
      name.append(input);
      const parent = node("label");
      parent.dataset.adminField = "parentId";
      parent.append(caption("上级分类", "选择一级分类或将其移到另一个分组下。"));
      const select = node("select");
      select.append(node("option", "一级分类"));
      select.firstElementChild.value = "";
      function isDescendant(candidate) {
        while (candidate) {
          if (candidate.id === folder.id) return true;
          candidate = groups.find(group => group.id === candidate.parentId);
        }
        return false;
      }
      for (const candidate of groups.filter(group => !isDescendant(group))) {
        const option = node("option", folderPath(candidate));
        option.value = candidate.id;
        select.append(option);
      }
      select.value = folder.parentId;
      select.addEventListener("change", () => { folder.parentId = select.value; edited(); render(); });
      parent.append(select);
      const fields = node("div", "", "fields");
      fields.append(name, parent);
      const actions = node("div", "", "actions folder-tools");
      actions.append(action("完成编辑", () => { activeFolder = null; render(); }), action("删除分类", () => {
        if (groups.some(group => group.parentId === folder.id) || documents.some(entry => entry.groupId === folder.id)) {
          report("请先移走分类下的文档和子分类。", true);
          return;
        }
        if (!confirm(`删除「${folder.title}」？保存后生效。`)) return;
        groups.splice(groups.indexOf(folder), 1);
        knowledgeFolder = folder.parentId;
        activeFolder = null;
        edited();
        render();
      }));
      main.append(panel("编辑分类", fields, actions));
    }
    renderContentList("knowledge", main, entry => !knowledgeFolder || entry.groupId === knowledgeFolder);
    layout.append(aside, main);
    editor.append(layout);
  }

  function renderCollection() {
    if (activeEntry) return renderContentEditor(tab, editor);
    const config = collections[tab];
    const items = config.items();
    if (!["skills", "articleFilters", "projectFilters"].includes(tab) || !items.length) {
      renderContentList(tab, editor);
      return;
    }
    const current = items.indexOf(activeEntry || entryTab);
    const tabs = tabbed(config.title, [{ key: -1, title: "全部" }, ...items.map((entry, key) => ({
      key, title: entry[config.display] || "未命名"
    }))], current, key => {
      entryTab = items[key] || null;
    });
    tabs.bar.classList.add("record-tabs");
    editor.append(tabs.bar, tabs.panel);
    renderContentList(tab, tabs.panel, entry => !entryTab || entry === entryTab);
  }

  async function refreshMedia() {
    ({ media } = await api("media"));
    updateMediaOptions();
  }

  function mediaIconAction(icon, label, handler) {
    const control = action("", handler);
    control.className = "media-icon-action";
    control.title = label;
    control.setAttribute("aria-label", label);
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", icon === "copy"
      ? "M8 8h12v12H8z M16 8V4H4v12h4"
      : "M3 6h18M10 6V3h4v3M6 6l1 15h10l1-15M10 10v7m4-7v7");
    svg.append(path);
    control.append(svg);
    return control;
  }

  function renderMedia() {
    const section = panel("媒体库");
    const upload = node("form", "", "upload");
    const picker = node("input");
    picker.type = "file";
    picker.accept = `${accept.image},${accept.video},${accept.audio}`;
    picker.setAttribute("aria-label", "选择要上传的媒体文件");
    picker.required = true;
    const submit = node("button", "上传", "primary");
    const { preview: pendingPreview, show: previewFile } = mediaPreview();
    const selectedType = file => ["image", "video", "audio"].find(type =>
      accept[type].split(",").some(suffix => file?.name.toLowerCase().endsWith(suffix)));
    upload.append(picker, submit);
    picker.addEventListener("change", () => {
      const file = picker.files[0];
      const type = selectedType(file);
      previewFile(type || "image", "", type ? file : undefined);
    });
    upload.addEventListener("submit", async event => {
      event.preventDefault();
      const file = picker.files[0];
      if (!file) return;
      if (!selectedType(file)) {
        report("请选择支持的图片、视频或音频。", true);
        return;
      }
      submit.disabled = true;
      report(`正在上传 ${file.name}`);
      try {
        const query = new URLSearchParams({ name: file.name });
        const { src, reused } = await api(`media?${query}`, { method: "POST", file });
        await refreshMedia();
        previewFile("image", "");
        picker.value = "";
        submit.disabled = false;
        displayMedia();
        const result = reused ? "已复用已有文件" : "已上传至前台";
        report(`${result} ${decodeURIComponent(src)}`);
      } catch (error) {
        report(error.message, true);
        submit.disabled = false;
      }
    });

    const toolbar = node("div", "", "media-toolbar");
    const search = node("input");
    search.placeholder = "搜索文件名";
    search.setAttribute("aria-label", "搜索文件名");
    let usage = "all";
    let type = "all";
    let deleting = false;
    const selected = new Set();
    let visible = [];
    function mediaTabs(label, options, change) {
      const group = node("div", "", "media-tabs");
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", label);
      for (const [id, title] of options) {
        const button = action(title, () => {
          group.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
          button.setAttribute("aria-pressed", "true");
          change(id);
          displayMedia();
        });
        button.setAttribute("aria-pressed", String(id === "all"));
        group.append(button);
      }
      return group;
    }
    toolbar.append(
      mediaTabs("使用状态", [["all", "全部状态"], ["used", "在用"], ["unused", "未使用"]], id => { usage = id; }),
      mediaTabs("素材类型", [["all", "全部类型"], ["image", "图片"], ["video", "视频"], ["audio", "音频"], ["svg", "SVG"], ["documents", "PDF"]], id => { type = id; }),
      search
    );
    const selectionBar = node("div", "", "actions media-selection");
    const selectionCount = node("span", "", "muted");
    selectionCount.setAttribute("role", "status");
    const copySelection = mediaIconAction("copy", "复制所选素材路径", () => copyPaths([...selected]));
    const deleteSelection = mediaIconAction("delete", "删除所选未使用素材",
      () => removeMedia(media.filter(item => selected.has(item.src) && canDelete(item))));
    selectionBar.append(selectionCount, copySelection, deleteSelection);
    const selectAll = node("input");
    selectAll.type = "checkbox";
    selectAll.setAttribute("aria-label", "全选当前筛选结果");
    const selectAllLabel = node("label", "", "media-select-all");
    selectAllLabel.append(selectAll, caption("全选", "全选或取消选择当前筛选结果。"));
    selectAll.addEventListener("change", () => {
      for (const { src } of visible) {
        if (selectAll.checked) selected.add(src);
        else selected.delete(src);
      }
      displayMedia();
    });
    toolbar.append(selectAllLabel, selectionBar);
    const grid = node("div", "", "media-grid");
    let draftText = "";
    const inUse = item => item.used || draftText.includes(item.src) || draftText.includes(decodeURIComponent(item.src));
    const canDelete = item => item.removable && !inUse(item);
    function updateSelection() {
      const checked = visible.filter(({ src }) => selected.has(src)).length;
      selectAll.checked = visible.length > 0 && checked === visible.length;
      selectAll.indeterminate = checked > 0 && !selectAll.checked;
      selectAll.disabled = !visible.length || deleting;
      selectionCount.textContent = `已选 ${selected.size} 项`;
      selectionBar.hidden = !selected.size;
      deleteSelection.disabled = deleting || !media.some(item => selected.has(item.src) && canDelete(item));
    }
    async function copyPaths(paths) {
      const text = paths.join("\n");
      try {
        await navigator.clipboard.writeText(text);
        report(paths.length === 1 ? `已复制 ${paths[0]}` : `已复制 ${paths.length} 个素材路径`);
      } catch {
        report(text);
      }
    }
    async function removeMedia(items) {
      if (deleting || !items.length) return;
      const target = items.length === 1 ? `「${items[0].name}」` : `所选的 ${items.length} 项未使用素材`;
      if (!confirm(`从媒体库删除${target}？`)) return;
      deleting = true;
      updateSelection();
      let removed = 0;
      let errorMessage = "";
      try {
        for (const item of items) {
          try {
            await api("media", { method: "DELETE", data: { src: item.src } });
            selected.delete(item.src);
            removed += 1;
          } catch (error) { errorMessage ||= error.message; }
        }
        await refreshMedia();
      } catch (error) { errorMessage ||= error.message; }
      finally {
        deleting = false;
        displayMedia();
      }
      report(errorMessage ? `已删除 ${removed} 项。 ${errorMessage}` : `已删除 ${removed} 项素材`, Boolean(errorMessage));
    }
    function displayMedia() {
      draftText = JSON.stringify(draft);
      visible = media.filter(item => (type === "all" || type === item.type) &&
        (usage === "all" || (usage === "used") === inUse(item)) &&
        item.name.toLowerCase().includes(search.value.trim().toLowerCase()));
      grid.replaceChildren();
      for (const item of visible) {
        const card = node("article", "", "media-card");
        const select = node("input", "", "media-select");
        select.type = "checkbox";
        select.checked = selected.has(item.src);
        select.setAttribute("aria-label", `选择 ${item.name}`);
        select.addEventListener("change", () => {
          if (select.checked) selected.add(item.src);
          else selected.delete(item.src);
          card.toggleAttribute("data-selected", select.checked);
          updateSelection();
        });
        card.toggleAttribute("data-selected", select.checked);
        const pdf = item.type === "documents";
        const playable = item.type === "video" || item.type === "audio";
        const preview = pdf ? node("a", "打开 PDF 文件", "button") : node(playable ? item.type : "img");
        if (pdf) {
          preview.href = item.src;
          preview.target = "_blank";
          preview.rel = "noopener noreferrer";
        } else if (playable) {
          preview.src = item.src;
          preview.controls = true;
          preview.preload = "none";
          if (item.type === "video") {
            preview.muted = true;
            preview.preload = "metadata";
            preview.playsInline = true;
          }
        } else {
          preview.src = item.src;
          preview.alt = "";
          preview.loading = "lazy";
          if (item.type === "svg") preview.setAttribute("data-svg", "");
        }
        const tools = node("div", "", "actions media-card-tools");
        const copy = mediaIconAction("copy", "复制路径", () => copyPaths([item.src]));
        const remove = mediaIconAction("delete", "删除素材", () => removeMedia([item]));
        remove.disabled = !canDelete(item);
        const removal = node("span", "", "media-action-hint");
        if (remove.disabled) removal.title = inUse(item) ? "素材正在使用" : "系统素材";
        removal.append(remove);
        tools.append(copy, removal);
        const status = node("span", inUse(item) ? "在用" : "未使用", "media-badge");
        status.toggleAttribute("data-used", inUse(item));
        const footer = node("div", "", "media-card-footer");
        footer.append(status, tools);
        card.append(select, preview, node("p", item.name), footer);
        grid.append(card);
      }
      if (!grid.childElementCount) grid.append(node("p", "没有匹配的媒体", "muted"));
      updateSelection();
    }
    search.addEventListener("input", displayMedia);
    section.append(upload, pendingPreview, toolbar, grid);
    editor.append(section);
    displayMedia();
    refreshMedia().then(() => { if (section.isConnected) displayMedia(); }).catch(error => {
      if (section.isConnected) report(error.message, true);
    });
  }

  function renderAudience() {
    const month = node("input");
    month.type = "month";
    month.setAttribute("aria-label", "统计月份");
    const cadence = node("select");
    cadence.setAttribute("aria-label", "趋势粒度");
    for (const [value, title] of [["daily", "每日"], ["monthly", "每月"]]) {
      const option = node("option", title);
      option.value = value;
      cadence.append(option);
    }
    const toolbar = node("div", "", "actions");
    const body = node("div", "", "analytics-body");
    const status = node("p", "正在读取访问分析…", "muted");
    status.setAttribute("role", "status");
    let data, requestNumber = 0;
    const number = value => value.toLocaleString("zh-CN");

    function duration(ms) {
      const seconds = Math.round(ms / 1000);
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor(seconds / 60) % 60;
      return `${hours ? `${hours} 小时 ` : ""}${minutes ? `${minutes} 分 ` : ""}${seconds % 60} 秒`;
    }

    function dataTable(headers, rows) {
      const wrapper = node("div", "", "content-table-wrap");
      const table = node("table", "", "content-table");
      const heading = table.createTHead().insertRow();
      for (const title of headers) {
        const cell = node("th", title);
        cell.scope = "col";
        heading.append(cell);
      }
      const list = table.createTBody();
      for (const values of rows) {
        const row = list.insertRow();
        for (const value of values) row.insertCell().append(tableText(value));
      }
      wrapper.append(table);
      return wrapper;
    }

    function dwellTable(rows) {
      return rows.length ? dataTable(["名称", "计入访问", "累计时长", "平均时长"],
        rows.map(row => [row.title, number(row.samples), duration(row.ms), duration(row.ms / row.samples)]))
        : node("p", "当前月份还没有时长数据。", "muted");
    }

    function display() {
      if (!data) return;
      const totals = data.monthly.at(-1);
      const pageMs = data.pages.reduce((sum, row) => sum + row.ms, 0);
      const pageSamples = data.pages.reduce((sum, row) => sum + row.samples, 0);
      const moduleMs = data.modules.reduce((sum, row) => sum + row.ms, 0);
      const metrics = node("div", "", "analytics-metrics");
      for (const [title, value] of [["当月去重访客", number(totals.visitors)], ["当月页面访问", number(totals.visits)],
        ["平均页面停留", pageSamples ? duration(pageMs / pageSamples) : "—"], ["首页模块累计浏览", data.modules.length ? duration(moduleMs) : "—"]]) {
        const metric = node("div", "", "analytics-metric");
        metric.append(node("span", title), node("strong", value));
        metrics.append(metric);
      }
      const points = data[cadence.value].filter(point => cadence.value !== "daily" || point.date <= data.today);
      const highest = Math.max(1, ...points.map(point => point.visitors));
      const chart = node("div", "", "analytics-bars");
      chart.setAttribute("aria-hidden", "true");
      chart.style.setProperty("--analytics-columns", points.length);
      for (const [index, point] of points.entries()) {
        const column = node("div", "", "analytics-bar");
        const stick = node("span", "", "analytics-stick");
        stick.style.setProperty("--bar-height", `${point.visitors / highest * 100}%`);
        column.title = `${point.date} · ${number(point.visitors)} 位访客 · ${number(point.visits)} 次访问`;
        const showLabel = cadence.value === "monthly" || index === 0 || (index + 1) % 5 === 0;
        column.append(stick, node("small", showLabel ? point.date.slice(-2) : ""));
        chart.append(column);
      }
      const values = node("details", "", "analytics-details");
      values.append(node("summary", "查看趋势明细"), dataTable(["日期", "去重访客", "访问次数"],
        points.map(point => [point.date, number(point.visitors), number(point.visits)])));
      body.replaceChildren(metrics, node("h3", "去重访客趋势"), chart, values,
        node("h3", "页面停留时长"), dwellTable(data.pages), node("h3", "首页模块浏览时长"), dwellTable(data.modules));
    }

    async function load() {
      const current = ++requestNumber;
      status.textContent = "正在读取访问分析…";
      refresh.disabled = true;
      try {
        const result = await api(month.value ? `analytics?month=${encodeURIComponent(month.value)}` : "analytics");
        if (current !== requestNumber) return;
        data = result;
        month.value = data.month;
        month.max = data.today.slice(0, 7);
        status.textContent = data.firstVisit ? `北京时间 · 从 ${data.firstVisit} 起采集` : "北京时间 · 正在等待首批访问数据";
        display();
      } catch (error) {
        if (current === requestNumber) status.textContent = error.message || "暂时无法读取访问分析";
      } finally {
        if (current === requestNumber) refresh.disabled = false;
      }
    }

    const refresh = action("刷新访问分析", load);
    toolbar.append(month, cadence, refresh);
    month.addEventListener("change", load);
    cadence.addEventListener("change", display);
    editor.append(panel("访客与停留分析", toolbar, status, body));
    load();
  }

  function renderStats() {
    renderAudience();
    const scopes = { page: "页面", article: "文章", project: "产品项目", work: "艺术设计", document: "知识库文档" };
    const select = node("select");
    const filter = node("label", "统计范围", "field");
    for (const [value, title] of [["", "全部"], ...Object.entries(scopes)]) {
      const option = node("option", title);
      option.value = value;
      select.append(option);
    }
    filter.append(select);
    const summary = node("p", "正在读取统计…", "muted");
    summary.setAttribute("role", "status");
    const wrapper = node("div", "", "content-table-wrap");
    const table = node("table", "", "content-table");
    const header = table.createTHead().insertRow();
    for (const title of ["范围", "条目", "浏览量", "点赞数"]) {
      const cell = node("th", title);
      cell.scope = "col";
      header.append(cell);
    }
    const body = table.createTBody();
    wrapper.append(table);
    let rows = [];
    let loaded = false;
    const number = value => value.toLocaleString("zh-CN");

    function show() {
      if (!loaded) return;
      const visible = rows.filter(row => !select.value || row.scope === select.value);
      body.replaceChildren();
      for (const { scope, title, id, views, likes } of visible) {
        const row = body.insertRow();
        for (const text of [scopes[scope] || scope, title === "已下架条目" ? `${title}（${id}）` : title,
          number(views), scope === "page" ? "—" : number(likes)]) row.insertCell().append(tableText(text));
      }
      const views = visible.reduce((total, row) => total + row.views, 0);
      const likes = visible.reduce((total, row) => total + row.likes, 0);
      summary.textContent = `累计浏览 ${number(views)} · 累计点赞 ${number(likes)}`;
    }

    async function loadStats() {
      refreshButton.disabled = true;
      summary.textContent = "正在读取统计…";
      try { ({ rows } = await api("stats")); loaded = true; show(); }
      catch (error) { summary.textContent = error.message || "暂时无法读取统计"; }
      finally { refreshButton.disabled = false; }
    }

    const refreshButton = action("刷新统计", loadStats);
    select.addEventListener("change", show);
    const toolbar = node("div", "", "actions");
    toolbar.append(filter, refreshButton);
    editor.append(panel("浏览与点赞", toolbar, summary, wrapper));
    editor.append(panel("埋点维护",
      fields(draft.settings.tracking, Object.entries(trackingPoints).map(([key, title]) => label(key, title, "check")))));
    loadStats();
  }

  function render() {
    editor.replaceChildren();
    for (const button of $("#admin-nav").querySelectorAll("[data-tab]")) {
      const current = button.dataset.tab === tab && (!button.dataset.kind || button.dataset.kind === contentKind);
      if (current) {
        button.setAttribute("aria-current", "page");
        $("#admin-current").textContent = button.textContent;
      } else button.removeAttribute("aria-current");
    }
    if (tab === "site") renderSite();
    else if (tab === "about") renderAbout();
    else if (tab === "contact") renderContact();
    else if (tab === "designHall") editor.append(panel("展廊标题", fields(draft.settings.designHall, [
      label("eyebrow", "展廊上方小字"), label("title", "展廊主标题"),
      label("font", "主标题字体", "hallFont"), label("desktopSize", "桌面主标题字号（px）", "hallSize"),
      label("mobileSize", "手机主标题字号（px）", "hallSize")
    ])));
    else if (tab === "media") renderMedia();
    else if (tab === "homeStyles") renderHomeStyles();
    else if (tab === "footer") renderFooterSettings();
    else if (tab === "stats") renderStats();
    else if (tab === "modules") renderModules();
    else if (tab === "content") renderContent();
    else if (tab === "knowledge") renderKnowledge();
    else renderCollection();
    updateSaveControls();
  }

  function validationTarget(path, content) {
    if (!Array.isArray(path) || path.length < 2) return null;
    const [root, section, index, key] = path;
    const field = path.at(-1);
    if (["projects", "works", "articles", "skills"].includes(root)) {
      const entry = sourceRow(content[root]?.[section]);
      return entry ? { tab: root === "skills" ? root : "content", kind: root, entry, field } : null;
    }
    if (root === "profile") {
      if (["metrics", "history"].includes(section) && Number.isInteger(index)) {
        const entry = sourceRow(content.profile[section][index]);
        return entry ? { tab: "about", about: section, kind: section, entry, field } : null;
      }
      if (section === "contact") {
        const contact = index === "socialAccounts" ? 3 + Object.keys(socialPlatforms).indexOf(key)
          : contactCardFields.some(({ key }) => key === field) ? 1 : 0;
        return { tab: "contact", contact, field };
      }
      return { tab: "about", about: "profile", field: field === "bio" ? "bioHtml" : field };
    }
    if (root !== "settings") return null;
    if (section === "modules") {
      return index === "about" ? { tab: "about", about: "profile", field } : { tab: "modules", module: index, field };
    }
    const siteSection = ["homeBannerOverlay", "homeBannerLoop", "homeVideo", "workTalk"].indexOf(section);
    if (siteSection >= 0) return { tab: "site", site: siteSection, field };
    if (section === "contact") return { tab: "contact", contact: 2, field };
    if (["designHall", "homeStyles", "footer"].includes(section)) return { tab: section, field };
    if (section === "tracking") return { tab: "stats", field };
    if (section === "knowledgeGroups") {
      const folder = sourceRow(content.settings.knowledgeGroups[index]);
      return folder ? { tab: "knowledge", folder, field } : null;
    }
    const kind = { videoWorks: "videos" }[section] || section;
    if (!["videos", "navigation", "logos", ...Object.keys(displayTagCollections), "articleFilters", "projectFilters", "workCategories", "workFilters", "knowledge"].includes(kind)) return null;
    const entry = sourceRow(content.settings[section]?.[index]);
    if (Number.isInteger(index) && !entry) return null;
    return { tab: kind, kind, entry, field: path.length > 4 && kind === "knowledge" ? "bodyHtml" : field };
  }

  function locateValidation(target) {
    tab = target.tab;
    contentKind = tab === "content" ? target.kind : contentKind;
    siteTab = target.site ?? siteTab;
    aboutTab = target.about ?? aboutTab;
    contactTab = target.contact ?? contactTab;
    moduleTab = target.module ?? moduleTab;
    activeEntry = target.entry || null;
    activeFolder = target.folder || null;
    if (activeFolder) knowledgeFolder = activeFolder.id;
    if (tab === "knowledge" && activeEntry) knowledgeFolder = activeEntry.groupId || "";
    entryTab = null;
    if (compactSidebar.matches) sidebar.open = false;
    render();
    const field = editor.querySelector(`[data-admin-field="${CSS.escape(target.field)}"]`);
    const focusables = [...(field?.querySelectorAll("input, textarea, select, [contenteditable='true'], button, summary") || [])]
      .filter(control => !control.disabled && control.getClientRects().length);
    const control = focusables.find(input => input.type === "url") || focusables[0];
    const destination = field || editor;
    destination.scrollIntoView({ block: "center" });
    if (control) {
      field.dataset.validationError = "";
      control.setAttribute("aria-invalid", "true");
      field.addEventListener("input", () => {
        delete field.dataset.validationError;
        if (control.type !== "url") control.removeAttribute("aria-invalid");
      }, { once: true });
      control.focus({ preventScroll: true });
    } else editor.tabIndex = -1, editor.focus({ preventScroll: true });
  }

  function reportValidation(error, content = draft) {
    const target = validationTarget(error.location, content);
    if (!target) return report(error.message, true);
    const config = collections[target.kind];
    const schema = target.tab === "footer" ? footerSections.flatMap(([, prefix]) => footerFields(prefix)) : config?.fields;
    const title = schema?.find(({ key }) => key === target.field)?.title;
    const entryName = target.entry?.[config?.display];
    const message = error.genericFieldError && title ? `请填写有效的「${title}」` : error.message;
    const context = entryName ? `「${entryName}」` : config?.title;
    report([context, message].filter(Boolean).join(" "), true, () => locateValidation(target));
  }

  const actionBar = $(".admin-header");
  new ResizeObserver(() => {
    document.documentElement.style.setProperty("--admin-toolbar-height", `${actionBar.offsetHeight}px`);
  }).observe(actionBar);

  $("#admin-nav").addEventListener("click", event => {
    const button = event.target.closest("[data-tab]");
    if (!button) return;
    if (compactSidebar.matches) sidebar.open = false;
    if (button.dataset.tab === tab && (!button.dataset.kind || button.dataset.kind === contentKind) && !activeEntry && !activeFolder) return;
    tab = button.dataset.tab;
    if (button.dataset.kind) contentKind = button.dataset.kind;
    entryTab = null;
    activeEntry = activeFolder = null;
    render();
  });
  function layoutSidebar() {
    sidebar.open = !compactSidebar.matches;
  }
  compactSidebar.addEventListener("change", layoutSidebar);
  layoutSidebar();
  $("#login").addEventListener("submit", async event => {
    event.preventDefault();
    const field = event.currentTarget.elements.password;
    try {
      await api("login", { method: "POST", data: { password: field.value } });
      field.value = "";
      await load();
    } catch (error) {
      showLogin(error.message);
    }
  });
  async function saveContent(currentPage) {
    if (saving) return;
    const content = currentPage ? currentPageContent() : draft;
    const invalidLink = invalidExternalLink(content);
    if (invalidLink) {
      reportValidation({ message: `「${invalidLink.title}」需要完整的 HTTP 或 HTTPS 网址。`, location: invalidLink.location });
      return;
    }
    saving = true;
    updateSaveControls();
    $("#reload").disabled = $("#logout").disabled = true;
    const submitted = edits;
    const rows = captureRows(content);
    try {
      const snapshot = await api("content", { method: "PUT", data: { revision, content } });
      revision = snapshot.revision;
      rememberSaved(snapshot.content, rows);
      const remaining = !sameContent(draft, saved);
      const message = currentPage ? "当前页已保存" : "已保存全部已提交的修改";
      report(remaining ? `${message}，仍有未保存的修改` : `${message}，前台刷新后可见`);
    } catch (error) {
      if (edits === submitted) reportValidation(error, content);
      else report(error.message, true);
    } finally {
      saving = false;
      updateSaveControls();
      $("#reload").disabled = $("#logout").disabled = false;
    }
  }
  save.addEventListener("click", () => saveContent(false));
  savePage.addEventListener("click", () => saveContent(true));
  $("#reload").addEventListener("click", async () => {
    if (dirty && !confirm("重新载入会清除未保存的修改。继续？")) return;
    try { await load(); } catch (error) { report(error.message, true); }
  });
  $("#logout").addEventListener("click", async () => {
    if (dirty && !confirm("退出会清除未保存的修改。继续？")) return;
    try {
      await api("logout", { method: "POST", data: {} });
      dirty = false;
      showLogin();
    } catch (error) {
      report(error.message, true);
    }
  });
  window.addEventListener("beforeunload", event => {
    if (dirty) {
      event.preventDefault();
      event.returnValue = "";
    }
  });

  if (location.protocol === "file:") {
    showLogin("请在项目目录运行 python3 preview.py，再打开终端显示的后台地址。");
    $("#login").hidden = true;
  } else {
    load().catch(error => showLogin(error.status === 401 ? "" : error.message));
  }
})();
