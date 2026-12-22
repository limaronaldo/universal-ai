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
STEPS = "#roteiro li[data-step] input[type=checkbox]"
FIRST = "google-gemini-notebook-citacoes"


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
            assert page.locator("#roteiro ol > li[data-step]").count() == 3
            assert page.locator("#roteiro li[data-step] .ready").count() == 3
            assert page.locator("main[data-project] h1").is_visible()
            assert page.locator(STEPS).count() == 3 and page.locator(STEPS).first.is_visible()
            assert page.locator(".card-link").get_attribute("href").endswith(
                "#" + page.get_attribute("main", "data-project"))
        if route.startswith("percursos/"):
            items = page.locator(".practice-library li[id]")
            assert items.count() == (31 if "negocios" in route else 30)
            assert items.locator("a.practice-card-link").count() == items.count()
            assert items.locator("input[type=checkbox]").count() == items.count()
            assert items.evaluate_all("els => els.every(el => el.querySelector('a').protocol === 'https:')")
            assert page.locator(".study-plan > li").count() == 5
            page.click(".start")
            page.check('[id$="-primeira-pratica"] input')
            assert page.is_checked("#etapa-1 input")
            assert "1 de 5" in page.inner_text(".plan-progress")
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
            assert "3 de 5" in page.inner_text(".plan-progress")
            go(base)
            suggested = page.locator(".study-suggestion a").get_attribute("href")
            assert suggested.endswith(route + "#etapa-4") and "3 de 5" in page.inner_text(".study-suggestion")
            go(base + route)
            page.check("#etapa-4 input")
            page.check("#etapa-5 input")
            page.reload()
            assert "Percurso concluído" in page.inner_text(".route-status")
            assert page.locator("progress").first.evaluate("p => p.value") == 5
            go(base)
            assert page.locator(".study-suggestion a").first.get_attribute("href").endswith(route + "#conclusao")
            go(base + route)
            page.uncheck("#etapa-1 input")
            assert not page.is_checked('[id$="-primeira-pratica"] input')
        if route.startswith(("percursos/", "temas/", "universidades/")):
            destination = page.locator('a[href*="catalogo.html?"]:not([href*="#"])').last
            expected = page.locator(".study-resource").evaluate_all("cards => cards.map(c => c.id)")
            go(destination.evaluate("link => link.href"))
            found = page.evaluate("Array.from(document.querySelectorAll('#results > li:not([data-filtered])')).map(r => r.id)")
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
    closed = page.evaluate("Array.from(document.querySelectorAll('#results > li')).filter(r=>r.dataset.edition==='encerrada'||r.dataset.editionEnd<new Date().toLocaleDateString('sv-SE')).length")
    assert closed > 0
    if not page.locator("#edition").is_visible():
        page.click("#extra-filters summary")
    page.select_option("#edition", value="ocultar-encerradas")
    assert "edicao=ocultar-encerradas" in page.url
    assert page.evaluate("Array.from(document.querySelectorAll('#results > li:not([data-filtered])')).length") == 219 - closed
    assert page.locator("#results > li:visible").count() == 12
    page.reload()
    assert page.input_value("#edition") == "ocultar-encerradas"
    assert page.evaluate("Array.from(document.querySelectorAll('#results > li:not([data-filtered])')).length") == 219 - closed
    go(cat + "?edicao=encerrada")
    assert page.evaluate("Array.from(document.querySelectorAll('#results > li:not([data-filtered])')).length") == closed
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
    finish(page)
    page.reload()
    assert page.locator(STEPS + ":checked").count() == 3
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
    assert page.locator('#biblioteca li a[href*="#etapa-"]').count() == 16
    page.once("dialog", lambda dialog: dialog.accept())
    page.click("#biblioteca > button")
    page.reload()
    assert not page.locator('#biblioteca a').count()
    go(base + "percursos/ia-para-iniciantes/")
    assert "0 de 5" in page.inner_text(".plan-progress")
    go(cat + "#enap-python")
    page.click("#enap-python .study-actions button:last-child")
    go(base)
    assert page.locator(".study-suggestion a").get_attribute("href").endswith("#enap-ml")
    page.click(".study-suggestion a")
    page.click("#enap-ml .study-actions button:last-child")
    go(base)
    page.click(".study-suggestion a")
    assert page.url == base + "projetos/comparar-previsoes-em-python/"
    finish(page)
    go(base)
    assert page.locator(".study-suggestion a").get_attribute("href").endswith("/projetos/erros-de-classificacao/")
    assert "Medir erros de classificação" in page.inner_text(".study-suggestion")
    assert not errors, errors
    page.close()
    print(f"{width}px · {len(ROUTES)} páginas, 13 seleções, paginação, navegação e biblioteca OK")


