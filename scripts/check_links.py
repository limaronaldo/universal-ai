"""Check public guide links. Run from the repository root with python3 scripts/check_links.py."""

import argparse
import json
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urldefrag, urlsplit
from urllib.request import Request, urlopen

SITE = "https://limaronaldo.github.io/universal-ai/"
SITEMAP_NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.targets = set()
        self.links = set()
        self.meta = {}
        self.canonicals = []
        self.structured = []
        self.resources = []
        self.entries = {}
        self.entry = None
        self.reading_info = False
        self.reviewed = None
        self.in_json = False
        self.headings = 0
        self.practice_links = {}
        self.next_steps = {}
        self.in_step = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "meta":
            self.meta[attrs.get("name") or attrs.get("property")] = attrs.get("content")
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))
        if tag == "h1":
            self.headings += 1
        if tag == "script":
            self.in_json = attrs.get("type") == "application/ld+json"
        target = attrs.get("id") or (tag == "a" and attrs.get("name"))
        if target:
            self.targets.add(target)
        classes = (attrs.get("class") or "").split()
        if tag == "article" and "study-resource" in classes:
            self.resources.append(target)
            self.entry = target
        elif tag == "li" and target:
            self.entry = target
        if tag == "a" and self.entry and "practice-card-link" in classes:
            self.practice_links[self.entry] = attrs.get("href", "")
        if tag == "details" and "study-next" in classes and self.entry:
            self.in_step = True
            self.next_steps[self.entry] = []
        if self.in_step and self.entry:
            if tag == "a" and attrs.get("href", "").startswith("#"):
                self.next_steps[self.entry].append(attrs["href"][1:])
            if tag == "p" and "study-finish" in classes:
                self.next_steps[self.entry].append(None)
        if tag == "time" and "data-revision" in attrs:
            self.reviewed = attrs.get("datetime")
        if self.entry:
            record = self.entries.setdefault(self.entry, {"url": None, "info": ""})
            if tag == "a" and not record["url"]:
                record["url"] = attrs.get("href")
            if tag == "p" and ("meta" in classes or "resource-info" in classes):
                self.reading_info = True
        if tag == "a" and "href" in attrs:
            self.links.add(attrs["href"] or "")

    def handle_data(self, data):
        if self.in_json:
            self.structured.append(data)
        if self.entry and self.reading_info:
            self.entries[self.entry]["info"] += data

    def handle_endtag(self, tag):
        if tag == "details":
            self.in_step = False
        if tag == "script":
            self.in_json = False
        if tag == "p":
            self.reading_info = False
        if tag in ("li", "article"):
            self.entry = None


def check_metadata(root, pages):
    results = []
    expected = {}
    catalog = pages[root / "catalogo.html"]
    for path, page in pages.items():
        name = path.relative_to(root).as_posix()
        url = SITE + name.removesuffix("index.html")
        expected[url] = page.reviewed
        if page.canonicals != [url] or page.meta.get("og:url") != url:
            results.append(("error", f"{name} (canônica ou og:url diferente de {url})"))
        if page.headings != 1 or not all(page.meta.get(k) for k in ("description", "og:title", "og:description")):
            results.append(("error", f"{name} (verifique o H1 e os metadados de descrição e título)"))
        image = page.meta.get("og:image") or ""
        if not image.startswith(SITE) or not (root / image.removeprefix(SITE)).is_file():
            results.append(("error", f"{name} (imagem de compartilhamento ausente)"))
        if name.startswith("percursos/"):
            for resource, entry in page.entries.items():
                target = catalog.entries.get(resource)
                back = page.practice_links.get(resource, "")
                if (not target or target["url"] != entry["url"]
                        or not back.startswith("../../catalogo.html?perfil=")
                        or not back.endswith("#" + resource)):
                    results.append(("error", f"{name} (confira a fonte e a ficha de {resource})"))
        try:
            graph = json.loads("".join(page.structured))["@graph"]
            current = next((node for node in graph if node.get("@id") == url + "#pagina" and node.get("url") == url), None)
            if current is None:
                results.append(("error", f"{name} (página ausente no JSON-LD)"))
            elif not page.reviewed or current.get("dateModified") != page.reviewed:
                results.append(("error", f"{name} (data visível e dateModified devem coincidir)"))
            elif name.startswith(("universidades/", "temas/")):
                items = current["mainEntity"]["itemListElement"]
                if (not items or len(items) != len(page.resources)
                        or any(item["position"] != i or item["url"] != page.entries[page.resources[i-1]]["url"]
                               for i, item in enumerate(items, 1))):
                    results.append(("error", f"{name} (confira a lista de materiais no JSON-LD)"))
                route = name.removesuffix("index.html")
                if route not in pages[root / "index.html"].links:
                    results.append(("error", f"{name} (guia ausente na página inicial)"))
                for resource in page.resources:
                    if page.entries.get(resource) != catalog.entries.get(resource):
                        results.append(("error", f"{name} (URL, idioma, nível ou acesso diferente do catálogo em {resource})"))
                    if (not resource or f"../../catalogo.html#{resource}" not in page.links
                            or f"{route}#{resource}" not in pages[root / "catalogo.html"].links):
                        results.append(("error", f"{name} (confira ida e volta da ficha {resource})"))
        except (ValueError, KeyError, TypeError, AttributeError):
            results.append(("error", f"{name} (JSON-LD inválido ou ausente)"))
    try:
        xml = ET.parse(root / "sitemap.xml").getroot()
        if xml.tag != SITEMAP_NS + "urlset":
            raise ValueError("namespace ou raiz incorreta")
        urls = []
        for node in xml:
            if node.tag != SITEMAP_NS + "url" or len(node.findall(SITEMAP_NS + "loc")) != 1:
                raise ValueError("entrada inválida")
            url = node.findtext(SITEMAP_NS + "loc")
            urls.append(url)
            updated = node.findtext(SITEMAP_NS + "lastmod", "")
            stamp = date.fromisoformat(updated)
            if stamp > date.today() or stamp.isoformat() != updated or (expected.get(url) and expected[url] != updated):
                results.append(("error", f"sitemap.xml (confira lastmod de {url})"))
        if len(urls) != len(expected) or set(urls) != set(expected):
            results.append(("error", "sitemap.xml (esperada uma entrada por URL canônica)"))
    except (ET.ParseError, OSError, ValueError) as error:
        results.append(("error", f"sitemap.xml ({error})"))
    return results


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


