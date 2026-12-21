"""Regressões de reconciliação, transferência e reflexão em perfis descartáveis."""
import json
import os
import sys
from playwright.sync_api import sync_playwright
from test_fase17 import check


def run(c,base):
    p=c.new_page()
    p.on('dialog',lambda d:d.accept())
    p.goto(base+'aprendizado.html#backup')
    p.wait_for_function('!!document.querySelector("#upload-all").onchange')
    row=dict(token='teste-123',started=100,plan=[dict(n=0,hard=False,seed=0)],answers=[])
    local=dict(history=[],active=row,counters=[1]*12)
    p.evaluate("d=>localStorage['universal-ai.sessoes.v1']=JSON.stringify(d)",local)
    for conflict in (False,True):
        answer=dict(at=200,ok=not conflict,recovered=False,value='2' if conflict else '1',confidence=2)
        remote=dict(history=[dict(row,end=300,answers=[answer])],counters=[1]*12)
        data=dict(format='universal-ai',version=1,data=dict(sessoes=remote))
        p.set_input_files('#upload-all',dict(name='a.json',mimeType='application/json',buffer=json.dumps(data).encode()))
        p.get_by_text('Mesclar Sessões',exact=False).click()
        btn=p.get_by_text('Importar seleção',exact=True)
        if conflict:
            btn.click()
            assert 'Escolha' in p.inner_text('#transfer-msg')
            p.select_option('#preview-all select',index=2)
            check(p)
        with p.expect_navigation():btn.click()
        p.wait_for_function('!!document.querySelector("#upload-all").onchange')
        d=p.evaluate("JSON.parse(localStorage['universal-ai.sessoes.v1'])")
        assert not d.get('active') and d['history']==remote['history'] and len(d['versions'])==1+int(conflict)
    with p.expect_navigation():p.click('#undo-all')
    assert p.evaluate("JSON.parse(localStorage['universal-ai.sessoes.v1']).history[0].answers[0].ok")
    p.goto(base+'aprendizado.html#hoje')
    if p.is_visible('#dock'):
        assert p.locator('#dock a').count()==5
        assert p.locator('#dock').evaluate("n=>new Set([...n.children].map(x=>x.offsetTop)).size===1")
    p.select_option('#session-size','60')
    assert p.locator('#hoje article').count()==12
    p.select_option('#session-size','15')
    old=p.locator('#hoje article strong').first.inner_text()
    p.locator('#hoje article button').first.press('Enter')
    assert old!=p.locator('#hoje article strong').first.inner_text()
    check(p)
    p.click('#hoje .session-start')
    p.wait_for_url('**/praticar.html?**')
    assert p.evaluate('sessions.initial().plan.length')==3
    p.goto(base+'praticar.html#transferencia')
    cases=p.locator('#transferencia > details')
    assert cases.count()==12
    for i,case in enumerate(cases.all()):
        case.locator(':scope > summary').click()
        if not i:case.locator('details summary').click()
        case.locator('div button').first.click()
        assert case.locator('[role=status]').inner_text()
    assert p.evaluate("practice.snapshot().records['transferir-0'].attempts[0].mode")=='assistido'
    check(p)
    p.goto(base+'praticar.html#decisao-0')
    box=p.locator('#decisao-0')
    box.locator('div div button').first.click()
    box.locator('textarea').fill('Justificativa posterior')
    assert 'Justificativa posterior' in box.inner_text()
    p.goto(base+'portfolio.html?sim=0#reflexao')
    fields=p.locator('#reflexao textarea')
    for i,f in enumerate(fields.all()):f.fill('Minha resposta '+str(i))
    p.reload()
    assert fields.first.input_value()=='Minha resposta 0'
    check(p)
    fields.first.fill('exemplo@example.com')
    p.get_by_text('Baixar reflexão em Markdown',exact=True).click()
    assert 'Possível' in p.inner_text('#reflexao')
    fields.first.fill('Conferi os dados')
    with p.expect_download() as f:p.get_by_text('Baixar reflexão em Markdown',exact=True).click()
    assert 'Dados simulados' in f.value.path().read_text()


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
