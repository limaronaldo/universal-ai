"""Testes da Fase 10 em contextos isolados."""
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


def audit(p):
    import math
    rows=p.evaluate("""()=>Array.from({length:12},(_,i)=>Array.from({length:100},(_,j)=>missionProblem(i,j,j%3===2)))""")
    for i,mission in enumerate(rows):
        assert len({v[3] for v in mission})==8
        assert len({v[0] for v in mission})==100
        for j,(text,answer,why,kind) in enumerate(mission):
            x=4+2*(j//8)+int(j%3==2)
            expected=[x+21-7-3,x*2-3,110+x-102,x+1,math.ceil((20*x+3-20)/20),len(range(x,2*x+1)),4*x-x-2,3*9+x*2,40+x%45-10,20*x*3//60-1,(x*6)//(8-2),x+10-7-2][i]
            assert why and kind
            if j%8==0:assert answer==expected
            else:
                assert answer in (1,2)
                parts=text.split(' 1 — ')[1].split(' 2 — ')
                assert parts[0]!=parts[1]
                if j%8==1:assert int(parts[answer-1].split('.')[0])==expected
                if j%8==5:
                    shown=int(text.split('relatório indica ')[1].split('.')[0])
                    assert parts[answer-1].startswith('Aceitar' if shown==expected else 'Corrigir')
    print('1200 apresentações, 96 modelos conferidos')


def test_flow(p,base):
    from datetime import datetime
    p.goto(base+'praticar.html#missao-0')
    if p.viewport_size['width']==320:audit(p)
    p.click('#missao-0 .focus-action')
    assert p.locator('#missao-0.focused').is_visible()
    p.keyboard.press('Escape')
    p.goto(base+'aprendizado.html#availability')
    p.select_option('#journey-time','30')
    for j,f in enumerate(p.locator('#day-slots [type=number]').all()):f.fill('30' if j==0 else '0')
    p.click('#save-slots')
    def export(button):
        with p.expect_download() as result:p.click(button)
        lines=result.value.path().read_text().splitlines()
        def dates(key):return [datetime.strptime(v.split(':')[1],'%Y%m%dT%H%M%S') for v in lines if v.startswith(key)]
        return list(zip(dates('DTSTART:'),dates('DTEND:')))
    slots=[]
    for i in [1,3,2,4]:
        p.select_option('#journey-profile',index=i)
        batch=export('#week-ics')
        assert batch
        slots.extend(batch)
    slots.sort()
    assert all(end<=start for (_,end),(start,_) in zip(slots,slots[1:]))
    p.reload()
    p.goto(base+'aprendizado.html#unified')
    assert sorted(export('#global-ics'))==slots
    fits(p)
    p.fill('#resume-date','2099-01-01')
    p.locator('#resume-date').dispatch_event('change')
    assert p.is_disabled('#week-ics')
    p.goto(base+'praticar.html#integrador-0')
    node=p.locator('#integrador-0')
    node.locator('select').first.select_option(index=0)
    node.locator('textarea').fill('Encaminhar 15 casos para revisão')
    node.get_by_text('Salvar e passar à próxima etapa').click()
    assert 'Recebido de Usuário' in node.inner_text()
    assert '15 casos' in node.inner_text()
    with p.expect_download() as out:node.get_by_text('Baixar projeto completo (.json)').click()
    assert len(json.loads(out.value.path().read_text())['stages'])==4
    fits(p)
    p.goto(base+'projetos/erros-de-classificacao/')
    p.click('.quality-review summary')
    for group in p.locator('.quality-review fieldset').all():group.locator('input').last.check()
    p.click('.quality-review button')
    assert '100/100' in p.inner_text('.quality-review')
    p.reload()
    assert 'v1' in p.text_content('.quality-review')
    fits(p)
    if p.viewport_size['width']==320:
        for slug in ['erros-de-classificacao','teste-de-regressao']:
            p.goto(base+'projetos/'+slug+'/')
            p.click('.rubrica summary')
            p.locator('.rubrica textarea').first.fill('Verifiquei a evidência do projeto '+slug)
            p.locator('.rubrica select').first.select_option('2')
            p.get_by_text('Adicionar ao meu portfólio',exact=True).click()
        p.goto(base+'portfolio.html#showcase')
        p.locator('#showcase input[type=checkbox]').first.check()
        p.select_option('#showcase-language','en')
        for fmt in ['html','md']:
            with p.expect_download() as out:p.click('#showcase-'+fmt)
            content=out.value.path().read_text()
            assert 'Skills represented' in content and 'erros-de-classificacao' in content and 'teste-de-regressao' not in content
        p.evaluate("() => {window.print=()=>{window.printed=document.getElementById('portfolio-print').textContent;window.dispatchEvent(new Event('afterprint'))}}")
        p.click('#showcase-pdf')
        assert 'Skills represented' in p.evaluate('window.printed')
    p.goto(base+'catalogo.html')
    p.locator('.compare-entry select:visible').first.select_option('2')
    p.reload()
    p.click('#biblioteca-local > summary')
    assert 'Estudando' in p.inner_text('#biblioteca-local ul')
    fits(p)
    p.goto(base+'aprendizado.html#backup')
    with p.expect_download() as out:p.click('#download-all')
    data=json.loads(out.value.path().read_text())['data']
    assert {'integradores','rubricas','biblioteca','horarios'}<=set(data)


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
