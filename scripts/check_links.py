"""Check public guide links. Run from the repository root with python3 scripts/check_links.py."""

import argparse
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urldefrag, urlsplit
from urllib.request import Request, urlopen


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.targets = set()
        self.links = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        target = attrs.get("id") or (tag == "a" and attrs.get("name"))
        if target:
            self.targets.add(target)
        if tag == "a" and "href" in attrs:
            self.links.add(attrs["href"] or "")


def check_local(root, pages, remote):
    results = []
    for path, page in pages.items():
        for href in sorted(page.links):
            url, fragment = urldefrag(href)
            parts = urlsplit(url)
            if parts.scheme in ("http", "https"):
                remote[url].add(fragment)
                continue
            if parts.scheme in ("mailto", "tel"):
                continue
            location = f"{path.relative_to(root)} → {href}"
            if not href or parts.scheme or parts.netloc or parts.path.startswith("/"):
                results.append(("error", f"{location} (endereço inválido para este site de projeto)"))
                continue
            target = (path.parent / unquote(parts.path)).resolve() if parts.path else path
            if target.is_dir():
                target = target / "index.html"
            if not target.is_relative_to(root) or not target.is_file():
                results.append(("error", f"{location} (arquivo ausente)"))
            elif fragment and target in pages and unquote(fragment) not in pages[target].targets:
                results.append(("error", f"{location} (âncora local ausente)"))
    return results


def check_remote(url, fragments):
    results = []
    request = Request(url, headers={"User-Agent": "Universal-AI-Link-Checker/1.0"})
    try:
        with urlopen(request, timeout=15) as response:
            final = response.geturl()
            if final != url:
                results.append(("notice", f"{url} → {final} (redirecionamento)"))
            if response.status != 200:
                results.append(("warning", f"{url} (HTTP {response.status}, revisar acesso)"))
            elif response.headers.get_content_type() == "text/html":
                anchors = {unquote(f) for f in fragments if f and not f.startswith(("/", ":~:"))}
                if anchors:
                    page = Page()
                    data = response.read(2_000_000)
                    page.feed(data.decode(response.headers.get_content_charset() or "utf-8", "replace"))
                    for anchor in sorted(anchors - page.targets):
                        results.append(("warning", f"{url}#{anchor} (âncora não encontrada no HTML recebido; conferir no navegador)"))
    except HTTPError as error:
        level = "error" if error.code in (404, 410) else "warning"
        results.append((level, f"{url} (HTTP {error.code})"))
    except (URLError, OSError, ValueError) as error:
        results.append(("warning", f"{url} (verificação inconclusiva: {error})"))
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--local-only", action="store_true")
    args = parser.parse_args()
    root = Path.cwd().resolve()
    pages = {}
    for path in root.rglob("*.html"):
        if not any(part.startswith(".") for part in path.relative_to(root).parts):
            page = Page()
            page.feed(path.read_text(encoding="utf-8"))
            pages[path] = page
    if root / "index.html" not in pages:
        parser.error("execute na raiz do site, junto ao index.html")
    remote = defaultdict(set)
    results = check_local(root, pages, remote)
    if not args.local_only:
        with ThreadPoolExecutor(max_workers=8) as pool:
            for group in pool.map(check_remote, remote.keys(), remote.values()):
                results.extend(group)
    counts = Counter(level for level, _ in results)
    for level, message in sorted(results):
        print(f"{level.upper()}: {message}")
    print(f"{len(pages)} páginas; {len(remote)} URLs externas "
          f"({'somente inventário' if args.local_only else 'verificadas'}); "
          f"{counts['error']} erros; {counts['warning']} inconclusivas; {counts['notice']} redirecionamentos.")
    return bool(counts["error"])


if __name__ == "__main__":
    raise SystemExit(main())
