"""Integração do catálogo no Chromium. Requer Playwright, sem alterações no servidor."""
import json
import os
import re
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
KEY = "universal-ai.estudo.v1"
NOTE = "#biblioteca > p[role=status]"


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


def stored(page, suffix=""):
    return page.evaluate("key => localStorage.getItem(key)", KEY + suffix)


def store(page, value, suffix=""):
    page.evaluate("([key, value]) => localStorage.setItem(key, value)", [KEY + suffix, value])
    page.reload()


def favorites(page):
    return json.loads(stored(page))["favorites"]


def restore(page, files, expected, accept=None, button=False):
    """Envie um arquivo à biblioteca e espere a mensagem que encerra a leitura."""
    if accept is not None:
        page.once("dialog", lambda dialog: dialog.accept() if accept else dialog.dismiss())
    if button:
        with page.expect_file_chooser() as chooser:
            page.click("#import-study")
        chooser.value.set_files(files)
    else:
        page.set_input_files("#import-study-file", files)
    page.wait_for_function("([sel, text]) => document.querySelector(sel).textContent.includes(text)",
                           arg=[NOTE, expected])


def as_file(data):
    content = data if isinstance(data, bytes) else json.dumps(data).encode()
    return dict(name="estudo.json", mimeType="application/json", buffer=content)


def check_unreadable(browser, cat):
    """Conteúdo ilegível é guardado à parte antes de ser sobrescrito."""
    page = browser.new_page()
    page.goto(cat + "?instituicao=harvard")
    assert page.locator("#export-study").is_disabled()
    store(page, "{quebrado")
    assert stored(page, ".ilegivel") == "{quebrado"
    # A biblioteca se abre sozinha para o aviso não passar despercebido.
    assert "ilegíveis" in page.inner_text("#biblioteca[open] .study-warning")
    page.click("#harvard-ai .study-actions button:first-child")
    assert favorites(page) == ["harvard-ai"]
    # Uma segunda corrupção não substitui a primeira cópia.
    store(page, "{outra")
    assert stored(page, ".ilegivel") == "{quebrado"
    page.once("dialog", lambda dialog: dialog.accept())
    page.click("#biblioteca > button")
    assert stored(page) is None and stored(page, ".ilegivel") is None
    assert page.locator("#biblioteca .study-warning").is_hidden()
    # Conteúdo que não é objeto ou passa do limite também é guardado.
    store(page, "[1]")
    assert stored(page, ".ilegivel") == "[1]"
    page.click("#biblioteca .study-warning button")
    assert stored(page, ".ilegivel") is None
    large = json.dumps({"favorites": ["a" * 160000]})
    store(page, large)
    assert stored(page, ".ilegivel") == large
    # O aviso pode ser dispensado sem apagar o que foi estudado depois.
    page.click("#harvard-ai .study-actions button:first-child")
    page.click("#biblioteca .study-warning button")
    assert stored(page, ".ilegivel") is None and favorites(page) == ["harvard-ai"]
    assert page.locator("#biblioteca .study-warning").is_hidden()
    assert page.locator("#biblioteca > summary:focus").count()
    page.close()


def check_sem_copia(browser, cat):
    """Sem espaço para a cópia, o conteúdo ilegível não é sobrescrito."""
    page = browser.new_page()
    page.add_init_script("""const set = Storage.prototype.setItem;
        Storage.prototype.setItem = function (name, value) {
            if (name.endsWith('.ilegivel')) throw new Error('cota');
            return set.call(this, name, value);
        };""")
    page.goto(cat + "?instituicao=harvard")
    store(page, "{quebrado")
    page.click("#harvard-ai .study-actions button:first-child")
    assert page.locator('#harvard-ai button[aria-pressed="true"]').count() == 1
    assert stored(page) == "{quebrado"
    assert "valem só nesta página" in page.text_content(NOTE)
    page.click("#biblioteca > summary")
    page.once("dialog", lambda dialog: dialog.accept())
    page.click("#biblioteca > button")
    assert stored(page) is None
    page.click("#harvard-ai .study-actions button:first-child")
    assert favorites(page) == ["harvard-ai"]
    page.close()