def check_paths(catalog):
    """Seguir cada recomendação até um projeto, mesmo sem JavaScript."""
    finished = set()
    for start in catalog.entries:
        seen = set()
        current = start
        while current is not None and current not in finished:
            if current in seen:
                return [("error", f"catalogo.html (ciclo de recomendações em #{current})")]
            seen.add(current)
            choices = catalog.next_steps.get(current, [])
            if len(choices) != 1:
                return [("error", f"catalogo.html (confira o próximo passo ou projeto de #{current})")]
            current = choices[0]
        finished.update(seen)
    return []


def http_issue(url, status, checks):
    # Somente a mesma resposta já revisada pode virar aviso informativo.
    if status in (404, 410):
        return "error", f"{url} (HTTP {status})"
    record = checks.get(url)
    if record and status in record["http"]:
        days = (date.today() - date.fromisoformat(record["data"])).days
        if 0 <= days < 30:
            return "reviewed", f'{url} (HTTP {status}, {record["data"]}) {record["resultado"]}'
    return "warning", f"{url} (HTTP {status}, revisar acesso)"


def check_remote(url, fragments, checks):
    results = []
    request = Request(url, headers={"User-Agent": "Universal-AI-Link-Checker/1.0"})
    try:
        with urlopen(request, timeout=15) as response:
            final = response.geturl()
            if final != url:
                results.append(("notice", f"{url} → {final} (redirecionamento)"))
            if response.status != 200:
                results.append(http_issue(url, response.status, checks))
            elif response.headers.get_content_type() == "text/html":
                anchors = {unquote(f) for f in fragments if f and not f.startswith(("/", ":~:"))}
                if anchors:
                    page = Page()
                    data = response.read(2_000_000)
                    page.feed(data.decode(response.headers.get_content_charset() or "utf-8", "replace"))
                    for anchor in sorted(anchors - page.targets):
                        results.append(("warning", f"{url}#{anchor} (âncora não encontrada no HTML recebido; conferir no navegador)"))
    except HTTPError as error:
        results.append(http_issue(url, error.code, checks))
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
            if path.parent == root and path.name.startswith("google") and not page.headings and not page.links:
                continue  # Arquivo de verificação de propriedade do Search Console.
            pages[path] = page
    if root / "index.html" not in pages:
        parser.error("execute na raiz do site, junto ao index.html")
    remote = defaultdict(set)
    results = check_local(root, pages, remote)
    results.extend(check_metadata(root, pages))
    results.extend(check_paths(pages[root / "catalogo.html"]))
    checks = json.loads((root / "scripts/verificacoes.json").read_text(encoding="utf-8"))
    if not args.local_only:
        with ThreadPoolExecutor(max_workers=8) as pool:
            for group in pool.map(lambda url: check_remote(url, remote[url], checks), remote):
                results.extend(group)
    counts = Counter(level for level, _ in results)
    for level, message in sorted(results):
        print(f"{level.upper()}: {message}")
    print(f"{len(pages)} páginas; {len(remote)} URLs externas "
          f"({'somente inventário' if args.local_only else 'verificadas'}); "
          f"{counts['error']} erros; {counts['warning']} inconclusivas; {counts['reviewed']} revisadas manualmente; {counts['notice']} redirecionamentos.")
    return bool(counts["error"])


if __name__ == "__main__":
    raise SystemExit(main())
