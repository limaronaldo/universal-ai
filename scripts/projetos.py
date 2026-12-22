"""Gere as páginas estáticas e o índice de recomendações a partir das fichas."""
import argparse
from datetime import date
from hashlib import sha256
from html import escape, unescape
import json
from pathlib import Path
import re
from string import Template

from check_links import SITE
from dados import exportar
from curriculo import compile_graph

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / 'scripts'
PROFILES = {
    'usuario-de-ia': ('ia-para-iniciantes', 'Usuário de IA'),
    'desenvolvedor-com-ia': ('programacao-com-ia', 'Desenvolvedor com IA'),
    'expert-em-ia': ('especialista-em-ia', 'Expert em IA'),
    'ia-for-business': ('ia-para-negocios', 'IA for Business'),
}
TEMPLATE = Template((SCRIPTS / 'projeto.tpl').read_text(encoding='utf-8'))
PROJECTS = json.loads((SCRIPTS / 'projetos.json').read_text(encoding='utf-8'))


def version(file):
    return sha256((ROOT / file).read_bytes()).hexdigest()[:10]


def field(pattern, text):
    match = re.search(pattern, text, re.S)
    if not match:
        raise ValueError(f'Campo ausente: {pattern} em {text[:90]}')
    return match[1]


def plain(text):
    return unescape(re.sub('<[^>]+>', '', text)).strip()


def review_date(key):
    """A data do projeto alimenta a página, o JSON-LD e o sitemap. Sem valor padrão."""
    stamp = PROJECTS[key].get('revisado')
    try:
        valid = date.fromisoformat(stamp).isoformat() == stamp
    except (TypeError, ValueError):
        valid = False
    if not valid:
        raise ValueError(f'Informe "revisado" em AAAA-MM-DD no projeto {key}')
    return stamp


def ready(key):
    """Cada etapa diz quando está pronta. São afirmações curtas, que completam "Pronto quando"."""
    value = PROJECTS[key].get('pronto')

    def clause(text):
        return (isinstance(text, str) and 0 < len(text) <= 200 and text[0].islower()
                and text.endswith('.') and '?' not in text)

    valid = (isinstance(value, dict) and set(value) == {'preparo', 'caso', 'resultado'}
             and clause(value['preparo']) and clause(value['caso'])
             and isinstance(value['resultado'], list) and len(value['resultado']) in (2, 3)
             and all(clause(item) for item in value['resultado']))
    if not valid:
        raise ValueError(f'Confira "pronto" no projeto {key}: preparo, caso e de dois a três itens em '
                         'resultado, em minúscula, com ponto final, sem pergunta e com até 200 caracteres')
    return value['preparo'], value['caso'], value['resultado']


def read_catalog():
    source = (ROOT / 'catalogo.html').read_text(encoding='utf-8')
    cards = {}
    sequence = {}
    # Os limites de cada ficha vêm do HTML estático. Os links de apoio e as
    # traduções permanecem iguais aos do catálogo, inclusive sem JavaScript.
    for key, profiles, card in re.findall(
            r'<li id="([^"]+)" [^>]*data-percursos="([^"]+)"[^>]*>(.*?)</li>', source, re.S):
        material = plain(field(r'<h2>(.*?)</h2>', card))
        step = field(r'<details class="study-next">(.*?)</details>', card)
        if 'class="study-finish"' in step:
            path = field(r'class="project-page" href="projetos/([^/]+)/"', step)
            if path != PROJECTS[key]['slug']:
                raise ValueError(f'Confira o endereço do projeto {key}')
            title = plain(field(r'class="project-name">(.*?)</span>', step))
            cards[key] = dict(title=title, profiles=profiles.split(), html=card)
            sequence[key] = dict(name=material, projectTitle=title, slug=path)
        else:
            sequence[key] = dict(name=material, next=field(r'href="#([^"]+)"', step))
        if re.search(r'vídeos?|aulas? gravadas?|youtube[.]com', plain(card), re.I):
            sequence[key]['video'] = True
    if set(PROJECTS) != set(cards) or len(sequence) != source.count('class="study-next"'):
        raise ValueError('As fichas e os projetos editoriais divergem')
    return cards, sequence


