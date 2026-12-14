"""Run the local portfolio, content editor, and media catalog."""

import argparse
import hashlib
import hmac
from datetime import date, timedelta
from functools import partial
from html import escape
from html.parser import HTMLParser
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import secrets
import sqlite3
import mimetypes
from tempfile import NamedTemporaryFile
from threading import Lock
from time import monotonic
from urllib.parse import parse_qs, quote, unquote, urlsplit
from article_stats import ArticleStats, stats_day

ROOT = Path(__file__).resolve().parent
CONTENT = ROOT / "content.js"
PRIVATE_DATA = ROOT / ".portfolio-data"
LOCAL_ADMIN_PASSWORD = PRIVATE_DATA / "admin-password"
BANNER_SELECTION = ROOT / "image" / "banner.json"
CONTENT_PREFIX = "window.portfolioContent = "
IMAGE_TYPES = {".avif", ".gif", ".jpeg", ".jpg", ".png", ".webp"}
VIDEO_TYPES = {".m4v", ".mov", ".mp4", ".ogv", ".webm"}
SVG_TYPES = {".svg"}
AUDIO_MIME = {".mp3": "audio/mpeg", ".mav": "audio/wav", ".wav": "audio/wav"}
MEDIA_TYPES = {"image": IMAGE_TYPES, "video": VIDEO_TYPES, "audio": set(AUDIO_MIME), "svg": SVG_TYPES, "documents": {".pdf"}}
for extension, mime in AUDIO_MIME.items():
    mimetypes.add_type(mime, extension)
FILE_LIMIT = 100 * 1024 * 1024
LOCK = Lock()
TRACKING_KEYS = {"pageViews", "articleViews", "articleLikes", "projectViews", "projectLikes", "workViews", "workLikes", "documentViews", "documentLikes",
                 "visitorAnalytics", "pageDwell", "moduleDwell"}
STATS_PAGES = {"home": "首页", "projects": "产品经理列表", "works": "艺术设计列表", "articles": "文章列表", "knowledge": "知识库"}
ANALYTICS_PAGES = {**STATS_PAGES, "article-detail": "文章详情", "project-detail": "项目详情", "work-detail": "作品详情"}
ANALYTICS_MODULES = {"home": "首页 Banner", "logos": "Logo 轮播", "about": "个人经历", "work": "产品经理",
                     "design-work": "艺术设计", "videos": "视频作品", "skills": "个人优势", "articles": "思考与摘抄", "contact": "联系区"}
STATS_COLLECTIONS = {"article": "articles", "project": "projects", "work": "works", "document": "knowledge"}


def tracking_config(content):
    settings = content.get("settings") or {}
    saved = settings.get("tracking") or {}
    return {key: saved.get(key, True) for key in sorted(TRACKING_KEYS)}


def stats_entries(content, scope):
    if scope == "page":
        return STATS_PAGES
    collection = (content.get("settings") or {}) if scope == "document" else content
    items = collection.get(STATS_COLLECTIONS[scope], [])
    if "works" not in content and scope in {"work", "project"}:
        projects = content.get("projects", [])
        artworks = [item for item in projects if item.get("designFeatured") or "UI" in item.get("tracks", [])]
        items = artworks if scope == "work" else [item for item in projects if item not in artworks or item.get("featured") or "PM" in item.get("tracks", [])]
    return {item["id"]: item["title"] for item in items}


def stats_key(scope, identifier):
    return identifier if scope == "article" else f"{scope}/{identifier}"


def work_stats_aliases(content):
    return {work["id"]: work["legacyId"] for work in content.get("works", []) if work.get("legacyId")}


def atomic_write(path, body):
    with NamedTemporaryFile(dir=path.parent, delete=False) as temporary:
        temporary.write(body)
        name = temporary.name
    try:
        os.replace(name, path)
    finally:
        Path(name).unlink(missing_ok=True)


def natural_key(path):
    return [int(part) if part.isascii() and part.isdigit() else part.casefold()
            for part in re.split(r"([0-9]+)", path.name)]


def media_files(directory, extensions):
    if not directory.is_dir() or directory.is_symlink():
        return []
    return sorted(
        (path for path in directory.iterdir()
         if path.is_file() and not path.is_symlink() and not path.name.startswith(".")
         and path.suffix.lower() in extensions),
        key=natural_key,
    )


def media_url(path):
    return quote(path.relative_to(ROOT).as_posix())


def shared_media(kind):
    folder = ROOT / kind
    nested = {"image": ("site", "posters"), "video": ("site",), "audio": ("site",), "svg": ("logos",), "documents": ("site",)}
    for directory in (folder, *(folder / name for name in nested[kind])):
        yield from media_files(directory, MEDIA_TYPES[kind])


def banner_selection():
    if not BANNER_SELECTION.is_file():
        return []
    return json.loads(BANNER_SELECTION.read_text(encoding="utf-8"))


def media_index():
    entries = []
    selected = banner_selection()
    for kind in ("video", "image"):
        paths = list(shared_media(kind))
        if kind == "image":
            paths.extend(media_files(ROOT / "image", SVG_TYPES))
        allowed = {media_url(path): path for path in paths}
        ordered = [src for src in selected if src in allowed]
        ordered.extend(media_url(path) for path in paths if path.parent == ROOT / kind)
        for src in dict.fromkeys(ordered):
            path = allowed[src]
            entry = {"src": src, "type": kind}
            if src in selected:
                entry["banner"] = True
            if kind == "video":
                posters = ROOT / "image" / "posters"
                if path.parent.name == "site":
                    posters /= "site"
                poster = posters / f"{path.stem}.poster.jpg"
                if poster.is_file() and not poster.is_symlink():
                    entry["poster"] = media_url(poster)
            entries.append(entry)
    return f"window.portfolioMedia = {json.dumps(entries)};\n".encode()


def refresh_index():
    atomic_write(ROOT / "image" / "index.js", media_index())


def update_banner_selection(selected):
    previous = BANNER_SELECTION.read_bytes() if BANNER_SELECTION.exists() else None
    atomic_write(BANNER_SELECTION, (json.dumps(selected, indent=2) + "\n").encode())
    try:
        refresh_index()
    except (OSError, ValueError):
        if previous is None:
            BANNER_SELECTION.unlink(missing_ok=True)
        else:
            atomic_write(BANNER_SELECTION, previous)
        raise


