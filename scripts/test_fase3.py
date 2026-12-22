"""Testes da área de aprendizado e da transferência de dados em celular e desktop."""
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
    p.goto(base+'#aprendizado')
    assert p.is_visible('#dock')==(p.viewport_size['width']<700)
    assert p.locator('#caminhos details').count()==6
    p.evaluate("""localStorage.setItem('universal-ai.revisao.v1',JSON.stringify({intervals:[1,3,7,14,30],
        records:{'quiz-0':{ok:false,level:0,due:Date.now()+172800000},
        'quiz-1':{ok:true,level:0,due:new Date().setHours(0,0,0,0)}}}))""")
    p.reload()
    p.click('#resumo-semana a')
    assert 'Hoje' in p.locator('.practice-row').first.text_content(),p.locator('.practice-row').all_text_contents()
    p.goto(base+'#diagnostico')
    for s in p.locator('#skill-questions select').all():
        s.select_option('2')
    p.click('#skill-form button')
    assert 'Reforce Uso cotidiano' in p.inner_text('#personal-plan')
    p.click('#save-plan')
    p.click('#redo-plan')
    for s in p.locator('#skill-questions select').all():
        s.select_option('1')
    p.click('#skill-form button')
    assert 'Desde o último plano' in p.inner_text('#personal-plan')
    p.goto(base+'#ramo-1')
    p.click('#ramo-1 a[href="#sim-0"]')
    for i,v in enumerate([1,2,1,'{"total":3}',0,'15','50',2]):
        panel=p.locator('#sim-'+str(i))
        if i:
            panel.locator('summary').click()
        if isinstance(v,int):
            panel.locator('input').nth(v).check()
        else:
            panel.locator('input').fill(v)
        panel.locator('button').click()
        assert 'Correto' in panel.locator('[role=status]').inner_text()
        fits(p)
    assert '8 acertos em 8' in p.inner_text('#resumo-semana')
    p.goto(base+'projetos/erros-de-classificacao/')
    p.click('.rubrica summary')
    assert p.locator('.rubrica > fieldset textarea').count()==5
    p.locator('.rubrica select').first.select_option('2')
    p.locator('.rubrica > fieldset textarea').first.fill('Estimar o custo de erros')
    p.locator('.rubrica button').first.click()
    p.reload()
    p.click('.rubrica summary')
    assert '2/10' in p.inner_text('.rubrica')
    fits(p)
    p.goto(base+'#portfolio')
    p.click('#collection summary')
    p.fill('#work-title','Teste de transferência')
    p.fill('#evidence-0','Evidência local')
    p.check('#save-local')
    p.click('#add-work')
    p.evaluate('''localStorage.setItem('universal-ai.estudo.v1',JSON.stringify({
        focus:'',projects:[],tasks:[],favorites:['cs221'],done:[],steps:['ia-para-iniciantes/1'],
        recent:[],positions:{},track:'',section:''}))''')
    p.goto(base+'#backup')
    with p.expect_download() as out:
        p.click('#download-all')
    file=out.value.path()
    data=json.loads(file.read_text())['data']
    assert {'estudo','portfolio','colecao','avaliacoes','plano','revisao'}<=set(data)
    p.evaluate("localStorage.removeItem('universal-ai.avaliacoes.v1')")
    p.set_input_files('#upload-all',dict(name='x.json',mimeType='application/json',buffer=b'{"format":"universal-ai","version":1,"data":{"other":{}}}'))
    p.wait_for_function("document.querySelector('#transfer-msg').textContent.includes('inválido')")
    p.set_input_files('#upload-all',file)
    p.wait_for_selector('#preview-all button')
    assert p.locator('#preview-all input:checked').count()==1
    reply(p)
    with p.expect_navigation():
        p.click('#preview-all button')
    assert p.evaluate("!!localStorage.getItem('universal-ai.avaliacoes.v1')")
    reply(p)
    with p.expect_navigation():
        p.click('#undo-all')
    assert not p.evaluate("localStorage.getItem('universal-ai.avaliacoes.v1')")
    assert 'Teste de transferência' in p.inner_text('#resumo-semana')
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