EXERCISES = {item['slug']: item['arquivo'] for item in PROJECTS.values()}


def recommendations(key, cards):
    links = []
    seen = {key}
    for field_name, label in [('reforco', 'Revisar a base'), ('proximo', 'Próximo projeto'),
                              ('relacionado', 'Outra aplicação')]:
        dest = PROJECTS[key][field_name]
        if field_name == 'proximo' and dest is None:
            track = PROJECTS[key]['percurso']
            links.append(f'<a href="../../percursos/{track}/#etapa-5"><span>Projeto final</span>Montar o portfólio →</a>')
            continue
        if dest in seen:
            raise ValueError(f'Recomendação repetida em {key}')
        seen.add(dest)
        slug = PROJECTS[dest]['slug']
        title = escape(cards[dest]['title'])
        links.append(f'<a href="../{slug}/"><span>{label}</span>{title} →</a>')
    return '\n            '.join(links)


def exercise(slug):
    ext, task = EXERCISES[slug]
    file = f'{slug}.{ext}'
    label = 'planilha CSV' if ext == 'csv' else 'exercício em Python'
    instructions = ('Abra em uma planilha com separador de vírgula.' if ext == 'csv' else
                    f'Na pasta do arquivo, execute <code>python3 {file}</code>. Basta o Python 3.')
    # Mesma reserva de prática da etapa 4. Não inclui o curso nem a preparação do ambiente.
    timing = {
        'verificar-afirmacoes-da-ia': '30 min · 15 para localizar as evidências e 15 para revisar o resumo.',
        'testes-de-mutacao': '45 min · 15 para executar os testes e 30 para comparar versões.',
        'erros-de-classificacao': '45 min · 30 para montar as matrizes e 15 para variar os custos.',
        'avaliar-fluxo-de-triagem': '45 min · 30 para avaliar as divergências e 15 para definir a revisão.',
    }.get(slug)
    note = f'<p><strong>Tempo sugerido para o exercício</strong> · {timing}</p>' if timing else ''
    return (f'<div class="exercise">{note}<a download href="../../exercicios/{file}">Baixar {label} ↓</a>'
            f'<p>{instructions} {escape(task)}</p></div>')


