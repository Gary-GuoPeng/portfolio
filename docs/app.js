const { profile, hero, skills } = window.portfolioContent;
const { appendRich, dateLabel, safeUrl, socialAccount } = window.portfolioSite;
const $ = (selector) => document.querySelector(selector);
const create = (tag, className, value) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value) element.textContent = value;
  return element;
};

const email = profile.contact.email;
const phone = profile.contact.phone;
const phoneLink = phone ? `tel:+86${phone.replace(/\D/g, "")}` : "";
const detailDialog = $("#project-dialog");
detailDialog.addEventListener("click", event => {
  if (event.target !== detailDialog) return;
  const bounds = detailDialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) detailDialog.close();
});
function link(label, url, className) {
  const element = create("a", className, label);
  element.href = url;
  return element;
}
function addContactLinks(target) {
  if (email) target.append(link(email, `mailto:${email}`));
  if (phoneLink) target.append(link(phone, phoneLink));
}

$("#bio-title").textContent = profile.introTitle;
$("#portrait").src = profile.portrait;
$("#portrait").alt = profile.portraitAlt;
$("#contact-title").firstChild.nodeValue = profile.contact.headline[0];
$("#contact-title em").textContent = profile.contact.headline[1];
$("#contact-profile-name").textContent = hero.name;
$("#contact-profile-portrait").src = profile.portrait;
$("#contact-profile-roles").textContent = (profile.roles || []).join(" / ");
const contactProfileLinks = $("#contact-profile-links");
for (const [label, value, url] of [["邮箱", email, `mailto:${email}`], ["电话", phone, phoneLink]]) {
  if (!value) continue;
  const entry = create("div");
  const detail = create("dd");
  detail.append(link(value, url));
  entry.append(create("dt", "", label), detail);
  contactProfileLinks.append(entry);
}
appendRich($("#bio"), profile.bioHtml, profile.bio);
addContactLinks($("#about-contact"));

for (const { value, label } of profile.metrics) {
  const item = create("div", "metric-card chroma-card");
  item.append(create("strong", "", value), create("span", "", label));
  $("#metrics").append(item);
}
for (const history of profile.history) {
  const { company, role, focus, fullName, context, contextHtml, duties, dutiesHtml, clients } = history;
  const date = dateLabel(history);
  const item = create("li", "history-row");
  const entry = create("div", "history-entry");
  const info = create("div", "history-info");
  const button = create("button", "history-trigger", "查看详情");
  button.type = "button";
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-label", `查看详情：${company}`);
  button.addEventListener("click", () => {
    const body = create("div", "dialog-content");
    const title = create("h2", "", fullName || company);
    title.id = "dialog-title";
    body.append(create("p", "project-category", `${date} · ${role}`), title);
    for (const [label, value, html] of [["公司业务", context, contextHtml], ["职责", duties, dutiesHtml], ["服务客户", clients]]) {
      const section = appendRich(create("div", "rich-content"), html, value);
      if (section.childNodes.length) body.append(create("h3", "", label), section);
    }
    $("#project-detail").replaceChildren(body);
    detailDialog.showModal();
  });
  info.append(create("h3", "", company), create("span", "history-role", role), create("span", "history-focus", focus));
  entry.append(info, button);
  item.append(create("span", "history-date", date), entry);
  $("#history").append(item);
}

for (const skill of skills) {
  const card = create("article", "skill");
  const button = create("button", "skill-button chroma-card");
  button.type = "button";
  button.setAttribute("aria-haspopup", "dialog");
  const info = create("div", "skill-info");
  const icon = create("span", "skill-icon");
  icon.textContent = { layout: "◫", spark: "✳", brand: "◇", flow: "⊞" }[skill.icon] || "·";
  icon.setAttribute("aria-hidden", "true");
  const tags = create("div", "tags");
  tags.append(...skill.tags.map((tag) => create("span", "", tag)));
  info.append(icon, create("h3", "", skill.title), create("p", "", skill.copy), tags);
  button.append(info);
  button.addEventListener("click", () => {
    const body = create("div", "dialog-content");
    const title = create("h2", "", skill.title);
    title.id = "dialog-title";
    body.append(title, create("p", "", skill.copy), create("h3", "", "实践方式"),
      appendRich(create("div", "rich-content"), skill.detailHtml, skill.detail));
    $("#project-detail").replaceChildren(body);
    detailDialog.showModal();
  });
  card.append(button);
  $("#skill-cards").append(card);
}

if (email) $("#contact-actions").append(link("发送邮件", `mailto:${email}`, "button primary"));
if (phoneLink) $("#contact-actions").append(link("Call Me", phoneLink, "button secondary"));

for (const item of document.querySelectorAll("[data-social]")) {
  const platform = item.dataset.social;
  const { name, href, qr } = socialAccount(profile.contact, platform);
  const platformName = item.querySelector(".visually-hidden").textContent.trim();
  const target = safeUrl(href);
  const qrSource = safeUrl(qr);
  if (!name?.trim()) { item.hidden = true; continue; }
  item.lastElementChild.textContent = name;
  if (!qrSource) {
    const trigger = target ? link("", target, "social-trigger") : create("span", "social-trigger");
    trigger.append(...item.childNodes);
    item.append(trigger);
    continue;
  }
  const button = create("button", "social-trigger");
  button.type = "button";
  button.append(...item.childNodes);
  const bubble = create("span", "social-qr");
  bubble.id = `social-qr-${platform}`;
  const image = create("img", "");
  image.src = qrSource;
  image.alt = `${platformName} · ${name} 二维码`;
  image.width = image.height = 104;
  bubble.append(image, create("span", "", name));
  if (target) bubble.append(link("打开账号 ↗", target, "social-qr-link"));
  button.setAttribute("aria-controls", bubble.id);
  item.append(button, bubble);
  const show = open => {
    item.dataset.qrOpen = String(open);
    button.setAttribute("aria-expanded", String(open));
  };
  show(false);
  item.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") show(true); });
  item.addEventListener("pointerleave", event => {
    if (event.pointerType === "mouse" && !item.matches(":has(:focus-visible)")) show(false);
  });
  button.addEventListener("focus", () => { if (button.matches(":focus-visible")) show(true); });
  item.addEventListener("focusout", event => { if (!item.contains(event.relatedTarget)) show(false); });
  button.addEventListener("click", event => {
    show(event.pointerType === "mouse" || item.dataset.qrOpen !== "true");
  });
  item.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    button.focus();
    show(false);
  });
  document.addEventListener("click", event => { if (!item.contains(event.target)) show(false); });
}
