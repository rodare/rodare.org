#!/usr/bin/env python3
import argparse
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlparse, urlunparse
from urllib.request import Request, urlopen


IGNORED_TAGS = {"script", "style", "noscript", "header", "nav", "footer"}
VOID_TAGS = {
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
    "meta", "param", "source", "track", "wbr", "iframe",
}
GOOGLE_DOC_HOST = "docs.google.com"
USER_AGENT = "Mozilla/5.0 (compatible; RodareSearchBot/1.0)"
GOOGLE_DOC_UI_TEXT = re.compile(
    r"Opublikowano za pomocą Dokumentów Google|Zgłoś nadużycie|Więcej informacji|"
    r"Automatyczne aktualizacje co 5 min|Published using Google Docs|Report abuse|"
    r"Learn more|Automatically updates every 5 minutes",
    re.IGNORECASE,
)


class VisibleTextParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.text_parts = []
        self.headings = []
        self.iframes = []
        self.stack = []
        self.heading_stack = []
        self.title_parts = []
        self.in_title = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        ignored = tag in IGNORED_TAGS or any(parent_ignored for _, parent_ignored in self.stack)
        if tag == "iframe" and attrs.get("src"):
            self.iframes.append(attrs["src"])
        if tag == "title":
            self.in_title = True
        if tag in {"h1", "h2", "h3"} and not ignored:
            self.heading_stack.append((tag, []))
        if tag not in VOID_TAGS:
            self.stack.append((tag, ignored))

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index][0] == tag:
                del self.stack[index:]
                break
        for index in range(len(self.heading_stack) - 1, -1, -1):
            if self.heading_stack[index][0] == tag:
                _, parts = self.heading_stack.pop(index)
                heading = " ".join(" ".join(parts).split())
                if heading:
                    self.headings.append(heading)
                break

    def handle_data(self, data):
        if self.in_title:
            self.title_parts.append(data)
        if any(ignored for _, ignored in self.stack):
            return
        self.text_parts.append(data)
        for _, parts in self.heading_stack:
            parts.append(data)


class GoogleDocParagraphParser(HTMLParser):
    PARAGRAPH_TAGS = {"p", "h1", "h2", "h3", "h4", "h5", "h6", "li", "blockquote"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.paragraphs = []
        self.current_parts = None
        self.current_tag = None
        self.stack = []
        self.title_parts = []
        self.in_title = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        ignored = tag in IGNORED_TAGS or any(parent_ignored for _, parent_ignored, _ in self.stack)
        in_doc_content = "doc-content" in attrs.get("class", "").split() or any(
            is_doc_content for _, _, is_doc_content in self.stack
        )

        if tag == "title":
            self.in_title = True
        if not ignored and in_doc_content and self.current_parts is None and tag in self.PARAGRAPH_TAGS:
            self.current_parts = []
            self.current_tag = tag
        elif not ignored and tag == "br" and self.current_parts is not None:
            self.current_parts.append(" ")

        if tag not in VOID_TAGS:
            self.stack.append((tag, ignored, "doc-content" in attrs.get("class", "").split()))

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if self.current_parts is not None and tag == self.current_tag:
            paragraph = " ".join(" ".join(self.current_parts).split())
            if paragraph:
                self.paragraphs.append(paragraph)
            self.current_parts = None
            self.current_tag = None

        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index][0] == tag:
                del self.stack[index:]
                break

    def handle_data(self, data):
        if self.in_title:
            self.title_parts.append(data)
        if self.current_parts is not None and not any(ignored for _, ignored, _ in self.stack):
            self.current_parts.append(data)


def parse_html(text):
    parser = VisibleTextParser()
    parser.feed(text)
    parser.close()
    visible_text = " ".join(" ".join(parser.text_parts).split())
    title = next(iter(parser.headings), "") or " ".join(parser.title_parts).strip()
    return title, visible_text, parser.iframes


def parse_google_doc_html(text):
    parser = GoogleDocParagraphParser()
    parser.feed(text)
    parser.close()
    title = " ".join(parser.title_parts).strip()
    body = "\n\n".join(parser.paragraphs) or parse_html(text)[1]
    return title, body


