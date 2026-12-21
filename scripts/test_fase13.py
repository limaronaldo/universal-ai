"""Fluxos em armazenamento isolado, inclusive recuperação seguida de recarga."""
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

def flow(ctx,base):
    p=ctx.new_page()
    q=ctx.new_page()
    for page,value in [(p,'original'),(q,'recente')]:
        page.goto(base+'praticar.html#integrador-0')
        page.fill('#integrador-0 textarea',value)
    box=q.locator('#integrador-0')
    copy=box.locator('details').filter(has_text='original').filter(has_text='Recuperar esta cópia').last
    copy.locator('summary').first.click()
    copy.get_by_text('Recuperar esta cópia').click()
    q.reload()
    assert box.locator('textarea').input_value()=='original'
    count=lambda:q.evaluate("Object.keys(JSON.parse(localStorage.getItem('universal-ai.edicao-0-0.v1'))).length")
    assert count()==3
    box.get_by_text('Descartar rascunho exibido').click()
    assert count()==2
    box.get_by_text('Desfazer descarte').click()
    assert count()==3
    q.reload()
    assert box.locator('textarea').input_value()=='original'
    q.close()
    p.goto(base+'aprendizado.html#weekly-report-box')
    report=p.locator('#weekly-report')
    link=report.locator('a[href*="missao-"]').first
    first=link.get_attribute('href')
    report.get_by_text('Adiar 24 horas').click()
    p.reload()
    report.get_by_text('Mostrar sugestão').click()
    report.get_by_text('Outra sugestão').click()
    assert link.get_attribute('href')!=first
    p.evaluate("practice.record('missao-0',true,true,'demonstrar','teste')")
    p.reload()
    assert 'Aplicar' in p.locator('#skill-progress').text_content()
    assert 'Aplicar' in p.locator('#evidencia-2').text_content()
    p.goto(base+'portfolio.html#collection')
    p.fill('#work-title','Teste')
    p.fill('#evidence-0','Primeiro')
    p.click('#add-work')
    p.on('dialog',lambda d:d.accept())
    for s in ['Segundo','Terceiro']:
        p.fill('#evidence-0',s)
        p.click('#update-work')
    p.locator('details:has(> #compare-work) > summary').click()
    p.select_option('#compare-work select','0')
    assert p.inner_text('#compare-work del')=='Primeiro'
    assert p.inner_text('#compare-work ins')=='Terceiro'
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    for item in json.loads(Path(__file__).with_name('projetos.json').read_text()).values():
        p.goto(base+'projetos/'+item['slug']+'/')
        assert p.locator('.calibration select').count()==3,item['slug']
        assert 'Referência ·' not in p.locator('.calibration').text_content()

if __name__=='__main__':
    with sync_playwright() as w:
        b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in [360,1440]:
            ctx=b.new_context(viewport=dict(width=width,height=820),is_mobile=width<700,has_touch=width<700)
            ctx.set_default_timeout(8000)
            errors=[]
            ctx.on('page',lambda p:p.on('pageerror',lambda e:errors.append(str(e))))
            flow(ctx,sys.argv[1])
            assert not errors,errors
            ctx.close()
            print(width,'OK',flush=True)