def duplicate_media(kind, length, digest):
    for path in shared_media(kind):
        if path.stat().st_size != length:
            continue
        existing = hashlib.sha256()
        with path.open("rb") as file:
            for chunk in iter(lambda: file.read(1024 * 1024), b""):
                existing.update(chunk)
        if existing.digest() == digest:
            return path
    return None


def read_content():
    raw = CONTENT.read_bytes()
    text = raw.decode().strip()
    if not text.startswith(CONTENT_PREFIX) or not text.endswith(";"):
        raise ValueError("内容文件格式错误")
    return {
        "content": json.loads(text[len(CONTENT_PREFIX):-1]),
        "revision": hashlib.sha256(raw).hexdigest(),
    }


class FieldError(ValueError):
    def __init__(self, record, field, message=None):
        super().__init__(message or f"请填写有效的 {field}")
        self.record = record
        self.field = field
        self.generic = message is None

    def location_in(self, value, path=()):
        if value is self.record:
            return [*path, self.field]
        children = value.items() if isinstance(value, dict) else enumerate(value) if isinstance(value, list) else ()
        for key, child in children:
            if isinstance(child, (dict, list)):
                location = self.location_in(child, (*path, key))
                if location is not None:
                    return location
        return None


def text_fields(record, fields, required=()):
    if not isinstance(record, dict):
        raise ValueError("内容条目格式错误")
    for field in fields:
        value = record.get(field, "")
        if not isinstance(value, str) or (field in required and not value.strip()):
            raise FieldError(record, field)


def validate_field(record, field, validator, *args, **kwargs):
    try:
        validator(record.get(field), *args, **kwargs)
    except ValueError as error:
        raise FieldError(record, field, str(error)) from error


def text_list(value, label):
    if not isinstance(value, list) or any(not isinstance(line, str) for line in value):
        raise ValueError(f"{label} 必须为文字列表")


def local_path(value, kinds):
    if not isinstance(value, str):
        raise ValueError("媒体路径格式错误")
    requested = Path(unquote(value))
    if not requested.parts or requested.parts[0] not in kinds or ".." in requested.parts:
        raise ValueError(f"媒体应来自站点媒体目录：{value}")
    path = (ROOT / requested)
    if path.parent.resolve() != path.parent or not path.is_file() or path.is_symlink():
        raise ValueError(f"媒体文件不存在：{value}")
    if path.suffix.lower() not in MEDIA_TYPES[requested.parts[0]]:
        raise ValueError(f"媒体类型与字段不匹配：{value}")
    return path


def web_link(value, external_only=False):
    if not isinstance(value, str) or not value or re.search(r"[\\\x00-\x20\x7f]", value) or value.startswith("//"):
        raise ValueError("请输入有效的链接")
    url = urlsplit(value)
    if url.scheme or external_only:
        if url.scheme not in {"http", "https"} or not url.hostname or url.username or url.password:
            raise ValueError("外部链接必须使用 HTTP 或 HTTPS")


def media_link(value, kinds):
    if re.match(r"https?://", value, re.IGNORECASE):
        web_link(value, external_only=True)
    else:
        local_path(value, kinds)


def config_ids(records, label, reserved=()):
    ids = set()
    for record in records:
        item = record["id"]
        if item in ids or item in reserved or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,79}", item):
            raise FieldError(record, "id", f"{label}标识无效或重复")
        ids.add(item)
    return ids


def video_fields(record, required=()):
    text_fields(record, ("title", "video", "poster"), required)
    for field, types in (("video", {"video"}), ("poster", {"image", "svg"})):
        if record.get(field):
            validate_field(record, field, media_link, types)


def validate_dates(record, publication=False):
    for key in (("date",) if publication else ("startDate", "endDate")):
        if record.get(key):
            try:
                date.fromisoformat(record[key])
            except ValueError as error:
                raise FieldError(record, key, "请输入有效日期") from error
    if record.get("startDate") and record.get("endDate") and record["startDate"] > record["endDate"]:
        raise FieldError(record, "endDate", "结束日期不能早于开始日期")
    if record.get("time") and not re.fullmatch(r"(?:[01][0-9]|2[0-3]):[0-5][0-9]", record["time"]):
        raise FieldError(record, "time", "时间格式应为 HH:MM")


def validate_month_range(record):
    months = []
    for key in ("startDate", "endDate"):
        value = record.get(key)
        if not value:
            continue
        if re.fullmatch(r"[0-9]{4}-[0-9]{2}", value):
            value += "-01"
        try:
            months.append(date.fromisoformat(value).replace(day=1))
        except ValueError as error:
            raise FieldError(record, key, "月份格式应为 YYYY-MM") from error
    if len(months) == 2 and months[0] > months[1]:
        raise FieldError(record, "endDate", "结束月份不能早于开始月份")


def validate_text_styles(record, prefixes):
    for prefix in prefixes:
        font, size, color, weight = (f"{prefix}{suffix}" for suffix in ("Font", "Size", "Color", "Weight"))
        text_fields(record, (font, size, color, weight))
        if record.get(weight, "") and not re.fullmatch(r"[1-9]00", record[weight]):
            raise FieldError(record, weight, "请选择有效的字体粗细")
        if record.get(font, "") not in ("", "sans", "serif", "mono"):
            raise FieldError(record, font, "请选择有效的字体")
        size_value = record.get(size, "")
        if size_value and (not re.fullmatch(r"[0-9]{1,3}", size_value) or not 8 <= int(size_value) <= 160):
            raise FieldError(record, size, "字号须为 8–160 像素，或留空使用默认字号")
        color_value = record.get(color, "")
        if color_value and not re.fullmatch(r"#[a-fA-F0-9]{6}", color_value):
            raise FieldError(record, color, "请选择有效的颜色，或恢复默认色")


