import json
import re
import sys
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parent.parent
FEEDS_PATH = ROOT / "data" / "technology-feeds.json"
EDITORIAL_PATH = ROOT / "data" / "technology-editorial.json"
OUTPUT_PATH = ROOT / "technology-updates.json"
MAX_ITEMS = 30


class TextExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_data(self, data):
        self.parts.append(data)


def plain_text(value):
    parser = TextExtractor()
    parser.feed(value or "")
    return re.sub(r"\s+", " ", "".join(parser.parts)).strip()


def child_text(element, name):
    for child in element:
        if child.tag.rsplit("}", 1)[-1] == name:
            return (child.text or "").strip()
    return ""


def item_date(element):
    for name in ("pubDate", "published", "updated", "date"):
        value = child_text(element, name)
        if value:
            try:
                published = datetime.fromisoformat(value.replace("Z", "+00:00"))
            except ValueError:
                try:
                    published = parsedate_to_datetime(value)
                except (TypeError, ValueError, OverflowError):
                    return value
            if published.tzinfo is None:
                published = published.replace(tzinfo=timezone.utc)
            return published.astimezone(timezone.utc).isoformat()
    return ""


def item_link(element):
    fallback = ""
    for child in element:
        if child.tag.rsplit("}", 1)[-1] == "link":
            href = child.attrib.get("href")
            if href:
                if child.attrib.get("rel", "alternate") == "alternate":
                    return href
                fallback = fallback or href
            if child.text:
                fallback = fallback or child.text.strip()
    return fallback


def parse_feed(content, source):
    root = ET.fromstring(content)
    entries = [
        element for element in root.iter()
        if element.tag.rsplit("}", 1)[-1] in ("item", "entry")
    ]
    items = []
    for entry in entries:
        title = plain_text(child_text(entry, "title"))
        summary = plain_text(
            child_text(entry, "description")
            or child_text(entry, "summary")
            or child_text(entry, "content")
        )
        if not title:
            continue
        items.append({
            "title": title,
            "summary": summary[:400],
            "publishedAt": item_date(entry),
            "url": item_link(entry),
            "source": source,
            "type": "feed",
        })
    return items


def load_editorial():
    with EDITORIAL_PATH.open(encoding="utf-8") as file:
        updates = json.load(file)
    if not isinstance(updates, list):
        raise ValueError("data/technology-editorial.json must contain a JSON array")

    for update in updates:
        if not isinstance(update, dict) or not update.get("title") or not update.get("summary"):
            raise ValueError("Each editorial update needs a title and summary")
        update["source"] = "Tenzy-Hub"
        update["type"] = "editorial"
        update.setdefault("publishedAt", "")
        update.setdefault("url", "")
    return updates


def fetch_feed(feed):
    request = Request(
        feed["url"],
        headers={"User-Agent": "Tenzy-Hub-Technology-Updates/1.0"},
    )
    with urlopen(request, timeout=20) as response:
        return parse_feed(response.read(), feed["name"])


def main():
    with FEEDS_PATH.open(encoding="utf-8") as file:
        feeds = json.load(file)

    items = load_editorial()
    successful_feeds = 0
    for feed in feeds:
        try:
            items.extend(fetch_feed(feed))
            successful_feeds += 1
        except (URLError, TimeoutError, ET.ParseError, KeyError, ValueError) as error:
            print(f"Warning: could not read {feed.get('name', 'unnamed feed')}: {error}", file=sys.stderr)

    if feeds and successful_feeds == 0:
        raise RuntimeError("Could not fetch any technology feeds; leaving the published data unchanged")

    items.sort(key=lambda item: item.get("publishedAt", ""), reverse=True)
    data = {
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "items": items[:MAX_ITEMS],
    }
    OUTPUT_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(data['items'])} technology updates")


if __name__ == "__main__":
    main()
