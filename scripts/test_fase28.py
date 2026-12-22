"""Integridade entre abas, treino equivalente e feedback específico."""
import os
import sys
from playwright.sync_api import sync_playwright
from test_fase17 import check


def run(p,base):
    url=base+'aprendizado.html'
    pages=[p,p.context.new_page()]
    errors=[]
    for i,page in enumerate(pages):
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(12000)
        page.goto(url+'?questao='+str(i*5)+'#questoes26')
        q=page.locator('#questoes26')
        q.locator('legend').wait_for()
        q.locator(f'input[value="{i}"]').check()
        q.locator('select').last.select_option('2')
    for page in pages:
        q=page.locator('#questoes26')
        q.get_by_text('Conferir resposta').click()
        q.get_by_text('Próxima questão').wait_for()
    key="JSON.parse(localStorage['universal-ai.questoes.v1'])"
    assert len(p.evaluate(key+'.attempts'))==1,'Pontuação duplicada'
    assert 'treino livre' in q.inner_text().lower()
    pages[1].close()
    assert 'Próximas · 1' in p.locator('#memoria25').text_content()
    check(p)
    p.locator('#modo28').click()
    assert not p.locator('#evolucao26').is_visible()
    p.locator('#modo28').click()
    p.evaluate('''()=>{const key='universal-ai.questoes.v1',d=JSON.parse(localStorage[key]);
        const x=d.attempts[0];d.attempts.push({...x,id:5,at:x.at+1});
        localStorage[key]=JSON.stringify(d)}''')
    p.goto(url+'#hoje')
    p.locator('#evolucao26 > summary').click()
    p.locator('#evolucao26').get_by_text('equivalentes preservados',exact=False).wait_for()
    assert 'Próximas · 1' in p.locator('#memoria25').text_content()
    assert len(p.evaluate(key+'.attempts'))==2
    p.goto(url+'?questao=19#questoes26')
    q=p.locator('#questoes26')
    q.locator('input[inputmode]').fill('12')
    q.locator('select').last.select_option('2')
    q.get_by_text('Conferir resposta').click()
    q.get_by_text('acima do esperado',exact=False).wait_for()
    p.goto(url+'#hoje')
    p.goto(url+'#questoes26')
    if not q.locator('legend').is_visible():p.reload()
    q.locator('legend').wait_for()
    assert 'questao=19' not in p.url and 'Treino livre' not in q.inner_text()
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
