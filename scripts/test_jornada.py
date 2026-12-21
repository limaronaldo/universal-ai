"""Teste integrado das jornadas no site local ou no GitHub Pages."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import sys
from threading import Thread
from playwright.sync_api import sync_playwright


def fits(page):
    assert page.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), page.url


def home(page, base):
    page.goto(base)
    assert page.locator('.totals strong').all_text_contents() == ['219','26','4','77']
    assert page.locator('#guide-query').bounding_box()['y'] < 550
    for phrase, title in [
        ('Quero automatizar o atendimento da minha empresa', 'Automação'),
        ('Como verificar as fontes?', 'Pensamento crítico'),
        ('Preciso escrever um prompt', 'Engenharia de prompts'),
        ('Quiero programar en Python', 'Programação'),
        ('How do I compare models?', 'Fundamentos técnicos'),
        ('Quero resumir um texto', 'Uso cotidiano')
    ]:
        page.fill('#guide-query', phrase)
        page.press('#guide-query','Enter')
        assert page.inner_text('#match-title') == title
        assert page.locator('#recommendation li a').count() == 3
        fits(page)
    for node in page.locator('[data-skill]').all():
        node.press('Enter')
        assert node.get_attribute('aria-current')=='true'
        assert page.evaluate("""Array.from(document.querySelectorAll('#recommendation li a'))
            .every(a=>Object.hasOwn(guideSequence,a.hash.slice(1)))""")
        assert page.evaluate("""Object.values(guideSequence).some(x=>x.slug &&
            document.querySelector('#recommendation nav a:last-child').href.endsWith('/'+x.slug+'/'))""")
    page.click('.goals [data-goal="4"]')
    page.click('#diagnostic-link')
    page.wait_for_url('**/#diagnostico')
    assert page.input_value('#goal')=='ia-para-negocios'
    page.fill('#guide-query','CS50P')
    page.press('#guide-query','Enter')
    page.wait_for_url('**/catalogo.html?q=CS50P')
    assert page.locator('#harvard-python').is_visible()
    page.goto(base+'#demonstracao')
    for i,answer in enumerate([1,0,1,0]):
        page.select_option('#demo-goal',index=i)
        for option in [1-answer,answer]:
            page.locator('#demo-actions button').nth(option).click()
            assert ('Correto.' if option==answer else 'Revise') in page.inner_text('#demo-result')
        fits(page)
    page.click('#demo-record')
    assert 'Modelo A' in page.input_value('#evidence-4')
    page.fill('#evidence-0','Preservar')
    page.once('dialog',lambda d:d.dismiss())
    page.click('#demo-record')
    assert page.input_value('#evidence-0')=='Preservar'
    for field in page.locator('#evidence-fields textarea').all():
        field.fill('')


def journey(page, base):
    home(page,base)
    page.goto(base+'catalogo.html?idioma=Inglês#cmu-data-mining')
    card = page.locator('#cmu-data-mining')
    card.locator('h2 a').click()
    page.locator('#acesso-cmu-data-mining ~ p a[href$="#cmu-data-mining"]').first.click()
    assert page.locator('[name=idioma]').input_value() == 'Inglês'
    assert card.is_visible()
    page.goto(base+'catalogo.html?q=projetos&idioma=Português')
    project = page.locator('.project-page:visible').first
    anchor = project.locator('xpath=ancestor::li[@id]').first.get_attribute('id')
    project.click()
    page.locator('a.card-link').first.click()
    assert page.url.endswith('#'+anchor) and page.input_value('#query') == 'projetos'
    assert page.locator('[name=idioma]').input_value() == 'Português'
    page.goto(base+'#diagnostico')
    for i, select in enumerate(page.locator('#skill-questions select').all()):
        select.select_option('0' if i==3 else '2')
    page.click('#skill-form button')
    assert 'Desenvolvedor' in page.inner_text('#personal-plan h3')
    assert page.locator('#personal-plan ol:first-of-type li').count()==3
    for pace, expected in [('15',14),('30',7),('60',4),('120',2)]:
        page.select_option('#pace',pace)
        page.click('#skill-form button')
        assert page.locator('#personal-plan ol:last-of-type li').count()==expected
    fits(page)
    with page.expect_download() as file:
        page.click('#personal-plan button')
    assert 'Fim de semana' in file.value.path().read_text()
    page.goto(base+'percursos/ia-para-iniciantes/#etapa-1')
    page.locator('#etapa-1 input[type=checkbox]').first.check()
    page.goto(base+'#meu-progresso')
    assert page.locator('.goals .preferred').get_attribute('data-goal') == '0'
    assert page.locator('.constellation .started').count() == 1
    assert page.locator('#skill-progress progress').count()==6
    assert page.locator('#skill-progress progress').first.evaluate('n=>n.value') == 1
    page.locator('#legendas > summary').click()
    for n, values in enumerate([[1,2,25],[9,240,150],[360,18,3]]):
        case=page.locator('.ua-case').nth(n)
        for i, value in enumerate(values):
            case.locator('select').select_option(index=i)
            case.locator('input').fill('0')
            case.locator('button').click()
            assert 'Tente' in case.inner_text()
            case.locator('input').fill(str(value))
            case.locator('button').click()
            assert 'Correto' in case.inner_text()
    page.click('#collection > summary')
    page.fill('#work-title','Teste de decisão')
    page.fill('#evidence-0','Primeiro')
    page.click('#add-work')
    page.fill('#evidence-0','Segundo')
    page.on('dialog',lambda d:d.accept())
    page.click('#update-work')
    assert 'Primeiro' in page.text_content('#compare-work') and 'Segundo' in page.text_content('#compare-work')
    page.click('#duplicate-work')
    assert page.locator('#saved-work option').count()==3
    with page.expect_download() as download:
        page.click('#export-work')
    backup=download.value.path()
    assert len(json.loads(backup.read_text())['projects'])==2
    page.click('#remove-work')
    page.set_input_files('#backup-file', dict(name='bad.json',mimeType='application/json',buffer=b'{}'))
    page.wait_for_function("document.querySelector('#collection-status').textContent.includes('inválido')")
    page.set_input_files('#backup-file',backup)
    page.wait_for_function("document.querySelector('#saved-work').length===4")
    fits(page)
    page.reload()
    page.click('#collection > summary')
    page.select_option('#saved-work','0')
    page.select_option('#versions','0')
    page.click('#open-work')
    assert page.input_value('#evidence-0')=='Primeiro'
    for slug,answer in [('verificar-afirmacoes-da-ia',1),('testes-de-mutacao',1),
                        ('erros-de-classificacao',1),('avaliar-fluxo-de-triagem',2)]:
        page.goto(base+'projetos/'+slug+'/#roteiro')
        form=page.locator('.practice-check')
        for index,expected in [(0,'Revise'),(answer,'Correto')]:
            form.locator('input').nth(index).check()
            form.locator('button').click()
            assert expected in form.inner_text()
        fits(page)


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
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in [360,1440]:
            page=browser.new_page(viewport=dict(width=width,height=840),is_mobile=width==360,has_touch=width==360)
            errors=[]
            page.on('pageerror',lambda err:errors.append(str(err)))
            page.set_default_timeout(5000)
            journey(page,url)
            assert not errors,errors
            page.close()
            print(width,'OK')
        browser.close()
