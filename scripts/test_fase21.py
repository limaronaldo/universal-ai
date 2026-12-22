"""Retomada, conflitos, retenção e indicadores no navegador descartável."""
import os
import sys
from playwright.sync_api import sync_playwright
from test_fase17 import check


def test_flow(context, base):
    p = context.new_page()
    p.set_default_timeout(12000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.goto(base+'praticar.html#oficina-0')
    box = p.locator('#oficina-0')
    box.locator('input').first.fill('6')
    box.locator('button').first.click()
    box.locator('input').last.fill('32')
    p.reload()
    box.locator('input').nth(1).wait_for()
    assert box.locator('input').last.input_value() == '32'
    box.locator('button').last.click()
    p.goto(base+'aprendizado.html#hoje')
    assert p.evaluate("progress21.timeline().filter(a=>a.id==='oficina-0').length===1")
    assert p.evaluate("practice.snapshot().records['oficina-0'].attempts.at(-1).mode==='assistido'")
    assert '10 min estimados' in p.locator('#hoje').inner_text()
    assert p.evaluate("""()=>{
        practice.snapshot().records['oficina-0'].due=practice.snapshot().day;
        practice.record('oficina-0',true,true,'assistido',1);
        return practice.snapshot().records['oficina-0'].level===0
    }""")
    p.goto(base+'praticar.html#avancado-0')
    f = p.locator('#avancado-0')
    f.locator('details summary').click()
    f.locator('input').first.fill('7')
    f.get_by_text('Analisar a decisão').click()
    f.locator('input[type=radio]').first.check()
    f.locator('textarea').fill('O texto privado fica apenas nesta aba.')
    p.reload()
    assert f.locator('textarea').input_value() == ''
    f.locator('select').select_option('yes')
    f.locator('textarea').fill('Uma afirmação depende de dados de origem verificável.')
    other = context.new_page()
    other.goto(p.url)
    other.locator('#avancado-0 textarea').wait_for()
    f.locator('textarea').fill('Oito estudos ainda precisam de fontes e de validação.')
    other.locator('#avancado-0 textarea').fill('Uma alteração simultânea na segunda aba.')
    other.get_by_text('A atividade mudou em outra aba.',exact=False).first.wait_for()
    other.close()
    p.reload()
    assert f.locator('textarea').input_value().startswith('Oito')
    f.get_by_text('Conferir critérios').click()
    assert p.evaluate("practice.snapshot().records['avancado-0'].attempts.at(-1).mode==='assistido'")
    assert not p.evaluate("localStorage.getItem('universal-ai.atividade.avancado-0.v1')")
    p.goto(base+'aprendizado.html#hoje')
    p.locator('#meus-erros summary').click()
    assert 'Cálculo' in p.locator('#meus-erros').inner_text()
    p.locator('#tutor21 summary').click()
    p.locator('#tutor21 select').nth(1).select_option('Português')
    p.locator('#tutor21 a[href^="catalogo.html"]').wait_for()
    check(p)
    assert not errors, errors


if __name__=='__main__':
    engine=os.getenv('BROWSER','chromium')
    with sync_playwright() as pw:
        b=getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'))
        for width in (360,1440):
            c=b.new_context(viewport={'width':width,'height':820},is_mobile=width==360,has_touch=width==360)
            test_flow(c,sys.argv[1])
            c.close()
            print(engine,width,'OK',flush=True)
