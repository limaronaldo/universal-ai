"""Testes da Fase 4 em contextos isolados."""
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
    p.goto(base)
    assert p.evaluate('document.body.scrollHeight') < (6718 if p.viewport_size['width']==360 else 4689)
    p.locator('.destinos a').first.click()
    assert p.url.endswith('aprendizado.html')
    p.click('#metas summary')
    p.select_option('#weekly select', index=1)
    p.fill('#weekly textarea:first-of-type >> nth=0','Consegui revisar a fonte.')
    p.click('#weekly button')
    p.reload()
    assert p.locator('#weekly input').first.input_value()=='105'
    p.goto(base+'#diagnostico')
    for s in p.locator('#skill-questions select').all(): s.select_option('2')
    p.click('#skill-form button')
    p.click('#save-plan')
    p.goto(base+'#sim-2')
    p.locator('#sim-2 input').first.check()
    p.click('#sim-2 button')
    assert 'Expert em IA' in p.inner_text('#study-today')
    assert 'Reforce Programação' in p.text_content('#personal-plan')
    p.locator('#sim-2 input').nth(1).check()
    for _ in range(5): p.click('#sim-2 button')
    assert '1 desafio distinto' in p.inner_text('#resumo-semana')
    p.goto(base+'praticar.html#missoes')
    for i,(a,b) in enumerate([(52,31),(2,3),(15,25),(12,8),(4,3),(2,3),(16,51),(22,21),(15,22),(5,3),(150,80),(2,3)]):
        group=p.locator('#missao-'+str(i))
        group.locator(':scope > summary').click()
        for value in [a,b]:
            group.locator('input').fill(str(value))
            group.locator('button:not(.focus-action)').first.click()
            assert 'Correto' in group.inner_text()
            group.locator('button:not(.focus-action)').last.click()
        fits(p)
    p.goto(base+'aprendizado.html#revisoes')
    p.click('#review-panel > button')
    assert p.locator('#review-panel details[open]').count()==3
    p.get_by_role('button',name='Difícil',exact=True).first.click()
    p.goto(base+'aprendizado.html#passaporte')
    with p.expect_download() as out: p.click('#pass-export')
    assert 'Praticando' in out.value.path().read_text()
    p.goto(base+'projetos/erros-de-classificacao/')
    p.click('.rubrica summary')
    for s in p.locator('.rubrica select').all(): s.select_option('2')
    for t in p.locator('.rubrica textarea').all(): t.fill('x')
    assert '0/10' in p.inner_text('.rubrica')
    notes=['Os erros de classificação afetaram o suporte.','Comparei duas estratégias de classificação.','O segundo modelo reduziu os alarmes falsos.','Ainda faltam casos raros na avaliação.','Separe dez exemplos e compare as previsões.']
    for t in p.locator('.rubrica textarea').all(): t.fill(notes[0])
    assert '2/10' in p.inner_text('.rubrica')
    for i,t in enumerate(p.locator('.rubrica textarea').all()): t.fill(notes[i])
    assert '10/10' in p.inner_text('.rubrica')
    p.get_by_text('Adicionar ao meu portfólio',exact=True).click()
    p.click('.rubrica a')
    assert p.input_value('#work-title')
    p.click('#showcase summary')
    p.locator('#showcase input[type=checkbox]').first.check()
    for lang,heading in [('pt-BR','Problema'),('en','Problem'),('es','Hipótesis')]:
        p.select_option('#showcase-language',lang)
        with p.expect_download() as out: p.click('#showcase-md')
        assert heading in out.value.path().read_text()
    fits(p)
    p.goto(base+'aprendizado.html#backup')
    with p.expect_download() as out:p.click('#download-all')
    data=json.loads(out.value.path().read_text())['data']
    assert data['metas']['values'][1]=='105'
    assert data['plano']['track']=='especialista-em-ia'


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
