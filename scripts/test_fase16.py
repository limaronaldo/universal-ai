"""Sessões e rascunhos em contextos isolados, sem enviar dados ao site."""
import json
import os
import sys
from playwright.sync_api import sync_playwright


def run(c,base):
    p=c.new_page()
    p.on('dialog',lambda d:d.accept())
    p.goto(base+'projetos/erros-de-classificacao/#avaliar')
    q=c.new_page()
    q.goto(p.url)
    c.set_offline(True)
    p.locator('#avaliar textarea').first.fill('Critério offline')
    p.locator('#avaliar textarea').last.fill('Evolução offline')
    q.locator('#avaliar textarea').last.fill('Conflito')
    assert 'Outra aba' in q.inner_text('#avaliar')
    q.close()
    c.set_offline(False)
    p.reload()
    assert p.locator('#avaliar textarea').last.input_value()=='Evolução offline'
    assert p.locator('#avaliar textarea').first.input_value()=='Critério offline'
    home=base+'aprendizado.html#sessao'
    p.goto(home)
    p.select_option('#quick-mode','explore')
    p.select_option('#quick-minutes','5')
    p.click('#quick-review a')
    p.wait_for_url('**/praticar.html?**')
    group=p.locator('details[id^=missao-][open]').first
    group.locator('.focus-action').click()
    p.keyboard.press('Escape')
    group.locator('form input').fill('1')
    group.locator('[id$="-confidence"]').select_option('3')
    p.wait_for_function("sessions.initial().draft?.confidence===3")
    p.reload()
    assert group.locator('form input').input_value()=='1'
    assert group.locator('[id$="-confidence"]').input_value()=='3'
    p.goto(base+'aprendizado.html#backup')
    with p.expect_download() as download:
        p.click('#download-all')
    data=json.loads(download.value.path().read_text())['data']
    assert data['evolucoes']['erros-de-classificacao']['text']=='Evolução offline'
    assert data['sessoes']['active']['draft']['value']=='1'
    p.goto(home)
    assert p.input_value('#quick-mode')=='explore' and p.input_value('#quick-minutes')=='5'
    p.get_by_text('Cancelar sessão',exact=True).click()
    p.wait_for_function('!sessions.initial()')
    assert p.evaluate("JSON.parse(localStorage['universal-ai.sessoes.v1']).history.length")==0
    p.select_option('#quick-minutes','5')
    p.click('#quick-review a')
    p.wait_for_url('**/praticar.html?**')
    wrong=p.evaluate('sessions.question(sessions.step)[1]===1?"2":"1"')
    group.locator('form input').fill(wrong)
    group.locator('form button').first.click()
    group.get_by_text('Relatório e próxima revisão').wait_for()
    p.goto(home)
    p.evaluate("""()=>{
        const key='universal-ai.sessoes.v1',data=JSON.parse(localStorage[key]);
        data.history=Array.from({length:365},(_,i)=>({...data.history[0],token:'teste-'+i}));
        localStorage[key]=JSON.stringify(data)
    }""")
    p.reload()
    for box in p.locator('#central > details').all():
        box.locator(':scope > summary').click()
    assert '365 registros' in p.inner_text('#central')
    p.locator('#central details details summary').first.click()
    assert 'Esperado' in p.inner_text('#central')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    p.select_option('#quick-minutes','10')
    p.click('#quick-review a')
    p.wait_for_url('**/praticar.html?**')
    group.locator('.focus-action').click()
    group.locator('form input').fill('1')
    group.locator('form button').first.click()
    group.get_by_text('Próxima missão').click()
    p.wait_for_url('**foco=1**')
    p.wait_for_selector('dialog[open]')
    assert group.locator('form input').bounding_box()['width']>40
    p.goto(base+'praticar.html#decisoes')
    cases=p.locator('#decisoes > details')
    assert cases.count()==4
    for case in cases.all():
        case.locator(':scope > summary').click()
        for label in ('Próxima decisão','Ver síntese'):
            case.locator('div div button').first.click()
            case.get_by_text(label,exact=True).click()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    cases.last.locator('a[data-import]').click()
    p.wait_for_selector('#portfolio:visible')
    assert p.evaluate('[...document.querySelectorAll("#portfolio textarea")].some(t=>t.value.includes("ROI"))')


if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in (360,1440):
            c=b.new_context(viewport=dict(width=width,height=850),is_mobile=width<500,has_touch=width<500)
            c.set_default_timeout(7000)
            errors=[]
            c.on('page',lambda page:page.on('pageerror',lambda e:errors.append(str(e))))
            run(c,sys.argv[1])
            assert not errors,errors
            c.close()
            print(width,'OK',flush=True)