def validate_settings(settings):
    default_work_ids = {"ui", "data", "interaction", "commerce", "cross-platform"}
    if settings is None:
        return {"PM", "UI"}, {"UI", "PM", "AI"}, default_work_ids, set()
    if not isinstance(settings, dict):
        raise ValueError("站点设置格式无效")
    if "tracking" in settings:
        tracking = settings["tracking"]
        if not isinstance(tracking, dict) or any(key not in TRACKING_KEYS or not isinstance(value, bool) for key, value in tracking.items()):
            raise ValueError("统计埋点设置无效")
    if "homeStyles" in settings:
        styles = settings["homeStyles"]
        text_fields(styles, ("moreLabel",))
        validate_text_styles(styles, ("title", "eyebrow", "description", "more"))
    if "footer" in settings:
        footer = settings["footer"]
        for prefix in ("copyright", "icp", "top"):
            text, href = f"{prefix}Text", f"{prefix}Href"
            text_fields(footer, (text, href), (text, href))
            validate_field(footer, href, web_link)
    filter_sets = []
    for key, name in (("projectFilters", "项目分类"), ("articleFilters", "文章分类")):
        entries = check_entries(settings, key, ("id", "title"), ("id", "title"))
        if not entries:
            raise FieldError(settings, key, f"至少保留一个{name}")
        filter_sets.append(config_ids(entries, name, ("all",)))
    if "workFilters" in settings:
        entries = check_entries(settings, "workFilters", ("id", "title"), ("id", "title"))
        filter_sets.append(config_ids(entries, "作品标签", ("all",)))
    else:
        filter_sets.append(default_work_ids)
    categories = check_entries(settings, "workCategories", ("id", "title"), ("id", "title")) if "workCategories" in settings else []
    filter_sets.append(config_ids(categories, "作品分类", ("all",)))
    nav = check_entries(settings, "navigation", ("id", "title", "href"), ("id", "title", "href"))
    config_ids(nav, "导航")
    for entry in nav:
        validate_field(entry, "href", web_link)
    contact = settings.get("contact")
    text_fields(contact, ("title", "href"))
    if contact.get("href"):
        validate_field(contact, "href", web_link)
    modules = settings.get("modules")
    if not isinstance(modules, dict) or set(modules) != {"about", "work", "design-work", "videos", "skills", "articles"}:
        raise ValueError("首页模块设置不完整")
    for module in modules.values():
        text_fields(module, ("title", "eyebrow", "description", "action", "href", "sidebarTitle", "sidebarHref",
                             "moreLabel", "moreHref"), ("title",))
        validate_text_styles(module, ("title", "eyebrow", "description", "more"))
        for key in ("href", "sidebarHref", "moreHref"):
            if module.get(key):
                validate_field(module, key, web_link)
    if "videoWorks" in settings:
        for entry in check_entries(settings, "videoWorks", ("title", "video", "poster", "href")):
            has_source = bool(entry.get("video") or entry.get("href"))
            video_fields(entry, ("title",) if has_source else ())
            if entry.get("href"):
                validate_field(entry, "href", web_link, external_only=True)
    else:
        for video in check_entries(settings, "videos", ("title", "video", "poster"), ("title", "video")):
            video_fields(video)
    video_fields(settings.get("homeVideo"), ("video",))
    video_fields(settings.get("workTalk"))
    if "homeBannerOverlay" in settings:
        overlay = settings["homeBannerOverlay"]
        text_fields(overlay, ("image",))
        if overlay.get("image"):
            validate_field(overlay, "image", media_link, {"image", "svg"})
    if "homeBannerLoop" in settings:
        loop = settings["homeBannerLoop"]
        text_fields(loop, ("text", "separator", "font", "style", "size", "fillColor", "strokeColor", "strokeWidth"))
        if loop.get("font", "") not in ("", "sans", "serif", "mono"):
            raise FieldError(loop, "font", "请选择有效的滚动文字字体")
        if loop.get("style", "normal") not in ("normal", "bold", "italic", "boldItalic"):
            raise FieldError(loop, "style", "请选择有效的滚动文字字形")
        size = loop.get("size")
        if size and (not re.fullmatch(r"[0-9]{1,2}", size) or not 8 <= int(size) <= 64):
            raise FieldError(loop, "size", "滚动文字字号须为 8–64 像素，或留空使用自动字号")
        if not isinstance(loop.get("fill", False), bool):
            raise FieldError(loop, "fill", "填充状态无效")
        for key, label in (("fillColor", "填充"), ("strokeColor", "描边")):
            if key in loop and not re.fullmatch(r"#[a-fA-F0-9]{6}", loop[key]):
                raise FieldError(loop, key, f"请选择有效的{label}颜色")
        stroke_width = loop.get("strokeWidth")
        if stroke_width and (not re.fullmatch(r"[0-9](?:\.[0-9])?", stroke_width) or not 0 <= float(stroke_width) <= 4):
            raise FieldError(loop, "strokeWidth", "描边粗细须为 0–4 像素，或留空使用默认值")
    if "designHall" in settings:
        hall = settings["designHall"]
        text_fields(hall, ("eyebrow", "title", "font", "desktopSize", "mobileSize"), ("title",))
        if hall.get("font", "") not in ("", "sans", "serif", "mono"):
            raise FieldError(hall, "font", "展廊主标题字体无效")
        for key in ("desktopSize", "mobileSize"):
            size = hall.get(key, "")
            if size and (not re.fullmatch(r"[0-9]{2,3}", size) or not 12 <= int(size) <= 100):
                raise FieldError(hall, key, "展廊字号须为 12–100 像素，或留空使用自动字号")
    if "logos" in settings:
        for logo in check_entries(settings, "logos", ("title", "image", "hoverImage"), ("title", "image")):
            for key in ("image", "hoverImage"):
                if logo.get(key):
                    validate_field(logo, key, media_link, {"image", "svg"})
    if "heroAction" in settings:
        text_fields(settings["heroAction"], ("title", "href"))
        if settings["heroAction"].get("href"):
            web_link(settings["heroAction"]["href"])
    if "knowledge" in settings:
        documents = check_entries(settings, "knowledge",
                                  ("id", "title", "group", "groupId", "summary", "summaryHtml", "bodyHtml",
                                   "date", "time", "cover", "coverAlt", "audio"), ("id", "title"))
        folders = {}
        if "knowledgeGroups" in settings:
            groups = check_entries(settings, "knowledgeGroups", ("id", "title", "parentId"), ("id", "title"))
            config_ids(groups, "知识库分类")
            folders = {group["id"]: group.get("parentId", "") for group in groups}
            for group in groups:
                visited = {group["id"]}
                parent = folders[group["id"]]
                while parent:
                    if parent in visited or parent not in folders:
                        raise FieldError(group, "parentId", "知识库分类的上级无效或形成循环")
                    visited.add(parent)
                    parent = folders[parent]
        config_ids(documents, "知识库文档")
        for document in documents:
            if "knowledgeGroups" in settings and document.get("groupId") not in folders:
                raise FieldError(document, "groupId", "请选择有效的知识库分类")
            if "knowledgeGroups" not in settings and not document.get("group"):
                raise FieldError(document, "groupId", "知识库文档缺少分类")
            validate_dates(document, publication=True)
            if document.get("cover"):
                validate_field(document, "cover", media_link, {"image", "svg"})
            if document.get("audio"):
                validate_field(document, "audio", local_path, {"audio"})
            if "bodyHtml" not in document:
                for section in check_entries(document, "sections", ("title",), ("title",)):
                    text_list(section.get("paragraphs", []), "小节段落")
                    text_list(section.get("items", []), "小节条目")
    return tuple(filter_sets)


