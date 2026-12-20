"""Fluxos do laboratório e catálogo em Chromium local ou publicado."""
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from functools import partial
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright


def check(page, base):
    page.goto(base)
    page.locator('.totals a[href="#laboratorios"]').click()
    page.locator('#limit').wait_for(state='visible',timeout=4000)
    assert page.locator('#limit').is_visible()
    assert '5%' in page.inner_text('#accuracy')
    first, second = page.locator('.experiment').all()
    first.get_by_text('Fixar cenário').press('Enter')
    page.locator('#limit').fill('300')
    assert '4 alertas falsos a menos e 2 falhas perdidas a mais' in first.inner_text()
    page.locator('[data-import="limit"]').click()
    with page.expect_download() as comparison:
        page.click('#md')
    exported = comparison.value.path().read_text()
    assert 'Referência 200 ms' in exported and 'Atual 300 ms' in exported
    assert 'Alertas falsos -4' in exported and 'Falhas perdidas +2' in exported
    for field in page.locator('#evidence-fields textarea').all():
        field.fill('')
    first.get_by_text('Limpar comparação').click()
    assert not first.locator(':scope > [role=status]').inner_text()
    second.get_by_text('Fixar cenário').click()
    assert '1%' in page.inner_text('#accuracy') and 'perdidas · 3' in page.inner_text('#accuracy')
    page.locator('#review').fill('9')
    assert '4 h de economia a menos' in second.inner_text()
    assert '0 h' in page.inner_text('#saving')
    page.locator('#review').press('ArrowRight')
    assert 'a mais' in page.inner_text('#saving')
    for card in page.locator('.challenge').all():
        for option in card.locator('button').all():
            option.click()
            correct = option.inner_text() == card.locator('strong').text_content()
            assert ('Correto.' if correct else 'Tente novamente.') in card.inner_text()
            if not correct:
                assert option.get_attribute('data-hint') in card.inner_text()
    page.locator('a[href="#ficha-es"]').click()
    page.locator('#print-es').wait_for()
    assert page.locator('.bridges a').count() == 4
    summary = page.locator('#portfolio-exemplo summary')
    summary.evaluate("el => el.scrollIntoView({block:'center'})")
    summary.click()
    assert '8%' in page.inner_text('#portfolio-exemplo')
    steps = page.locator('.skill-row li a')
    assert steps.count() == 20
    assert page.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth')
    steps.last.click()
    page.locator('#etapa-5').wait_for()
    page.goto(urljoin(base, 'percursos/programacao-com-ia/#etapa-2'))
    page.goto(urljoin(base, 'index.html#meu-progresso'))
    panel = page.locator('#progress-grid')
    assert panel.locator('progress').count() == 4
    assert panel.locator('a[href$="programacao-com-ia/#etapa-2"]').count()
    assert panel.locator('a[href$="ia-para-negocios/#etapa-5"]').count()
    page.locator('#previsao > summary').click()
    page.locator('#predict-options [value="5"]').click()
    assert page.input_value('#limit') == '240'
    assert 'previsão foi 5' in page.inner_text('#predict-options + p')
    page.click('#second-limit [value="2"]')
    assert page.input_value('#limit') == '270'
    page.locator('#predict-options [value="1"]').click()
    assert page.input_value('#limit') == '240'
    assert '1%' in page.inner_text('#accuracy')
    page.fill('#hypothesis', 'O limite exclui os casos iguais.')
    page.locator('[data-import="limit"]').click()
    assert '240 ms' in page.input_value('#evidence-2')
    with page.expect_download() as download:
        page.click('#md')
    assert 'Meu portfólio' in download.value.path().read_text()
    page.select_option('#portfolio-language', 'es')
    assert 'Umbral' in page.input_value('#evidence-2')
    assert 'Hipótesis' in page.inner_text('#evidence-fields')
    with page.expect_download() as download:
        page.click('#md')
    doc = download.value.path().read_text()
    assert 'Mi portafolio' in doc and '240 ms' in doc and 'O limite' in doc
    page.locator('#legendas > summary').click()
    page.fill('#manual-total', '360')
    page.fill('#assisted-total', '378')
    page.fill('#decision', 'Escolho o trabalho manual.')
    page.click('#check-total')
    for checkbox in page.locator('#quality input').all():
        checkbox.check()
    assert 'economiza 6' in page.inner_text('#quality')
    assert '18 minutos' in page.inner_text('#total-result')
    page.once('dialog', lambda d: d.accept())
    page.locator('[data-import="captions"]').click()
    assert '378' in page.input_value('#evidence-3')
    assert 'manual' in page.input_value('#evidence-4')
    page.fill('#evidence-0', 'Texto próprio')
    page.select_option('#portfolio-language', 'pt-BR')
    page.check('#save-local')
    with page.expect_download() as backup:
        page.click('#save-json')
    page.reload()
    assert page.input_value('#evidence-0') == 'Texto próprio'
    page.fill('#evidence-0', 'Outra versão')
    page.once('dialog', lambda d: d.accept())
    page.set_input_files('#draft-file', backup.value.path())
    page.wait_for_function("document.getElementById('evidence-0').value === 'Texto próprio'")
    page.goto(urljoin(base, 'catalogo.html?q=CS50P&idioma=Português&nivel=Avançado'))
    page.get_by_text('Limpar filtros e manter a busca', exact=True).click()
    assert page.locator('#harvard-python').is_visible() and 'q=CS50P' in page.url
    assert 'idioma=' not in page.url and 'nivel=' not in page.url
    page.goto(urljoin(base, 'catalogo.html?q=Comillas&idioma=Francês&nivel=Iniciante'))
    page.get_by_text('Remover Francês · 1 resultado', exact=True).click()
    assert 'idioma=' not in page.url and 'nivel=Iniciante' in page.url and 'q=Comillas' in page.url
    assert page.locator('#comillas-ia').is_visible()
    page.goto(urljoin(base, 'catalogo.html?regiao=América+Latina#ucpel-declaracao-ia'))
    assert page.locator('#ucpel-declaracao-ia').is_visible()
    page.goto(urljoin(base, 'catalogo.html'))
    assert page.locator('#results > li').count() == 219
    assert page.locator('.quick-list a').count() == 10
    if not page.locator('#regiao').is_visible():
        page.locator('#extra-filters summary').click()
    page.select_option('#regiao', 'África')
    assert page.locator('#certificado option[value=sim]').is_disabled()
    page.select_option('#regiao', '')
    assert page.locator('#certificado option[value=sim]').get_attribute('label').endswith('(3)')
    assert page.evaluate("""() => {
        const valid = name => new Set(Array.from(document.getElementById(name).options, o => o.value));
        const regions = valid('regiao'), formats = valid('formato');
        return [...document.querySelectorAll('#results > li')].every(({dataset: d}) =>
            regions.has(d.regiao) && d.formato.split('|').every(f => formats.has(f)));
    }""")
    if not page.locator('#tempo').is_visible():
        page.locator('#extra-filters summary').click()
    for key, expected in [('15min', 10), ('1h', 26), ('fim-de-semana', 5), ('intermediaria', 1), ('formacao', 8)]:
        page.select_option('#tempo', key)
        page.wait_for_function("!document.getElementById('filters').dataset.pending")
        count = int(page.inner_text('#count').split()[0])
        assert count and (not expected or count == expected), (key, count)
        if key == 'fim-de-semana':
            assert page.locator('#etica-direito').is_visible()
            assert page.locator('#comillas-ia').is_visible()
        assert 'tempo=' + key in page.url
    page.reload()
    assert page.input_value('#tempo') == 'formacao'
    page.goto(urljoin(base, 'catalogo.html?idioma=Espanhol&regiao=América+Latina&formato=Leitura&conta=sim&codigo=sim&instalacao=sim'))
    assert page.locator('#unam-avaliacao-ia').is_visible()
    assert not page.locator('#comillas-ia').is_visible()
    page.reload()
    assert page.input_value('#regiao') == 'América Latina'
    page.goto(urljoin(base, 'catalogo.html?idioma=Português#huggingface-transformers'))
    assert page.locator('#huggingface-transformers h2 a').get_attribute('href').endswith('/pt/chapter1/1')
    page.goto(urljoin(base, 'catalogo.html?certificado=sim'))
    assert page.inner_text('#count').startswith('3 recursos')
    assert page.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth')


if __name__ == '__main__':
    if len(sys.argv) > 1:
        base = sys.argv[1]
    else:
        from pathlib import Path
        class Handler(SimpleHTTPRequestHandler):
            def log_message(self, *args):
                pass

        ThreadingHTTPServer.request_queue_size = 64
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(Path(__file__).resolve().parents[1])))
        Thread(target=server.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in [360, 1440]:
            page = browser.new_page(viewport={'width': width, 'height': 850}, is_mobile=width == 360, has_touch=width == 360)
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.set_default_timeout(5000)
            check(page, base)
            page.goto(urljoin(base, 'index.html#ficha-es'))
            page.locator('#print-es').wait_for()
            page.emulate_media(media='print')
            assert not page.locator('.experiment').first.is_visible()
            assert page.locator('#ficha-es table').is_visible()
            assert not errors, errors
            page.close()
            print(width, 'OK')
        browser.close()
