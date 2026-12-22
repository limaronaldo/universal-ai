"""Retomada, proteção de intervalos, consolidação e passaporte."""
import os
import sys
from playwright.sync_api import sync_playwright
from test_fase17 import check


def run(p,base):
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(14000)
    url=base+'aprendizado.html'
    p.goto(url+'?questao=0#questoes26')
    q=p.locator('#questoes26')
    q.locator('legend').wait_for()
    q.locator('input[value="0"]').check()
    q.locator('select').last.select_option('2')
    p.reload()
    q.locator('legend').wait_for()
    assert q.locator('input[value="0"]').is_checked()
    assert q.locator('select').last.input_value()=='2'
    q.get_by_text('Conferir resposta').click()
    q.get_by_text('Próxima questão').click()
    assert 'questao=1&' in p.url,p.url
    q.locator('select').nth(1).select_option('5')
    number=q.locator('input[inputmode]')
    number.fill('80,0')
    p.reload()
    assert number.input_value()=='80,0'
    assert q.locator('select').nth(1).input_value()=='5'
    q.locator('select').last.select_option('2')
    q.get_by_text('Conferir resposta').click()
    q.get_by_text('Acertou.',exact=False).wait_for()
    check(p)
    key="JSON.parse(localStorage['universal-ai.questoes.v1'])"
    assert len(p.evaluate(key+'.attempts'))==2
    p.goto(url+'?questao=5#questoes26')
    q.get_by_text('Treino livre',exact=False).wait_for()
    q.locator('input[value="1"]').check()
    q.locator('select').last.select_option('1')
    q.get_by_text('Conferir resposta').click()
    q.get_by_text('Próxima questão').wait_for()
    assert len(p.evaluate(key+'.attempts'))==2
    p.evaluate("""()=>{const k='universal-ai.questoes.v1',d=JSON.parse(localStorage[k]);
      d.attempts=Array.from({length:2000},(_,i)=>({...d.attempts[0],at:Date.now()-5000+i}));
      localStorage[k]=JSON.stringify(d)}""")
    p.goto(url+'?questao=19#questoes26')
    number.fill('9')
    q.locator('select').last.select_option('1')
    q.get_by_text('Conferir resposta').click()
    q.get_by_text('Próxima questão').wait_for()
    data=p.evaluate(key)
    assert len(data['attempts'])==2000 and list(data['months'].values())[0]['correct']==1
    assert data['attempts'][-1]['days']==1
    p.goto(url+'#evidencia-0')
    with p.expect_download() as dl:p.locator('#pass-en').click()
    assert 'Learning passport' in dl.value.path().read_text()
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
