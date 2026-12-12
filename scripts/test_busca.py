"""Execute python3 scripts/test_busca.py com Playwright e Chromium locais."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright


def test_busca():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        page = browser.new_page()
        page.goto((Path(__file__).resolve().parents[1] / "catalogo.html").as_uri())

        def search(query):
            page.fill("#query", query)
            return page.evaluate(
                "orderedResources.filter(r => !r.failed.length).map(r => r.node.id)"
            )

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
        assert search("modelos de linguagem") == search("LLM")
        assert set(search("certificado gratuito")) == {"enap-python", "enap-ml", "enap-pln"}
        assert "oxford-estudantes" not in search("IA grátis")
        assert search("programar com IA") == search("Desenvolvedor com IA") and search("programar com IA")
        assert not search("RAG")
        page.select_option("#level", label="Iniciante")
        page.locator("#search-suggestions button").first.click()
        assert page.input_value("#level") == "Iniciante"
        assert page.locator("#results > li:visible").count() > 0
        page.select_option("#level", value="")
        assert search("") == original
        assert page.locator("#results > li").evaluate_all("nodes => nodes.map(n => n.id)") == original
        browser.close()


if __name__ == "__main__":
    test_busca()
    print("Busca verificada em Chromium.")
