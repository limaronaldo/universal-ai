"""Testes da Fase 8 em contextos isolados."""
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
    m=p.locator('#missao-0')
    mode=m.locator('label select')
    mode.select_option('0')
    for _ in range(2): m.locator('form button').last.click()
    learn=m.locator('form label').inner_text()
    mode.select_option('2')
    demo=m.locator('form label').inner_text()
    assert demo!=learn,(demo,learn)
    p.reload()
    mode.select_option('2')
    assert demo!=m.locator('form label').inner_text()
    fits(p)
    p.goto(base+'aprendizado.html#semana')
    p.select_option('#journey-time','30')
    def settle():
        p.evaluate("navigator.locks.request('universal-ai-agenda',()=>true)")
    settle()
    plans=p.locator('#journey-list article a')
    for i in range(4):
        p.select_option('#journey-profile',index=i+1)
        settle()
        expected=p.evaluate('courseCases['+str(3*i)+'][0]')
        assert expected in plans.first.inner_text(),plans.all_inner_texts()
        before=plans.all_inner_texts()
        p.click('#journey-swap')
        settle()
        assert before!=plans.all_inner_texts()
    p.locator('#journey-list button').first.click()
    settle()
    after=plans.all_inner_texts()
    p.reload()
    assert after==plans.all_inner_texts()
    p.select_option('#entry-mode','test')
    settle()
    for field in p.locator('#entry-check select').all():field.select_option(index=1)
    p.click('#entry-check button')
    settle()
    assert '3' in p.inner_text('#entry-result')
    with p.expect_download() as out:p.click('#week-ics')
    calendar=out.value.path().read_text()
    assert 'BEGIN:VEVENT' in calendar and 'DTSTART:' in calendar
    assert all(len(line.encode())<=75 for line in calendar.splitlines())
    p.get_by_role('button',name='Adiar 1 dia').first.click()
    settle()
    planned=p.inner_text('#journey-list')
    p.goto(base+'aprendizado.html#backup')
    with p.expect_download() as backup:p.click('#download-all')
    data=json.loads(backup.value.path().read_text())['data']
    assert {'jornada','semana','exposicoes'}<=set(data)
    p.evaluate('localStorage.clear()')
    p.reload()
    p.set_input_files('#upload-all',backup.value.path())
    reply(p)
    with p.expect_navigation():p.click('#preview-all button')
    p.goto(base+'aprendizado.html#semana')
    assert p.inner_text('#journey-list')==planned
    fits(p)
    p.goto(base+'aprendizado.html#radar')
    assert p.locator('#radar svg').is_visible()
    fits(p)
    p.goto(base+'catalogo.html?q=python')
    options=p.locator('.compare-entry input:visible')
    for i in range(2):options.nth(i).check()
    p.reload()
    assert p.locator('#comparacao article').count()==2
    link=p.locator('#compare-share').get_attribute('href')
    assert 'comparar=' in link and 'q=' not in link
    p.evaluate('localStorage.clear()')
    p.goto(link)
    assert p.locator('#comparacao article').count()==2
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