def answer(page, objetivo, trabalho, programa, idioma):
    """Responda as quatro perguntas de "Por onde começar?" e peça a sugestão."""
    for name, value in [("objetivo", objetivo), ("trabalho", trabalho), ("programa", programa), ("idioma", idioma)]:
        page.check(f'#start-form input[name="{name}"][value="{value}"]')
    page.click("#start-form button[type=submit]")
    assert page.evaluate("document.activeElement.id") == "start-result"


def check_comecar(browser, base, width):
    """Quatro respostas indicam um percurso e o primeiro passo, sem salvar nada."""
    page = browser.new_page(viewport=dict(width=width, height=844))
    page.set_default_timeout(5500)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base + "#percursos")
    part = lambda name: page.locator(f'#start-result [data-start="{name}"]')
    second = page.locator('#start-result [data-start="second"] a')
    shown = lambda *names: all(part(name).is_visible() for name in names)
    gone = lambda *names: all(part(name).is_hidden() for name in names)
    guide = page.locator("#por-onde-comecar")
    assert guide.is_visible() and guide.get_attribute("open") is None
    assert page.locator("#percursos .journey-option:visible").count() == 4
    # O teclado abre o bloco, marca uma opção e passa para a seguinte.
    page.focus("#por-onde-comecar > summary")
    page.keyboard.press("Enter")
    assert guide.get_attribute("open") is not None
    page.focus("#start-objetivo-usuario")
    page.keyboard.press("Space")
    page.keyboard.press("ArrowDown")
    assert page.is_checked("#start-objetivo-desenvolvedor")
    page.reload()
    page.click("#por-onde-comecar > summary")
    assert page.locator("#start-form fieldset").count() == 4
    assert page.locator("#start-form fieldset > legend:first-child").count() == 4
    assert page.locator("#start-form input[type=radio]:not([required])").count() == 0
    assert page.locator("#start-form input[type=radio]").count() == 15
    assert page.evaluate("""[...document.querySelectorAll('#start-form input')].every(input =>
        input.labels.length === 1 && input.labels[0].textContent.trim())""")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    # Sem respostas, o navegador aponta a primeira pergunta e nada aparece.
    page.click("#start-form button[type=submit]")
    assert page.locator("#start-result").is_hidden()
    assert page.evaluate("document.activeElement.name") == "objetivo"
    # O objetivo decide. Quem não programa e não precisa disso é avisado.
    answer(page, "usuario-de-ia", "usuario-de-ia", "nao", "pt")
    assert part("track").get_attribute("href").endswith("/percursos/ia-para-iniciantes/")
    assert part("track").inner_text().strip() == "Usuário de IA"
    assert part("practice").get_attribute("href").endswith("/percursos/ia-para-iniciantes/#usuario-de-ia-primeira-pratica")
    assert part("practice").inner_text().strip() == "Revisar um resumo · 30 min"
    assert shown("by-goal", "code-free") and gone("by-work", "by-default", "python", "second", "spanish")
    user_catalog = part("catalog").get_attribute("href")
    # Mudar uma resposta esconde a sugestão antiga.
    page.check('#start-form input[name="idioma"][value="en"]')
    assert page.locator("#start-result").is_hidden()
    # O percurso pede Python e a pessoa não programa: Python vem antes. O dia a dia vira segunda opção.
    answer(page, "expert-em-ia", "usuario-de-ia", "nao", "en")
    assert part("track").inner_text().strip() == "Expert em IA"
    assert part("practice").inner_text().strip() == "Comparar previsões · 1 h · Python"
    assert "percurso=expert-em-ia" in part("catalog").get_attribute("href")
    assert "idioma" not in part("catalog").get_attribute("href")
    assert shown("by-goal", "python", "english", "second")
    assert gone("by-work", "by-default", "code-free", "git", "spanish", "second-python")
    assert page.locator('#start-result [data-start="python"] a:visible').count() == 2
    assert second.get_attribute("href").endswith("/percursos/ia-para-iniciantes/")
    assert second.inner_text().strip() == "Usuário de IA"
    # Só em português: o notebook em espanhol dessa prática é avisado.
    answer(page, "expert-em-ia", "expert-em-ia", "python", "pt")
    assert shown("spanish") and gone("python", "second")
    # Só em português: some a alternativa em inglês. A prática de desenvolvimento também usa Git.
    answer(page, "desenvolvedor-com-ia", "desenvolvedor-com-ia", "nao", "pt")
    assert part("track").get_attribute("href").endswith("/percursos/programacao-com-ia/")
    assert page.locator('#start-result [data-start="python"] a:visible').count() == 1
    assert page.locator('#start-result [data-start="python"] a:visible').get_attribute("href").endswith("#enap-python")
    assert shown("python", "git") and gone("english", "second", "spanish")
    # Quem programa em outra linguagem não recebe o passo de Python.
    answer(page, "desenvolvedor-com-ia", "desenvolvedor-com-ia", "outra", "pt")
    assert gone("python", "code-free")
    # A segunda opção avisa quando pede Python a quem não programa, e só nesse caso.
    answer(page, "usuario-de-ia", "desenvolvedor-com-ia", "nao", "pt")
    assert second.inner_text().strip() == "Desenvolvedor com IA"
    assert shown("second", "second-python", "code-free") and gone("python")
    answer(page, "ia-for-business", "desenvolvedor-com-ia", "python", "pt")
    assert part("track").get_attribute("href").endswith("/percursos/ia-para-negocios/")
    assert shown("second") and gone("second-python", "code-free")
    # Sem objetivo definido, vale o dia a dia.
    answer(page, "", "ia-for-business", "nao", "pt")
    assert part("track").get_attribute("href").endswith("/percursos/ia-para-negocios/")
    assert page.locator('#start-result [data-start="track"] [lang=en]').inner_text() == "IA for Business"
    assert part("practice").get_attribute("href").endswith("#ia-for-business-primeira-pratica")
    assert shown("by-work", "code-free") and gone("by-goal", "by-default", "second", "python")
    # Sem objetivo e sem programar, o dia a dia com código ou modelos fica como segunda opção.
    answer(page, "", "expert-em-ia", "nao", "pt")
    assert part("track").inner_text().strip() == "Usuário de IA"
    assert second.inner_text().strip() == "Expert em IA"
    assert shown("by-default", "code-free", "second", "second-python") and gone("by-goal", "by-work", "python", "spanish")
    # Quem programa segue o dia a dia.
    answer(page, "", "expert-em-ia", "outra", "en")
    assert part("track").inner_text().strip() == "Expert em IA"
    assert shown("by-work") and gone("by-default", "second", "python")
    # Outra atividade e nenhum objetivo: o percurso que não pede experiência.
    answer(page, "", "", "python", "pt")
    assert part("track").inner_text().strip() == "Usuário de IA"
    assert shown("by-default") and gone("by-goal", "by-work", "second", "code-free")
    answer(page, "ia-for-business", "", "nao", "pt")
    assert part("track").get_attribute("href").endswith("/percursos/ia-para-negocios/")
    assert shown("by-goal") and gone("second")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    # Copiar o nome do cartão não duplica ids, e nada é salvo.
    assert page.evaluate("(ids => ids.length === new Set(ids).size)([...document.querySelectorAll('[id]')].map(node => node.id))")
    assert page.evaluate("localStorage.length") == 0
    # O link do catálogo abre as fichas do percurso, no idioma pedido.
    page.goto(user_catalog)
    assert page.input_value("#track") == "usuario-de-ia" and page.input_value("#language") == "Português"
    assert page.get_by_role("link", name="← Voltar ao percurso Usuário de IA").is_visible()
    assert "219" not in page.inner_text("#count")
    # O passo de Python leva às fichas do catálogo, com o mesmo título.
    for card, title in [("enap-python", "Aprendendo com Python"), ("harvard-python", "CS50’s Introduction to Programming with Python")]:
        page.goto(base + "#percursos")
        page.click("#por-onde-comecar > summary")
        answer(page, "expert-em-ia", "expert-em-ia", "nao", "en")
        link = page.locator(f'#start-result [data-start="python"] a[href$="#{card}"]')
        assert link.inner_text().strip() == title
        link.click()
        page.wait_for_url(f"**/catalogo.html*#{card}")
        assert page.locator(f"#{card}").is_visible() and page.locator(f"#{card} h2").inner_text().strip() == title
    assert not errors, errors
    page.close()
    print(f"{width}px · por onde começar: quatro respostas, sugestão e nada salvo OK")


