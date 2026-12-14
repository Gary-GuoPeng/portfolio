"""Persistent engagement counts and a rolling, per-browser like limit."""

from calendar import monthrange
from contextlib import closing
from datetime import datetime, timedelta, timezone
from math import ceil
import sqlite3
from secrets import token_bytes
from time import time


SITE_TZ = timezone(timedelta(hours=8), "Asia/Shanghai")


def stats_day(now=None):
    return datetime.fromtimestamp(time() if now is None else now, SITE_TZ).date()


class ArticleStats:
    def __init__(self, path):
        path.parent.mkdir(exist_ok=True)
        self.path = path
        with closing(self.connect()) as db, db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS counts (
                    article TEXT PRIMARY KEY,
                    views INTEGER NOT NULL DEFAULT 0,
                    likes INTEGER NOT NULL DEFAULT 0
                );
                CREATE TABLE IF NOT EXISTS votes (visitor TEXT NOT NULL, moment REAL NOT NULL);
                CREATE INDEX IF NOT EXISTS votes_moment ON votes(moment);
                CREATE INDEX IF NOT EXISTS votes_visitor ON votes(visitor, moment);
                CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value BLOB NOT NULL);
                CREATE TABLE IF NOT EXISTS analytics_visits (
                    id TEXT PRIMARY KEY, visitor TEXT NOT NULL, page TEXT NOT NULL,
                    day TEXT NOT NULL, started REAL NOT NULL, counted INTEGER NOT NULL
                );
                CREATE INDEX IF NOT EXISTS analytics_visits_day ON analytics_visits(day, counted, visitor);
                CREATE TABLE IF NOT EXISTS analytics_durations (
                    visit TEXT NOT NULL REFERENCES analytics_visits(id), day TEXT NOT NULL,
                    module TEXT NOT NULL, ms INTEGER NOT NULL CHECK(ms >= 0),
                    PRIMARY KEY (visit, day, module)
                );
                CREATE INDEX IF NOT EXISTS analytics_durations_day ON analytics_durations(day, module);
            """)
            db.execute("INSERT OR IGNORE INTO settings VALUES (?, ?)", ("reader_key", token_bytes(32)))
            self.reader_key = db.execute("SELECT value FROM settings WHERE name = ?", ("reader_key",)).fetchone()[0]

    def connect(self):
        return sqlite3.connect(self.path, timeout=5)

    def snapshot(self):
        with closing(self.connect()) as db:
            return {article: {"views": views, "likes": likes}
                    for article, views, likes in db.execute("SELECT article, views, likes FROM counts")}

    def start_visit(self, visit, visitor, page, counted):
        now = time()
        with closing(self.connect()) as db, db:
            db.execute("INSERT OR IGNORE INTO analytics_visits VALUES (?, ?, ?, ?, ?, ?)",
                       (visit, visitor, page, stats_day(now).isoformat(), now, int(counted)))
            return db.execute("SELECT visitor, page FROM analytics_visits WHERE id = ?", (visit,)).fetchone() == (visitor, page)

    def duration(self, visit, visitor, page, day, page_ms, modules, count_page):
        now = time()
        with closing(self.connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT day, started FROM analytics_visits WHERE id = ? AND visitor = ? AND page = ?",
                             (visit, visitor, page)).fetchone()
            if row is None or day < row[0] or page_ms > (now - row[1]) * 1000 + 3000:
                return False
            values = [(visit, day, module, ms) for module, ms in modules.items() if ms]
            if count_page and page_ms:
                values.append((visit, day, "", page_ms))
            db.executemany("""
                INSERT INTO analytics_durations VALUES (?, ?, ?, ?)
                ON CONFLICT(visit, day, module) DO UPDATE SET ms = MAX(ms, excluded.ms)
            """, values)
            return True

    def analytics(self, month):
        first = month.replace(day=1)
        days = monthrange(first.year, first.month)[1]
        start, end = first.isoformat(), first.replace(day=days).isoformat()
        months = [first]
        for _ in range(11):
            months.append((months[-1] - timedelta(days=1)).replace(day=1))
        oldest = months[-1].isoformat()

        def series(dates, records):
            return [{"date": day, "visitors": records.get(day, (0, 0))[0],
                     "visits": records.get(day, (0, 0))[1]} for day in dates]

        with closing(self.connect()) as db, db:
            daily = {day: (visitors, visits) for day, visitors, visits in db.execute("""
                SELECT day, COUNT(DISTINCT visitor), COUNT(*) FROM analytics_visits
                WHERE counted = 1 AND day BETWEEN ? AND ? GROUP BY day
            """, (start, end))}
            monthly = {day: (visitors, visits) for day, visitors, visits in db.execute("""
                SELECT substr(day, 1, 7), COUNT(DISTINCT visitor), COUNT(*) FROM analytics_visits
                WHERE counted = 1 AND day BETWEEN ? AND ? GROUP BY substr(day, 1, 7)
            """, (oldest, end))}
            pages = [{"id": page, "samples": samples, "ms": duration} for page, samples, duration in db.execute("""
                SELECT v.page, COUNT(DISTINCT d.visit), SUM(d.ms)
                FROM analytics_durations d JOIN analytics_visits v ON d.visit = v.id
                WHERE d.module = '' AND d.day BETWEEN ? AND ? GROUP BY v.page ORDER BY SUM(d.ms) DESC
            """, (start, end))]
            modules = [{"id": module, "samples": samples, "ms": duration} for module, samples, duration in db.execute("""
                SELECT module, COUNT(DISTINCT visit), SUM(ms) FROM analytics_durations
                WHERE module <> '' AND day BETWEEN ? AND ? GROUP BY module ORDER BY SUM(ms) DESC
            """, (start, end))]
            first_visit = db.execute("SELECT MIN(day) FROM analytics_visits").fetchone()[0]
        return {"month": start[:7], "today": stats_day().isoformat(), "firstVisit": first_visit,
                "daily": series((first.replace(day=day).isoformat() for day in range(1, days + 1)), daily),
                "monthly": series((month.isoformat()[:7] for month in reversed(months)), monthly),
                "pages": pages, "modules": modules}

    def record(self, article, action, visitor):
        with closing(self.connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            if action == "like":
                now = time()
                db.execute("DELETE FROM votes WHERE moment <= ?", (now - 60,))
                count, earliest = db.execute("SELECT COUNT(*), MIN(moment) FROM votes WHERE visitor = ?", (visitor,)).fetchone()
                if count >= 5:
                    return None, max(1, ceil(earliest + 60 - now))
                db.execute("INSERT INTO votes VALUES (?, ?)", (visitor, now))
            views, likes = (1, 0) if action == "view" else (0, 1)
            db.execute("""
                INSERT INTO counts (article, views, likes) VALUES (?, ?, ?)
                ON CONFLICT(article) DO UPDATE SET views = views + excluded.views, likes = likes + excluded.likes
            """, (article, views, likes))
            total_views, total_likes = db.execute("SELECT views, likes FROM counts WHERE article = ?", (article,)).fetchone()
            return {"views": total_views, "likes": total_likes}, 0
