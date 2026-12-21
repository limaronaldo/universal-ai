"""Check public guide links. Run from the repository root with python3 scripts/check_links.py."""

import argparse
import hashlib
import re
import errno
import json
import socket
import ssl
import time
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from html.parser import HTMLParser
from http.client import HTTPException
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, unquote, urldefrag, urlsplit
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
        self.in_plan = False
        self.profiles = {}
        self.project_links = {}
        self.group = None
        self.indexed_projects = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        # Continue monitorando fontes em recuperação sem usá-las como destino principal.
        if attrs.get("data-original"):
            self.links.add(attrs["data-original"])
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
        if tag == "ol" and "study-plan" in classes:
            self.in_plan = True
        if tag == "article" and "study-resource" in classes:
            self.resources.append(target)
            self.entry = target
        elif tag == "li" and target and not self.in_plan:
            self.entry = target
            if "data-percursos" in attrs:
                self.profiles[target] = set(attrs["data-percursos"].split())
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
        if tag == "article":
            self.group = attrs.get("data-profile")
        if tag == "a" and "href" in attrs:
            if "project-page" in classes and self.entry:
                self.project_links[self.entry] = attrs["href"]
            if self.group and attrs["href"].startswith("projetos/"):
                self.indexed_projects.add((attrs["href"], self.group))
            self.links.add(attrs["href"] or "")

    def handle_data(self, data):
        if self.in_json:
            self.structured.append(data)
        if self.entry and self.reading_info:
            self.entries[self.entry]["info"] += data

    def handle_endtag(self, tag):
        if tag == "ol":
            self.in_plan = False
        if tag == "details":
            self.in_step = False
        if tag == "script":
            self.in_json = False
        if tag == "p":
            self.reading_info = False
        if tag == "article":
            self.group = None
        if tag in ("li", "article"):
            self.entry = None


def same_card(guide, catalog):
    """Compara endereço, idioma, nível e acesso. Só o catálogo traz, no fim, a duração declarada pela fonte."""
    if not guide or not catalog:
        return guide == catalog
    return guide["url"] == catalog["url"] and guide["info"].split(" · ") == catalog["info"].split(" · ")[:3]


def check_metadata(root, pages):
    results = []
    expected = {}
    catalog = pages[root / "catalogo.html"]
    for path, page in pages.items():
        name = path.relative_to(root).as_posix()
        url = SITE + name.removesuffix("index.html")
        if 'noindex' not in page.meta.get('robots','').lower().replace(' ','').split(','):
            expected[url] = page.reviewed
        if page.canonicals != [url] or page.meta.get("og:url") != url:
            results.append(("error", f"{name} (canônica ou og:url diferente de {url})"))
        if page.headings != 1 or not all(page.meta.get(k) for k in ("description", "og:title", "og:description")):
            results.append(("error", f"{name} (verifique o H1 e os metadados de descrição e título)"))
        image = page.meta.get("og:image") or ""
        if not image.startswith(SITE) or not (root / image.removeprefix(SITE)).is_file():
            results.append(("error", f"{name} (imagem de compartilhamento ausente)"))
        if name.startswith("projetos/"):
            route = name.removesuffix("index.html")
            key = next((key for key, href in catalog.project_links.items() if href == route), None)
            if (not key or f"../../catalogo.html?q=projetos#{key}" not in page.links
                    or catalog.entries[key]["url"] not in page.links):
                results.append(("error", f"{name} (confira a ficha e a fonte do projeto)"))
        if name.startswith("percursos/"):
            links = [urlsplit(link) for link in page.links if "etapa=" in link]
            if len(links) != 2 or not {"etapa-1", "etapa-2", "etapa-3"} <= page.targets:
                results.append(("error", f"{name} (confira as três etapas do plano)"))
            for link in links:
                options = parse_qs(link.query)
                key = link.fragment
                if (options.get("perfil", [""])[0] not in catalog.profiles.get(key, set())
                        or "Português" not in catalog.entries[key]["info"]
                        or (options.get("etapa") == ["3"] and catalog.next_steps.get(key) != [None])):
                    results.append(("error", f"{name} (confira o material do plano em português, #{key})"))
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
                    if not same_card(page.entries.get(resource), catalog.entries.get(resource)):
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
            results.append(("error", "sitemap.xml (esperada uma entrada por URL canônica indexável)"))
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


