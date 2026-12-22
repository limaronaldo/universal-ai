"""Conclusão diária, retomada e desafios entre competências."""
import os
import sys
from playwright.sync_api import sync_playwright
from test_fase17 import check


def run(p,base):
    url=base+'aprendizado.html'
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url+'?questao=0#questoes26')
    q=p.locator('#questoes26')
    for i in range(6):
        if i==5:q.locator('input[inputmode]').fill('80')
        else:q.locator('input[value="0"]').check()
        q.locator('select').last.select_option('2')
        q.get_by_text('Conferir resposta').click()
        q.get_by_text('Próxima questão').click()
    other=p.context.new_page()
    other.goto(url+'#questoes26')
    other.locator('#questoes26 select').first.wait_for(timeout=12000)
    assert 'Sessão concluída' in other.locator('#questoes26').inner_text()
    assert '6 de 6' in other.locator('#questoes26').inner_text()
    check(other)
    other.close()
    p.goto(url+'#dominio29')
    d=p.locator('#dominio29')
    d.locator('select').wait_for()
    assert d.locator('option').count()==5
    d.locator('select').select_option('0')
    d.get_by_text('Iniciar desafio').focus()
    p.keyboard.press('Enter')
    q.locator('legend').wait_for()
    q.get_by_text('Pausar e voltar a Hoje').click()
    p.get_by_text('Retomar desafio em andamento').click()
    for i in range(2):
        q.locator('legend').wait_for()
        if q.locator('input[inputmode]').count():q.locator('input[inputmode]').fill('1')
        else:q.locator('input').first.check()
        q.locator('select').last.select_option('2')
        q.get_by_text('Conferir resposta').click()
        q.get_by_text('Próxima questão').click()
    q.get_by_text('Desafio concluído',exact=False).wait_for()
    p.reload()
    q.get_by_text('Desafio concluído',exact=False).wait_for()
    assert p.evaluate("JSON.parse(localStorage['universal-ai.questoes.v1']).attempts.length") == 8
    check(p)
    p.goto(url+'#memoria25')
    p.locator('#memoria25 meter').first.wait_for()
    assert p.locator('#memoria25 meter').count()==7
    check(p)
    p.goto(url+'#passaporte')
    p.locator('.map29 a').first.wait_for()
    assert p.locator('.map29 a').count()==6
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
