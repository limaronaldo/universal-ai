"""Validação e geração do grafo editorial de aprendizagem."""
import json
import re


def compile_graph(source, cards, sequence):
    groups, paths = source['groups'], source['paths']
    ids = list(sequence)
    nodes = {}
    if len(paths) != 16 or len(ids) != 219:
        raise ValueError('Revise a cobertura dos objetivos e recursos')
    for g in groups:
        if not g['outcome'] or not g['ids'] or len(set(g['practices'])) < 2 or g['practice'] != g['practices'][0]:
            raise ValueError(g['name'])
        if not {g['skill'], g['secondary']} <= set(range(6)) or g['skill'] == g['secondary']:
            raise ValueError(g['name'])
        for key in g['ids']:
            if key in nodes or key not in sequence:
                raise ValueError(key)
            nodes[key] = g
    if set(nodes) != set(ids):
        raise ValueError('Recurso sem classificação')
    for p in paths:
        if not sequence.get(p['project'], {}).get('slug') or not p['deliver'] or len(set(p['resources'])) != len(p['resources']):
            raise ValueError(p['name'])
        for key in p['resources']:
            if key not in nodes:
                raise ValueError(key)
    graph = []
    for c in cards:
        key = c['id']
        g = nodes[key]
        related = [i for i in g['ids'] if i != key]
        graph.append(dict(id=key, competency=g['skill'], secondary=g['secondary'], topic=g['name'],
                          outcome=g['outcome'], level=c['nivel'], prerequisites=c['requisitos'] or 'Sem requisito informado',
                          related=related[:3], practice=g['practice'], practices=g['practices'], project=sequence[key].get('slug')))
    compact = dict(groups=[dict(g,ids=[ids.index(i) for i in g['ids']]) for g in groups], paths=paths)
    return graph, '// Gerado por scripts/projetos.py\nwindow.curriculum=' + json.dumps(compact,ensure_ascii=False,separators=(',',':')) + ';\n'
