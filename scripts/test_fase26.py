"""Questões, revisões, tutor e exportação em armazenamento isolado."""
import os
import sys
from playwright.sync_api import sync_playwright
from test_fase17 import check


def run(p,base):
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(10000)
    p.goto(base+'aprendizado.html?questao=5#questoes26')
    q=p.locator('#questoes26')
    q.locator('h3').wait_for()
    assert 'Fluência' in q.locator('h3').inner_text()
    assert q.locator('select').first.locator('option').count()==23
    q.locator('select').nth(2).select_option('1')
    q.locator('select').nth(3).select_option('2')
    q.locator('button').first.click()
    q.get_by_text('Próxima questão').wait_for()
    assert 'Reveja' in q.inner_text()
    p.locator('#memoria25 summary').click()
    assert 'questão 6' in p.locator('#memoria25').inner_text()
    p.locator('#evolucao26 > summary').click()
    p.locator('#evolucao26 select').select_option('90')
    assert '0/1' in p.locator('#evolucao26').inner_text()
    check(p)
    p.evaluate("""()=>{const s={at:Date.now(),rev:'teste',published:true,fields:{0:'oculto',1:'restrição'}};
      localStorage.setItem('universal-ai.case-0.v1',JSON.stringify(s))}""")
    p.goto(base+'portfolio.html#estudos-de-caso')
    p.get_by_text('Galeria e exportação conjunta',exact=True).click()
    p.locator('#include-0').check()
    p.get_by_text('Prévia das últimas versões registradas').click()
    assert p.locator('#estudos-de-caso article').first.is_visible()
    assert 'oculto' not in p.locator('#estudos-de-caso article').first.inner_text()
    check(p)
    assert not errors,errors


if __name__=='__main__':
    engine=os.getenv('BROWSER','chromium')
    with sync_playwright() as pw:
        b=getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'))
        for width in (360,1440):
            c=b.new_context(viewport={'width':width,'height':820},is_mobile=width==360,has_touch=width==360)
            run(c.new_page(),sys.argv[1])
            c.close()
            print(engine,width,'OK',flush=True)
