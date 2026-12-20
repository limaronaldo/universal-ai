"""Regressões do site estático com duas abas, teclado e links diretos."""
import json
import os
import statistics
import sys
from playwright.sync_api import sync_playwright


def agenda(c, url):
    a, b = c.new_page(), c.new_page()
    for page in (a, b):
        page.goto(url+'aprendizado.html#unified')
    a.select_option('#journey-time','30')
    b.wait_for_function("document.querySelector('#journey-time').value==='30'")
    a.select_option('#journey-profile',index=1)
    b.select_option('#journey-profile',index=3)
    def reservations():
        return a.evaluate("JSON.parse(localStorage.getItem('universal-ai.horarios.v1')).reserved")
    for tab in (a,b):
        tab.wait_for_function("document.querySelector('#journey-time').value==='30'")
    # A primeira aba mantém o lock enquanto os dois pedidos entram na fila.
    b.evaluate("navigator.locks.request('universal-ai-agenda',()=>true)")
    a.evaluate("""()=>{navigator.locks.request('universal-ai-agenda',()=>new Promise(r=>window.releaseAgenda=r))}""")
    a.wait_for_function('!!window.releaseAgenda')
    with a.expect_download() as da, b.expect_download() as db:
        for tab in (a,b):
            tab.click('#week-ics')
        a.evaluate('releaseAgenda()')
    def starts(download):
        return [v for v in download.value.path().read_text().splitlines() if v.startswith('DTSTART:')]
    times=starts(da)+starts(db)
    assert len(times)==len(set(times))==4,times
    assert {v['profile'] for v in reservations()}=={0,2}
    a.reload()
    with a.expect_download() as all_events:
        a.click('#global-ics')
    assert sorted(starts(all_events))==sorted(times)
    a.locator('#all-slots button').first.click()
    a.get_by_text('Desfazer liberação').click()
    a.wait_for_function("JSON.parse(localStorage.getItem('universal-ai.horarios.v1')).reserved.length===4")
    b.close()
    return a


def focus(p,url):
    for target in ['missao-0','integrador-0','caso-0']:
        p.goto(url+'praticar.html#'+target)
        button=p.locator('#'+target+' .focus-action')
        button.click()
        for key in ('Tab','Shift+Tab'):
            for _ in range(22):
                p.keyboard.press(key)
                assert p.evaluate("!!document.activeElement.closest('dialog[open] .focused')"),target
        p.keyboard.press('Escape')
        assert button.evaluate('e=>e===document.activeElement')
        button.click()
        button.click()
        assert p.locator('dialog[open]').count()==0



def integrator(p,url):
    p.goto(url+'praticar.html#integrador-0')
    box=p.locator('#integrador-0')
    def save(step,text):
        box.locator('select').first.select_option(index=step)
        box.locator('textarea').fill(text)
        box.get_by_text('Salvar e passar à próxima etapa').click()
    save(0,'15 casos')
    save(1,'Analisei 15 casos')
    box.locator('select').first.select_option(index=1)
    box.locator('.quality-review summary').click()
    for g in box.locator('.quality-review fieldset').all():
        g.locator('input').last.check()
    box.locator('.quality-review button').click()
    assert 'Entrega vinculada' in box.inner_text()
    save(0,'20 casos')
    p.reload()
    box.locator('select').first.select_option(index=1)
    assert 'Revisar entrada' in box.inner_text() and '20 casos' in box.inner_text()
    assert box.locator('textarea').input_value()=='Analisei 15 casos'
    with p.expect_download() as out:
        box.get_by_text('Baixar projeto completo (.json)').click()
    stages=json.loads(out.value.path().read_text())['stages']
    assert stages[1]['needsReview'] and stages[1]['reviews'][0]['delivery']==stages[1]['versions'][0]['id']
    save(1,'Analisei 20 casos')
    box.locator('select').first.select_option(index=1)
    assert 'Revisar entrada' not in box.inner_text()
    assert 'Versão anterior' in box.text_content()


