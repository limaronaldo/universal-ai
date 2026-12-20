"""Testes da Fase 6 em contextos isolados."""
import json
import os
import sys
from datetime import date, timedelta
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright


def fits(page):
    assert page.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth')


def reply(p,accept=True):
    p.once('dialog',lambda d: d.accept() if accept else d.dismiss())


def test_flow(p,base):
    p.goto(base+'praticar.html#missao-0')
    box=p.locator('#missao-0')
    box.locator('label select').select_option('2')
    label=box.locator('form label')
    variant=label.get_attribute('data-variant')
    box.locator('input').fill('0')
    box.locator('form button').first.click()
    p.reload()
    box.locator('label select').select_option('2')
    for _ in range(8):
        if label.get_attribute('data-variant')==variant: break
        box.locator('form button').last.click()
    assert label.get_attribute('data-variant')!=variant
    box.locator('input').fill('1')
    box.locator('form button').first.click()
    assert 'Só treino' in box.inner_text()
    assert p.evaluate("JSON.parse(localStorage.getItem('universal-ai.revisao.v1')).records['missao-0'].attempts.length===1")
    p.goto(base+'aprendizado.html#metas')
    p.check('#draft-week input')
    p.locator('#weekly textarea').first.fill('Testei doze cenários')
    p.reload()
    p.click('#draft-week button')
    assert p.locator('#weekly textarea').first.input_value()=='Testei doze cenários'
    p.click('#weekly button')
    p.goto(base+'aprendizado.html#orientador')
    p.select_option('#orientador select','60')
    assert p.locator('#orientador a').count()==4
    p.goto(base+'aprendizado.html#competencias-ia')
    assert p.locator('#competencias-ia article').count()==12
    for link in p.locator('#competencias-ia article a:first-child').evaluate_all('a=>a.map(l=>l.href)'):
        assert p.goto(link).status==200
        fits(p)
    for i in range(12):
        p.goto(base+'praticar.html#caso-'+str(i))
        node=p.locator('#caso-'+str(i))
        node.locator('button:not(.focus-action)').nth(p.evaluate('courseCases['+str(i)+'][7]')).click()
        assert 'Decisão adequada' in node.inner_text()
        node.locator('button:not(.focus-action)').nth(2+[1,0,1,0,1,0,1,0,0,1,0,1][i]).click()
        assert '2 de 2 decisões corretas' in node.inner_text()
        fits(p)
    node.locator('a').click()
    assert p.locator('.rubrica textarea').first.input_value()
    p.locator(".rubrica select").first.select_option("2")
    p.get_by_text('Adicionar ao meu portfólio',exact=True).click()
    p.click('.rubrica a')
    p.click('#showcase summary')
    p.locator('#showcase input[type=checkbox]').first.check()
    p.select_option('#showcase-template','tech')
    p.click('#showcase-preview-button')
    assert 'Relatório técnico' in p.inner_text('#showcase-preview')
    fits(p)


if __name__=='__main__':
    if len(sys.argv)>1:
        url=sys.argv[1]
    else:
        class Handler(SimpleHTTPRequestHandler):
            def log_message(self,*args):
                pass
        ThreadingHTTPServer.request_queue_size=64
        server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(Path(__file__).resolve().parents[1])))
        Thread(target=server.serve_forever,daemon=True).start()
        url=f'http://127.0.0.1:{server.server_port}/'
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for w in [360,1440]:
            p=b.new_page(viewport=dict(width=w,height=830),is_mobile=w==360,has_touch=w==360)
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.set_default_timeout(5000)
            test_flow(p,url)
            assert not errors,errors
            print(w,'OK')
            p.close()
        b.close()
