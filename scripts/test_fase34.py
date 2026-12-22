"""Progresso, simulações, modo essencial e recuperação de históricos."""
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
    p.goto(url+'#hoje')
    p.wait_for_selector('#modo28[aria-pressed=true]')
    p.click('#roteiro29 .next30')
    q=p.locator('#questoes26')
    q.locator('legend').wait_for()
    assert p.get_attribute('#modo28','aria-pressed')=='true'
    q.locator('input[value="0"]').check()
    q.locator('select').last.select_option('2')
    q.get_by_text('Conferir resposta',exact=True).click()
    q.get_by_text('Próxima questão',exact=True).wait_for()
    p.goto(url+'#hoje')
    p.wait_for_selector('#modo28[aria-pressed=true]')
    p.click('#modo28')
    p.reload()
    p.wait_for_selector('#modo28[aria-pressed=false]')
    p.goto(url+'#dominio29')
    p.select_option('#dominio29 select','0')
    p.get_by_text('Treino curto',exact=False).first.wait_for()
    p.select_option('#dominio29 select','4')
    p.get_by_text('Vale meta',exact=False).first.wait_for()
    assert p.evaluate("""async()=>{
        const {eligibility}=await import('./dominio.js?v=34');
        if(!eligibility([0,2,15,17,20]).includes('cálculo obrigatório'))return false;
        const id='transferir-0',read=()=>practice.snapshot().records[id];
        practice.record(id,true,false);
        const later=new Date(practice.snapshot().day),tomorrow=new Date(later);
        later.setDate(later.getDate()+14);tomorrow.setDate(tomorrow.getDate()+1);
        Object.assign(read(),{level:3,due:+later});
        practice.record(id,true,false);
        if(read().level!==3||read().due!==+later||read().recovering||!read().attempts.at(-1).replay)return false;
        practice.record(id,false,false);
        return read().due===+tomorrow&&!read().ok;
    }""")
    p.goto(base+'praticar.html#caso-0')
    box=p.locator('#caso-0')
    buttons=box.locator('button:not(.focus-action)')
    for i in [0,1,3]:buttons.nth(i).click()
    box.get_by_text('Treino com apoio',exact=False).wait_for()
    assert p.evaluate("""()=>{
        const row=practice.snapshot().records['caso-0'];
        return !row.firstIndependent&&row.attempts.at(-1).mode==='assistido'
    }""")
    p.goto(url+'#backup')
    p.wait_for_function('!!document.querySelector("#upload-all").onchange')
    key='universal-ai.blocos.v1'
    def blocks(sessions):
        history=[dict(at=i,time=5,session=str(i),seconds=30,answer='A',days=1) for i in sessions]
        return {'bradesco-fluencia':dict(at=10,rev='rev',time=5,checked=[],note='Nota',answer='Resposta',date='',history=history)}
    def upload(content,kind='universal-ai'):
        raw=json.dumps(dict(format=kind,version=1,data=content)).encode()
        p.set_input_files('#upload-all',dict(name='arquivo.json',mimeType='application/json',buffer=raw))
    p.evaluate("x=>localStorage[x[0]]=JSON.stringify(x[1])",[key,blocks([1,2])])
    reviewKey='universal-ai.revisao.v1'
    reviews=p.evaluate('k=>JSON.parse(localStorage[k])',reviewKey)
    attempts=reviews['records']['transferir-0']['attempts']
    attempts[1]['at']+=10000
    upload(dict(blocos=blocks([1,3]),questoes={'attempts':'bad'},colecao={'projects':[],'version':1},revisao=reviews))
    p.get_by_text('Categorias recusadas',exact=False).wait_for()
    assert 'Questões por tema' in p.inner_text('#transfer-msg')
    p.get_by_label('Mesclar Blocos',exact=False).check()
    p.get_by_label('Mesclar Desafios',exact=False).check()
    check(p)
    with p.expect_navigation():p.get_by_text('Importar seleção',exact=True).click()
    assert p.evaluate("k=>JSON.parse(localStorage[k])",key)==blocks([1,2,3])
    assert p.evaluate("k=>JSON.parse(localStorage[k]).records['transferir-0'].attempts.length",reviewKey)==4
    p.wait_for_function('!!document.querySelector("#upload-all").onchange')
    upload(dict(blocos=json.dumps(blocks([1,3])),questoes='{'),'universal-ai-recovery')
    p.get_by_label('Mesclar Blocos',exact=False).check()
    assert '0 itens ou versões a adicionar' in p.inner_text('#preview-all')
    with p.expect_navigation():p.click('#undo-all')
    assert p.evaluate("k=>JSON.parse(localStorage[k])",key)==blocks([1,2])
    assert p.evaluate("k=>JSON.parse(localStorage[k]).records['transferir-0'].attempts.length",reviewKey)==3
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
