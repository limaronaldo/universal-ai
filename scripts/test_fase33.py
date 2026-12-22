"""Cobertura, retomada, assistência e conflitos entre dispositivos."""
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
    p.wait_for_selector('#questoes26 legend')
    assert p.evaluate("""async()=>{
        const {choose,rubric}=await import('./dominio.js?v=33');
        for(let track=0;track<4;track++){
            const ids=choose(4,track),types=new Set(ids.map(id=>[0,0,1,1,1,2,2,3,3,4][id%10]));
            if(ids.length!==15||new Set(ids.map(memory28.family)).size!==15||types.size<4||!types.has(4))return false;
            if(!rubric(ids.map(id=>({id,ok:true,confidence:3})),15).includes('Meta atingida'))return false;
        }
        return !rubric([0,1,10,11].map(id=>({id,ok:true,confidence:3})),4).includes('Meta atingida')
    }""")
    assert p.evaluate("""()=>{
        const id='transferir-0';
        practice.record(id,false);
        const due=practice.snapshot().records[id].due;
        practice.record(id,true);
        const row=practice.snapshot().records[id];
        return row.attempts.at(-1).mode==='assistido'&&!row.firstIndependent&&row.due===due;
    }""")
    seen=p.evaluate("""()=>{
        const t=Date.now()-3600000;
        localStorage['universal-ai.questoes.v1']=JSON.stringify({attempts:[],seen32:{0:t}});
        return t
    }""")
    # Uma nova navegação carrega o cenário salvo. Espere a leitura do banco
    # terminar antes de testar se o bloqueio sobrevive a uma segunda carga.
    p.goto(url+'?questao=0&tipo=0#questoes26')
    q=p.locator('#questoes26')
    q.get_by_text('Volta a valer pontos',exact=False).wait_for()
    p.reload()
    q.get_by_text('Volta a valer pontos',exact=False).wait_for()
    q.locator('input[value="0"]').check()
    q.locator('select').last.select_option('2')
    q.get_by_text('Conferir resposta',exact=True).click()
    q.get_by_text('Próxima questão',exact=True).click()
    assert p.evaluate("JSON.parse(localStorage['universal-ai.questoes.v1']).seen32[0]")==seen
    assert p.evaluate("memory28.family(Number(new URL(location.href).searchParams.get('questao')))!==0")
    p.goto(url+'#backup')
    p.wait_for_function('!!document.querySelector("#upload-all").onchange')
    ids=p.evaluate('Object.keys(guideSequence).slice(0,2)')
    def entry(note):
        return dict(at=100,rev=note,time=5,checked=[],note=note,answer='',date='',history=[])
    p.evaluate("x=>localStorage['universal-ai.blocos.v1']=JSON.stringify(x)",{ids[0]:entry('local')})
    draft=dict(version=1,language='pt-BR',values=['']*6,generated=[])
    def project(day):
        return dict(at='2026-05-0'+str(day)+'T09:00:00Z',draft=draft)
    def collection(days):
        return dict(version=1,projects=[dict(name='Projeto',skill=0,history=[project(day) for day in days])])
    p.evaluate("x=>localStorage['universal-ai.colecao.v1']=JSON.stringify(x)",collection([1,2]))
    reviews=p.evaluate("JSON.parse(localStorage['universal-ai.revisao.v1'])")
    reviews['records']['transferir-1']=reviews['records'].pop('transferir-0')
    data=dict(format='universal-ai',version=1,data=dict(blocos={ids[0]:entry('alterada'),ids[1]:entry('nova')},
              colecao=collection([1,3]),revisao=reviews))
    p.set_input_files('#upload-all',dict(name='test.json',mimeType='application/json',buffer=json.dumps(data).encode()))
    p.get_by_label('Mesclar Blocos',exact=False).check()
    p.get_by_label('Mesclar Coleção',exact=False).check()
    p.get_by_label('Mesclar Desafios',exact=False).check()
    button=p.get_by_text('Importar seleção',exact=True)
    button.click()
    p.get_by_text('Escolha uma versão para cada conflito',exact=False).wait_for()
    p.locator('select:has(option[value=local])').select_option('local')
    with p.expect_navigation():button.click()
    assert p.evaluate("JSON.parse(localStorage['universal-ai.blocos.v1'])")=={ids[0]:entry('local'),ids[1]:entry('nova')}
    assert p.evaluate("JSON.parse(localStorage['universal-ai.colecao.v1'])")==collection([1,2,3])
    assert p.evaluate("Object.keys(JSON.parse(localStorage['universal-ai.revisao.v1']).records).length")==2
    with p.expect_navigation():p.click('#undo-all')
    assert p.evaluate("JSON.parse(localStorage['universal-ai.colecao.v1'])")==collection([1,2])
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
