"""Painéis abertos, conflito de rascunhos, cópia seletiva e métricas."""
import json
import os
import sys
from playwright.sync_api import sync_playwright


def check(p):
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    if os.getenv('AXE_PATH'):
        p.add_script_tag(path=os.environ['AXE_PATH'])
        issues=p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])""")
        assert not issues,issues


def run(c,base):
    p=c.new_page()
    p.on('dialog',lambda d:d.accept())
    p.goto(base+'aprendizado.html#hoje')
    p.wait_for_selector('#hoje h3')
    check(p)
    p.goto(base+'praticar.html#decisao-0')
    q=c.new_page()
    q.goto(p.url)
    box=p.locator('#decisao-0')
    box.locator('textarea').fill('Conferi os registros')
    q.locator('#decisao-0 textarea').fill('Versão antiga')
    assert 'Outra aba' in q.inner_text('#decisao-0')
    q.close()
    box.locator('div div button').first.click()
    box.get_by_text('Próxima decisão').click()
    p.reload()
    assert 'já circulou' in box.inner_text()
    assert 'Conferi os registros' in box.inner_text()
    check(p)
    p.goto(base+'aprendizado.html#hoje')
    p.locator('#hoje a[href*="decisao-0"]').click()
    box.get_by_text('Reiniciar e arquivar').click()
    assert 'Tentativas anteriores' in box.inner_text()
    box.locator('div div button').last.click()
    box.get_by_text('Próxima decisão').click()
    assert 'Como documentar' in box.inner_text()
    p.goto(base+'aprendizado.html#backup')
    with p.expect_download() as saved:
        p.click('#download-track')
    data=json.loads(saved.value.path().read_text())
    row=data['data']['decisoes']['0']
    assert row['step']==1 and row['past'][0]['notes'][0]=='Conferi os registros'
    row['id']='importado'
    p.set_input_files('#upload-all',dict(name='copia.json',mimeType='application/json',buffer=json.dumps(data).encode()))
    p.get_by_text('Mesclar Simulações',exact=False).click()
    with p.expect_navigation(wait_until='load'):
        p.get_by_text('Importar seleção',exact=True).click()
    p.wait_for_function("JSON.parse(localStorage['universal-ai.decisoes.v1'])[0].past.length===2")
    p.goto(base+'aprendizado.html#sessao')
    p.evaluate("""()=>{
        const now=Date.now(),history=[false,true,false].map((ok,i)=>{
            const at=now-i*7*86400000;
            return {token:'teste-'+i,started:at,end:at,plan:[{n:0,hard:false,seed:2-i}],
                answers:[{ok,at,recovered:ok,confidence:3,value:'1',assisted:false}]};
        });
        localStorage['universal-ai.sessoes.v1']=JSON.stringify({history,counters:Array(12).fill(3)});
    }""")
    p.reload()
    notebook=p.locator('#central > details').nth(1)
    notebook.locator(':scope > summary').click()
    notebook.locator('details summary').first.click()
    assert 'Reincidente' in notebook.inner_text()
    notebook.locator('details select').first.select_option('3')
    p.wait_for_function("JSON.parse(localStorage['universal-ai.sessoes.v1']).history[0].answers[0].cause===3")
    metrics=p.locator('#central > details').last
    metrics.locator('summary').click()
    metrics.locator('select').select_option('1')
    assert '7–13 dias · 0/1' in metrics.inner_text()
    check(p)
    p.goto(base+'praticar.html#decisao-1')
    p.evaluate("""()=>{Storage.prototype.setItem=()=>{throw new DOMException('QuotaExceededError')}}""")
    p.fill('#decisao-1 textarea','Manter na tela')
    assert 'Não foi possível salvar' in p.inner_text('#decisao-1')
    assert p.input_value('#decisao-1 textarea')=='Manter na tela'


if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in (360,1440):
            c=b.new_context(viewport=dict(width=width,height=850),is_mobile=width<500,has_touch=width<500)
            c.set_default_timeout(7000)
            errors=[]
            c.on('page',lambda page:page.on('pageerror',lambda e:errors.append(str(e))))
            run(c,sys.argv[1])
            assert not errors,errors
            c.close()
            print(width,'OK',flush=True)
