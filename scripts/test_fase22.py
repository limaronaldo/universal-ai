"""Verifica o currículo, o tutor, a autonomia e a memória em perfis descartáveis."""
import json
import os
import sys
from playwright.sync_api import sync_playwright
from test_fase17 import check


def run(p,base):
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(12000)
    for fragment in ('objetivos22','mapa-curricular'):
        fresh=p.context.new_page()
        fresh.goto(base+'aprendizado.html#'+fragment)
        fresh.locator('#'+fragment+'[open]').wait_for(timeout=7000)
        fresh.close()
    p.goto(base+'catalogo.html#harvard-ai')
    p.click('#harvard-ai .study-actions button:last-child')
    p.goto(base+'aprendizado.html#hoje')
    assert p.evaluate("routes22.byId.size===219 && progress21.timeline().find(a=>a.id==='harvard-ai').skill===5")
    assert '1 atividade ·' in p.locator('#semana22').inner_text()
    t=p.locator('#tutor21')
    t.locator('summary').click()
    fields=t.locator('select')
    fields.nth(2).select_option('5')
    fields.first.select_option('Projeto')
    assert 'requer 15 min' in t.inner_text() and not t.locator('a').count()
    fields.nth(1).select_option('Português')
    t.get_by_text('Bloco sugerido de 5 min',exact=False).wait_for()
    p.reload()
    assert fields.evaluate_all('els=>els.map(e=>e.value)')==['Material','Português','5']
    t.locator('summary').click()
    fields.nth(2).select_option('15')
    link=t.locator('a[href^="catalogo.html#"]')
    link.wait_for()
    old=link.get_attribute('href')
    t.get_by_text('Dispensar').click()
    link.wait_for()
    assert old!=link.get_attribute('href')
    p.locator('#objetivos22 summary').click()
    p.locator('#objetivos22 select').select_option('1')
    assert p.locator('#objetivos22 ol a').count()>=3
    p.locator('#mapa-curricular > summary').click()
    p.locator('#mapa-curricular details summary').first.click()
    p.locator('#mapa-curricular section a').first.wait_for()
    check(p)
    p.reload()
    assert p.locator('#objetivos22 select').input_value()=='1'
    assert p.evaluate("""()=>{
        const id='oficina-0',row=()=>practice.snapshot().records[id],today=practice.snapshot().day;
        const answer=(n,mode)=>practice.record(id,true,false,mode,n);
        answer(0,'praticar');row().level=3;row().due=today;
        answer(1,'assistido');
        if(!row().recovering||row().level!==0)return false;
        row().due=today;answer(2,'praticar');
        const limit=new Date(today);limit.setDate(limit.getDate()+3);
        if(row().level!==1||row().due>+limit)return false;
        for(let n=0;n<34;n++)practice.record('quiz-0',true,false,n===0?'demonstrar':'praticar',n);
        return true;
    }""")
    p.reload()
    assert p.evaluate("practice.snapshot().records['quiz-0'].attempts.length===30")
    p.get_by_text('Histórico de atividades',exact=False).first.click()
    for fmt in ['JSON','CSV']:
        with p.expect_download() as out:
            p.get_by_text('Exportar histórico · '+fmt,exact=True).click()
        text=out.value.path().read_text()
        if fmt=='JSON':
            d=json.loads(text)
            assert sum(m['total'] for m in d['months'])==4
            assert any(f.get('demo') for f in d['firsts'])
        else:
            assert 'Resumo mensal' in text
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