def practice(p,url):
    p.goto(url+'praticar.html#missao-0')
    for i in range(12):
        a=p.evaluate('i=>Array.from({length:100},(_,n)=>missionProblem(i,n,false))',i)
        assert a[3][0].split('a equipe precisa agir. ')[1]!=a[11][0].split('a equipe precisa agir. ')[1]
        assert all('criação do arquivo de apresentação' not in t and 'quantidade de registros garante' not in t for t,*_ in a)
    box=p.locator('#missao-0')
    assert box.evaluate("el=>!!(el.querySelector('[id$=confidence]').compareDocumentPosition(el.querySelector('form button')) & Node.DOCUMENT_POSITION_FOLLOWING)")
    box.get_by_text('Dica',exact=True).click()
    box.locator('input').first.fill('0')
    box.get_by_text('Conferir',exact=True).click()
    box.get_by_text('Aplicar em outro contexto').click()
    assert 'matrículas' in box.locator('form label').inner_text()
    assert not box.locator('details').first.evaluate('el=>el.open')


def stability(ctx,url):
    ctx.add_init_script("""window.shiftSum=0;
        new PerformanceObserver(items=>{
          for(const e of items.getEntries())if(!e.hadRecentInput)window.shiftSum+=e.value
        }).observe({type:'layout-shift',buffered:true})""")
    for route in ('aprendizado.html#unified','praticar.html#missao-0'):
        values=[]
        for _ in range(5):
            page=ctx.new_page()
            page.goto(url+route)
            page.locator('#'+route.split('#')[1]+'[open]').wait_for()
            page.evaluate("document.fonts.ready")
            page.wait_for_timeout(300)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            values.append(page.evaluate('shiftSum'))
            page.close()
        print(route,values,flush=True)
        assert statistics.median(values)<=0.10,values


def catalog(p,url):
    p.goto(url+'catalogo.html')
    h=p.locator('#results > li:visible h2').first
    h.wait_for()
    if p.viewport_size['width']==360:
        pos=h.bounding_box()
        assert pos['y']+pos['height']<760,pos
    p.fill('#query','python')
    p.wait_for_function("location.search.includes('python')")
    p.goto(url+'aprendizado.html#unified')
    p.go_back()
    assert p.input_value('#query')=='python'
    p.goto(url+'aprendizado.html#backup')
    with p.expect_download() as file:
        p.click('#download-all')
    payload=json.loads(file.value.path().read_text())
    expected=payload['data']['horarios']
    expected.pop('version',None)
    p.evaluate('localStorage.clear()')
    p.reload()
    p.set_input_files('#upload-all',dict(name='v1.json',mimeType='application/json',buffer=json.dumps(payload).encode()))
    p.once('dialog',lambda d:d.accept())
    # O armazenamento muda antes do reload. Aguarde a navegação da importação.
    with p.expect_navigation(wait_until='load'):
        p.get_by_text('Importar seleção',exact=True).click()
    p.goto(url+'aprendizado.html#unified')
    assert p.evaluate("JSON.parse(localStorage.getItem('universal-ai.horarios.v1')).reserved")==expected['reserved']
    assert p.locator('#all-slots article').count()==len(expected['reserved'])


if __name__=='__main__':
    url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8841/'
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in (360,1440):
            ctx=browser.new_context(viewport=dict(width=width,height=820),is_mobile=width<700,has_touch=width<700)
            ctx.set_default_timeout(5000)
            errors=[]
            ctx.on('page',lambda p:p.on('pageerror',lambda e:errors.append(str(e))))
            p=agenda(ctx,url)
            focus(p,url)
            integrator(p,url)
            practice(p,url)
            catalog(p,url)
            stability(ctx,url)
            assert not errors,errors
            print(width,'OK',flush=True)
            ctx.close()
        browser.close()
