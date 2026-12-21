"""Mede uma cópia local, sem telemetria de visitantes ou requisições externas."""
import argparse
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ANCHORS = {'aprendizado.html':'#unified','praticar.html':'#missao-0','portfolio.html':'#collection'}
SAMPLES = [name+ANCHORS.get(name,'') for name in sorted(str(p.relative_to(ROOT))
           for p in ROOT.rglob('*.html') if not p.name.startswith('google')
           and not any(part.startswith('.') or part=='node_modules' for part in p.relative_to(ROOT).parts))]


class LocalFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def inspect(page, path, axe, base):
    response=page.goto(base + path)
    assert response.ok, path
    if path.startswith('projetos/'):
        page.locator('.calibration select').nth(2).wait_for(state='attached',timeout=5000)
    if '#' in path:
        page.locator('#'+path.split('#')[1]).wait_for(state='visible',timeout=5000)
    page.evaluate("document.fonts.ready")
    page.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
    data = page.evaluate("""() => ({
        load_ms: Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd),
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        resources: [...new Set(performance.getEntriesByType('resource').map(x => x.name))]
    })""")
    files = {ROOT / urlsplit(path).path}
    for resource in data.pop('resources'):
        if resource.startswith(base):
            files.add(ROOT / unquote(urlsplit(resource).path).lstrip('/'))
    data['bytes'] = sum(file.stat().st_size for file in files if file.is_file())
    # O CLS e o peso são medidos antes de alterar filtros ou abrir painéis.
    if page.evaluate("!!window.labVitals"):
        data["acao"]="menu ou tema"
        if path=="catalogo.html":
            data["acao"]="busca e filtro de idioma"
            page.locator("#query").press_sequentially("python",delay=35)
            if not page.is_visible("#language"):
                page.click("#extra-filters summary")
            page.select_option("#language",index=1)
            page.locator("#language").press("ArrowDown")
        elif path.startswith("projetos/"):
            data["acao"]="avaliação"
            page.click(".calibration summary")
            page.locator(".calibration select").first.press("ArrowDown")
        elif path.startswith("portfolio.html"):
            data["acao"]="formulário e exportação"
            page.locator("#work-title").press_sequentially("Teste")
            page.fill("#evidence-0","Exemplo de teste")
            with page.expect_download(timeout=5000):
                page.click("#save-json",timeout=4000)
        elif page.is_visible(".site-toggle"):
            page.click(".site-toggle")
            page.keyboard.press("Escape")
        else:
            page.click(".theme-switch")
            page.click(".theme-switch")
        page.wait_for_timeout(350)
        if page.evaluate("labVitals.INP===null"):
            page.keyboard.press("Tab")
            page.keyboard.press("Shift+Tab")
            page.wait_for_timeout(550)
        data["laboratorio"]=page.evaluate("window.labVitals")
        data["inp_ausente"]=data["laboratorio"]["INP"] is None
    page.add_script_tag(path=str(axe))
    data['issues'] = page.evaluate("""async () => {
        const report = await axe.run(document, {runOnly: {type: 'tag', values:
            ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
        return report.violations.map(v => ({rule:v.id, impact:v.impact,
            targets:v.nodes.map(n=>n.target), help:v.helpUrl}));
    }""")
    return data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('axe', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    report = []
    weight=sum(p.stat().st_size for p in ROOT.glob('*.js'))
    print('JavaScript estático total (bytes)',weight)
    if weight>650000:
        raise SystemExit('Revise o crescimento dos scripts antes de ampliar o orçamento de 650 kB.')
    handler = partial(LocalFiles, directory=str(ROOT))
    ThreadingHTTPServer.request_queue_size=128
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{server.server_port}/'
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        errors=[]
        for width in [375, 1440]:
            page = browser.new_page(viewport={'width': width, 'height': 850},
                                    is_mobile=width < 500, has_touch=width < 500)
            page.on('pageerror',lambda err: errors.append(str(err)))
            lib=args.axe.parent.parent / 'web-vitals/dist/web-vitals.iife.js'
            if lib.exists():
                page.add_init_script(script=lib.read_text()+"""
                window.labVitals={LCP:null,CLS:null,INP:null};
                for(const name of ['LCP','CLS','INP']){
                    webVitals['on'+name](m=>labVitals[name]=m.value,{reportAllChanges:true});
                }
                """)
            page.route('**/*', lambda route: route.continue_() if route.request.url.startswith(base) else route.abort())
            for path in SAMPLES:
                result = inspect(page, path, args.axe, base)
                report.append(dict(path=path, width=width, **result))
                print(width, path, result['bytes'], result['load_ms'], [x['rule'] for x in result['issues']])
            page.close()
        browser.close()
        server.shutdown()
    args.output.write_text(json.dumps(report, indent=2), encoding='utf-8')
    if errors:
        raise SystemExit(str(errors))
    if any((r.get('laboratorio',{}).get('CLS') or 0) > 0.1 or r['overflow'] or r['bytes'] > 1000000 or
           any(x['impact'] in ('critical', 'serious') for x in r['issues']) for r in report):
        raise SystemExit('Confira o relatório de acessibilidade, largura e peso dos recursos.')


if __name__ == '__main__':
    main()
