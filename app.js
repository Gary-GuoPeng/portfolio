const { profile, hero, skills } = window.portfolioContent;
const { settings, appendRich, monthRangeLabel, safeUrl, setLinkDestination, socialAccount, mediaElement, loopingVideoSource, applyTextStyle, setMoreLink } = window.portfolioSite;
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
  setLinkDestination(element, url);
  return element;
}
function showPortrait(image, record) {
  const source = loopingVideoSource(record.portraitVideo, record.portraitVideoHref);
  const portrait = safeUrl(record.portrait);
  const cover = ((record.portraitVideo || record.portraitVideoHref) && safeUrl(record.portraitVideoPoster)) || portrait;
  image.hidden = !cover;
  if (cover) {
    image.alt = cover === portrait ? record.portraitAlt || "" : "视频封面";
    if ("IntersectionObserver" in window) {
      const imageObserver = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        image.src = cover;
        imageObserver.disconnect();
      }, { rootMargin: "240px" });
      imageObserver.observe(image.parentElement);
    } else image.src = cover;
  }
  if (!source) return;

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const container = image.parentElement;
  let media;
  const start = () => {
    if (reduceMotion.matches || media) return;
    media = mediaElement(source, "形象视频", cover, false);
    media.className = `${image.className} portrait-loop`.trim();
    media.tabIndex = -1;
    media.setAttribute("aria-hidden", "true");
    if (media instanceof HTMLVideoElement) {
      media.muted = media.defaultMuted = media.loop = media.autoplay = true;
      media.controls = false;
      media.addEventListener("error", () => { media.hidden = true; image.hidden = !cover; });
    }
    image.hidden = true;
    container.insertBefore(media, image.nextSibling);
  };
  const stop = () => {
    if (media instanceof HTMLVideoElement) media.pause();
    media?.remove();
    media = null;
    image.hidden = !cover;
  };
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) start();
    else if (media instanceof HTMLVideoElement) media.pause();
    else if (media) stop();
    if (entry.isIntersecting && media instanceof HTMLVideoElement) media.play().catch(() => {});
  });
  observer.observe(container);
  reduceMotion.addEventListener("change", () => {
    if (reduceMotion.matches) stop();
    else {
      observer.unobserve(container);
      observer.observe(container);
    }
  });
}

$("#bio-title").textContent = profile.introTitle;
applyTextStyle($("#bio-title"), settings.homeStyles, "description");
showPortrait($("#portrait"), profile);
$("#contact-title").firstChild.nodeValue = profile.contact.headline[0];
$("#contact-title em").textContent = profile.contact.headline[1];
applyTextStyle($("#contact-title"), settings.homeStyles, "title");
for (const property of ["color", "fontWeight"]) {
  if ($("#contact-title").style[property]) $("#contact-title em").style[property] = "inherit";
}
const contactEyebrow = $(".contact-copy .eyebrow");
if (typeof profile.contact.eyebrow === "string") {
  contactEyebrow.replaceChildren(contactEyebrow.firstElementChild, document.createTextNode(` ${profile.contact.eyebrow}`));
  contactEyebrow.hidden = !profile.contact.eyebrow.trim();
}
applyTextStyle(contactEyebrow, settings.homeStyles, "eyebrow");
$("#contact-profile-name").textContent = profile.contact.cardName ?? hero.name;
showPortrait($("#contact-profile-portrait"), profile.contact);
$("#contact-profile-roles").textContent = (profile.contact.cardRoles ?? profile.roles ?? []).join(" / ");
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

for (const { value, label } of profile.metrics) {
  const item = create("div", "metric-card chroma-card");
  item.append(create("strong", "", value), create("span", "", label));
  $("#metrics").append(item);
}
for (const history of profile.history) {
  const { company, role, focus, fullName, context, contextHtml, duties, dutiesHtml, clients } = history;
  const date = monthRangeLabel(history);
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

const emailAction = safeUrl(profile.contact.emailHref) || (email ? `mailto:${email}` : "");
const phoneAction = safeUrl(profile.contact.phoneHref) || phoneLink;
if (emailAction) $("#contact-actions").append(link("发送邮件", emailAction, "button primary"));
if (phoneAction) $("#contact-actions").append(link("Call Me", phoneAction, "button secondary"));
const contactMore = create("a", "section-more");
if (setMoreLink(contactMore, profile.contact)) $("#contact-actions").append(contactMore);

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