def project_page(key, cards, header):
    item = PROJECTS[key]
    card = cards[key]['html']
    profiles = cards[key]['profiles']
    profile = PROFILES[item.get('destaque', profiles[0])]
    title = cards[key]['title']
    path = 'projetos/' + item['slug'] + '/'
    url = SITE + path
    image = SITE + 'assets/projetos/' + item['slug'] + '.png'
    source = field(r'<h2>(.*?)</h2>', card).replace('href="metodologia/', 'href="../../metodologia/')
    # A linha de dados pode terminar com a duração declarada pela fonte; a página do projeto não a repete.
    languages, level, access = (plain(field(fr'<span class="{name}">(.*?)</span>', card))
                                for name in ('language', 'level', 'access'))
    task = field(r'class="study-finish"><strong>Proposta</strong> (.*?)</p>', card)
    preparation = field(r'<strong>Preparação sugerida</strong> · (.*?)</p>', card)
    stamp = review_date(key)
    ready_1, ready_2, ready_3 = ready(key)
    year, month, day = stamp.split('-')
    description = item['descricao']
    paths = ' '.join(f'<a href="../../percursos/{PROFILES[p][0]}/">{PROFILES[p][1]}</a>' for p in profiles)
    related = item['relacionado']
    if not set(profiles).intersection(cards[related]['profiles']):
        raise ValueError(f'Confira o projeto relacionado em {key}')
    schema = {
        '@context': 'https://schema.org',
        '@graph': [{
            '@type': ['WebPage', 'LearningResource'], '@id': url + '#pagina', 'url': url,
            'name': title, 'description': description, 'inLanguage': 'pt-BR',
            'dateModified': stamp, 'image': image, 'learningResourceType': 'Projeto prático',
            'educationalLevel': level, 'teaches': item['competencia'], 'isAccessibleForFree': True,
            'isPartOf': {'@id': SITE + '#website'},
            'author': {'@type': 'Person', 'name': 'Ronaldo Lima', 'url': 'https://github.com/limaronaldo'},
            'citation': {'@type': 'CreativeWork', 'name': plain(source),
                         'url': unescape(field(r'href="([^"]+)"', source))},
            'breadcrumb': {'@id': url + '#caminho'}
        }, {
            '@type': 'BreadcrumbList', '@id': url + '#caminho',
            'itemListElement': [
                {'@type': 'ListItem', 'position': i, 'name': name, 'item': href}
                for i, (name, href) in enumerate([('Início', SITE), ('Projetos', SITE + '#projetos'), (title, url)], 1)]
        }]
    }
    html = TEMPLATE.substitute(
        return_step=(f'\n            <a href="../../percursos/{item["percurso"]}/#etapa-4">← Voltar à etapa 4 do percurso</a>'
                     if f'data-step="4"><a href="../../{path}#roteiro' in (ROOT / 'percursos' / item['percurso'] / 'index.html').read_text(encoding='utf-8') else ''),
        skill=escape(item["competencia"]), track=item["percurso"], exercise=exercise(item['slug']), seo_title=escape(item['titulo_busca']), solution=escape(item['solucao']),
        title=escape(title), description=escape(description), url=url, image=image, primary=profile[1],
        theme_js=version('theme.js'), theme_css=version('theme.css'), project_css=version('projeto.css'),
        study_js=version('estudo.js'), case_js=version('casos.js'), review_js=version('revisao.js'), evidence_js=version('evidencias.js'), validation_js=version('validar.js'), header=header, key=key, level=escape(level), task=task, paths=paths,
        preparation=preparation, example=escape(item['exemplo']), ready_1=escape(ready_1),
        ready_2=escape(ready_2), ready_3=''.join(f'<li>{escape(text)}</li>' for text in ready_3),
        deliverable=escape(item['entrega']), source=source, languages=escape(languages), access=escape(access),
        institution=field(r'class="institution">(.*?)</p>', card), notes=field(r'(<p>.*?</p>)', card),
        recommendations=recommendations(key, cards),
        date=stamp, display_date=f'{day}/{month}/{year}',
        schema=json.dumps(schema, indent=2, ensure_ascii=False).replace('<', r'\u003c'))
    return path, stamp, html, related


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    def emit(path, content):
        file = ROOT / path
        if file.exists() and file.read_text(encoding='utf-8') == content:
            return
        if check:
            raise SystemExit(f'Desatualizado: {path}. Execute python3 scripts/projetos.py')
        file.parent.mkdir(exist_ok=True, parents=True)
        file.write_text(content, encoding='utf-8')

    catalog = (ROOT / 'catalogo.html').read_text(encoding='utf-8')
    quick = re.findall(r'<li id="([^"]+)" [^>]*data-quick="true"[^>]*>.*?<h2><a [^>]*>(.*?)</a>', catalog, re.S)
    items = ''.join(f'<li><a href="catalogo.html#{key}">{name}</a></li>' for key, name in quick)
    emit('catalogo.html', re.sub(r'<!-- quick-start -->.*?<!-- quick-end -->',
        lambda _: f'<!-- quick-start --><ol>{items}</ol><!-- quick-end -->', catalog, flags=re.S))
    cards, sequence = read_catalog()
    csv_text, json_text = exportar((ROOT / 'catalogo.html').read_text(encoding='utf-8'), SITE)
    emit('dados/catalogo.csv', csv_text)
    emit('dados/catalogo.json', json_text)
    columns = [dict(name=k, **({'separator': '|'} if isinstance(v, list) else {}))
               for k, v in json.loads(json_text)[0].items()]
    schema = {'@context': 'http://www.w3.org/ns/csvw', 'url': 'catalogo.csv',
              'tableSchema': {'primaryKey': 'id', 'columns': columns}}
    emit('dados/catalogo.csv-metadata.json', json.dumps(schema, indent=2) + '\n')
    manifest = {'titulo': 'Universal AI · Catálogo de estudos em inteligência artificial',
                'atual': '2026-12-20-v4', 'metodologia': SITE + 'metodologia/#dados',
                'condicoes': SITE + 'metodologia/#uso-dos-dados',
                'licenca': None, 'edicoes': []}
    for folder in sorted((ROOT / 'dados').glob('????-??-??-v*')):
        files = []
        for ext, mime in [('csv', 'text/csv'), ('json', 'application/json')]:
            file = folder / ('catalogo.' + ext)
            files.append({'url': SITE + file.relative_to(ROOT).as_posix(), 'formato': mime,
                          'sha256': sha256(file.read_bytes()).hexdigest()})
        manifest['edicoes'].append({'versao': folder.name, 'arquivos': files})
    emit('dados/manifesto.json', json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    # As opções complementares seguem a ordem e o idioma dos planos em português.
    alternatives = {}
    stages = {}
    durations = {}
    for profile, (track, _) in PROFILES.items():
        plan = (ROOT / 'percursos' / track / 'index.html').read_text(encoding='utf-8')
        durations[track] = []
        for n in range(1, 6):
            duration = field(fr'<li id="etapa-{n}">.*?Etapa {n} · ([^<]+)</p>', plan)
            units = {'h': 60, 'min': 1}
            minutes = sum(int(value)*units[unit] for value, unit in re.findall(r'(\d+) (h|min)', duration))
            if not minutes:
                raise ValueError(f'Tempo ausente em {track}, etapa {n}')
            durations[track].append(minutes)
        stages[track] = [plain(field(fr'<li id="etapa-{n}">.*?<h3>(.*?)</h3>', plan)) for n in range(1, 6)]
        final = field(r'etapa=3[^"#]+#([^"]+)"', plan)
        alternatives[track] = [key for key in PROJECTS if profile in cards[key]['profiles']
                               and key != final and 'Português' in field(r'class="language">(.*?)</span>', cards[key]['html'])]
        suggested = PROJECTS[final]['relacionado']
        alternatives[track].sort(key=lambda key: key != suggested)
    # Reutilize o cabeçalho comum dos guias, sem destacar a aba Temas.
    header = field(r'(<header class="masthead">.*?</header>)',
                   (ROOT / 'temas/agentes-de-ia/index.html').read_text(encoding='utf-8')).replace(' aria-current="location"', '')
    sitemap = (ROOT / 'sitemap.xml').read_text(encoding='utf-8')
    sitemap = re.sub(r'  <url>\n    <loc>[^<]+/projetos/.*?</url>\n', '', sitemap, flags=re.S)
    entries = []
    for key in PROJECTS:
        path, stamp, html, related = project_page(key, cards, header)
        skill = PROJECTS[key]['skill']
        if skill not in range(6):
            raise ValueError(key)
        html = html.replace('id="roteiro" data-track=', f'id="roteiro" data-skill="{skill}" data-track=')
        sequence[key]['skill'] = skill
        sequence[key]['related'] = related
        sequence[key]['following'] = PROJECTS[key]['proximo']
        sequence[key]['track'] = PROJECTS[key]['percurso']
        emit(path + 'index.html', html)
        entries.append(f'  <url>\n    <loc>{SITE}{path}</loc>\n    <lastmod>{stamp}</lastmod>\n  </url>\n')
    graph, compact_source = compile_graph(json.loads((SCRIPTS/'curriculo.json').read_text()), json.loads(json_text), sequence)
    emit('dados/competencias-recursos.json', json.dumps(graph,ensure_ascii=False,indent=2)+'\n')
    rubrics = {p['slug']: [p['entrega'], *p['pronto']['resultado']] for p in PROJECTS.values()}
    emit('dados/criterios.json', json.dumps(rubrics,ensure_ascii=False,indent=2)+'\n')
    emit('curriculo.js', compact_source)
    emit('sequencias.js', '// Gerado por scripts/projetos.py\nwindow.guideSequence = ' +
         json.dumps(sequence, ensure_ascii=False, separators=(',',':')) + ';\nwindow.guideProjects = ' +
         json.dumps(alternatives, separators=(',',':')) + ';\nwindow.guideStages = ' +
         json.dumps(stages, ensure_ascii=False, separators=(',',':')) + ';\nwindow.guideMinutes = ' +
         json.dumps(durations, separators=(',',':')) + ';\n')
    # Reconstrua a sequência a partir das fichas já presentes no catálogo.
    history=json.loads((ROOT/'disponibilidade.js').read_text().split('=',1)[1].strip().rstrip(';'))
    codes=['ok','notice','warning','blocked','reviewed','error']
    keys=list(sequence)
    compact=[[row['utc'],''.join(str(codes.index(row['values'][k])) if row['values'].get(k) in codes else '-' for k in keys)] for row in history]
    def compact_json(data):
        return json.dumps(data,ensure_ascii=False,separators=(',',':'))
    extra={k:{a:v for a,v in item.items() if a not in ('name','projectTitle','slug')} for k,item in sequence.items() if 'slug' in item}
    emit('indice.js','''// Gerado por scripts/projetos.py na ordem das fichas.
(()=>{
    const nodes=[...document.querySelectorAll('#results > li')];
    const codes=%s;
    const projects=%s;
    window.guideStages=%s;
    window.linkHistory=%s.map(([utc,line])=>({utc,values:Object.fromEntries(nodes.map((n,i)=>[n.id,codes[line[i]]]))}));
    window.guideSequence=Object.fromEntries(nodes.map(n=>{
        const name=n.querySelector('h2').textContent.trim();
        const project=n.querySelector('.project-page');
        const data=project?{...projects[n.id],slug:project.getAttribute('href').split('/')[1],
            projectTitle:n.querySelector('.project-name').textContent.trim()}:
            {next:n.querySelector('.study-next a[href^="#"]').hash.slice(1)};
        return [n.id,{name,...data}];
    }));
})();
'''%(compact_json(codes),compact_json(extra),compact_json(stages),compact_json(compact)))
    cases=json.loads((ROOT/'casos.js').read_text().split('=',1)[1].strip().rstrip(';'))
    records=[]
    for i,(name,skill,slug,title,context,a,b,correct,risk,why,project,pre) in enumerate(cases):
        path='competencias/'+slug+'/'
        url=SITE+path
        stamp='2026-12-20'
        prereq=('Comece diretamente pelo caso.' if pre is None else
            f'Antes, pratique <a href="../{cases[pre][2]}/">{cases[pre][0]}</a>.')
        objective=f'Aprenda a {title[0].lower()+title[1:]}. {why}'
        graph={'@context':'https://schema.org','@graph':[{'@id':url+'#pagina','url':url,
            '@type':['WebPage','LearningResource'],'name':name,'description':objective,'teaches':name,
            'dateModified':stamp,'inLanguage':'pt-BR','isAccessibleForFree':True,
            'isPartOf':{'@id':SITE+'#website'},'relatedLink':[SITE+'praticar.html#caso-'+str(i),SITE+'projetos/'+project+'/']}]}
        records.append(dict(competencia=name,objetivo=objective,url=url,projeto=project,pre_requisito=cases[pre][0] if pre is not None else None))
        html=f'''<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{name} · Universal AI</title><meta name="description" content="{escape(objective)}">
<link rel="canonical" href="{url}"><meta property="og:url" content="{url}">
<meta property="og:title" content="{name} · Universal AI"><meta property="og:description" content="{escape(objective)}">
<meta property="og:image" content="{SITE}assets/capa-guia.png">
<link rel="stylesheet" href="../../theme.css?v={version('theme.css')}"><link rel="stylesheet" href="../../guia.css?v={version('guia.css')}">
<script src="../../theme.js?v={version('theme.js')}"></script>
<script type="application/ld+json">{json.dumps(graph,ensure_ascii=False)}</script></head>
<body>{header}<main class="shell space-title"><p class="kicker">Competência {i+1:02} · Universal AI</p>
<h1>{name}</h1><p>{escape(objective)}</p><p>{prereq}</p>
<h2>{title}</h2><p>Exemplo simulado · {escape(context)}</p>
<p><a href="../../praticar.html#caso-{i}">Tomar uma decisão →</a></p>
<details class="worksheet"><summary>Como avaliar a decisão?</summary><div><p>{escape([a,b][correct])}. {escape(why)}</p><p>Risco da outra opção · {escape(risk)}</p></div></details>
<h2>Como demonstrar esta competência?</h2><p>Registre uma decisão, explique o critério e compare o resultado com uma alternativa. Inclua uma limitação e evidências que outra pessoa possa conferir.</p>
<nav class="destinos"><a href="../../projetos/{project}/">Projeto relacionado →</a><a href="../../aprendizado.html#competencias-ia">Ver mapa →</a><a href="../{cases[(i+1)%12][2]}/">Próxima competência →</a></nav>
<p>Revisão · <time data-revision datetime="{stamp}">20/12/2026</time></p></main></body></html>
'''
        emit(path+'index.html',html)
        if url not in sitemap:
            sitemap=sitemap.replace('</urlset>',f'  <url>\n    <loc>{url}</loc>\n    <lastmod>{stamp}</lastmod>\n  </url>\n</urlset>')
    emit('dados/competencias-v1.json',json.dumps(records,indent=2,ensure_ascii=False)+'\n')
    sitemap=sitemap.replace('</urlset>', ''.join(entries) + '</urlset>')
    for file in ROOT.rglob('*.html'):
        if file.name not in ('index.html', 'catalogo.html') or 'projetos' in file.parts:
            continue
        emit(file, re.sub(r'([\w-]+\.(?:js|css))\?v=[0-9a-f]+', lambda m: m[1] + '?v=' + version(m[1]),
                          file.read_text(encoding='utf-8')))
    # As três entradas partilham os controles e os fragmentos históricos do guia.
    home=(ROOT/'index.html').read_text(encoding='utf-8')
    for name, title, desc, nav in [
        ('aprendizado','Meu aprendizado','Organize sua semana, reveja desafios e acompanhe as competências que você praticou.','Meu aprendizado'),
        ('praticar','Praticar com IA','Resolva 77 desafios interativos e escolha entre 26 projetos para aplicar o que aprendeu.','Praticar'),
        ('portfolio','Portfólio de projetos','Registre suas decisões, compare versões e apresente as evidências dos seus projetos de inteligência artificial.','Portfólio')]:
        filename=name+'.html'
        url=SITE+filename
        text=home.replace('Como aprender IA com cursos e projetos práticos | Universal AI',title+' | Universal AI')
        text=re.sub(r'    <template id="study-tools">\n(.*?)    </template>\n    <script src="entrada.js\?v=[a-f0-9]+" defer></script>\n',r'\1',text,flags=re.S)
        text=text.replace('Guia de estudos em IA: quatro percursos',title)
        text=text.replace(field(r'<meta name="description" content="([^"]+)"',home),desc)
        text=text.replace('href="'+SITE+'"','href="'+url+'"').replace('property="og:url" content="'+SITE+'"','property="og:url" content="'+url+'"')
        start=text.index('"@type": "CollectionPage"')
        text=text[:start]+text[start:].replace(SITE+'#pagina',url+'#pagina',1).replace('"url": "'+SITE+'"','"url": "'+url+'"',1)
        text=text.replace('</head>', '<noscript><style>body[data-space] .study-guide > :not([hidden]) {display:block}</style></noscript></head>')
        text=text.replace('<body>',f'<body data-space="{name}" data-view="{name}">')
        text=text.replace('aria-current="page">Início','>Início').replace(f'>{nav}</a>',f' aria-current="page">{nav}</a>',1)
        text=text.replace('                    <h1>Aprenda IA<br>na prática<span>.</span></h1>','')
        text=text.replace('<header class="hero">',f'<header class="shell space-title"><p class="kicker">Universal AI · Área de estudo</p><h1>{title}</h1><p>{desc}</p></header>\n        <header class="hero">')
        # O diretório acadêmico só existe na página de referência.
        text=text[:text.index('<h2 class="directory-heading">Orientações')] + text[text.index('        </div>\n    </main>'):]
        text=text.replace('<header class="shell space-title">','<header class="shell space-title"><nav aria-label="Caminho"><a href="./">Início</a> / '+nav+'</nav>')
        if name in ('aprendizado','praticar'):
            links=[('Hoje','#hoje'),('Revisões','aprendizado.html#memoria25'),('Evolução','#passaporte'),('Transferir dados','#backup')] if name=='aprendizado' else [('Missões','#missoes'),('Simulações','#simulacoes'),('Desafios','aprendizado.html#dominio29'),('Registrar prática','portfolio.html#collection')]
            shortcuts='<nav class="routes30" aria-label="Ações desta página">'+''.join(f'<a href="{href}">{label}</a>' for label,href in links)+'</nav>'
            for target in ('memoria25','dominio29'):
                shortcuts=shortcuts.replace('href="aprendizado.html#'+target+'"','href="aprendizado.html#hoje" data-panel="'+target+'"')
            text=text.replace('</header>\n        <header class="hero">','</header>'+shortcuts+'\n        <header class="hero">')
        if name=='praticar':
            for start, stop, label in [
                ('<section id="demonstracao"', '<div class="catalog-notes">','Demonstração rápida'),
                ('<section class="studio" id="competencias"', '<section class="studio" id="portfolio"', 'Etapas dos quatro percursos'),
                ('<section class="studio" id="caso"', '        </div>\n    </main>', 'Estudo de caso · cobrança duplicada'),
                ('<div class="lab-grid">\n    <div class="experiment">','<details class="worksheet" id="legendas"', 'Simuladores de alertas e produtividade')]:
                a=text.index(start)
                b=text.index(stop,a)
                text=text[:a]+'<details class="worksheet fold"><summary>'+label+'</summary>'+text[a:b]+'</details>'+text[b:]
        ids=set(re.findall(r'\bid="([^"]+)"',text))
        text=re.sub(r'href="#([^"]+)"',lambda m:m[0] if m[1] in ids else 'href="./#'+m[1]+'"',text)
        # A primeira pintura dos painéis dinâmicos deve usar a seção já
        # expandida. A navegação e o HTML sem scripts continuam disponíveis.
        text=text.replace('</head>', """<script>
        if(location.hash||location.pathname.endsWith('aprendizado.html')){
            const guide=document.documentElement;
            guide.classList.add('preparing-study');
            const ready=()=>guide.classList.remove('preparing-study');
            window.addEventListener('DOMContentLoaded',ready,{once:true});
            window.addEventListener('load',ready,{once:true});
        }
        </script></head>""")
        # Cada área recebe apenas os módulos que usa. Os IDs de destino
        # continuam no HTML para redirecionar links antigos entre áreas.
        exclude={'aprendizado':('foco','laboratorio','vitrine'),'praticar':('jornada',),'portfolio':('jornada','foco')}[name]
        for module in exclude:
            text=re.sub(r'    <script src="'+module+r'\.js\?v=[a-f0-9]+" defer></script>\n','',text)
        if name in ('aprendizado','portfolio'):
            text=text.replace('</head>','<meta name="robots" content="noindex,follow"></head>')
        if name == 'aprendizado':
            text=re.sub(r'<script src="(comecar.js[?]v=[a-f0-9]+)" defer></script>',r"""<script>
document.addEventListener('DOMContentLoaded',()=>{
 const guide=document.getElementById('por-onde-comecar');
 guide.hidden=false;
 const load=()=>{if(guide.open)import('./\1').catch(()=>{guide.open=false;});};
 guide.addEventListener('toggle',load);load();
});
</script>""",text)
            text=re.sub(r'<!--.*?-->', '', text, flags=re.S)
        if name in ('aprendizado','praticar'):
            text = re.sub(r' *<link rel="preload" href="assets/inter.woff2"[^>]+>', '', text)
            text = re.sub(r'(?m)^ +(?=<)', '', text)
        emit(filename,text)
        if 'content="noindex,follow"' in text:
            sitemap=re.sub(r'  <url>\n    <loc>'+re.escape(url)+r'</loc>.*?</url>\n','',sitemap,flags=re.S)
    emit('sitemap.xml',sitemap)
    print(f'{len(cards)} projetos e {len(sequence)} fichas conferidos.')


if __name__ == '__main__':
    main()
