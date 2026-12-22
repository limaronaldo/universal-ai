"""Decisões de entrada, prática, retenção e proteção da transferência."""
import json
import os
import sys
from playwright.sync_api import sync_playwright
from test_fase17 import check


def run(p,base):
    p.set_default_timeout(25000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    url=base+'aprendizado.html'
    p.goto(url+'#hoje')
    p.locator('#modo28[aria-pressed=true]').click()
    p.click('#roteiro29 .next30')
    p.select_option('#dominio29 select','0')
    p.locator('#dominio29 button').press('Enter')
    q=p.locator('#questoes26')
    q.get_by_text('Em avaliação',exact=False).wait_for()
    q.get_by_text('Pausar e voltar a Hoje').click()
    p.click('#roteiro29 .next30')
    for i in range(2):
        q.locator('legend').wait_for()
        if q.locator('input[inputmode]').count():q.locator('input[inputmode]').fill('999')
        else:q.locator('input[value="2"]').check()
        q.locator('select').last.select_option('2')
        q.get_by_text('Conferir resposta').click()
        q.get_by_text('Próxima questão').click()
    q.get_by_text('Reforce antes',exact=False).wait_for()
    assert not p.locator('.next30[href*="desafio="]').count()
    q.get_by_text('Treinar outro caso',exact=False).first.click()
    q.locator('legend').wait_for()
    q.locator('input').first.check()
    q.locator('select').last.select_option('2')
    q.get_by_text('Conferir resposta').click()
    assert p.evaluate("JSON.parse(localStorage['universal-ai.questoes.v1']).attempts.every(x=>x.days===1)")
    assert p.evaluate("JSON.parse(localStorage['universal-ai.questoes.v1']).attempts.length===2")
    check(p)
    p.goto(base+'catalogo.html')
    if not p.is_visible('#track'):p.click('#extra-filters summary')
    p.wait_for_selector('#shortlist30 a')
    for value in ['usuario-de-ia','ia-for-business','expert-em-ia','desenvolvedor-com-ia']:
        p.select_option('#track',value)
        assert p.locator('#shortlist30 a').count()==3
        assert p.locator('#shortlist30 a').evaluate_all('(links,t)=>links.every(a=>document.getElementById(a.hash.slice(1)).dataset.percursos.includes(t))',value)
    p.locator('#shortlist30 a').first.click()
    p.wait_for_selector('#results li:target')
    check(p)
    p.goto(base)
    p.click('#por-onde-comecar summary')
    for item in ['objetivo-desenvolvedor','trabalho-usuario','programa-nao','idioma-pt']:
        p.check('#start-'+item)
    p.click('#start-form button[type=submit]')
    assert p.locator('#first30').get_attribute('href').endswith('#enap-python')
    p.goto(url+'#backup')
    p.wait_for_function('!!document.querySelector("#upload-all").onchange')
    data=dict(format='universal-ai',version=1,data=dict(questoes=dict(attempts=[],limit=10)))
    p.set_input_files('#upload-all',dict(name='a.json',mimeType='application/json',buffer=json.dumps(data).encode()))
    p.locator('#preview-all input').first.check()
    with p.expect_navigation():p.click('#preview-all button')
    p.wait_for_selector('#undo-all')
    p.evaluate("localStorage['universal-ai.questoes.v1']=JSON.stringify({attempts:[],limit:15})")
    p.locator('#undo-all').press('Enter')
    assert 'interrompida' in p.inner_text('#transfer-msg')
    assert p.evaluate("JSON.parse(localStorage['universal-ai.questoes.v1']).limit===15")
    # Cenário independente de retenção, sem uma reserva de desafio no navegador.
    p.evaluate("localStorage.removeItem('universal-ai.dominio.v1')")
    for index,days in enumerate([2,7,21,45,90]):
        p.goto(url+'?questao='+str(5 if index%2 else 0)+'#questoes26')
        q.locator('legend').wait_for()
        q.locator('input[value="'+('1' if index%2 else '0')+'"]').check()
        q.locator('select').last.select_option('2')
        q.get_by_text('Conferir resposta').click()
        q.get_by_text('Acertou.',exact=False).first.wait_for()
        assert p.evaluate("JSON.parse(localStorage['universal-ai.questoes.v1']).attempts.at(-1).days")==days
        if index:assert 'Retenção confirmada' in q.inner_text()
        p.evaluate("""days=>{
            const key='universal-ai.questoes.v1',bank=JSON.parse(localStorage[key]);
            for(const x of bank.attempts) for(const k of ['at','due']){
                const d=new Date(x[k]);d.setDate(d.getDate()-days);x[k]=+d;
            }
            localStorage[key]=JSON.stringify(bank);
        }""",days)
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
