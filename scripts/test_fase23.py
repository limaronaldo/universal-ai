"""Grafo, estudo curto e relatos privados em navegador descartável."""
import os
import sys
from playwright.sync_api import sync_playwright
from test_fase17 import check


def run(p,base):
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(7000)
    p.goto(base+'aprendizado.html#hoje')
    p.locator('#modo28[aria-pressed=true]').click()
    p.wait_for_selector('#tutor21')
    assert p.evaluate("""()=>{
        const {tasks}=practice.snapshot(),all=[...routes22.byId.values()];
        return all.length===219&&new Set(all.flatMap(g=>g.practices)).size>=40&&
            all.every(g=>g.practices.every(k=>tasks.get(k)?.skill===g.skill));
    }""")
    p.click('#objetivos22 > summary')
    p.locator('#objetivos22 select').select_option('1')
    p.locator('#objetivos22 li summary').first.click()
    p.locator('#objetivos22 li details').first.get_by_text('Espanhol',exact=False).first.wait_for()
    p.click('#tutor21 summary')
    p.locator('#tutor21 select').nth(2).select_option('5')
    p.locator('#tutor21 select').nth(1).select_option('Português')
    p.click('#tutor21 a[href^="catalogo.html"]')
    p.wait_for_url('**/catalogo.html#*')
    p.wait_for_selector('li:target details[open] select')
    field=p.locator('li:target details[open] select').first
    assert field.input_value()=='5'
    field.select_option('60')
    assert p.locator('li:target details[open] ol li').count()==5
    check(p)
    p.goto(base+'praticar.html#career-lab')
    lab=p.locator('#career-lab')
    choice=lab.locator('select').first
    choice.wait_for()
    assert choice.locator('option').count()==8
    for i in range(8):
        choice.select_option(str(i))
        assert 'Etapa 1 de 6' in lab.inner_text()
    forward=lab.get_by_text('Continuar',exact=True)
    forward.click()
    assert 'Cenário simulado' in lab.inner_text()
    forward.click()
    examples=['Relato <teste> com cálculo de retorno 0','Custo limitado ao orçamento anual','Planilha de dois cenários financeiros','Assistente calculou o custo da implantação','Analista conferiu cada lançamento','Economia depende do volume mensal','Retorno de 50 por cento no primeiro cenário','Avaliar o risco de variação do consumo']
    for i in range(8):
        if i==3:
            forward.click()
        lab.locator('textarea').nth(i).fill(examples[i])
    for j,v in enumerate(['6000','6000','12000','50','-25']):
        lab.locator('fieldset input').nth(j).fill(v)
    forward.click()
    lab.locator('textarea').nth(8).fill('A alternativa exige limitar a perda.')
    lab.locator('select').nth(2).select_option('3')
    assert '15/100' in lab.inner_text()
    forward.click()
    lab.get_by_text('Registrar no portfólio',exact=True).click()
    p.evaluate("document.fonts.ready")
    p.evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
    bounds=p.evaluate("""()=>({
        width:innerWidth,doc:document.documentElement.scrollWidth,visual:visualViewport.width,
        controls:[...document.querySelectorAll('#career-lab :is(select,textarea,button)')].filter(n=>{
            const rect=n.getBoundingClientRect();
            return rect.right>innerWidth+1||rect.left< -1;
        }).map(n=>n.tagName),
        overflow:[...document.querySelectorAll('body *')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1).slice(0,20).map(n=>[n.tagName,n.id,n.className,n.clientWidth,n.scrollWidth])
    })""")
    assert bounds['doc']<=bounds['width']+1 and not bounds['controls'],bounds
    check(p)
    q=p.context.new_page()
    q.goto(base+'portfolio.html#estudos-de-caso')
    box=q.locator('#estudos-de-caso')
    box.get_by_text('Exibir formulário completo',exact=True).click()
    box.locator('textarea').first.wait_for(timeout=7000)
    assert box.locator('select').first.locator('option').count()==34
    assert box.locator('textarea').first.input_value()=='Relato <teste> com cálculo de retorno 0'
    with q.expect_download() as download:
        box.get_by_text('HTML',exact=True).click()
    assert '&lt;teste&gt;' in download.value.path().read_text()
    check(q)
    box.locator('textarea').first.fill('Outra aba')
    for _ in range(3):lab.get_by_text('Voltar',exact=True).click()
    lab.locator('textarea').first.fill('Conflito')
    assert 'outra aba' in lab.inner_text()
    assert q.evaluate("JSON.parse(localStorage['universal-ai.case-7.v1']).fields[0]")== 'Outra aba'
    q.goto(base+'projetos/revisar-resumo-com-fontes/')
    q.click('a[href*="?caso="]')
    q.wait_for_selector('#estudos-de-caso textarea',state='attached')
    assert q.evaluate("document.querySelector('#estudos-de-caso select').selectedOptions[0].textContent.includes(guideSequence[new URLSearchParams(location.search).get('caso')].projectTitle)")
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
