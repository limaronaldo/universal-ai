"""Histórico, conflitos, recuperação, classificação e reagendamento opcional."""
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
    p.goto(url+'#dominio29')
    p.wait_for_selector('#mixed32')
    assert p.evaluate("""async()=>{
        const m=await import('./dominio.js?v=35');
        return [0,1,2,3].every(i=>{
            const ids=m.choose(1,i);
            return ids.length===5&&m.eligibility(ids).startsWith('Vale meta')&&
             m.choose(5,i).length===3
        });
    }""")
    p.evaluate("""()=>{
        practice.record('transferir-0',true,false);
        practice.record('transferir-0',true,false);
    }""")
    assert p.evaluate("""()=>{
        const last=progress21.timeline().find(a=>a.replay);
        return last&&!last.assisted&&practice.classify(last)==='antecipado'
    }""")
    key='universal-ai.revisao.v1'
    p.evaluate("k=>localStorage[k]='{'",key)
    p.goto(url+'#backup')
    p.reload()
    p.wait_for_function('!!document.querySelector("#upload-all").onchange')
    assert p.evaluate("""k=>{
        const save=Storage.prototype.setItem;
        try{
            Storage.prototype.setItem=()=>{throw new Error('quota')};
            practice.record('transferir-0',true,false);
            return localStorage[k]==='{';
        }finally{Storage.prototype.setItem=save;}
    }""",key)
    p.evaluate("practice.record('transferir-1',true,false)")
    with p.expect_download() as dl:p.get_by_text('Baixar histórico original',exact=False).first.click()
    assert json.loads(dl.value.path().read_text())['data']['revisao']=='{'
    def review(t,mode,level,months):
        attempts=[dict(at=t+i,ok=True,mode=mode) for i in range(30)]
        return dict(intervals=[1,3,7,14,30],records={'transferir-0':dict(level=level,ok=True,due=1,attempts=attempts,archive=months)})
    local=review(1736500000000,'praticar',3,dict(months={}))
    other=review(1741500000000,'assistido',0,dict(months={'2025-02':dict(total=1,correct=1,assisted=0)},until=1740500000000))
    p.evaluate('(a)=>localStorage["universal-ai.revisao.v1"]=JSON.stringify(a)',local)
    raw=json.dumps(dict(format='universal-ai',version=1,data=dict(revisao=other))).encode()
    p.set_input_files('#upload-all',dict(name='arquivo.json',mimeType='application/json',buffer=raw))
    p.get_by_label('Mesclar Desafios',exact=False).check()
    p.locator('select:has(option[value=local])').select_option('local')
    with p.expect_navigation():p.get_by_text('Importar seleção',exact=True).click()
    row=p.evaluate("k=>JSON.parse(localStorage[k]).records['transferir-0']",key)
    assert row['archive']['months']['2025-01']['total']==30 and row['archive']['months']['2025-02']['total']==1
    assert len(row['attempts'])==30
    assert p.evaluate("""()=>{
        practice.record('transferir-0',true,false);
        return practice.snapshot().records['transferir-0'].level===4;
    }""")
    p.evaluate("""()=>{
        const now=Date.now();
        localStorage['universal-ai.questoes.v1']=JSON.stringify({attempts:[{id:0,at:now-86400000,
            title:'Teste',ok:true,confidence:3,skill:0,due:now+45*86400000}]});
    }""")
    p.goto(url+'?questao=0&livre=1#questoes26')
    q=p.locator('#questoes26')
    q.locator('input[value="1"]').check()
    q.locator('select').last.select_option('2')
    q.get_by_text('Conferir resposta',exact=True).click()
    advance=q.get_by_text('Antecipar revisão',exact=True)
    advance.wait_for()
    assert p.evaluate("!JSON.parse(localStorage['universal-ai.questoes.v1']).advance35")
    advance.click()
    q.get_by_text('Revisão antecipada para',exact=False).wait_for()
    assert p.evaluate("""()=>{
        const data=JSON.parse(localStorage['universal-ai.questoes.v1']);
        const x=memory28.project(data).latest.get(0);
        return data.attempts.length===1&&x.advanced&&x.due===data.seen32[0]+86400000&&!memory28.available(x);
    }""")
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
