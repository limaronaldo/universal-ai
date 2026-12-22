"""Execute python3 scripts/test_busca.py com Playwright e Chromium locais."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright


def test_busca():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        page = browser.new_page()
        page.goto((Path(__file__).resolve().parents[1] / "catalogo.html").as_uri())

        visible_ids = "Array.from(document.querySelectorAll('#results > li:not([data-filtered])')).map(r => r.id)"

        def settle():
            # A digitação usa debounce: espere a busca pendente terminar, sem sleeps.
            page.wait_for_function("!document.getElementById('filters').dataset.pending")

        def search(query):
            page.fill("#query", query)
            settle()
            return page.evaluate(visible_ids)

        original = search("")
        assert len(original) == 219
        assert search("iniciante") == search("iniciantes") == search("IA para iniciantes")
        assert len(search("iniciante")) == 53
        assert search("Python para iniciantes") == search("Python for beginners")
        assert set(search("Python para iniciantes")) == set(search("Python")) & set(search("iniciante"))
        assert search("cursos gratuitos de IA") == page.locator(
            "#results > li:has(.access:text-is('Curso gratuito'))"
        ).evaluate_all("nodes => nodes.map(n => n.id)")
        assert search("CS50 AI") == search("CS50AI") == ["harvard-ai"]
        assert search("CS-229") == search("CS 229") == search("CS229") == ["cs229"]
        assert search("6.S191") == search("6s191") == ["mit-6s191"]
        assert search("rede neural") == search("redes neurais") == search("neural networks") == search("red neuronal")
        assert search("rede neural")[0] == "usp-redes-neurais"
        for pt, en, es in [
            ("aprendizado de máquina", "machine learning", "aprendizaje automático"),
            ("processos gaussianos", "gaussian processes", "procesos gaussianos"),
            ("visão computacional", "computer vision", "visión artificial"),
        ]:
            assert search(pt) == search(en) == search(es) and search(pt)
        assert set(search("MIT")) == {"mit-65940", "mit-dcai", "mit-6s191"}
        assert search("CS 50 AI") == ["harvard-ai"]
        assert search("ChatGPT") == search("Chat GPT")
        assert search("IA em português") == search("português")
        pt = set(page.evaluate("Array.from(document.querySelectorAll('#results > li')).filter(r=>r.querySelector('.language').textContent.includes('Português')).map(r => r.id)"))
        assert set(search("IA em português")) == pt and len(pt) == 65
        projects = set(page.locator("#results > li:has(.study-finish)").evaluate_all("els => els.map(el => el.id)"))
        assert len(projects) == 26
        for term in ("projeto final", "projetos finais", "projetos", "final projects", "proyectos finales"):
            assert set(search(term)) == projects
        assert set(search("projetos em português")) == projects & pt
        assert "/pt/" in page.locator("#huggingface-transformers h2 a").get_attribute("href")
        assert set(search("projetos de IA para negócios")) == projects & set(search("IA para negócios"))
        assert "github-copilot-testes" in search("projeto de regressão")
        search("triagem")
        page.click("#project-search")
        assert "microsoft-orquestracao-sequencial" in page.evaluate(visible_ids)
        assert set(page.evaluate(visible_ids)) <= projects
        page.click("#project-search")
        assert page.input_value("#query") == "triagem"
        assert search("modelos de linguagem") == search("LLM")
        assert set(search("certificado gratuito")) == {"enap-python", "enap-ml", "enap-pln"}
        assert "oxford-estudantes" not in search("IA grátis")
        assert search("programar com IA") == search("Desenvolvedor com IA") and search("programar com IA")
        search("")
        page.select_option("#level", value="Iniciante")
        assert not search("RAG")
        page.locator("#search-suggestions button").first.click()
        assert page.input_value("#level") == "Iniciante"
        assert page.locator("#results > li:visible").count() > 0
        page.select_option("#level", value="")
        assert search("") == original
        assert page.locator("#results > li").evaluate_all("nodes => nodes.map(n => n.id)") == original

        # Filtro de edição: ocultar encerradas e mostrar só encerradas são complementares.
        closed = set(page.evaluate("Array.from(document.querySelectorAll('#results > li')).filter(r=>r.dataset.edition==='encerrada'||r.dataset.editionEnd<new Date().toLocaleDateString('sv-SE')).map(r => r.id)"))
        assert closed and {"india-nptel", "cal-cs294"} <= closed
        if not page.is_visible("#edition"):page.click("#extra-filters summary")
        page.select_option("#edition", value="ocultar-encerradas")
        assert page.input_value("#edition") == "ocultar-encerradas"
        hidden_closed = set(page.evaluate(visible_ids))
        assert hidden_closed == set(original) - closed
        page.select_option("#edition", value="encerrada")
        assert set(page.evaluate(visible_ids)) == closed
        page.select_option("#edition", value="")
        assert page.evaluate(visible_ids) == original

        # Debounce: digitação real (inclusive IME) espera; filtro, Enter e reset são imediatos.
        def fire(query, input_type, composing=False):
            return page.evaluate(
                """([query, inputType, composing]) => {
                    const q = document.getElementById('query');
                    q.value = query;
                    q.dispatchEvent(new InputEvent('input', {bubbles: true, inputType, isComposing: composing}));
                    return [document.getElementById('filters').dataset.pending === 'true',
                            Array.from(document.querySelectorAll('#results > li:not([data-filtered])')).length];
                }""",
                [query, input_type, composing],
            )

        for input_type, composing in [("insertText", False), ("insertCompositionText", True)]:
            pending, shown = fire("MIT", input_type, composing)
            assert pending and shown == len(original), input_type
            settle()
            assert set(page.evaluate(visible_ids)) == {"mit-65940", "mit-dcai", "mit-6s191"}
            search("")
        # Filtro troca imediatamente e descarta a digitação pendente, sem resultado obsoleto.
        pending, _ = fire("MIT", "insertText")
        assert pending
        page.evaluate(
            """() => {
                const edition = document.getElementById('edition');
                edition.value = 'ocultar-encerradas';
                edition.dispatchEvent(new Event('input', {bubbles: true}));
            }"""
        )
        assert page.evaluate("filters.dataset.pending") is None
        immediate = set(page.evaluate(visible_ids))
        assert immediate == {"mit-65940", "mit-dcai", "mit-6s191"} - closed
        settle()
        assert set(page.evaluate(visible_ids)) == immediate
        page.select_option("#edition", value="")
        # Enter (submit) aplica na hora.
        fire("Harvard", "insertText")
        page.evaluate("filters.requestSubmit()")
        assert page.evaluate("filters.dataset.pending") is None
        assert "harvard-ai" in page.evaluate(visible_ids)
        # Colar e reset também são imediatos; um reset não deixa busca antiga voltar.
        pending, _ = fire("MIT", "insertFromPaste")
        assert not pending
        fire("Python", "insertText")
        page.evaluate("filters.reset()")
        settle()
        assert page.input_value("#query") == ""
        assert page.evaluate(visible_ids) == original
        browser.close()


if __name__ == "__main__":
    test_busca()
    print("Busca verificada em Chromium.")
