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

    page.emulate_media(color_scheme="dark")
    go(base)
    assert page.locator("html").get_attribute("data-theme") == "dark"
    page.click(".theme-switch")
    page.reload()
    assert page.locator("html").get_attribute("data-theme") == "light"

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
        if route.startswith("projetos/"):
            assert page.locator("#roteiro ol li").count() == 3
            assert page.locator("main[data-project] h1").is_visible()
            assert page.locator("#project-progress input").is_visible()
            assert page.locator(".card-link").get_attribute("href").endswith(
                "#" + page.get_attribute("main", "data-project"))
        if route.startswith("percursos/"):
            items = page.locator(".practice-library li[id]")
            assert items.count() == (31 if "negocios" in route else 30)
            assert items.locator("a.practice-card-link").count() == items.count()
            assert items.locator("input[type=checkbox]").count() == items.count()
            assert items.evaluate_all("els => els.every(el => el.querySelector('a').protocol === 'https:')")
            assert page.locator(".study-plan > li").count() == 3
            page.click(".start")
            page.check('[id$="-primeira-pratica"] input')
            assert page.is_checked("#etapa-1 input")
            assert "1 de 3" in page.inner_text(".plan-progress")
            assert "0 de " in page.inner_text(".practice-progress-text")
            go(base)
            resume = page.locator(".study-resume a").first
            assert resume.bounding_box()["y"] < 400
            assert resume.get_attribute("href").endswith(route + "#etapa-2"), route
            resume.click()
            for n in (2, 3):
                page.click(f"#etapa-{n} a")
                assert page.input_value("#language") == "Português"
                assert page.locator("#results > li:target:visible").count() == 1
                if n == 3:
                    assert page.locator("#results li:target .study-finish").is_visible()
                page.click("#results li:target .plan-back")
                assert page.url.endswith(route + f"#etapa-{n}")
                page.check(f"#etapa-{n} input")
            page.reload()
            assert "3 de 3" in page.inner_text(".plan-progress")
            go(base)
            suggested = page.locator(".study-suggestion a").get_attribute("href")
            assert "/projetos/" in suggested and "3 de 3" in page.inner_text(".study-suggestion")
            go(base + route)
            page.uncheck("#etapa-1 input")
            assert not page.is_checked('[id$="-primeira-pratica"] input')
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
    page.wait_for_function("!document.getElementById('filters').dataset.pending")
    assert page.locator("#results > li:visible").count() == 3
    assert "q=MIT" in page.url
    # Edição: ocultar encerradas e filtrar só encerradas, ambos preservados no URL.
    go(cat)
    closed = page.evaluate("resources.filter(r => r.edition === 'encerrada').length")
    assert closed > 0
    if not page.locator("#edition").is_visible():
        page.click("#extra-filters summary")
    page.select_option("#edition", value="ocultar-encerradas")
    assert "edicao=ocultar-encerradas" in page.url
    assert page.evaluate("resources.filter(r => !r.failed.length).length") == 219 - closed
    assert page.locator("#results > li:visible").count() == 12
    page.reload()
    assert page.input_value("#edition") == "ocultar-encerradas"
    assert page.evaluate("resources.filter(r => !r.failed.length).length") == 219 - closed
    go(cat + "?edicao=encerrada")
    assert page.evaluate("resources.filter(r => !r.failed.length).length") == closed
    go(cat + "?acesso=Turma%20encerrada")
    assert page.input_value("#edition") == "encerrada"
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
    assert "instituição" in page.inner_text("#harvard-ai .step-preview")
    page.click("#harvard-ai .study-next a")
    assert page.locator("#cs221").is_visible() and page.url.endswith("#cs221")
    page.go_back()
    assert "instituicao=harvard" in page.url and page.url.endswith("#harvard-ai")
    go(cat + "?idioma=Portugu%C3%AAs&nivel=Iniciante#enap-python")
    page.click("#enap-python .study-next summary")
    assert "nível" in page.inner_text("#enap-python .step-preview strong")
    page.click("#enap-python .study-next a")
    assert page.url.endswith("#enap-ml") and page.input_value("#language") == "Português"
    assert page.input_value("#level") == ""
    page.go_back()
    assert page.input_value("#level") == "Iniciante"
    go(cat + "#usp-pln")
    page.click("#usp-pln summary")
    page.click("#usp-pln .study-next a")
    assert "/pt/" in page.locator("#huggingface-transformers h2 a").get_attribute("href")
    assert page.input_value("#language") == "Português"
    go(base + "#projetos")
    assert page.locator("#projetos .project-feature").count() == 4
    for profile, count in [("usuario-de-ia", 5), ("desenvolvedor-com-ia", 9),
                           ("expert-em-ia", 13), ("ia-for-business", 8)]:
        page.select_option("#project-profile", profile)
        assert page.locator("#project-list article:visible").count() == 1
        assert page.locator("#project-list a:visible").count() == count
    page.select_option("#project-profile", "")
    page.locator("#projetos .project-feature").first.click()
    assert page.url == base + "projetos/revisar-resumo-com-fontes/"
    page.check("#project-progress input")
    page.reload()
    assert page.is_checked("#project-progress input")
    page.click(".card-link")
    assert page.locator('#biblioteca a[href*="/projetos/revisar-resumo-com-fontes/"]').count() == 1
    assert page.locator("#results > li:target .study-finish").is_visible()
    go(cat + "?idioma=Portugu%C3%AAs#mit-6s191")
    assert page.locator("#show-card").is_visible()
    page.click("#show-card")
    assert page.locator("#mit-6s191").is_visible()
    go(cat + "#microsoft-priorizar-agentes")
    page.wait_for_function("document.querySelector('#microsoft-priorizar-agentes').getBoundingClientRect().top < innerHeight")
    practice = base + "percursos/ia-para-negocios/#google-pair-planilhas"
    go(practice)
    checkbox = page.locator("#google-pair-planilhas input[type=checkbox]")
    checkbox.check()
    assert "1 de 31" in page.locator(".practice-progress-text").inner_text()
    page.click("#google-pair-planilhas .practice-card-link")
    assert "perfil=ia-for-business" in page.url and page.url.endswith("#google-pair-planilhas")
    done = page.locator("#google-pair-planilhas .study-actions button:last-child")
    assert done.get_attribute("aria-pressed") == "true"
    done.click()
    page.click("#profile-return")
    assert page.url == practice and not checkbox.is_checked()
    assert "0 de 31" in page.locator(".practice-progress-text").inner_text()
    go(base + "percursos/programacao-com-ia/#materiais")
    go(base)
    assert page.locator('.study-resume a[href*="programacao-com-ia/#materiais"]').count()
    page.click('.study-resume a[href$="#biblioteca"]')
    assert page.locator("#biblioteca[open]").count()
    assert page.locator('#biblioteca a[href$="#harvard-ai"]').count() >= 2
    assert page.locator('#biblioteca li a[href*="#etapa-"]').count() == 8
    page.once("dialog", lambda dialog: dialog.accept())
    page.click("#biblioteca > button")
    page.reload()
    assert not page.locator('#biblioteca a').count()
    go(base + "percursos/ia-para-iniciantes/")
    assert "0 de 3" in page.inner_text(".plan-progress")
    go(cat + "#enap-python")
    page.click("#enap-python .study-actions button:last-child")
    go(base)
    assert page.locator(".study-suggestion a").get_attribute("href").endswith("#enap-ml")
    page.click(".study-suggestion a")
    page.click("#enap-ml .study-actions button:last-child")
    go(base)
    page.click(".study-suggestion a")
    assert page.url == base + "projetos/comparar-previsoes-em-python/"
    page.check("#project-progress input")
    go(base)
    assert page.locator(".study-suggestion a").get_attribute("href").endswith("/projetos/erros-de-classificacao/")
    assert "Medir erros de classificação" in page.inner_text(".study-suggestion")
    assert not errors, errors
    page.close()
    print(f"{width}px · {len(ROUTES)} páginas, 13 seleções, paginação, navegação e biblioteca OK")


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
            assert page.locator("#results .study-finish").count() == 26
            page.goto(base + "#projetos")
            assert page.locator("#projetos .project-feature").count() == 4
            page.locator("#projetos .project-feature").first.click()
            assert page.is_visible("#roteiro") and page.is_visible(".card-link")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.goto(base + "percursos/ia-para-negocios/")
            assert page.locator(".study-plan > li").count() == 3
            assert page.locator(".practice-card-link").count() == 31
            assert page.locator(".practice-library li > a:first-child").first.get_attribute("href").startswith("https://")
            fallback = browser.new_page()
            fallback.add_init_script("Object.defineProperty(window, 'localStorage', {get(){throw new Error('blocked')}})")
            fallback.goto(base + "percursos/ia-para-negocios/#google-pair-planilhas")
            fallback.check("#google-pair-planilhas input[type=checkbox]")
            assert fallback.locator(".practice-progress-note").is_visible()
            assert "1 de 31" in fallback.locator(".practice-progress-text").inner_text()
            browser.close()
            print("320px sem JS · catálogo e navegação disponíveis")
        http.shutdown()


if __name__ == "__main__":
    test_navegacao()