def check_carga(browser, base, width):
    """A duração declarada aparece na ficha e no plano, e não atrapalha filtros nem largura."""
    page = browser.new_page(viewport=dict(width=width, height=900))
    page.goto(base + "percursos/ia-para-iniciantes/#materiais")
    note = page.locator("#materiais .plan-workload")
    assert note.is_visible()
    assert note.locator("time.plan-total").inner_text() == "14 h"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    names = note.locator("a").all_inner_texts()
    assert names == ["FluêncIA em Inteligência Artificial", "Ética na IA", "An introduction to artificial intelligence"]
    note.locator("a").first.click()
    page.wait_for_url("**/catalogo.html*#bradesco-fluencia")
    card = page.locator("#bradesco-fluencia")
    assert card.is_visible()
    assert card.locator(".meta").inner_text() == "Português · Iniciante · Curso gratuito · 4 h"
    assert card.locator(".meta time.workload").get_attribute("datetime") == "PT4H"
    page.goto(base + "catalogo.html?acesso=Curso%20gratuito&nivel=Iniciante&idioma=Portugu%C3%AAs&q=Flu%C3%AAncIA")
    assert page.locator("#access").input_value() == "Curso gratuito"
    assert page.locator("#bradesco-fluencia").is_visible()
    assert page.locator("#enap-ml").is_hidden()
    page.goto(base + "catalogo.html#harvard-python")
    assert page.locator("#harvard-python .meta span.workload").inner_text() == "9 semanas, de 3 a 9 h por semana"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    for track in ("programacao-com-ia", "especialista-em-ia", "ia-para-negocios"):
        page.goto(base + "percursos/" + track + "/#materiais")
        assert page.locator("#materiais .plan-workload").is_visible(), track
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), track
    page.close()
    print(f"{width}px · carga declarada nas fichas e nos planos")


