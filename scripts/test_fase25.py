"""Sessões idempotentes, bloqueio de gravações obsoletas e critérios por entrega."""
import os
import sys
from playwright.sync_api import sync_playwright
from test_fase17 import check


def run(p,base):
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(12000)
    url=base+'catalogo.html#bradesco-fluencia'
    p.goto(url)
    p.locator('li:target').get_by_text('Estudar em blocos',exact=True).click()
    m=p.locator('.micro23')
    m.locator('input[type=checkbox]').first.check()
    response=m.locator('textarea').last
    response.fill('x')
    done=m.get_by_text('Concluir bloco',exact=True)
    assert done.is_disabled()
    response.fill('Conferir o trecho original antes de publicar.')
    done.click()
    m.get_by_text('Bloco concluído',exact=True).wait_for()
    q=p.context.new_page()
    q.goto(url)
    q.wait_for_selector('.micro23 textarea:visible')
    m.locator('textarea').nth(2).fill('Apenas uma nota')
    row="JSON.parse(localStorage['universal-ai.blocos.v1'])['bradesco-fluencia']"
    p.wait_for_function(row+".note==='Apenas uma nota'")
    assert len(p.evaluate(row)['history'])==1
    q.locator('.micro23 textarea:visible').first.fill('Outra resposta para testar o conflito.')
    q.get_by_text('Alteração em outra aba',exact=False).wait_for(timeout=5000)
    q.close()
    assert p.evaluate(row)['note']=='Apenas uma nota'
    m.get_by_text('Repetir como nova sessão',exact=True).click()
    p.wait_for_function(row+'.done===false')
    m.locator('textarea:visible').first.fill('Conferir a notícia com fontes independentes.')
    m.get_by_text('Registrar tentativa e comparar',exact=True).click()
    m.locator('textarea').nth(1).fill('Separar melhor as fontes consultadas.')
    for verdict,limit in [('again',1),('partial',3),('ok',14)]:
        m.locator('select').nth(1).select_option(verdict)
        assert m.locator('select').last.evaluate('s=>Math.max(...[...s.options].filter(o=>!o.disabled).map(o=>+o.value))')==limit
    m.locator('input[type=checkbox]').first.check()
    response.fill('Vou comparar com uma segunda fonte independente.')
    m.locator('select').last.select_option('7')
    done.click()
    p.wait_for_function(row+'.history.length===2')
    assert len({h['session'] for h in p.evaluate(row)['history']})==2
    p.goto(base+'aprendizado.html#hoje')
    p.click('#memoria25 summary')
    assert '3 → 7' in p.locator('#memoria25').inner_text()
    check(p)
    p.goto(base+'praticar.html#career-lab')
    lab=p.locator('#career-lab')
    next_step=lab.get_by_text('Continuar',exact=True)
    next_step.click()
    next_step.click()
    assert next_step.is_disabled()
    lab.get_by_text('Explorar livremente',exact=True).click()
    next_step.click()
    for j,word in enumerate('azul verde rosa preto branco amarelo vermelho cinza'.split()):
        if j>=3:lab.locator('textarea').nth(j).fill('Esta é a mesma frase sem contexto 42 '+word)
    lab.locator('fieldset input').fill('15')
    assert '1/1' in lab.locator('fieldset').inner_text()
    check(p)
    next_step.click()
    next_step.click()
    assert lab.get_by_text('Registrar no portfólio',exact=True).is_disabled()
    p.goto(base+'portfolio.html#estudos-de-caso')
    box=p.locator('#estudos-de-caso')
    box.locator('select').first.select_option('8')
    box.get_by_text('Exibir formulário completo',exact=True).click()
    box.locator('fieldset input').first.wait_for()
    assert p.evaluate("""async()=>{const data=await (await fetch('dados/criterios.json')).json();
        return Object.values(guideSequence).filter(x=>x.slug&&data[x.slug]?.length>1).length===26}""")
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
