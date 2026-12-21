"""Integridade do portfólio, retomada e idiomas em perfis descartáveis."""
import os
import sys
from playwright.sync_api import sync_playwright
from test_fase17 import check


def run(p,base):
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(12000)
    p.goto(base+'portfolio.html#estudos-de-caso')
    box=p.locator('#estudos-de-caso')
    box.get_by_text('Exibir formulário completo',exact=True).click()
    text=box.locator('textarea')
    save=box.get_by_text('Registrar no portfólio',exact=True)
    for sentence in ['x','Um mesmo conteúdo em todos os campos']:
        for n in range(8):text.nth(n).fill(sentence)
        assert save.is_disabled()
    for n,line in enumerate(['Revisar vendas na reunião de hoje','Prazo de uma manhã para o relatório','Planilha com os contatos da campanha','IA apresentou uma taxa incorreta','Gestora conferiu os registros','Resultado corrigido antes da decisão','Dividir 18 por 120 na planilha','Conferir a origem das taxas de venda']):
        text.nth(n).fill(line)
    box.locator('fieldset input').first.fill('15')
    save.click()
    text.first.fill('Segunda reunião de vendas do mês')
    save.click()
    text.first.fill('Rascunho ainda incompleto')
    box.get_by_text('Versões registradas · 2',exact=True).click()
    box.locator('summary').filter(has_text='v1 ·').first.click()
    p.once('dialog',lambda dialog:dialog.accept())
    box.get_by_text('Restaurar como rascunho',exact=True).click()
    assert text.first.input_value()=='Revisar vendas na reunião de hoje'
    p.goto(base+'aprendizado.html#hoje')
    p.wait_for_selector('#painel24 a')
    assert p.evaluate("progress21.timeline().filter(e=>e.type==='Estudo de caso').length===2")
    assert p.evaluate("""async()=>{
        const extras=await (await fetch('dados/apoios.json')).json(),cards=await (await fetch('dados/catalogo.json')).json();
        return [...new Set(routes22.byId.values())].every(g=>['Português','Espanhol','Inglês'].every(l=>
            extras.some(x=>x.topic===g.name&&x.lang===l)||cards.some(c=>g.ids.includes(c.id)&&c.idiomas.includes(l))));
    }""")
    p.goto(base+'catalogo.html#leituras24')
    p.wait_for_selector('#leituras24 li a')
    assert p.locator('#leituras24 li a').count()==14
    p.goto(base+'catalogo.html#bradesco-fluencia')
    p.locator('li:target').get_by_text('Estudar em blocos',exact=True).click()
    micro=p.locator('li:target .micro23')
    micro.locator('select').first.select_option('10')
    micro.locator('textarea').nth(2).fill('Notas de leitura')
    micro.locator('input[type=checkbox]').first.check()
    p.goto(base+'aprendizado.html#hoje')
    p.click('#painel24 a[href*="bradesco-fluencia"]')
    assert micro.locator('select').first.input_value()=='10'
    assert micro.locator('textarea').nth(2).input_value()=='Notas de leitura'
    assert micro.locator('input[type=checkbox]').first.is_checked()
    micro.locator('input[type=checkbox]').last.check()
    micro.locator('textarea').nth(-1).fill('Revisaria o resumo com a fonte original.')
    micro.get_by_text('Concluir bloco',exact=True).click()
    check(p)
    p.goto(base+'aprendizado.html#hoje')
    p.wait_for_selector('#painel24 a')
    assert p.evaluate("progress21.timeline().some(e=>e.type==='Bloco de estudo'&&e.minutes===10)")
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
