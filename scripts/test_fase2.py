"""Valida o diagnóstico, a agenda, o histórico e as exportações em Chromium."""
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
    p.goto(base+'#diagnostico')
    for level,expected in [('0','Usuário de IA'),('2','Expert em IA')]:
        for select in p.locator('#skill-questions select').all():
            select.select_option(level)
        p.click('#skill-form button')
        assert p.inner_text('#personal-plan h3') == expected
    p.click('#placement summary')
    p.locator('#probes select').nth(3).select_option('0')
    p.click('#skill-form button')
    assert p.inner_text('#personal-plan h3')=='Desenvolvedor com IA'
    assert 'Programação' in p.inner_text('#personal-plan')
    assert not p.evaluate("localStorage.getItem('universal-ai.plano.v1')")
    p.click('#calendar-options summary')
    start=date.today()+timedelta(days=20)
    p.fill('#start-date',str(start))
    p.fill('#start-time','11:15')
    p.fill('#pause-from',str(start))
    p.fill('#pause-to',str(start+timedelta(days=2)))
    p.select_option('#pace','30')
    p.click('#skill-form button')
    p.click('#save-plan')
    fits(p)
    with p.expect_download() as file:
        p.click('#ics')
    lines=file.value.path().read_bytes().split(b'\r\n')
    assert all(len(line)<=75 for line in lines)
    assert lines.count(b'BEGIN:VEVENT')==7 and lines.count(b'DURATION:PT30M')==7
    assert (start+timedelta(days=3)).strftime('DTSTART:%Y%m%dT111500').encode() in lines
    p.reload()
    assert p.input_value('#pace')=='30' and p.input_value('#start-time')=='11:15'
    assert p.is_visible('#personal-plan')
    assert 'Desenvolvedor' in p.inner_text('#study-today')
    p.click('#revisoes > summary')
    p.locator('.practice-row summary').first.click()
    p.locator('.practice-row details button').nth(1).click()
    assert 'Revise' in p.inner_text('#review-panel [role=status]')
    p.locator('.practice-row > button').first.click()
    assert p.evaluate("Object.values(JSON.parse(localStorage.getItem('universal-ai.revisao.v1')).records)[0].due>Date.now()+86400000")
    p.locator('.practice-row summary').first.click()
    p.locator('.practice-row details button').first.click()
    p.click('#meu-progresso > summary')
    assert '1/1' in p.inner_text('#skill-progress')
    fits(p)
    p.click('#collection > summary')
    for name in ['Projeto A','Projeto B']:
        p.fill('#work-title',name)
        p.fill('#evidence-0','Entrega '+name)
        p.click('#add-work')
    p.fill('#evidence-0','Pendente')
    reply(p,False)
    p.select_option('#saved-work','0')
    assert p.input_value('#saved-work')=='1' and p.input_value('#evidence-0')=='Pendente'
    reply(p)
    p.select_option('#saved-work','0')
    assert p.input_value('#evidence-0')=='Entrega Projeto A'
    p.fill('#evidence-0','Versão revisada')
    p.fill('#evidence-5','https://example.org/fonte')
    reply(p)
    p.click('#update-work')
    p.select_option('#versions','0')
    assert 'Projeto A · v1' in p.inner_text('#editing')
    p.select_option('#versions','1')
    assert p.input_value('#evidence-0')=='Versão revisada'
    p.select_option('#portfolio-language','es')
    assert 'Mi colección' in p.inner_text('#collection > summary')
    p.click('#showcase > summary')
    p.fill('#author','Ana Silva')
    p.locator('#showcase input[type=checkbox]').first.check()
    p.locator('.tech').first.fill('Python')
    for fmt in ['html','md']:
        with p.expect_download() as file:
            p.click('#showcase-'+fmt)
        text=file.value.path().read_text()
        assert all(t in text for t in ['Ana Silva','Python','Versão revisada','https://example.org/fonte'])
        assert 'Projeto B' not in text
    p.evaluate("window.print=()=>{}")
    p.click('#showcase-pdf')
    p.emulate_media(media='print')
    printed=p.inner_text('#portfolio-print')
    assert 'Ana Silva' in printed and 'Projeto B' not in printed
    assert p.pdf().startswith(b'%PDF')
    p.evaluate("window.dispatchEvent(new Event('afterprint'))")
    p.emulate_media(media='screen')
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
