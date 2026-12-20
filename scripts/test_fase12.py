"""Verifica a jornada da Fase 12 com armazenamento isolado."""
import os
import sys
from playwright.sync_api import sync_playwright


def test_flow(p, base):
    p.goto(base+'praticar.html#integrador-0')
    box=p.locator('#integrador-0')
    field=box.locator('textarea')
    for i in range(4):
        group=p.locator('#integrador-'+str(i))
        group.evaluate('el=>el.open=true')
        for j in range(4):
            group.locator('select').first.select_option(index=j)
            group.locator('textarea').fill(f'Rascunho {i}-{j}')
    p.reload()
    for i in range(4):
        group=p.locator('#integrador-'+str(i))
        group.evaluate('el=>el.open=true')
        for j in range(4):
            group.locator('select').first.select_option(index=j)
            assert group.locator('textarea').input_value()==f'Rascunho {i}-{j}'
    q=p.context.new_page()
    q.goto(p.url)
    q.locator('#integrador-0 textarea').fill('Outra cópia')
    q.close()
    box.locator('select').first.select_option(index=0)
    assert 'Comparar cópia' in box.inner_text()
    for j,text in [(0,'15 casos'),(1,'Analisei 15 casos'),(0,'20 casos')]:
        box.locator('select').first.select_option(index=j)
        field.fill(text)
        box.get_by_text('Salvar e passar à próxima etapa').click()
    p.once('dialog',lambda d:d.dismiss())
    box.locator('a[data-import]').click()
    assert '#portfolio' not in p.url
    p.once('dialog',lambda d:d.accept())
    box.locator('a[data-import]').click()
    assert 'revisar entrada' in p.input_value('#evidence-4')
    assert p.input_value('#evidence-3')=='Analisei 15 casos'
    for i in range(12):
        variants=p.evaluate("""i=>Array.from({length:12},(_,n)=>missionProblem(i,7+8*n,false)[0].split(' 1 — ')[1].split('. Digite')[0].split(' 2 — ').sort().join('|'))""",i)
        assert len(set(variants))>=3
    p.goto(base+'aprendizado.html#unified')
    p.locator('#all-slots button').first.click()
    p.wait_for_selector('#all-slots article')
    assert 'Começar' in p.inner_text('#journey-start')
    p.click('#journey-start')
    p.go_back()
    p.wait_for_function("document.querySelector('#journey-start').textContent.includes('Retomar')")
    p.goto(base+'aprendizado.html#weekly-report-box')
    report=p.locator('#weekly-report')
    report.get_by_text('Reservar revisão').click()
    report.get_by_text('Já reservado',exact=False).wait_for()
    assert report.get_by_text('Reservar revisão').count()==0
    report.get_by_text('Agora não').click()
    for slug in ('verificar-afirmacoes-da-ia','testes-de-mutacao','erros-de-classificacao','avaliar-fluxo-de-triagem'):
        p.goto(base+'projetos/'+slug+'/')
        p.click('.calibration summary')
        for field in p.locator('.calibration select').all():
            field.select_option(index=1)
        assert p.inner_text('.calibration').count('Referência ·')==3
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')


if __name__=='__main__':
    with sync_playwright() as w:
        browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in (360,1440):
            page=browser.new_context(viewport=dict(width=width,height=820),is_mobile=width==360,has_touch=width==360).new_page()
            page.set_default_timeout(8000)
            errors=[]
            page.on('pageerror',lambda err:errors.append(str(err)))
            test_flow(page,sys.argv[1])
            assert not errors,errors
            print(width,'OK',flush=True)
            page.close()
        browser.close()
