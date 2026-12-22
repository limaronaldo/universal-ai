import os,sys
from test_fase17 import check
from playwright.sync_api import sync_playwright
if __name__=='__main__':
 base=sys.argv[1]
 with sync_playwright() as w:
  b=getattr(w,os.getenv('BROWSER','chromium')).launch(executable_path=os.getenv(os.getenv('BROWSER','chromium').upper()+'_PATH'))
  for width in (360,1440):
    context=b.new_context(viewport={'width':width,'height':820},is_mobile=width==360,has_touch=width==360)
    p=context.new_page()
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(base+'aprendizado.html#hoje')
    p.locator('#modo28[aria-pressed=true]').click()
    size=p.locator('#session-size').first
    size.select_option('30')
    p.locator('#hoje article button').nth(4).click()
    titles=lambda:p.locator('#hoje article strong').all_text_contents()
    planned=titles()
    size.select_option('10')
    p.reload()
    size.select_option('30')
    assert titles()==planned,'Perdeu sequência'
    p.get_by_text('Desfazer alteração',exact=True).click()
    assert len(titles())==2
    other=p.context.new_page()
    other.goto(base+'aprendizado.html#hoje')
    size.select_option('15')
    other.locator('#session-size').first.select_option('60')
    assert p.evaluate("JSON.parse(localStorage['universal-ai.hoje.v1'])[0].minutes===15")
    other.close()
    p.goto(base+'praticar.html#avancado-0')
    p.locator('#avancado-0 input').first.wait_for()
    assert p.evaluate("""()=>Array.from({length:16},(_,i)=>{
        const data=Array.from({length:121},(_,j)=>assessmentCase(i,j));
        return new Set(data.map(d=>d[0])).size===121 && data.every((d,j)=>Number.isInteger(d[2])&&d[2]!==data[(j+1)%121][2]);
    }).every(Boolean)""")
    first=p.locator('#avancado-0')
    first.locator('input').fill('8')
    first.get_by_text('Analisar a decisão').click()
    first.get_by_label('Separar os não rastreáveis',exact=False).check()
    first.locator('textarea').fill('x'*20)
    first.get_by_text('Conferir critérios').click()
    assert not p.evaluate("practice.snapshot().records['avancado-0']")
    p.goto(base+'praticar.html#oficina-0')
    f=p.locator('#oficina-0')
    check(p)
    f.locator('input').first.fill('6')
    f.locator('button').first.click()
    f.locator('input').last.fill('32')
    f.locator('button').last.click()
    assert f.locator('a:visible').first.get_attribute('href')=='#avancado-0'
    assert p.evaluate("practice.snapshot().records['oficina-0'].ok")
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.goto(base+'aprendizado.html#hoje')
    assert p.locator('#hoje .week20 span').count()==7
    assert p.locator('#tutor21 a').is_visible()
    check(p)
    with p.expect_download() as download:
        p.locator('#pass-json').evaluate('btn=>btn.click()')
    import json
    data=json.loads(download.value.path().read_text())
    assert any(a['activity']=='oficina-0' and a['assessment']=='Oficina guiada' and a['assisted'] for item in data['passport'] for a in item['history'])
    p.locator('#tutor21 a').focus()
    p.keyboard.press('Enter')
    p.wait_for_url('**/praticar.html#oficina-*')
    p.locator('#oficinas-guiadas input').first.wait_for(state='attached')
    p.evaluate("document.documentElement.style.fontSize='200%'")
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    assert not errors,errors
    context.close()
    print(width,'OK')
