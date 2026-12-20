"""Testes da Fase 9 em contextos isolados."""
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
    assert p.evaluate("""Array.from({length:12},(_,i)=> {
        const rows=Array.from({length:4},(_,n)=>missionProblem(i,n,false));
        return new Set(rows.map(q=>q[3])).size===4&&rows.every(q=>Number.isFinite(q[1]));
    }).every(Boolean)""")
    m=p.locator('#missao-0')
    m.locator('label select').select_option('2')
    certainty=m.get_by_label('Confiança antes da resposta')
    certainty.select_option('3')
    m.locator('input').fill('0')
    m.locator('form button').first.click()
    assert certainty.is_disabled() and 'confiança alta' in m.inner_text()
    fits(p)
    p.goto(base+'aprendizado.html#weekly-report-box')
    assert '1 erro com confiança alta' in p.inner_text('#weekly-report')
    fits(p)
    p.goto(base+'aprendizado.html#availability')
    p.select_option('#journey-profile',index=1)
    p.select_option('#journey-time','90')
    for j,input in enumerate(p.locator('#day-slots [type=number]').all()):input.fill('30' if j<3 else '0')
    for t in p.locator('#day-slots [type=time]').all():t.fill('08:30')
    p.click('#save-slots')
    fits(p)
    with p.expect_download() as cal:p.click('#week-ics')
    from datetime import datetime
    raw=cal.value.path().read_text().splitlines()
    starts=[datetime.strptime(line[8:],'%Y%m%dT%H%M%S') for line in raw if line.startswith('DTSTART:')]
    ends=[datetime.strptime(line[6:],'%Y%m%dT%H%M%S') for line in raw if line.startswith('DTEND:')]
    assert starts and all(d.weekday()<3 and d.hour==8 and 30<=d.minute<60 for d in starts)
    assert all(e.hour<=9 and (e.hour<9 or e.minute==0) for e in ends)
    p.get_by_role('button',name='Concluir',exact=True).first.click()
    p.wait_for_function("""() => document.querySelector('#journey-list').innerText.includes('Desfazer')""")
    spent=p.inner_text('#journey-reason').split(' · ')[-1]
    p.select_option('#journey-profile',index=3)
    p.wait_for_function("""() => document.querySelector('#journey-list').innerText.includes('Expert em IA')""")
    assert spent==p.inner_text('#journey-reason').split(' · ')[-1] and not spent.startswith('0 de')
    p.goto(base)
    assert p.locator('#retomar').is_visible()
    fits(p)
    p.goto(base+'praticar.html#integradores')
    for i in range(4):
        group=p.locator('#integrador-'+str(i))
        group.locator('summary').first.click()
        assert group.locator('select option').count()==4
        for j in range(4): group.locator('select').select_option(index=j)
        fits(p)
    group.locator('a').click()
    assert 'Assistente de conhecimento' in p.input_value('#evidence-0')
    p.goto(base+'catalogo.html?q=python')
    p.locator('.compare-entry button:visible').first.click()
    p.click('#colecao-publica summary')
    url=p.locator('#colecao-publica a').first.get_attribute('href')
    assert 'colecao=' in url and 'q=' not in url
    p.evaluate('localStorage.clear()')
    p.goto(url)
    assert p.locator('#colecao-publica div p a').count()==1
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
        for w in [320,360,390,768,1440]:
            p=b.new_context(viewport=dict(width=w,height=830),is_mobile=w<768,has_touch=w<768).new_page()
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.set_default_timeout(5000)
            test_flow(p,url)
            assert not errors,errors
            print(w,'OK')
            p.close()
        b.close()