def check_paths(catalog, home):
    """Seguir cada recomendação até um projeto, mesmo sem JavaScript."""
    projects = {(key, profile) for key, choices in catalog.next_steps.items() if choices == [None]
                for profile in catalog.profiles.get(key, set())}
    by_url = {url: key for key, url in catalog.project_links.items()}
    if len(by_url) != len(catalog.project_links) or set(by_url.values()) != {key for key, _ in projects}:
        return [("error", "catalogo.html (cada projeto precisa de um endereço próprio)")]
    indexed = {(by_url.get(url, url), profile) for url, profile in home.indexed_projects}
    if projects != indexed:
        return [("error", f"index.html (projetos divergentes do catálogo: {sorted(projects ^ indexed)})")]
    languages, levels = {}, {}
    for key, entry in catalog.entries.items():
        parts = entry["info"].split(" · ")
        if len(parts) < 3 or not catalog.profiles.get(key):
            return [("error", f"catalogo.html (metadados incompletos em #{key})")]
        languages[key] = set(parts[0].split(", "))
        levels[key] = parts[1]
    for start in catalog.entries:
        seen = set()
        current = start
        common_languages = languages[start].copy()
        common_profiles = catalog.profiles[start].copy()
        while current is not None:
            if current in seen:
                return [("error", f"catalogo.html (ciclo de recomendações em #{current})")]
            seen.add(current)
            choices = catalog.next_steps.get(current, [])
            if len(choices) != 1:
                return [("error", f"catalogo.html (confira o próximo passo ou projeto de #{current})")]
            target = choices[0]
            if target is None:
                break
            if target not in catalog.entries:
                return [("error", f"catalogo.html (destino ausente de #{current} para #{target})")]
            common_languages &= languages[target]
            common_profiles &= catalog.profiles[target]
            if (not common_languages or not common_profiles
                    or ("Português" in languages[start] and "Português" not in common_languages)
                    or (levels[current] == "Iniciante" and levels[target] == "Avançado")):
                return [("error", f"catalogo.html (idioma, nível ou percurso incompatível de #{start} até #{target})")]
            current = target
    return []


def reviewed(url, field, code, detail, checks):
    """Uma revisão tem prazo e só vale para a mesma URL e o mesmo sintoma."""
    record = checks.get(url)
    if not record or code not in record.get(field, []):
        return None
    days = (date.today() - date.fromisoformat(record["data"])).days
    if 0 <= days < (30 if field == "http" else 7):
        return "reviewed", f'{url} ({detail}, {record["data"]}) {record["resultado"]}'
    return None


def http_issue(url, status, checks):
    if status in (404, 410):
        return "error", f"{url} (HTTP {status})"
    if status in (202, 403):
        review = reviewed(url, "http", status, f"HTTP {status}", checks)
        if review:
            return review
    return "warning", f"{url} (HTTP {status}, revisar acesso)"


def network_issue(error):
    reason = error.reason if isinstance(error, URLError) else error
    if isinstance(reason, OSError) and reason.errno in (errno.ENETUNREACH, errno.EHOSTUNREACH):
        return "rede-indisponivel"
    if isinstance(reason, TimeoutError):
        return "timeout"
    if isinstance(reason, ConnectionResetError):
        return "reset"
    if isinstance(reason, socket.gaierror) and reason.errno == socket.EAI_AGAIN:
        return "dns-temporario"
    if isinstance(reason, ssl.SSLCertVerificationError) and reason.verify_code == 20:
        return "tls-emissor-ausente"
    return None


def check_remote(url, fragments, checks, attempts=None):
    for attempt, timeout in enumerate((10, 15, 25)):
        if attempts is not None:
            attempts.append({"timeout": timeout})
        if attempt:
            time.sleep((0, 2, 6)[attempt])
        try:
            result = fetch_remote(url, fragments, checks, timeout=timeout, metadata=attempts[-1] if attempts else None)
            if attempts is not None:
                attempts[-1]["resultado"] = [level for level, _ in result] or ["ok"]
            return result
        except HTTPError as error:
            error.close()
            if attempts is not None:
                attempts[-1]["http"] = error.code
            if attempt < 2 and error.code in (408, 500, 502, 503, 504):
                continue
            return [http_issue(url, error.code, checks)]
        # Resposta truncada, cabeçalho inválido ou codificação desconhecida
        # ficam inconclusivos naquela URL, sem interromper as demais.
        except (URLError, OSError, ValueError, HTTPException, LookupError) as error:
            fault = network_issue(error)
            if attempts is not None:
                attempts[-1]["falha"] = fault or type(error).__name__
            if attempt < 2 and fault in ("timeout", "reset", "dns-temporario", "rede-indisponivel"):
                continue
            if fault:
                review = reviewed(url, "rede", fault, str(error), checks)
                if review:
                    return [review]
            return [("warning", f"{url} (verificação inconclusiva: {error})")]


