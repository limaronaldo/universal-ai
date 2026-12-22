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
    p.goto(url+'?questao=179#questoes26')
    q=p.locator('#questoes26')
    q.locator('fieldset input').first.fill('4.00.0')
    q.locator('select').last.select_option('2')
    q.get_by_text('Conferir resposta',exact=True).press('Enter')
    q.get_by_text('Digite um número',exact=False).wait_for()
    assert p.evaluate("!JSON.parse(localStorage.getItem('universal-ai.questoes.v1')||'{}').attempts?.length")
    q.locator('fieldset input').first.fill('40.000')
    q.locator('select').last.select_option('2')
    q.get_by_text('Conferir resposta',exact=True).press('Enter')
    q.get_by_text('Próxima questão',exact=True).wait_for()
    assert p.evaluate("JSON.parse(localStorage['universal-ai.questoes.v1']).attempts[0].ok")
    assert p.evaluate("""async()=>{
        const {parseAnswer:f}=await import('./questoes.js?v=33');
        const {choose,rubric}=await import('./dominio.js?v=33');
        const good=[0,2,15,19].map(id=>({id,ok:true,confidence:3}));
        return f('40,000')===40000&&f('2,5')===2.5&&f('2.5')===2.5&&Number.isNaN(f('4.00.0'))&&
            choose(4,0).every(i=>curriculum.groups[Math.floor(i/10)].skill<=2)&&
            choose(4,0,true).some(i=>curriculum.groups[Math.floor(i/10)].skill>2)&&
            rubric(good,4).includes('Meta atingida')&&!rubric(good.slice(0,2),2).includes('Meta atingida')
    }"""
    )
    p.goto(url+'#backup')
    p.wait_for_function('!!document.querySelector("#upload-all").onchange')
    with p.expect_download() as dl:p.click('#download-all')
    data=dl.value.path().read_bytes()
    def file(raw):
        return dict(name='copy.json',mimeType='application/json',buffer=raw)
    p.set_input_files('#verify32',file(data+b' '))
    p.get_by_text('Arquivo não confirmado.',exact=False).wait_for()
    p.set_input_files('#verify32',file(data))
    p.get_by_text('Arquivo conferido.',exact=False).wait_for()
    assert p.evaluate('async()=>!(await copies32.changed()).length')
    p.evaluate("localStorage['universal-ai.colecao.v1']=JSON.stringify({projects:[]})")
    assert p.evaluate("async()=> (await copies32.changed()).join()==='Coleção e versões'")
    p.evaluate("localStorage.clear();sessionStorage.clear()")
    p.reload()
    p.wait_for_function('!!document.querySelector("#upload-all").onchange')
    p.set_input_files('#upload-all',file(data))
    with p.expect_navigation():p.get_by_text('Importar seleção',exact=True).click()
    other=p.context.new_page()
    p.close()
    p=other
    p.on('dialog',lambda d:d.accept())
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url+'#backup')
    with p.expect_navigation():p.click('#undo-all')
    assert p.evaluate("!localStorage['universal-ai.questoes.v1']")
    p.evaluate("""()=>{
        const attempts=[];
        for(let n=0;n<40;n++){
            const g=Math.floor(n/6),id=g*10+[0,1,2,3,4,9][n%6];
            attempts.push({id,choice:1,skill:curriculum.groups[g].skill,at:Date.now()-4*86400000+n,due:Date.now()-86400000,
                ok:false,days:1,confidence:3,title:'Item '+n});
        }
        localStorage['universal-ai.questoes.v1']=JSON.stringify({attempts,limit:10});
    }""")
    p.goto(url+'#memoria25')
    p.reload()
    assert '8 sessões · 80 min' in p.locator('#return32 summary').text_content(),p.locator("#return32 summary").text_content()
    p.locator('#return32 summary').click()
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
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