def finish(page):
    """Marque as três etapas do projeto aberto."""
    for index in range(3):
        page.locator(STEPS).nth(index).check()


def check_etapas(browser, base):
    """Etapas marcáveis: projeto em andamento, concluído e registros antigos."""
    page = browser.new_page()
    page.set_default_timeout(5500)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    project = base + "projetos/revisar-resumo-com-fontes/"
    status = "#project-progress [role=status]"
    page.goto(project)
    assert page.locator(STEPS + ":checked").count() == 0
    assert [page.locator("#roteiro li[data-step] label").nth(n).inner_text().strip() for n in range(3)] == [
        "Etapa 1 concluída", "Etapa 2 concluída", "Etapa 3 concluída"]
    page.locator(STEPS).nth(1).check()
    assert "1 de 3 etapas" in page.inner_text(status)
    state = json.loads(stored(page))
    assert state["tasks"] == [FIRST + "/2"] and state["projects"] == []
    # O projeto em andamento vira a sugestão de retomada.
    page.goto(base)
    assert page.locator(".study-suggestion a").get_attribute("href") == project
    assert "1 de 3 etapas" in page.inner_text(".study-suggestion")
    page.goto(base + "catalogo.html")
    library = page.text_content("#biblioteca")
    assert "Projetos em andamento (1)" in library and "Projetos concluídos (0)" in library
    assert "Revisar um resumo com fontes · 1 de 3 etapas" in library
    assert page.locator('#biblioteca details a[href$="/projetos/revisar-resumo-com-fontes/"]').count() == 1
    assert not page.locator("#export-study").is_disabled()
    page.goto(project)
    assert page.locator(STEPS).nth(1).is_checked()
    page.locator(STEPS).nth(0).check()
    page.locator(STEPS).nth(2).check()
    assert "Projeto concluído" in page.inner_text(status)
    state = json.loads(stored(page))
    assert state["projects"] == [FIRST] and state["tasks"] == []
    page.goto(base + "catalogo.html")
    library = page.text_content("#biblioteca")
    assert "Projetos em andamento (0)" in library and "Projetos concluídos (1)" in library
    assert "de 3 etapas" not in library
    # Desmarcar uma etapa reabre o projeto sem perder as outras duas.
    page.goto(project)
    page.locator(STEPS).nth(0).uncheck()
    assert "2 de 3 etapas" in page.inner_text(status)
    state = json.loads(stored(page))
    assert state["projects"] == [] and sorted(state["tasks"]) == [FIRST + "/2", FIRST + "/3"]
    # Quem marcou "Projeto concluído" antes das etapas continua com o projeto concluído.
    store(page, json.dumps({"projects": [FIRST]}))
    assert page.locator(STEPS + ":checked").count() == 3
    assert "Projeto concluído" in page.inner_text(status)
    # Registros repetidos, de etapa inexistente ou de projeto já concluído são descartados.
    store(page, json.dumps({"projects": ["enap-ml"], "tasks": [
        FIRST + "/3", FIRST + "/3", FIRST + "/2", FIRST + "/9", "x", 7, "enap-ml/1"]}))
    assert page.locator(STEPS + ":checked").count() == 2
    assert "2 de 3 etapas" in page.inner_text(status)
    # Marcar uma etapa aqui não mexe nas etapas de outro projeto e traz este para a frente.
    store(page, json.dumps({"projects": ["enap-ml"], "tasks": ["google-ml/2", FIRST + "/3"]}))
    page.locator(STEPS).nth(0).check()
    state = json.loads(stored(page))
    assert state["tasks"] == [FIRST + "/3", FIRST + "/1", "google-ml/2"] and state["projects"] == ["enap-ml"]
    # Um registro de projeto que o catálogo não conhece não entra na contagem nem trava a sugestão.
    store(page, json.dumps({"focus": "project", "projects": ["enap-ml"],
                            "tasks": ["cs221/1", FIRST + "/3", FIRST + "/1", "google-ml/2"]}))
    page.goto(base + "catalogo.html")
    assert "Projetos em andamento (2)" in page.text_content("#biblioteca")
    assert page.locator(".study-suggestion a").get_attribute("href") == project
    assert "2 de 3 etapas" in page.text_content(".study-suggestion")
    # A etapa que faltava chega por arquivo: o projeto passa a concluído e conta como um item novo.
    restore(page, as_file({"formato": KEY, "dados": {"tasks": [FIRST + "/2", "enap-ml/3"]}}), "1 item novo", accept=True)
    state = json.loads(stored(page))
    assert state["projects"] == [FIRST, "enap-ml"] and state["tasks"] == ["cs221/1", "google-ml/2"]
    assert "Projetos em andamento (1)" in page.text_content("#biblioteca")
    assert not errors, errors
    page.close()
    print("projetos · etapas marcáveis, andamento na biblioteca e registros antigos OK")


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
        "tasks": ["outro-inventado/1", "enap-ml/2", "enap-ml/7"],
        "recent": [{"id": "cs221", "title": "<img src=x onerror=alert(1)>"}]}}
    restore(page, as_file(forged), "4 itens novos", accept=True)
    state = json.loads(stored(page))
    assert state["favorites"] == ["harvard-python", "harvard-ai", "cs221"]
    assert state["steps"] == ["ia-para-negocios/2"] and state["done"] == [] and state["projects"] == []
    assert state["tasks"] == ["enap-ml/2"]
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
    ThreadingHTTPServer.request_queue_size=64
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT))) as http:
        Thread(target=http.serve_forever, daemon=True).start()
        base = os.getenv("GUIDE_URL", f"http://127.0.0.1:{http.server_port}/")
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
            for width in (390, 1440):
                check_browser(browser, base, width)
            for width in (320, 390, 1440):
                check_comecar(browser, base, width)
            for width in (320, 390, 1440):
                check_carga(browser, base, width)
            check_etapas(browser, base)
            check_arquivo(browser, base)
            page = browser.new_page(java_script_enabled=False, viewport=dict(width=320, height=740))
            page.goto(base + "#meu-progresso")
            page.locator("#meu-progresso summary").press("Enter")
            page.locator("#meu-progresso ul a:visible").first.wait_for()
            assert page.locator("#meu-progresso ul a:visible").count() == 4
            page.goto(base + "percursos/ia-para-iniciantes/#etapa-4")
            page.locator('#etapa-4 a[href$="#roteiro"]').press("Enter")
            page.locator('#roteiro a[href$="#etapa-4"]').press("Enter")
            page.wait_for_url("**/ia-para-iniciantes/#etapa-4")
            page.goto(base + "catalogo.html?q=Python")
            assert page.locator("noscript p").is_visible()
            assert "Sem JavaScript, os termos" in page.inner_text("body")
            assert page.locator("#results > li:visible").count() == 219
            assert page.locator("#site-links").is_visible()
            assert page.locator("#results .study-next").count() == 219
            assert page.locator("#results .study-finish").count() == 26
            page.locator(".quick-list summary").press("Enter")
            assert page.locator(".quick-list a:visible").count() == 10
            page.keyboard.press("Tab")
            page.keyboard.press("Enter")
            page.wait_for_url("**/catalogo.html#puc-chile-recsys")
            page.goto(base + "#projetos")
            assert page.locator("#projetos .project-feature").count() == 4
            assert page.locator("#por-onde-comecar").is_hidden()
            assert page.locator("#percursos .journey-option:visible").count() == 4
            page.locator("#projetos .project-feature").first.click()
            assert page.is_visible("#roteiro") and page.is_visible(".card-link")
            assert page.locator("#roteiro li[data-step] .ready:visible").count() == 3
            assert page.locator("#roteiro input").count() == 0
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.goto(base + "percursos/ia-para-negocios/")
            assert page.locator(".study-plan > li").count() == 5
            assert page.locator("#materiais .plan-workload").is_visible()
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
