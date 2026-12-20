"""Testes da Fase 5 em contextos isolados."""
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
    p.wait_for_selector('#missao-0 input')
    assert p.evaluate('document.body.scrollHeight')<4900
    mission=p.locator('#missao-0')
    mission.locator('label select').select_option('0')
    mission.locator('input').fill('52')
    mission.locator('button:not(.focus-action)').first.click()
    assert not p.evaluate("localStorage.getItem('universal-ai.revisao.v1')")
    mission.locator('label select').select_option('2')
    assert not mission.locator('details').first.is_visible()
    mission.locator('input').fill('0')
    mission.locator('button:not(.focus-action)').first.click()
    mission.locator('button:not(.focus-action)').first.click()
    assert p.evaluate("JSON.parse(localStorage.getItem('universal-ai.revisao.v1')).records['missao-0'].attempts.length")==1
    assert p.evaluate('''Array.from({length:12},(_,i)=>new Set(Array.from({length:8},(_,j)=>scenarios(i,j)[0])).size).every(n=>n===8)''')
    p.goto(base+'aprendizado.html#revisoes')
    p.locator('.practice-row a').first.click()
    p.wait_for_selector('#missao-0 input')
    assert 'praticar.html' in p.url and p.evaluate('document.body.scrollHeight')<4900
    p.locator('.space-title a').last.click()
    p.wait_for_url('**aprendizado.html#revisoes')
    p.goto(base+'praticar.html#limit')
    p.click('[data-import=limit]')
    p.wait_for_selector('#evidence-0')
    assert p.input_value('#evidence-0')
    p.once('dialog',lambda d:d.accept())
    p.goto(base+'aprendizado.html#metas')
    p.fill('#weekly input >> nth=4','66')
    p.click('#weekly button')
    p.evaluate('''()=>{const k='universal-ai.metas.v1';const v=JSON.parse(localStorage.getItem(k));v.week='2025-2-3';localStorage.setItem(k,JSON.stringify(v))}''')
    p.reload()
    p.click('#weekly button')
    p.goto(base+'aprendizado.html#diario')
    assert p.locator('#history-body tbody tr,#history-body table > tr').count()==3
    fits(p)
    p.goto(base+'projetos/erros-de-classificacao/')
    p.click('.rubrica summary')
    for s in p.locator('.rubrica select').all():s.select_option('2')
    for t in p.locator('.rubrica textarea').all():t.fill('A mesma justificativa foi repetida em todos os campos.')
    p.get_by_text('Adicionar ao meu portfólio',exact=True).click()
    p.click('.rubrica a')
    reply(p)
    p.click('#duplicate-work')
    p.goto(base+'aprendizado.html#passaporte')
    assert '0 projetos documentados' in p.locator('#passport-body article').last.inner_text()
    p.goto(base+'portfolio.html#showcase')
    p.locator('#showcase input[type=checkbox]').first.check()
    p.fill('#author','teste@example.org')
    p.click('#showcase-preview'+'-button')
    assert 'teste@example.org' in p.inner_text('#showcase-preview')
    assert 'CPF' in p.inner_text('#showcase [role=status]')
    fits(p)
    for param in ['escopo=curso','escopo=materiais','fonte=instavel','fonte=alternativa','atividade=video','atividade=exercicio','atividade=projeto']:
        p.goto(base+'catalogo.html?'+param)
        assert p.locator('#results > li:visible').count()>0,param
        assert p.locator('#results > li:visible .source-history').first.locator('p').count()>=3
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