def check_entries(data, key, fields, required=()):
    items = data.get(key)
    if not isinstance(items, list):
        raise ValueError(f"{key} 应为列表")
    for record in items:
        text_fields(record, fields, required)
    return items


def validate_portrait(record, required=False):
    text_fields(record, ("portrait", "portraitAlt", "portraitVideo", "portraitVideoHref", "portraitVideoPoster"))
    for key, kinds in (("portrait", {"image", "svg"}), ("portraitVideoPoster", {"image", "svg"}), ("portraitVideo", {"video"})):
        if record.get(key):
            validate_field(record, key, media_link, kinds)
    if record.get("portraitVideoHref"):
        validate_field(record, "portraitVideoHref", web_link, external_only=True)
    if required and not any(record.get(key) for key in ("portrait", "portraitVideo", "portraitVideoHref")):
        raise FieldError(record, "portrait", "请上传个人经历形象图或设置视频")


def validate_content(data):
    if not isinstance(data, dict):
        raise ValueError("内容格式错误")
    project_ids, article_ids, work_ids, work_category_ids = validate_settings(data.get("settings"))
    profile = data.get("profile", {})
    text_fields(profile, ("introTitle", "bioHtml"), ("introTitle",))
    validate_text_styles(profile, ("introTitle",))
    validate_portrait(profile, required=True)
    validate_field(profile, "bio", text_list, "个人介绍")
    contact = profile.get("contact", {})
    text_fields(contact, ("email", "phone", "emailHref", "phoneHref", "cardName", "eyebrow", "moreLabel", "moreHref"))
    validate_text_styles(contact, ("headline", "eyebrow", "more"))
    validate_portrait(contact)
    for key in ("emailHref", "phoneHref", "moreHref"):
        if contact.get(key):
            validate_field(contact, key, web_link)
    if "cardRoles" in contact:
        text_list(contact["cardRoles"], "联系名片角色")
    if "socialAccounts" in contact:
        accounts = contact["socialAccounts"]
        if not isinstance(accounts, dict) or set(accounts) - {"wechat", "weibo", "douyin", "xiaohongshu"}:
            raise ValueError("社交账号设置无效")
        for account in accounts.values():
            text_fields(account, ("name", "href", "qr"))
            if account.get("href"):
                validate_field(account, "href", web_link)
            if account.get("qr"):
                validate_field(account, "qr", media_link, {"image", "svg"})
    text_list(contact.get("headline"), "联系页标题")
    if len(contact["headline"]) != 2 or not all(line.strip() for line in contact["headline"]):
        raise FieldError(contact, "headline", "联系页标题需要两行")
    check_entries(profile, "metrics", ("value", "label"), ("value", "label"))
    histories = check_entries(profile, "history", ("date", "company", "role", "focus", "fullName", "context", "contextHtml",
                              "duties", "dutiesHtml", "clients", "startDate", "endDate", "time"), ("company", "role"))
    for history in histories:
        validate_month_range(history)

    hero = data.get("hero", {})
    text_fields(hero, ("eyebrow", "role", "name"), ("name",))
    video_fields(data.get("projectReel", {}))

    fields = ("id", "title", "category", "date", "time", "summary", "summaryHtml", "cover", "coverAlt", "audio")
    portfolio_fields = fields + ("startDate", "endDate", "detail", "detailHtml", "outcome", "outcomeHtml", "coverNote")
    projects = check_entries(data, "projects", portfolio_fields, ("id", "title"))
    works = check_entries(data, "works", portfolio_fields + ("legacyId",), ("id", "title")) if "works" in data else []
    articles = check_entries(data, "articles", fields + ("bodyHtml", "author"), ("id", "title", "date"))
    skills = check_entries(data, "skills", ("title", "copy", "detail", "detailHtml", "icon", "cover", "coverAlt"), ("title",))
    for items in (projects, works, articles):
        config_ids(items, "链接 ID")
    for entry in projects + works:
        if any(not isinstance(entry.get(flag, False), bool) for flag in ("featured", "designFeatured")):
            raise ValueError("精选状态无效")
    for project in projects:
        validate_dates(project)
        if not isinstance(project.get("showInBanner", False), bool):
            raise FieldError(project, "showInBanner", "项目首屏轮播状态无效")
        if project.get("showInBanner") and project.get("cover") in (None, "", data.get("coverPlaceholder")):
            raise FieldError(project, "cover", "请为首屏轮播项目设置封面")
        tracks = project.get("tracks")
        if not isinstance(tracks, list) or not tracks or any(not isinstance(track, str) or track not in project_ids for track in tracks):
            raise FieldError(project, "tracks", "请至少选择一个有效的项目分类")
    for key, records, name in (("projectTags", projects, "项目标签"), ("articleDisplayTags", articles, "文章标签")):
        settings = data.get("settings") or {}
        definitions = check_entries(settings, key, ("id", "title"), ("id", "title")) if key in settings else []
        tag_ids = config_ids(definitions, name)
        for entry in records:
            tags = entry.get("tagIds", [])
            if (not isinstance(tags, list) or any(not isinstance(tag, str) or tag not in tag_ids for tag in tags)
                    or len(set(tags)) != len(tags)):
                raise FieldError(entry, "tagIds", f"请选择有效且不重复的{name}")
    for work in works:
        validate_month_range(work)
        text_fields(work, ("categoryId",))
        category_ids = work.get("categoryIds", [work["categoryId"]] if work.get("categoryId") else [])
        if (not isinstance(category_ids, list)
                or any(not isinstance(item, str) or item not in work_category_ids for item in category_ids)
                or len(category_ids) != len(set(category_ids))):
            raise FieldError(work, "categoryIds", "请选择有效且不重复的作品分类")
        tags = work.get("tagIds", [])
        if (not isinstance(tags, list) or any(not isinstance(tag, str) or tag not in work_ids for tag in tags)
                or len(set(tags)) != len(tags)):
            raise FieldError(work, "tagIds", "请选择有效且不重复的作品标签")
    for article in articles:
        validate_dates(article, publication=True)
        text_list(article.get("body"), "文章正文")
        categories = article.get("categories")
        if categories is None and article.get("category"):
            legacy = {"产品设计": "PM", "AI 设计": "AI", "数据可视化": "UI", "品牌设计": "UI"}
            categories = [legacy.get(article["category"], article["category"].strip().upper())]
        if not isinstance(categories, list) or not categories or any(
            not isinstance(category, str) or category not in article_ids for category in categories
        ):
            raise FieldError(article, "categories", "请至少选择一个有效的文章分类")
        if not isinstance(article.get("pinned", False), bool):
            raise FieldError(article, "pinned", "置顶状态无效")
    for skill in skills:
        text_list(skill.get("tags"), "能力标签")
    for item in projects + works + articles + skills:
        if item.get("cover"):
            validate_field(item, "cover", media_link, {"image", "svg"})
    for item in projects + works + articles:
        if item.get("audio"):
            validate_field(item, "audio", local_path, {"audio"})


