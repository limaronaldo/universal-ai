"""Estabilidade com recursos lentos e jornada de revisão com dados descartáveis."""
import asyncio
import json
import os
import sys
from playwright.async_api import async_playwright

PATHS = ('','portfolio.html#collection','metodologia/', 'percursos/ia-para-iniciantes/', 'universidades/stanford/',
         'aprendizado.html#unified', 'praticar.html#missao-0')


async def stability(browser, base, width):
    context = await browser.new_context(viewport=dict(width=width, height=850), is_mobile=True, has_touch=True)
    await context.add_init_script("""window.shifts=[];
        new PerformanceObserver(list=>list.getEntries().forEach(e=>{
            if(!e.hadRecentInput)shifts.push(e.value);
        })).observe({type:'layout-shift',buffered:true})""")

    async def delay(route):
        if 'estudo.js?' in route.request.url or 'espacos.js?' in route.request.url:
            await asyncio.sleep(1.5)
        if 'inter.woff2' in route.request.url:
            await asyncio.sleep(.65)
        await route.continue_()

    await context.route('**/*',delay)
    # Limitar as conexões simultâneas no servidor HTTP local do CI.
    gate=asyncio.Semaphore(2)
    async def check(path):
        async with gate:
            return await probe(path)

    async def probe(path):
        p=await context.new_page()
        await p.goto(base+path)
        await p.wait_for_timeout(400)
        shifts=await p.evaluate('shifts')
        assert sum(shifts)<.05,(width,path,shifts)
        assert await p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(width,path)
        if '#' in path:
            assert await p.is_visible('#'+path.split('#')[1]),path
        await p.click('.site-toggle',timeout=4000)
        assert await p.is_visible('#site-links')
        await p.keyboard.press('Escape')
        assert not await p.is_visible('#site-links')
        await p.close()
        return sum(shifts)
    values=await asyncio.gather(*(check(path) for path in PATHS))
    print(width,'deslocamento máximo',max(values),flush=True)
    await context.close()


async def journey(browser,base,width):
    p=await browser.new_page(viewport=dict(width=width,height=840),is_mobile=width<500,has_touch=width<500)
    p.set_default_timeout(7000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    await p.goto(base+'aprendizado.html#sessao')
    await p.evaluate("practice.record('missao-3',false,true,'praticar',0,3)")
    for minutes in [5,10,20]:
        await p.select_option('#quick-minutes',str(minutes))
        assert await p.locator('#quick-review li').count()==minutes//5
    assert 'confiança alta' in await p.inner_text('#quick-review li:first-child')
    await p.click('#quick-review a')
    await p.wait_for_url('**#missao-3')
    await p.fill('#missao-3 form input','1')
    await p.click('#missao-3 form button:first-of-type')
    await p.locator('#missao-3').get_by_text('Próxima missão').click()
    assert not p.url.endswith('#missao-3')
    await p.goto(base)
    assert await p.is_visible('#retomar')
    await p.goto(base+'aprendizado.html#skill-progress')
    await p.locator('#skill-progress a[href*="evidencia-3"]').click()
    await p.wait_for_selector('#evidencia-3')
    await p.locator('#evidencia-3 input').first.uncheck()
    for fmt in ['html','json']:
        async with p.expect_download() as download:
            await p.click('#pass-'+fmt)
        data=(await (await download.value).path()).read_text()
        assert 'autodeclarado' in data and 'Programação' not in data
        if fmt=='json':
            assert len(json.loads(data)['passport'])==5
    assert not errors,errors
    assert await p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    await p.context.close()
    print(width,'sessão e passaporte OK',flush=True)


async def main(base):
    async with async_playwright() as w:
        b=await w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for width in [320,360,375,390,430]:
            await stability(b,base,width)
        p=await b.new_page(java_script_enabled=False,viewport=dict(width=360,height=800))
        for path in ['','catalogo.html','metodologia/']:
            await p.goto(base+path)
            assert await p.is_visible('#site-links a'),path
        await p.close()
        for width in [360,1440]:
            await journey(b,base,width)
        await b.close()

if __name__=='__main__':
    asyncio.run(main(sys.argv[1]))