def editorial_signals(data):
    # Uma amostra HTML pode ser parcial. Estes sinais nunca redefinem o acesso da ficha.
    raw = data.decode("utf-8", "replace").lower()
    raw = re.sub(r"<(script|style)\b.*?</\1>", " ", raw, flags=re.S)
    body = " ".join(re.sub(r"<[^>]+>", " ", raw).split())
    edition = re.search(r"\b(?:fall|spring|winter|summer|outono|primavera|semestre|otoño|edição|edition) (?:de )?20\d\d\b", body)
    flags = {}
    heading = re.search(r"<h1\b[^>]*>(.*?)</h1>", raw, re.S)
    if heading:
        clean = " ".join(re.sub(r"<[^>]*>", " ", heading.group(1)).split())
        if clean:
            flags["cabecalho"] = hashlib.sha256(clean.encode()).hexdigest()[:20]
    if edition:
        flags["edicao"] = edition.group()
    if re.search(r"\b(?:tuition required|subscription required|paid access only|paid subscription|assinatura paga|suscripción obligatoria|assinatura obrigatória|solo de pago|payment required)\b", body):
        flags["acesso"] = "pagamento"
    elif re.search(r"\b(?:free access|free course|curso gratuito|acesso gratuito|acceso gratuito|audit for free)\b", body):
        flags["acesso"] = "gratuito"
    if re.search(r"\b(?:course no longer available|course has been removed|curso indisponível|curso no disponible|enrollment closed|inscrições encerradas)\b", body):
        flags["situacao"] = "oferta"
    if re.search(r"\b(?:syllabus|lecture notes|course materials|plano de ensino|materiales del curso)\b", body):
        flags["tipo"] = "disciplina"
    elif re.search(r"\b(?:course catalog|browse courses|all courses|catálogo de cursos|todos los cursos)\b", body):
        flags["tipo"] = "portal"
    return flags


def content_alert(final, data):
    title = re.search(rb"<title[^>]*>(.*?)</title>", data, re.I | re.S)
    text = " ".join(title[1].decode("utf-8", "replace").lower().split()) if title else ""
    if re.search(r"page not found|404 not found|página não encontrada|content (removed|unavailable)|course not found|página no encontrada", text):
        return "possível remoção"
    if re.search(r"access denied|just a moment|verify you are human|attention required|acesso negado|request blocked", text):
        return "possível bloqueio"
    if re.search(r"^(log ?in|sign in|entrar|iniciar sesi[oó]n)(?:$| [|–—:-])",text) or re.search(r"/(?:login|signin|sign-in)/?$",urlsplit(final).path,re.I):
        return "possível exigência de login"
    if not data.strip():
        return "página vazia"


def fetch_remote(url, fragments, checks, timeout, metadata=None):
    results = []
    request = Request(url, headers={"User-Agent": "Universal-AI-Link-Checker/1.0"})
    with urlopen(request, timeout=timeout) as response:
        final = response.geturl()
        if final != url:
            results.append(("notice", f"{url} → {final} (redirecionamento)"))
        if response.status != 200:
            results.append(http_issue(url, response.status, checks))
        elif response.headers.get_content_type() == "text/html":
            anchors = {unquote(f) for f in fragments if f and not f.startswith(("/", ":~:"))}
            if anchors or metadata is not None:
                data = response.read(2_000_000 if anchors else 65536)
                if metadata is not None:
                    metadata["editorial"] = editorial_signals(data[:65536])
                alert = content_alert(final, data[:65536])
                if alert:
                    results.append(("warning", f"{url} ({alert} em resposta HTML 200; conferir conteúdo)"))
                    if metadata is not None:
                        metadata["conteudo"] = alert
                title = re.search(rb"<title[^>]*>(.*?)</title>", data[:65536], re.I | re.S)
                if metadata is not None and title:
                    metadata["titulo_id"] = hashlib.sha256(b" ".join(title[1].lower().split())).hexdigest()[:20]
            if anchors:
                page = Page()
                page.feed(data.decode(response.headers.get_content_charset() or "utf-8", "replace"))
                for anchor in sorted(anchors - page.targets):
                    results.append(("warning", f"{url}#{anchor} (âncora não encontrada no HTML recebido; conferir no navegador)"))
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--local-only", action="store_true")
    parser.add_argument("--history", type=Path, help="Salva as tentativas por URL em JSON")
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
    for item in json.loads((root / "dados/apoios.json").read_text(encoding="utf-8")):
        if urlsplit(item["url"]).scheme != "https":
            parser.error("Use HTTPS nas leituras complementares")
        remote.setdefault(item["url"], set())
    results = check_local(root, pages, remote)
    results.extend(check_metadata(root, pages))
    results.extend(check_paths(pages[root / "catalogo.html"], pages[root / "index.html"]))
    checks = json.loads((root / "scripts/verificacoes.json").read_text(encoding="utf-8"))
    if not args.local_only:
        history = {url: [] for url in remote}
        with ThreadPoolExecutor(max_workers=8) as pool:
            for group in pool.map(lambda url: check_remote(url, remote[url], checks, history[url]), remote):
                results.extend(group)
        if args.history:
            report = {"data": date.today().isoformat(), "tentativas": history}
            args.history.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    counts = Counter(level for level, _ in results)
    for level, message in sorted(results):
        print(f"{level.upper()}: {message}")
    print(f"{len(pages)} páginas; {len(remote)} URLs externas "
          f"({'somente inventário' if args.local_only else 'verificadas'}); "
          f"{counts['error']} erros; {counts['warning']} inconclusivas; {counts['reviewed']} revisadas manualmente; {counts['notice']} redirecionamentos.")
    return bool(counts["error"])


if __name__ == "__main__":
    raise SystemExit(main())