def normalize_google_doc_text(text):
    paragraphs = []
    for block in re.split(r"\n\s*\n", text):
        lines = [" ".join(line.split()) for line in block.splitlines() if line.strip()]
        paragraph = " ".join(lines)
        if paragraph:
            paragraphs.append(paragraph)
    return "\n\n".join(paragraphs)


def google_doc_export_url(src):
    parsed = urlparse(src)
    if parsed.scheme not in {"http", "https"} or parsed.hostname != GOOGLE_DOC_HOST:
        return None

    published = re.match(r"^/document/d/e/([^/]+)/pub/?$", parsed.path)
    if published:
        path = f"/document/d/e/{published.group(1)}/pub"
        return urlunparse(("https", GOOGLE_DOC_HOST, path, "", "output=txt", ""))

    private = re.match(r"^/document/d/([^/]+)/", parsed.path)
    if private and private.group(1) != "e":
        return f"https://{GOOGLE_DOC_HOST}/document/d/{private.group(1)}/export?format=txt"
    return None


def fetch_google_doc(export_url):
    request = Request(export_url, headers={"User-Agent": USER_AGENT})
    try:
        with urlopen(request, timeout=15) as response:
            content_type = response.headers.get_content_type()
            charset = response.headers.get_content_charset() or "utf-8"
            body = response.read().decode(charset, errors="replace")
    except (HTTPError, URLError, TimeoutError, OSError) as error:
        print(f"[WARN] Could not fetch public Google Doc {export_url}: {error}", file=sys.stderr)
        return "", ""

    if content_type == "text/html":
        title, body = parse_google_doc_html(body)
    else:
        title = ""
    body = GOOGLE_DOC_UI_TEXT.sub(" ", body)
    body = normalize_google_doc_text(body)
    if not body or "sign in" in body[:300].lower() or "request access" in body[:500].lower():
        print(f"[WARN] Google Doc is empty or not publicly readable: {export_url}", file=sys.stderr)
        return "", ""
    return title, body


def index_site(root, output_path):
    records = []
    documents = {}
    excluded_dirs = {".git", "node_modules", "__pycache__"}

    for path in sorted(root.rglob("*.html")):
        relative = path.relative_to(root)
        if any(part.startswith(".") or part in excluded_dirs for part in relative.parts):
            continue
        if path.name.startswith("search ") or path.name in {"search.html", "doc-viewer.html"}:
            continue

        try:
            source = path.read_text(encoding="utf-8", errors="replace")
        except OSError as error:
            print(f"[WARN] Could not read {relative}: {error}", file=sys.stderr)
            continue

        title, text, iframe_urls = parse_html(source)
        if not text:
            continue
        title = title or path.stem.replace("-", " ")
        site_url = quote(relative.as_posix(), safe="/")
        records.append({"title": title, "url": site_url, "text": text})

        for iframe_url in iframe_urls:
            export_url = google_doc_export_url(iframe_url)
            if not export_url:
                continue
            if export_url not in documents:
                documents[export_url] = {
                    "title": "",
                    "url": urlunparse((*urlparse(iframe_url)[:4], "", "")),
                    "page_title": title,
                }

    for export_url, document in documents.items():
        doc_title, text = fetch_google_doc(export_url)
        if not text:
            continue
        words = text.split()
        title = doc_title
        if not title:
            for word_count in range(1, min(12, len(words) // 2 + 1)):
                if words[:word_count] == words[word_count:word_count * 2]:
                    title = " ".join(words[:word_count])
                    break
        if not title:
            title = " ".join(words[:8]) or document["page_title"]
        records.append({
            "title": title,
            "url": document["url"],
            "text": text,
            "kind": "Google Doc",
        })

    output_path.write_text(json.dumps(records, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {len(records)} search records to {output_path}")
    print(f"Indexed {len(documents)} published Google Docs.")


def main():
    parser = argparse.ArgumentParser(
        description="Build the website search index, including publicly published Google Docs."
    )
    parser.add_argument("--root", default=".", help="Site root to scan (default: current directory)")
    parser.add_argument("--out", default="search.json", help="Output JSON filename (default: search.json)")
    args = parser.parse_args()

    root = Path(args.root).resolve()
    output_path = Path(args.out)
    if not output_path.is_absolute():
        output_path = root / output_path
    index_site(root, output_path)


if __name__ == "__main__":
    main()