def media_reference(value):
    try:
        url = urlsplit(value)
        if url.scheme or url.netloc:
            configured_hosts = {urlsplit(os.environ.get(key, "")).hostname
                                for key in ("PORTFOLIO_PUBLIC_ORIGIN", "PORTFOLIO_FRONTEND_ORIGIN")}
            if url.scheme not in ("http", "https") or url.hostname not in configured_hosts | {"localhost", "127.0.0.1", "::1"}:
                return ""
        path = Path(unquote(url.path).lstrip("/"))
        if path.parts and path.parts[0] in MEDIA_TYPES:
            return path.as_posix()
    except ValueError:
        pass
    return ""


class RichMediaReferences(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.paths = set()

    def handle_starttag(self, tag, attributes):
        allowed = {
            "img": {"src"}, "a": {"href"}, "video": {"src", "poster"}, "source": {"src"},
            "div": {"data-src"}, "iframe": {"src"}
        }
        self.paths.update(media_reference(value) for key, value in attributes if value and key in allowed.get(tag, ()))

    def visit(self, value):
        if isinstance(value, dict):
            for child in value.values():
                self.visit(child)
        elif isinstance(value, list):
            for child in value:
                self.visit(child)
        elif isinstance(value, str):
            if "<" in value:
                self.feed(value)
                self.close()
                self.reset()
            else:
                self.paths.add(media_reference(value))


def library():
    entries = []
    selected = set(banner_selection())
    protected = {"pause.svg", "play.svg", "cover-placeholder.webp"}
    references = RichMediaReferences()
    references.visit(read_content()["content"])
    references.paths.update(map(media_reference, selected))
    static_text = "\n".join(path.read_text(encoding="utf-8") for path in ROOT.iterdir()
                            if path.is_file() and not path.is_symlink() and path.suffix in {".html", ".css", ".js"}
                            and path.name != CONTENT.name and not path.name.startswith("admin"))
    for kind in MEDIA_TYPES:
        for path in shared_media(kind):
            src = media_url(path)
            decoded = unquote(src)
            entries.append({
                "src": src, "name": path.name, "type": kind,
                "banner": kind in {"image", "video"} and src in selected,
                "size": path.stat().st_size,
                "used": decoded in references.paths or src in static_text or decoded in static_text,
                "removable": path.name not in protected and path.parent.name not in {"posters", "logos"},
            })
    return entries


class AudioRange:
    def __init__(self, file, length):
        self.file = file
        self.remaining = length

    def read(self, size):
        data = self.file.read(min(size, self.remaining))
        self.remaining -= len(data)
        return data

    def duplicate(self):
        return AudioRange(os.fdopen(os.dup(self.file.fileno()), "rb"), self.remaining)

    def close(self):
        self.file.close()


class PreviewHandler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    @property
    def route(self):
        return urlsplit(self.path).path

    def reply(self, code, body=b"", content_type="application/json; charset=utf-8", cookie=None):
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if cookie:
            secure = "; Secure" if self.server.public_origin else ""
            self.send_header("Set-Cookie", cookie + secure)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def json_reply(self, code, data, cookie=None):
        self.reply(code, json.dumps(data, ensure_ascii=False).encode(), cookie=cookie)

    def failure(self, code, message):
        self.json_reply(code, {"error": message})

    def security_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        if self.route.lower().endswith(".svg"):
            self.send_header("Content-Security-Policy", "sandbox; default-src 'none'; style-src 'unsafe-inline'")

    def end_headers(self):
        self.security_headers()
        super().end_headers()

    def send_head(self):
        resolved = Path(self.translate_path(self.path)).resolve()
        if not resolved.is_relative_to(ROOT) or any(part.startswith(".") for part in resolved.relative_to(ROOT).parts) or resolved.suffix == ".py":
            self.send_error(404)
            return None
        if resolved.is_relative_to(ROOT / "audio") and resolved.suffix.lower() in AUDIO_MIME:
            return self.send_audio(resolved)
        return super().send_head()

    def send_audio(self, path):
        try:
            file = path.open("rb")
        except OSError:
            self.send_error(404)
            return None
        size = os.fstat(file.fileno()).st_size
        range_header = self.headers.get("Range")
        part = None
        if range_header:
            match = re.fullmatch(r"bytes=(\d{0,20})-(\d{0,20})", range_header, flags=re.ASCII)
            if match and any(match.groups()):
                first, last = match.groups()
                if first:
                    part = (int(first), min(int(last), size - 1) if last else size - 1)
                else:
                    part = (max(0, size - int(last)), size - 1)
            if part is None or not 0 <= part[0] <= part[1] < size:
                file.close()
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return None
        self.send_response(206 if part else 200)
        self.send_header("Content-Type", AUDIO_MIME[path.suffix.lower()])
        self.send_header("Accept-Ranges", "bytes")
        if part:
            start, end = part
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
            size = end - start + 1
            file.seek(start)
        self.send_header("Content-Length", str(size))
        self.end_headers()
        return AudioRange(file, size) if part else file

    def list_directory(self, path):
        self.send_error(404)
        return None

    def do_HEAD(self):
        if self.route == "/image/index.js":
            self.reply(200, media_index(), "application/javascript; charset=utf-8")
        elif self.route == "/content.js":
            self.reply(200, CONTENT.read_bytes(), "application/javascript; charset=utf-8")
        elif self.route == "/admin.html" and self.server.frontend_origin:
            self.admin_page()
        else:
            super().do_HEAD()

    def do_GET(self):
        if self.route == "/image/index.js":
            self.reply(200, media_index(), "application/javascript; charset=utf-8")
        elif self.route == "/content.js":
            self.reply(200, CONTENT.read_bytes(), "application/javascript; charset=utf-8")
        elif self.route == "/admin.html" and self.server.frontend_origin:
            self.admin_page()
        elif self.route == "/api/admin/content":
            self.with_admin(read_content)
        elif self.route == "/api/admin/media":
            self.with_admin(lambda: {"media": library()})
        elif self.route == "/api/admin/stats":
            self.with_admin(self.admin_stats)
        elif self.route == "/api/admin/analytics":
            self.with_admin(self.admin_analytics)
        elif self.route in ("/api/articles/stats", "/api/stats"):
            self.stats_snapshot(legacy=self.route == "/api/articles/stats")
        elif self.route.startswith("/api/"):
            self.failure(404, "接口不存在")
        else:
            super().do_GET()

    def admin_page(self):
        href = escape(self.server.frontend_origin + "/", quote=True)
        page = (ROOT / "admin.html").read_text(encoding="utf-8")
        body = page.replace('href="index.html"', f'href="{href}"').encode()
        self.reply(200, body, "text/html; charset=utf-8")

    def do_POST(self):
        if self.route in ("/api/articles/stats", "/api/stats"):
            self.stats_event(legacy=self.route == "/api/articles/stats")
        elif self.route == "/api/analytics":
            self.analytics_event()
        else:
            self.mutate()

    def do_PUT(self):
        self.mutate()

    def do_DELETE(self):
        self.mutate()

    def token(self):
        cookie = SimpleCookie(self.headers.get("Cookie", ""))
        token = cookie.get("portfolio_admin")
        return token.value if token else ""

    def article_visitor(self):
        cookie = SimpleCookie(self.headers.get("Cookie", "")).get("portfolio_reader")
        value = cookie.value if cookie else ""
        if not re.fullmatch(r"[a-zA-Z0-9_-]{24}\.[a-f0-9]{64}", value):
            return ""
        visitor, signature = value.split(".")
        expected = hmac.digest(self.server.reader_key, visitor.encode(), "sha256").hex()
        return visitor if hmac.compare_digest(signature, expected) else ""

    def admin_stats(self):
        content = read_content()["content"]
        counts = self.server.article_stats.snapshot()
        aliases = work_stats_aliases(content)
        rows = []
        for scope in ("page", *STATS_COLLECTIONS):
            entries = stats_entries(content, scope)
            for identifier, title in entries.items():
                key = stats_key(scope, aliases.get(identifier, identifier) if scope == "work" else identifier)
                rows.append({"scope": scope, "title": title, "id": identifier,
                             **counts.pop(key, {"views": 0, "likes": 0})})
        for key, count in counts.items():
            scope, _, identifier = key.partition("/") if "/" in key else ("article", "", key)
            rows.append({"scope": scope, "title": "已下架条目", "id": identifier, **count})
        return {"rows": rows}

    def admin_analytics(self):
        month = stats_day().replace(day=1)
        requested = parse_qs(urlsplit(self.path).query).get("month", [""])[0]
        if re.fullmatch(r"20[0-9]{2}-(?:0[1-9]|1[0-2])", requested):
            month = min(month, date.fromisoformat(requested + "-01"))
        data = self.server.article_stats.analytics(month)
        modules = (read_content()["content"].get("settings") or {}).get("modules", {})
        for row in data["pages"]:
            row["title"] = ANALYTICS_PAGES.get(row["id"], row["id"])
        for row in data["modules"]:
            row["title"] = modules.get(row["id"], {}).get("title") or ANALYTICS_MODULES.get(row["id"], row["id"])
        return data

    def analytics_event(self):
        visitor = self.article_visitor()
        if not self.local_origin() or not visitor:
            self.close_connection = True
            self.failure(403, "请在前台页面操作")
            return
        try:
            payload = self.read_json(8192)
            visit, page, action = (payload.get(key) for key in ("visit", "page", "action"))
            if (not isinstance(visit, str) or not re.fullmatch(r"[a-f0-9]{32}", visit)
                    or not isinstance(page, str) or page not in ANALYTICS_PAGES):
                raise ValueError("访问统计格式无效")
            tracking = tracking_config(read_content()["content"])
            if action == "start":
                counted = tracking["visitorAnalytics"]
                if not (counted or tracking["pageDwell"] or (page == "home" and tracking["moduleDwell"])):
                    self.json_reply(200, {"disabled": True})
                    return
                accepted = self.server.article_stats.start_visit(visit, visitor, page, counted)
            elif action == "duration":
                day = payload.get("day")
                today = stats_day()
                if day not in (today.isoformat(), (today - timedelta(days=1)).isoformat()):
                    raise ValueError("访问统计日期无效")
                page_ms, modules = payload.get("pageMs"), payload.get("modules", {})
                if (type(page_ms) is not int or not 0 <= page_ms <= 86_400_000 or not isinstance(modules, dict)
                        or (modules and page != "home") or any(key not in ANALYTICS_MODULES or type(val) is not int
                        or not 0 <= val <= page_ms for key, val in modules.items()) or sum(modules.values()) > page_ms):
                    raise ValueError("访问时长格式无效")
                accepted = self.server.article_stats.duration(visit, visitor, page, day, page_ms,
                    modules if tracking["moduleDwell"] else {}, tracking["pageDwell"])
            else:
                raise ValueError("不支持的访问统计事件")
            if accepted:
                self.json_reply(200, {"ok": True})
            else:
                self.failure(409, "访问记录无效或已变更")
        except ValueError as error:
            self.failure(400, str(error))
        except (OSError, sqlite3.Error):
            self.failure(503, "暂时无法记录访问统计")

    def stats_snapshot(self, legacy=False):
        cookie = None
        if not self.article_visitor():
            visitor = secrets.token_urlsafe(18)
            signature = hmac.digest(self.server.reader_key, visitor.encode(), "sha256").hex()
            cookie = f"portfolio_reader={visitor}.{signature}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000"
        try:
            counts = self.server.article_stats.snapshot()
            if legacy:
                response = {"counts": {key: total for key, total in counts.items() if "/" not in key}}
            else:
                content = read_content()["content"]
                for identifier, legacy_id in work_stats_aliases(content).items():
                    legacy_key = stats_key("work", legacy_id)
                    if legacy_key in counts:
                        counts[stats_key("work", identifier)] = counts[legacy_key]
                response = {"counts": {key: total for key, total in counts.items() if not key.startswith("page/")},
                            "tracking": tracking_config(content)}
            self.json_reply(200, response, cookie=cookie)
        except (OSError, sqlite3.Error):
            self.failure(503, "暂时无法读取统计")

    def stats_event(self, legacy=False):
        visitor = self.article_visitor()
        if not self.local_origin() or not visitor:
            self.close_connection = True
            self.failure(403, "请在前台页面操作")
            return
        try:
            payload = self.read_json()
            action = payload.get("action")
            scope = "article" if legacy else payload.get("scope")
            if (not isinstance(scope, str) or scope not in (*STATS_COLLECTIONS, "page")
                    or action not in ("view", "like") or (scope == "page" and action == "like")):
                raise ValueError("不支持的统计事件")
            identifier = payload.get("id")
            content = read_content()["content"]
            aliases = work_stats_aliases(content) if scope == "work" else {}
            if not isinstance(identifier, str) or (identifier not in stats_entries(content, scope) and identifier not in aliases.values()):
                self.failure(404, "统计对象不存在")
                return
            event = f"{scope}{'Likes' if action == 'like' else 'Views'}"
            if not tracking_config(content)[event]:
                self.json_reply(200, {"disabled": True})
                return
            counts, retry = self.server.article_stats.record(stats_key(scope, aliases.get(identifier, identifier)), action, visitor)
            if retry:
                self.json_reply(429, {"error": "1 分钟内最多点赞 5 次", "retryAfter": retry})
            else:
                self.json_reply(200, {"counts": counts})
        except (OSError, sqlite3.Error):
            self.failure(503, "暂时无法记录统计")
        except ValueError as error:
            self.failure(400, str(error))

    def authorized(self):
        return self.server.sessions.get(self.token(), 0) > monotonic()

    def with_admin(self, action):
        if not self.authorized():
            self.failure(401, "请先登录")
            return
        try:
            with LOCK:
                self.json_reply(200, action())
        except (OSError, ValueError, sqlite3.Error):
            self.failure(500, "无法读取本地文件，请检查工作区")

    def body_length(self, limit):
        length = int(self.headers.get("Content-Length", "0"))
        if not 0 < length <= limit:
            self.close_connection = True
            raise ValueError("请求为空或超过文件大小限制")
        return length

    def read_json(self, limit=2 * 1024 * 1024):
        body = json.loads(self.rfile.read(self.body_length(limit)))
        if not isinstance(body, dict):
            raise ValueError("请求内容格式错误")
        return body

    def local_origin(self):
        port = self.server.server_port
        allowed = (self.server.public_origin,) if self.server.public_origin else (f"http://127.0.0.1:{port}", f"http://localhost:{port}")
        return self.headers.get("Origin") in allowed

    def mutate(self):
        if not self.local_origin():
            self.close_connection = True
            self.failure(403, "请从后台页面的受信任域名操作")
            return
        try:
            with LOCK:
                method = (self.command, self.route)
                if method == ("POST", "/api/admin/login"):
                    password = self.read_json().get("password")
                    if not isinstance(password, str) or not secrets.compare_digest(password.encode(), self.server.password):
                        self.failure(401, "登录口令不正确")
                        return
                    now = monotonic()
                    self.server.sessions = {key: expiry for key, expiry in self.server.sessions.items() if expiry > now}
                    token = secrets.token_urlsafe(32)
                    self.server.sessions[token] = now + 28800
                    self.json_reply(200, {"ok": True}, cookie=f"portfolio_admin={token}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=28800")
                elif not self.authorized():
                    self.close_connection = True
                    self.failure(401, "请先登录")
                elif method == ("POST", "/api/admin/logout"):
                    self.read_json()
                    self.server.sessions.pop(self.token(), None)
                    self.json_reply(200, {"ok": True}, cookie="portfolio_admin=; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=0")
                elif method == ("PUT", "/api/admin/content"):
                    self.save_content()
                elif method == ("POST", "/api/admin/media"):
                    self.upload()
                elif method == ("DELETE", "/api/admin/media"):
                    self.remove_media()
                else:
                    self.close_connection = True
                    self.failure(404, "接口不存在")
        except (ValueError, KeyError) as error:
            self.close_connection = True
            self.failure(400, str(error) if isinstance(error, ValueError) else "缺少必填字段")
        except OSError:
            self.close_connection = True
            self.failure(500, "无法写入本地文件，请检查工作区")

    def save_content(self):
        payload = self.read_json()
        current = read_content()
        if payload.get("revision") != current["revision"]:
            self.failure(409, "内容已在另一窗口更新。请重新载入后再保存")
            return
        data = payload.get("content")
        try:
            validate_content(data)
        except FieldError as error:
            self.json_reply(400, {"error": str(error), "location": error.location_in(data), "genericFieldError": error.generic})
            return
        # These fields are managed by the source and excluded from editor forms.
        for key in ("version", "coverPlaceholder"):
            data[key] = current["content"][key]
        for key in ("resume", "resumeData"):
            data["profile"][key] = current["content"]["profile"][key]
        data["hero"]["grainient"] = current["content"]["hero"]["grainient"]
        body = f"{CONTENT_PREFIX}{json.dumps(data, indent=2, ensure_ascii=False, allow_nan=False)};\n"
        atomic_write(CONTENT, body.encode())
        self.json_reply(200, read_content())

    def upload(self):
        query = parse_qs(urlsplit(self.path).query)
        name = query.get("name", [""])[0].strip()
        if not name or name.startswith(".") or "/" in name or "\\" in name or any(ord(char) < 32 for char in name):
            raise ValueError("文件名无效")
        suffix = Path(name).suffix.lower()
        kind = next((key for key, types in MEDIA_TYPES.items() if suffix in types), None)
        if not kind:
            raise ValueError("请选择支持的图片、视频、音频、SVG 或 PDF")
        folder = ROOT / kind if kind == "svg" else ROOT / kind / "site"
        if kind in {"documents", "audio"}:
            folder.mkdir(parents=True, exist_ok=True)
        target = folder / name
        wants_banner = kind in {"image", "video"} and query.get("banner") == ["1"]
        length = self.body_length(FILE_LIMIT)
        digest = hashlib.sha256()
        with NamedTemporaryFile(dir=folder, prefix=".upload-", delete=False) as temporary:
            temp_path = Path(temporary.name)
            try:
                remaining = length
                while remaining:
                    chunk = self.rfile.read(min(remaining, 1024 * 1024))
                    if not chunk:
                        raise ValueError("上传中断")
                    temporary.write(chunk)
                    digest.update(chunk)
                    remaining -= len(chunk)
                temporary.flush()
                if kind == "documents":
                    temporary.seek(0)
                    if temporary.read(5) != b"%PDF-":
                        raise ValueError("请选择有效的 PDF 文件")
                existing = duplicate_media(kind, length, digest.digest())
                if existing:
                    src = media_url(existing)
                elif target.exists() or target.is_symlink():
                    self.failure(409, "已存在同名文件，请改名后上传")
                    return
                else:
                    os.replace(temp_path, target)
                    src = media_url(target)

                try:
                    if wants_banner:
                        previous = banner_selection()
                        update_banner_selection([src, *(path for path in previous if path != src)])
                except (OSError, ValueError):
                    if existing is None:
                        target.unlink(missing_ok=True)
                    raise
            finally:
                temp_path.unlink(missing_ok=True)
        self.json_reply(200 if existing else 201, {"src": src, "reused": existing is not None})

    def remove_media(self):
        src = self.read_json().get("src")
        item = next((entry for entry in library() if entry["src"] == src and entry["removable"]), None)
        if not item:
            self.failure(404, "该媒体不可删除或不存在")
            return
        if item["used"]:
            self.failure(409, "文件正在使用。请先更新并保存引用它的内容")
            return
        target = local_path(src, {item["type"]})
        pending = target.with_name(f".remove-{secrets.token_hex(12)}")
        target.rename(pending)
        try:
            selected = banner_selection()
            if src in selected:
                update_banner_selection([path for path in selected if path != src])
            else:
                refresh_index()
        except (OSError, ValueError):
            pending.rename(target)
            raise
        pending.unlink()
        self.json_reply(200, {"ok": True})


def configure_service(server, public_origin, password):
    frontend_origin = os.environ.get("PORTFOLIO_FRONTEND_ORIGIN")
    for setting, origin in (("PORTFOLIO_PUBLIC_ORIGIN", public_origin), ("PORTFOLIO_FRONTEND_ORIGIN", frontend_origin)):
        if not origin:
            continue
        origin_parts = urlsplit(origin)
        if (origin_parts.scheme != "https" or not origin_parts.hostname or origin_parts.username is not None
                or origin != f"https://{origin_parts.netloc}" or re.search(r"\s", origin)):
            raise ValueError(f"{setting} 必须是完整的 HTTPS 来源，且不带路径或末尾斜杠。")
    if public_origin and (not password or password == "123456"):
        raise ValueError("绑定公网来源时，请设置独立的 PORTFOLIO_ADMIN_PASSWORD。")
    if not password:
        try:
            password = LOCAL_ADMIN_PASSWORD.read_text(encoding="utf-8").rstrip("\r\n")
        except FileNotFoundError:
            pass
    if not password:
        raise ValueError("请设置 PORTFOLIO_ADMIN_PASSWORD 或本机后台口令文件 .portfolio-data/admin-password。")
    server.public_origin = public_origin
    server.frontend_origin = frontend_origin
    server.password = password.encode()
    server.sessions = {}
    server.article_stats = ArticleStats(PRIVATE_DATA / "articles.sqlite3")
    server.reader_key = server.article_stats.reader_key


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--index", action="store_true", help="Refresh the index for opening index.html directly.")
    parser.add_argument("--port", type=int, default=8765)
    options = parser.parse_args()
    refresh_index()
    if not options.index:
        handler = partial(PreviewHandler, directory=str(ROOT))
        with ThreadingHTTPServer(("127.0.0.1", options.port), handler) as server:
            try:
                configure_service(server, os.environ.get("PORTFOLIO_PUBLIC_ORIGIN"), os.environ.get("PORTFOLIO_ADMIN_PASSWORD"))
            except ValueError as error:
                parser.error(str(error))
            address = f"http://127.0.0.1:{server.server_port}"
            print(f"作品集预览 {address}/\n内容后台 {address}/admin.html", flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass
