(() => {
  if (!window.portfolioSite || (!Array.isArray(window.portfolioSite.settings.knowledge) && !Array.isArray(window.portfolioKnowledge))) return;
  const { settings, richFragment, appendRich, knowledgeTree, dateLabel, detailAudio, documentCover } = window.portfolioSite;
  const { groups, documents } = knowledgeTree(settings, window.portfolioKnowledge);
  const byId = new Map(groups.map(group => [group.id, group]));
  let selected = documentFromLocation();
  const tree = document.querySelector("#knowledge-tree");
  const search = document.querySelector("#knowledge-search");
  const empty = document.querySelector(".knowledge-empty");
  const reading = document.querySelector("#knowledge-document");
  const outline = document.querySelector("#knowledge-outline ol");
  const directory = document.querySelector("#knowledge-directory");
  const engagement = window.portfolioEngagement;
  const compact = matchMedia("(max-width: 900px)");

  function documentFromLocation() {
    const requested = new URLSearchParams(location.search).get("doc");
    return documents.find(entry => entry.id === requested) || documents[0];
  }

  function create(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function documentLink(entry) {
    const link = create("a", entry.title);
    link.href = `knowledge.html?doc=${encodeURIComponent(entry.id)}`;
    link.dataset.documentId = entry.id;
    return link;
  }

  function searchable(entry) {
    if (typeof entry.bodyHtml === "string") {
      return [entry.title, entry.summary, richFragment(entry.bodyHtml).textContent].join(" ").toLowerCase();
    }
    return [entry.title, entry.summary, ...entry.sections.flatMap(section =>
      [section.title, ...(section.paragraphs || []), ...(section.items || [])])].join(" ").toLowerCase();
  }

  const svgNamespace = "http://www.w3.org/2000/svg";
  const createLine = (svg, className) => {
    const path = document.createElementNS(svgNamespace, "path");
    path.setAttribute("class", className);
    svg.append(path);
    return path;
  };

  function drawBranches({ list, lines, trunk, reach, rows }) {
    const visible = rows.filter(({ row }) => !row.hidden && row.offsetHeight);
    const centers = visible.map(({ row }) => row.offsetTop + row.offsetHeight / 2);
    lines.setAttribute("height", list.offsetHeight);
    trunk.setAttribute("d", centers.length ? `M14 0 V${centers.at(-1) - 10}` : "");
    reach.setAttribute("d", "");
    for (const { line } of rows) line.setAttribute("d", "");
    visible.forEach(({ line, link }, index) => {
      const center = centers[index];
      const elbow = `A10 10 0 0 0 24 ${center} H34`;
      line.setAttribute("d", `M14 ${center - 10} ${elbow}`);
      if (link.hasAttribute("aria-current")) reach.setAttribute("d", `M14 0 V${center - 10} ${elbow}`);
    });
  }

  function setOpen({ branch, head, body }, open) {
    head.setAttribute("aria-expanded", String(open));
    branch.toggleAttribute("data-open", open);
    body.inert = !open;
  }

  const branches = [];
  function renderBranch(group, parent) {
    const branch = create("div", "", "knowledge-branch");
    const head = create("button", group.title, "knowledge-branch-head");
    const body = create("div", "", "knowledge-branch-body");
    const inner = create("div", "", "knowledge-branch-inner");
    const list = create("ul");
    const lines = document.createElementNS(svgNamespace, "svg");
    lines.setAttribute("class", "knowledge-branch-lines");
    lines.setAttribute("width", "40");
    lines.setAttribute("aria-hidden", "true");
    const trunk = createLine(lines, "knowledge-branch-base");
    head.type = "button";
    body.id = `knowledge-group-${group.id}`;
    head.setAttribute("aria-controls", body.id);
    const rows = documents.filter(entry => entry.groupId === group.id).map(entry => {
      const row = create("li");
      const link = documentLink(entry);
      row.append(link);
      list.append(row);
      return { row, link, line: createLine(lines, "knowledge-branch-base"),
        text: `${group.title.toLowerCase()} ${searchable(entry)}` };
    });
    const reach = createLine(lines, "knowledge-branch-reach");
    reach.setAttribute("pathLength", "1");
    inner.append(lines, list);
    body.append(inner);
    branch.append(head, body);
    parent.append(branch);
    const groupView = { id: group.id, branch, head, body, list, lines, trunk, reach, rows, open: false };
    branches.push(groupView);
    const childBranches = create("div", "", "knowledge-subbranches");
    groupView.children = groups.filter(child => child.parentId === group.id).map(child => renderBranch(child, childBranches));
    if (groupView.children.length) inner.append(childBranches);
    head.addEventListener("click", () => {
      const expanded = !branch.hasAttribute("data-open");
      if (!search.value.trim()) groupView.open = expanded;
      setOpen(groupView, expanded);
    });
    if ("ResizeObserver" in window) new ResizeObserver(() => drawBranches(groupView)).observe(list);
    return groupView;
  }
  for (const group of groups.filter(entry => !entry.parentId)) renderBranch(group, tree);

  function filterDirectory() {
    const terms = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let matches = 0;
    for (const group of [...branches].reverse()) {
      const { branch, rows } = group;
      for (const { row, text } of rows) {
        row.hidden = !terms.every(term => text.includes(term));
        if (!row.hidden) matches++;
      }
      branch.hidden = Boolean(terms.length) && rows.every(({ row }) => row.hidden)
        && group.children.every(child => child.branch.hidden);
      branch.toggleAttribute("data-current", rows.some(({ link, row }) => link.hasAttribute("aria-current") && !row.hidden));
      setOpen(group, terms.length ? !branch.hidden : group.open);
      drawBranches(group);
    }
    empty.hidden = matches > 0;
  }
  search.addEventListener("input", filterDirectory);

  const setDirectoryLayout = () => { directory.open = !compact.matches; };
  compact.addEventListener("change", setDirectoryLayout);
  setDirectoryLayout();

  function renderDocument(entry) {
    selected = entry;
    const path = [];
    let folder = byId.get(entry.groupId);
    while (folder) {
      path.unshift(folder);
      folder = byId.get(folder.parentId);
    }
    for (const group of branches) {
      if (path.some(folder => folder.id === group.id)) group.open = true;
      for (const { link } of group.rows) {
        const current = link.dataset.documentId === entry.id;
        if (current) {
          link.setAttribute("aria-current", "page");
          group.open = true;
        } else link.removeAttribute("aria-current");
      }
    }
    filterDirectory();
    reading.replaceChildren();
    outline.replaceChildren();
    const breadcrumb = create("p", "", "knowledge-breadcrumb");
    const root = create("a", "知识库");
    root.href = "knowledge.html";
    breadcrumb.append(root, document.createTextNode(path.map(folder => ` / ${folder.title}`).join("")));
    const back = create("a", "返回知识库目录", "back-link phone-detail-back");
    back.href = "#knowledge-directory";
    const icon = create("img", "");
    icon.src = "svg/arrow-back.svg";
    icon.alt = "";
    back.prepend(icon);
    back.addEventListener("click", event => {
      event.preventDefault();
      directory.open = true;
      directory.closest(".knowledge-sidebar").scrollIntoView({ block: "start" });
      directory.querySelector("summary").focus({ preventScroll: true });
    });
    const title = create("h2", selected.title);
    title.id = "knowledge-title";
    reading.append(back, breadcrumb, title);
    const tracked = Array.isArray(settings.knowledge);
    if (engagement && (tracked || dateLabel(entry))) {
      reading.append(engagement.detailMeta({ id: tracked ? entry.id : "", scope: "document", date: dateLabel(entry) }));
    }
    if (engagement && tracked) {
      engagement.view(entry.id, "document");
      reading.append(engagement.mount(entry.id, entry.title, "document"));
    }
    const player = detailAudio(entry.audio);
    if (player) reading.append(player);
    reading.append(appendRich(create("div", "", "knowledge-lead rich-content"), entry.summaryHtml, entry.summary));
    const cover = documentCover(entry);
    if (cover) reading.append(cover);
    document.title = `${selected.title} · 知识库 · 郭鹏 Gary`;

    const addOutline = (heading, index) => {
      heading.id = `section-${index + 1}`;
      const item = create("li");
      const anchor = create("a", heading.textContent);
      anchor.href = `#${heading.id}`;
      item.append(anchor);
      outline.append(item);
    };
    if (typeof selected.bodyHtml === "string") {
      const body = create("div", "", "rich-content");
      body.append(richFragment(selected.bodyHtml));
      body.querySelectorAll("h2, h3, h4").forEach(addOutline);
      reading.append(body);
    } else (selected.sections || []).forEach((section, index) => {
      const heading = create("h3", section.title);
      addOutline(heading, index);
      reading.append(heading);
      for (const paragraph of section.paragraphs || []) reading.append(create("p", paragraph));
      if (section.items?.length) {
        const list = create("ul");
        for (const item of section.items) list.append(create("li", item));
        reading.append(list);
      }
    });
    outline.parentElement.hidden = !outline.childElementCount;

    const index = documents.indexOf(selected);
    const pagination = create("div", "", "knowledge-pagination");
    for (const [entry, label, position] of [
      [documents[index - 1], "上一篇", "previous"],
      [documents[index + 1], "下一篇", "next"]
    ]) {
      if (!entry) continue;
      const link = documentLink(entry);
      link.className = position;
      link.prepend(create("span", label));
      pagination.append(link);
    }
    if (pagination.childElementCount) reading.append(pagination);
  }

  function navigate(event) {
    const link = event.target.closest("a[data-document-id]");
    if (!link || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const entry = documents.find(document => document.id === link.dataset.documentId);
    if (!entry) return;
    if (location.href !== link.href) history.pushState(null, "", link.href);
    event.preventDefault();
    if (entry !== selected) renderDocument(entry);
    if (compact.matches || reading.getBoundingClientRect().top < 0) reading.scrollIntoView({ block: "start" });
  }

  tree.addEventListener("click", navigate);
  reading.addEventListener("click", navigate);
  window.addEventListener("popstate", () => {
    const entry = documentFromLocation();
    if (entry !== selected) renderDocument(entry);
  });
  if (selected) renderDocument(selected);
  else {
    reading.textContent = "暂无文档";
    reading.removeAttribute("aria-labelledby");
    outline.parentElement.hidden = true;
  }
  document.querySelector("#content-loading")?.remove();
})();
