"""Regressões com histórico longo, duas abas e cópia anterior à Fase 15."""
import json
import os
import sys
from playwright.sync_api import sync_playwright


def run(c,base):
    p=c.new_page()
    p.goto(base+'aprendizado.html#sessao')
    p.evaluate("""()=>{
        for(const n of [3,4,5])practice.record('missao-'+n,false,true,'praticar',0,3);
        for(let i=1;i<=38;i++)practice.record('missao-3',false,false,'praticar',i,3);
    }""")
    assert p.evaluate('reviewPlan(10).every(x=>x.rank===0)')
    assert p.evaluate("reviewPlan(10,'explore').every(x=>x.rank===4)")
    assert p.evaluate("""()=>practice.missions.every((_,n)=>{
        const rows=Array.from({length:100},(_,seed)=>sessions.question({n,seed,hard:false}));
        return new Set(rows.map(r=>r[0].split(' · ').slice(1).join(' · '))).size===100&&
            rows.every((r,i)=>r[1]===missionProblem(n,64+i+8*Math.floor(i/8),false)[1])
    })""")
    p.click('#quick-review a')
    p.wait_for_url('**/praticar.html?**')
    selector='details[id^=missao-][open]'
    group=p.locator(selector).first
    q=c.new_page()
    q.goto(p.url)
    first=group.locator('form label').inner_text()
    assert first==q.locator(selector).first.locator('form label').inner_text()
    for tab in (p,q):
        item=tab.locator(selector).first
        item.locator('form input').fill('1')
        item.locator('form button').first.click()
        if tab==p:
            item.get_by_text('Próxima missão').wait_for()
    q.get_by_text('A sessão mudou em outra aba.',exact=False).wait_for()
    q.close()
    p.goto(base)
    p.locator('#retomar').get_by_text('Continuar sessão',exact=False).click()
    p.wait_for_url('**/praticar.html?**')
    second=group.locator('form label').inner_text()
    assert second!=first
    p.goto(base+'aprendizado.html#backup')
    with p.expect_download() as f:p.click('#download-all')
    backup=json.loads(f.value.path().read_text())
    assert len(backup['data']['sessoes']['active']['answers'])==1
    for old in [True,False]:
        data=dict(backup['data'])
        if old:data.pop('sessoes')
        p.evaluate('localStorage.clear()')
        p.reload()
        p.set_input_files('#upload-all',dict(name='backup.json',mimeType='application/json',buffer=json.dumps(dict(backup,data=data)).encode()))
        p.once('dialog',lambda d:d.accept())
        with p.expect_navigation():p.get_by_text('Importar seleção',exact=True).click()
        assert p.evaluate("!!localStorage.getItem('universal-ai.revisao.v1')")
    p.goto(base)
    p.locator('#retomar').get_by_text('Continuar sessão',exact=False).click()
    p.wait_for_url('**/praticar.html?**')
    assert group.locator('form label').inner_text()==second
    group.locator('form input').fill('1')
    group.locator('form button').first.click()
    group.get_by_text('Relatório e próxima revisão',exact=False).click()
    p.wait_for_selector('#session-report')
    assert 'Sessão concluída' in p.inner_text('#session-report')
    p.goto(base+'projetos/erros-de-classificacao/#avaliar')
    p.on('dialog',lambda d:d.accept())
    for i,step in enumerate(['Resolver','Melhorar','Demonstrar']):
        p.locator('#avaliar fieldset select').first.select_option(index=2)
        p.locator('#avaliar fieldset textarea').first.fill('Comparei os custos dos modelos de classificação na rodada '+str(i))
        p.locator('#avaliar textarea').last.fill(step+' com novas evidências')
        p.get_by_text('Adicionar ao meu portfólio',exact=True).click()
        assert 'Versão adicionada' in p.inner_text('#avaliar')
    p.locator('#avaliar a[href*="portfolio.html"]').last.click()
    p.wait_for_selector('#collection')
    assert 'Demonstrar com novas evidências' in p.text_content('#compare-work')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')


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
