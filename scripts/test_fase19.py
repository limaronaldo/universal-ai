"""Verificação em navegador descartável com evidência de falha."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from test_fase17 import check


def run(p,base):
    p.goto(base+'aprendizado.html#hoje')
    p.locator('#modo28[aria-pressed=true]').click()
    assert p.evaluate('Object.keys(phase19.projects).length')==26
    p.select_option('#session-size','30')
    p.locator('#hoje article button').first.click()
    titles=p.locator('#hoje article strong').all_text_contents()
    p.reload()
    assert p.input_value('#session-size')=='30'
    assert titles==p.locator('#hoje article strong').all_text_contents()
    check(p)
    p.goto(base+'portfolio.html?origem=erros-de-classificacao#reflexao')
    assert p.locator('#reflexao select').nth(1).input_value()=='5'
    p.locator('#reflexao select').nth(1).select_option('3')
    p.reload()
    assert p.locator('#reflexao select').nth(1).input_value()=='3'
    p.get_by_text('Sugestão do projeto',exact=False).click()
    assert p.locator('#reflexao select').nth(1).input_value()=='5'
    p.goto(base+'praticar.html#avancado-0')
    first=p.locator('#avancado-0')
    first.locator('input').fill('8')
    first.get_by_text('Analisar a decisão').click()
    first.get_by_label('Separar os não rastreáveis',exact=False).check()
    first.locator('textarea').fill('Verificar o documento antes de confiar no número informado.')
    first.get_by_text('Conferir critérios').click()
    assert 'corretos' in first.inner_text()
    before=first.locator('strong').inner_text()
    first.get_by_text('Tentar com outros dados').click()
    assert first.locator('strong').inner_text()!=before
    assert p.locator('#avancados > details input').count()==16
    check(p)
    p.goto(base+'aprendizado.html#competency-board')
    for selector in ('#competency-board article','#skill-progress .ua-grid > div','#passport-body article'):
        assert 'Aplicar' in p.locator(selector).nth(2).text_content()
    p.goto(base+'portfolio.html#collection')
    p.fill('#work-title','Caso de teste')
    p.fill('#evidence-0','Projeto com dados simulados <b>exemplo</b>')
    p.click('#add-work')
    p.goto(base+'portfolio.html#vitrine-publica')
    p.locator('#vitrine-publica input').first.check()
    p.locator('#vitrine-publica input').last.check()
    check(p)
    with p.expect_download() as out:
        p.get_by_text('Exportar HTML',exact=True).click()
    html=out.value.path().read_text()
    assert 'Caso de teste' in html and '&lt;b&gt;' in html and 'Dados simulados' in html


if __name__=='__main__':
    engine=os.getenv('BROWSER','chromium')
    with sync_playwright() as pw:
        browser=getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'))
        for width in (360,1440):
            c=browser.new_context(viewport=dict(width=width,height=850),is_mobile=width<500,has_touch=width<500)
            c.set_default_timeout(12000)
            c.tracing.start(screenshots=True,snapshots=True)
            p=c.new_page()
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            try:
                run(p,sys.argv[1])
                assert not errors,errors
                print(engine,width,'OK',flush=True)
            except Exception:
                if os.getenv('RUNNER_TEMP'):
                    d=Path(os.environ['RUNNER_TEMP'])/'diagnostico'
                    d.mkdir(exist_ok=True)
                    p.screenshot(path=d/f'{engine}-{width}.png')
                    c.tracing.stop(path=d/f'{engine}-{width}.zip')
                raise
            c.close()
