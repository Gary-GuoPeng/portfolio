"""Export the public site, the management service, or both into a new directory."""

import argparse
from pathlib import Path
import shutil

from preview import BANNER_SELECTION, MEDIA_TYPES, ROOT, media_index


SHARED_FILES = {"content.js", "site-content.js", "knowledge-data.js", "media-preview.css"}
BACKEND_FILES = {"admin.html", "admin.css", "admin.js", "admin-rich.js", "serve_wsgi.py", "preview.py", "article_stats.py"}
PUBLIC_PAGES = {"index.html", "articles.html", "knowledge.html", "projects.html"}
PUBLIC_VENDOR_FILES = ("vendor/anybody/anybody-latin.woff2", "vendor/anybody/OFL.txt",
                       "vendor/three/three.module.min.js", "vendor/three/LICENSE")
MEDIA_SUFFIXES = {
    "image": MEDIA_TYPES["image"] | MEDIA_TYPES["svg"],
    "video": MEDIA_TYPES["video"],
    "audio": MEDIA_TYPES["audio"],
    "svg": MEDIA_TYPES["svg"],
    "documents": {".js"} | MEDIA_TYPES["documents"],
}


def copy_file(source, output):
    target = output / source.relative_to(ROOT)
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, target)


def copy_media(folder, suffixes, output):
    for source in folder.iterdir():
        if source.name.startswith(".") or source.is_symlink():
            continue
        if source.is_dir():
            copy_media(source, suffixes, output)
        elif source.is_file() and source.suffix.lower() in suffixes:
            copy_file(source, output)


def build(mode, output):
    if any(output.is_relative_to(ROOT / directory) for directory in MEDIA_SUFFIXES):
        raise ValueError("输出目录不能位于媒体源目录内。")
    frontend = mode in {"frontend", "combined"}
    backend = mode in {"backend", "combined"}
    output.mkdir(parents=True, exist_ok=False)
    files = set(SHARED_FILES)
    if frontend:
        files.update(PUBLIC_PAGES)
        files.update(path.name for path in ROOT.iterdir()
                     if path.is_file() and path.suffix in {".js", ".css"} and path.name not in BACKEND_FILES)
    if backend:
        files.update(BACKEND_FILES)
    for filename in sorted(files):
        copy_file(ROOT / filename, output)
    for directory, suffixes in MEDIA_SUFFIXES.items():
        source = ROOT / directory
        if source.is_dir():
            copy_media(source, suffixes, output)
    (output / "image" / "index.js").write_bytes(media_index())
    if frontend:
        for relative in PUBLIC_VENDOR_FILES:
            copy_file(ROOT / relative, output)
    if backend:
        for relative in ("vendor/quill/quill.js", "vendor/quill/quill.snow.css", "vendor/quill/LICENSE"):
            copy_file(ROOT / relative, output)
        if BANNER_SELECTION.is_file():
            copy_file(BANNER_SELECTION, output)
        for folder in ("image/site", "video/site", "audio/site", "svg", "documents/site"):
            (output / folder).mkdir(parents=True, exist_ok=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("frontend", "backend", "combined"))
    parser.add_argument("output", type=Path)
    options = parser.parse_args()
    try:
        build(options.mode, options.output.resolve())
    except FileExistsError:
        parser.error("输出目录已存在，请指定一个新目录。")
    except ValueError as error:
        parser.error(str(error))
    print(options.output.resolve())
