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
    page.locator('a[href="#laboratorios"]').first.click()
    assert page.locator('#limit').is_visible()
    assert '5%' in page.inner_text('#accuracy')
    first, second = page.locator('.experiment').all()
    first.get_by_text('Fixar cenário').press('Enter')
    page.locator('#limit').fill('300')
    assert '4 alertas falsos a menos e 2 falhas perdidas a mais' in first.inner_text()
    first.get_by_text('Limpar comparação').click()
    assert not first.locator('[role=status]').inner_text()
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
    page.goto(urljoin(base, 'catalogo.html'))
    if not page.locator('#tempo').is_visible():
        page.locator('#extra-filters summary').click()
    for key, expected in [('15min', 10), ('1h', 26), ('fim-de-semana', 4), ('formacao', 6)]:
        page.select_option('#tempo', key)
        page.wait_for_function("!document.getElementById('filters').dataset.pending")
        count = int(page.inner_text('#count').split()[0])
        assert count and (not expected or count == expected), (key, count)
        if key == 'fim-de-semana':
            assert page.locator('#etica-direito').is_visible()
        assert 'tempo=' + key in page.url
    page.reload()
    assert page.input_value('#tempo') == 'formacao'
    page.goto(urljoin(base, 'catalogo.html?idioma=Espanhol&regiao=América+Latina&formato=Leitura&conta=sim&codigo=sim&instalacao=sim'))
    assert page.locator('#unam-avaliacao-ia').is_visible()
    assert not page.locator('#comillas-ia').is_visible()
    page.reload()
    assert page.input_value('#regiao') == 'América Latina'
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
