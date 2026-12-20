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
    page.locator('#limit').fill('300')
    assert '1%' in page.inner_text('#accuracy') and 'perdidas · 3' in page.inner_text('#accuracy')
    page.locator('#review').fill('9')
    assert '0 h' in page.inner_text('#saving')
    page.locator('#review').press('ArrowRight')
    assert 'a mais' in page.inner_text('#saving')
    for card in page.locator('.challenge').all():
        for option in card.locator('button').all():
            option.click()
            correct = option.inner_text() == card.locator('strong').text_content()
            assert ('Correto.' if correct else 'Tente novamente.') in card.inner_text()
    steps = page.locator('.skill-row li a')
    assert steps.count() == 20
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    steps.last.click()
    page.locator('#etapa-5').wait_for()
    page.goto(urljoin(base, 'catalogo.html'))
    if not page.locator('#tempo').is_visible():
        page.locator('#extra-filters summary').click()
    for key, expected in [('15min', None), ('1h', 26), ('fim-de-semana', 3), ('formacao', 4)]:
        page.select_option('#tempo', key)
        page.wait_for_function("!document.getElementById('filters').dataset.pending")
        count = int(page.inner_text('#count').split()[0])
        assert count and (not expected or count == expected), (key, count)
        assert 'tempo=' + key in page.url
    page.reload()
    assert page.input_value('#tempo') == 'formacao'
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')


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
            assert not errors, errors
            page.close()
            print(width, 'OK')
        browser.close()
