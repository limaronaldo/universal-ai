"""Integração do catálogo no Chromium. Requer Playwright, sem alterações no servidor."""
import os
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from xml.etree import ElementTree

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://limaronaldo.github.io/universal-ai/"
ROUTES = [item.text.removeprefix(SITE)
          for item in ElementTree.parse(ROOT / "sitemap.xml").findall(".//{*}loc")]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_browser(browser, base, width):
    page = browser.new_page(viewport=dict(width=width, height=844))
    page.set_default_timeout(5500)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    cat = base + "catalogo.html"

    def go(url):
        response = page.goto(url)
        if response:
            assert response.status == 200, url
        page.evaluate("document.fonts.ready")

    for route in ROUTES:
        go(base + route)
        assert page.locator("#site-links > a").count() == 5, route
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), route
        assert page.locator("link[rel=canonical]").get_attribute("href") == SITE + route
        if width <= 390:
            page.click(".site-toggle")
            assert page.locator("#site-links").is_visible()
            page.keyboard.press("Escape")
            assert page.locator("#site-links").is_hidden()
        if route.startswith(("percursos/", "temas/", "universidades/")):
            destination = page.locator('a[href*="catalogo.html?"]:not([href*="#"])').last
            expected = page.locator(".study-resource").evaluate_all("cards => cards.map(c => c.id)")
            go(destination.evaluate("link => link.href"))
            found = page.evaluate("resources.filter(r => !r.failed.length).map(r => r.node.id)")
            assert 0 < len(found) < 219 and set(expected) <= set(found), (route, len(found), set(expected)-set(found))

    go(cat)
    assert page.locator("#results > li[data-percursos] .study-next").count() == 219
    assert page.locator("#results > li:visible").count() == 12
    page.click("#more-results")
    assert page.locator("#results > li:visible").count() == 24
    page.click("#all-results")
    assert page.locator("#results > li:visible").count() == 219
    page.click("#refine")
    assert page.locator("#query:focus").count()
    page.fill("#query", "MIT")
    assert page.locator("#results > li:visible").count() == 3
    go(cat + "?instituicao=harvard")
    assert page.locator("#results > li:visible").count() == 4
    page.click("#harvard-ai .study-actions button:first-child")
    page.click("#harvard-ai .study-actions button:last-child")
    page.reload()
    assert page.locator('#harvard-ai button[aria-pressed="true"]').count() == 2
    page.click("#harvard-ai .reference a:last-of-type")
    page.click("#harvard-ai .resource-card")
    assert "instituicao=harvard" in page.url and page.url.endswith("#harvard-ai")
    page.click("#harvard-ai .study-next summary")
    page.click("#harvard-ai .study-next a")
    assert page.locator("#cs221").is_visible() and page.url.endswith("#cs221")
    page.go_back()
    assert "instituicao=harvard" in page.url and page.url.endswith("#harvard-ai")
    go(cat + "?idioma=Portugu%C3%AAs#mit-6s191")
    assert page.locator("#show-card").is_visible()
    page.click("#show-card")
    assert page.locator("#mit-6s191").is_visible()
    go(cat + "#microsoft-priorizar-agentes")
    page.wait_for_function("document.querySelector('#microsoft-priorizar-agentes').getBoundingClientRect().top < innerHeight")
    go(base + "percursos/programacao-com-ia/#materiais")
    go(base)
    assert page.locator('.study-resume a[href*="programacao-com-ia/#materiais"]').count()
    page.click('.study-resume a[href$="#biblioteca"]')
    assert page.locator("#biblioteca[open]").count()
    assert page.locator('#biblioteca a[href$="#harvard-ai"]').count() >= 2
    page.once("dialog", lambda dialog: dialog.accept())
    page.click("#biblioteca > button")
    page.reload()
    assert not page.locator('#biblioteca a').count()
    assert not errors, errors
    page.close()
    print(f"{width}px · 16 páginas, 13 seleções, paginação, navegação e biblioteca OK")


def test_navegacao():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT))) as http:
        Thread(target=http.serve_forever, daemon=True).start()
        base = os.getenv("GUIDE_URL", f"http://127.0.0.1:{http.server_port}/")
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
            for width in (390, 1440):
                check_browser(browser, base, width)
            page = browser.new_page(java_script_enabled=False, viewport=dict(width=320, height=740))
            page.goto(base + "catalogo.html")
            assert page.locator("#results > li:visible").count() == 219
            assert page.locator("#site-links").is_visible()
            assert page.locator("#results .study-next").count() == 219
            browser.close()
            print("320px sem JS · catálogo e navegação disponíveis")
        http.shutdown()


if __name__ == "__main__":
    test_navegacao()
