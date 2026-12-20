"""Testes da Fase 7 em contextos isolados."""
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
    p.goto(base+'aprendizado.html#metas')
    q=p.context.new_page()
    q.set_default_timeout(5000)
    q.goto(p.url)
    p.check('#draft-week input')
    p.locator('#weekly textarea').first.fill('Texto da primeira aba')
    q.check('#draft-week input')
    q.locator('#weekly textarea').first.fill('Texto da segunda aba')
    assert 'Outra aba' in q.inner_text('#draft-week')
    assert 'primeira aba' in q.evaluate("localStorage.getItem('universal-ai.diario.rascunho')")
    reply(q)
    q.get_by_text('Manter minha edição').click()
    assert 'primeira aba' in q.evaluate("localStorage.getItem('universal-ai.rascunhos.v1')")
    p.reload()
    p.locator('#draft-week button').first.click()
    assert p.locator('#weekly textarea').first.input_value()=='Texto da segunda aba'
    q.close()
    p.goto(base+'aprendizado.html#semana')
    p.select_option('#journey-time','30')
    p.select_option('#journey-profile',index=3)
    assert 'Expert' in p.inner_text('#journey-list')
    assert sum(int(t.split()[0]) for t in p.locator('#journey-list article a').all_inner_texts())<=30
    fits(p)
    p.goto(base+'praticar.html#caso-0')
    box=p.locator('#caso-0')
    box.locator('button:not(.focus-action)').first.click()
    assert not box.locator('a').is_visible()
    box.locator('button:not(.focus-action)').nth(1).click()
    box.locator('button:not(.focus-action)').nth(2).click()
    assert not box.locator('a').is_visible()
    box.locator('button:not(.focus-action)').nth(3).click()
    assert box.locator('a').is_visible()
    p.goto(base+'praticar.html#missao-0')
    p.evaluate("""() => {
        const first={};
        for(let k=2;k<10;k++) first[k]={at:1,mode:'demonstrar',ok:false};
        const key='universal-ai.revisao.v1',data=JSON.parse(localStorage.getItem(key));
        data.records['missao-0']={first,attempts:[],ok:false,level:0,due:1};
        localStorage.setItem(key,JSON.stringify(data));
    }""")
    p.reload()
    m=p.locator('#missao-0')
    m.locator('label select').select_option('2')
    assert m.locator('form label').get_attribute('data-variant')=='100000'
    m.locator('input').fill('15')
    m.locator('form button').first.click()
    assert 'Demonstração registrada' in m.inner_text()
    p.goto(base+'aprendizado.html#passaporte')
    with p.expect_download() as out:p.click('#pass-json')
    assert any(x['level']==3 for x in json.loads(out.value.path().read_text())['passport'])
    p.goto(base+'aprendizado.html#backup')
    with p.expect_download() as out:p.click('#download-all')
    assert {'diario','rascunhos','jornada'}<=set(json.loads(out.value.path().read_text())['data'])
    p.goto(base+'catalogo.html')
    options=p.locator('.compare-entry input:visible')
    for i in range(3):options.nth(i).check()
    assert options.nth(3).is_disabled()
    assert p.locator('#comparacao article').count()==3
    p.locator('#comparacao button').first.click()
    assert options.nth(3).is_enabled()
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
            p=b.new_context(viewport=dict(width=w,height=830),is_mobile=w==360,has_touch=w==360).new_page()
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.set_default_timeout(5000)
            test_flow(p,url)
            assert not errors,errors
            print(w,'OK')
            p.close()
        b.close()