def check_arquivo(browser, base):
    """Salvar a biblioteca em arquivo e restaurá-la em outro navegador."""
    cat = base + "catalogo.html"
    check_unreadable(browser, cat)
    check_sem_copia(browser, cat)
    source = browser.new_page()
    source.goto(cat + "?instituicao=harvard")
    source.click("#harvard-ai .study-actions button:first-child")
    source.click("#biblioteca > summary")
    with source.expect_download() as info:
        source.click("#export-study")
    download = info.value
    assert re.fullmatch(r"progresso-de-estudo-\d{4}-\d{2}-\d{2}\.json", download.suggested_filename)
    saved = json.loads(Path(download.path()).read_text(encoding="utf-8"))
    assert saved["formato"] == KEY and saved["dados"]["favorites"] == ["harvard-ai"]

    page = browser.new_page()
    page.set_default_timeout(5500)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(cat + "?instituicao=harvard")
    page.click("#harvard-python .study-actions button:first-child")
    store(page, "x", ".ilegivel")
    valid = {"favorites": ["cs221"]}
    for invalid in ({"x": 1}, b"{quebrado", {"formato": "outro", "dados": valid},
                    {"formato": KEY, "dados": valid, "enchimento": "x" * 400001}):
        restore(page, as_file(invalid), "Não foi possível")
        assert favorites(page) == ["harvard-python"]
    restore(page, download.path(), "cancelada", accept=False)
    assert favorites(page) == ["harvard-python"]
    # Um arquivo que não acrescenta nada não descarta a cópia ilegível.
    restore(page, as_file({"formato": KEY, "dados": {"favorites": ["nao-existe"]}}), "nada novo", accept=True)
    assert favorites(page) == ["harvard-python"] and stored(page, ".ilegivel") == "x"
    restore(page, download.path(), "1 item novo", accept=True, button=True)
    assert favorites(page) == ["harvard-python", "harvard-ai"]
    assert page.locator('#results button[aria-pressed="true"]').count() == 2
    assert stored(page, ".ilegivel") is None and page.locator("#biblioteca .study-warning").is_hidden()
    restore(page, download.path(), "nada novo", accept=True)
    # Um arquivo adulterado passa pela mesma validação dos dados locais.
    forged = {"formato": KEY, "dados": {
        "favorites": ["nao-existe", "cs221"], "done": "x", "projects": ["inventado"],
        "track": "ia-para-negocios", "section": 'x" onclick="alert(1)',
        "steps": ["ia-para-negocios/2", "x/9"],
        "recent": [{"id": "cs221", "title": "<img src=x onerror=alert(1)>"}]}}
    restore(page, as_file(forged), "3 itens novos", accept=True)
    state = json.loads(stored(page))
    assert state["favorites"] == ["harvard-python", "harvard-ai", "cs221"]
    assert state["steps"] == ["ia-para-negocios/2"] and state["done"] == [] and state["projects"] == []
    assert state["track"] == "ia-para-negocios" and state["section"] == ""
    title = page.evaluate("document.querySelector('#cs221 h2 a').textContent.trim().replace(/\\s*↗$/, '')")
    assert state["recent"] == [{"id": "cs221", "title": title}]
    # Com o armazenamento bloqueado, a restauração avisa que vale só nesta página.
    page.evaluate("() => { Storage.prototype.setItem = () => { throw new Error('bloqueado'); }; }")
    restore(page, as_file({"formato": KEY, "dados": {"favorites": ["mit-6s191"]}}), "só nesta página", accept=True)
    assert "mit-6s191" not in favorites(page)
    page.goto(base)
    assert "<img" not in page.inner_text(".study-resume") and not page.locator(".study-resume img").count()
    assert not errors, errors
    print("biblioteca · cópia de segurança, arquivo salvo e restauração OK")


def test_navegacao():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT))) as http:
        Thread(target=http.serve_forever, daemon=True).start()
        base = os.getenv("GUIDE_URL", f"http://127.0.0.1:{http.server_port}/")
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
            for width in (390, 1440):
                check_browser(browser, base, width)
            check_arquivo(browser, base)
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
