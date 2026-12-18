"""Gere as capas locais com Playwright e Chromium, sem acessar serviços externos."""
import os
from html import escape
from playwright.sync_api import sync_playwright
from projetos import PROJECTS, ROOT, PROFILES, read_catalog

STYLE = """
@font-face{font-family:Inter;src:url(assets/inter.woff2)}
body{margin:0;background:#0b203c;color:#fcfbf8;font:500 28px Inter;letter-spacing:-.03em}
main{position:absolute;inset:62px 74px;display:flex;flex-direction:column;justify-content:space-between}
header,footer{display:flex;align-items:center;justify-content:space-between}
header{font-size:39px;font-weight:650;letter-spacing:-.055em}
b,small{color:#edc888}
small{font:23px monospace;letter-spacing:.12em}
h1{font-size:72px;letter-spacing:-.055em;line-height:1.09;text-wrap:balance;width:855px;margin:0}
footer{border-top:1px solid #647891;padding-top:22px;font-size:25px}
svg{position:absolute;right:0;top:0}
"""
def draw(page, number, title, profile):
    rings = ''.join(f'<ellipse cx="406" cy="310" rx="{55+i*11}" ry="172" '
                    f'transform="rotate({i*4+number*5} 406 310)" />' for i in range(12))
    page.set_content(f"""<base href="{ROOT.as_uri()}/"><style>{STYLE}</style>
        <svg width="480" height="630" fill="none" stroke="#c7a367" opacity=".52">{rings}</svg>
        <main><header><div>Universal AI<b>.</b></div><small>PROJETO &nbsp; / &nbsp; {number:02}</small></header>
        <h1>{escape(title)}</h1>
        <footer><b>{escape(profile)}</b><div>Exemplo resolvido ↗</div></footer></main>""")
    page.evaluate("document.fonts.ready")
    assert page.locator("h1").bounding_box()["height"] < 320
    assert page.evaluate("document.fonts.check('500 72px Inter')")


if __name__ == '__main__':
    cards, _ = read_catalog()
    dest = ROOT / 'assets/projetos'
    dest.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        page = browser.new_page(viewport={'width': 1200, 'height': 630})
        page.goto((ROOT / 'index.html').as_uri())
        for number, (key, item) in enumerate(PROJECTS.items(), 1):
            profile = PROFILES[item.get('destaque', cards[key]['profiles'][0])][1]
            draw(page, number, item['titulo_busca'], profile)
            page.screenshot(path=dest / (item['slug'] + '.png'))
        browser.close()
