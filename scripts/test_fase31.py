"""Regressões da revisão editorial e do isolamento dos desafios."""
import json
import os
import sys
from playwright.sync_api import sync_playwright
from test_fase17 import check


def run(p,base):
    p.set_default_timeout(18000)
    url=base+'aprendizado.html'
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    def answer(page,choice,confidence='2'):
        q=page.locator('#questoes26')
        q.locator('input[value="'+str(choice)+'"]').check()
        q.locator('select').last.select_option(confidence)
        q.get_by_text('Conferir resposta',exact=True).press('Enter')
        q.get_by_text('Próxima questão',exact=True).wait_for()
        assert page.evaluate("document.activeElement.getAttribute('role')")== 'status'
        return q
    p.goto(url+'#dominio29')
    p.select_option('#dominio29 select','0')
    p.locator('#dominio29 button').press('Enter')
    p.wait_for_selector('#questoes26 legend')
    plan=p.evaluate("JSON.parse(localStorage['universal-ai.dominio.v1'])")
    other=p.context.new_page()
    for n in plan['ids']:
        other.goto(url+'?questao='+str(n)+'#questoes26')
        other.get_by_text('Questão reservada',exact=False).wait_for()
        assert not other.locator('#questoes26 fieldset').count()
    other.close()
    p.reload()
    p.wait_for_selector('#questoes26 legend')
    assert p.evaluate("!JSON.parse(localStorage.getItem('universal-ai.questoes.v1')||'{}').attempts?.length")
    q=answer(p,0,'1')
    q.get_by_text('Próxima questão').press('Enter')
    assert p.evaluate("document.activeElement.id")=='caso31'
    p.goto(url+'#backup')
    p.wait_for_selector('#download-all')
    p.evaluate("localStorage['universal-ai.metas.v1']='{invalido'")
    with p.expect_download() as dl:p.click('#download-all')
    partial=json.loads(dl.value.path().read_text())
    assert 'metas' not in partial['data'] and 'dominio' in partial['data']
    assert 'parcial' in p.inner_text('#transfer-msg')
    assert not p.evaluate("localStorage.getItem('universal-ai.ultimo-backup')")
    p.evaluate("localStorage.removeItem('universal-ai.metas.v1')")
    with p.expect_download() as dl:p.click('#download-all')
    data=dl.value.path().read_bytes()
    assert json.loads(data)['data']['questoes']['attempts'][0]['session31']==plan['at']
    p.evaluate("localStorage.clear();sessionStorage.clear()")
    p.reload()
    p.wait_for_function('!!document.querySelector("#upload-all").onchange')
    p.set_input_files('#upload-all',dict(name='copy.json',mimeType='application/json',buffer=data))
    with p.expect_navigation():p.get_by_text('Importar seleção',exact=True).click()
    p.goto(url+'#hoje')
    p.click('#roteiro29 .next30')
    q=answer(p,0,'1')
    q.get_by_text('Próxima questão').press('Enter')
    q.get_by_text('Amostra insuficiente',exact=False).wait_for()
    assert 'Meta atingida' not in q.inner_text()
    summary=p.evaluate("JSON.parse(localStorage['universal-ai.questoes.v1']).history32[0]")
    assert summary['version']==33 and 'Por tipo' in summary['detail'] and 'undefined' not in summary['detail']
    assert q.locator('summary').filter(has_text='acerto com dúvida').count()==2
    check(p)
    p.evaluate("localStorage.clear();sessionStorage.clear()")
    for n in [13,16,18]:
        p.goto(url+'?questao='+str(n)+'#questoes26')
        q=p.locator('#questoes26')
        q.locator('legend').wait_for()
        if n==16:assert 'Trate sugestões como compromissos' not in q.inner_text()
        else:assert ('No resumo, separe propostas e decisões' if n==13 else 'Diferencie sugestões de acordos na ata') in q.locator('label:has(input[value="0"])').inner_text()
        assert 'Acertou.' in answer(p,1 if n==16 else 0).inner_text()
    assert p.evaluate("""()=>{
        const old=[{id:13,choice:1},{id:16,choice:2},{id:18,choice:0},{id:13}];
        const rows=old.map((x,i)=>({...x,at:Date.now()+i*86400000,ok:i===2}));
        const bank=memory28.project({attempts:rows});
        return bank.ungraded===1 && bank.attempts.map(x=>x.ok).join()==='true,true,false' &&
            bank.attempts.every(x=>memory28.reconcile(x).ok===x.ok)
    }""")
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
