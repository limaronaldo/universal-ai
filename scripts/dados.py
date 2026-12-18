"""Exportação estática das fichas públicas do catálogo."""
import csv
import io
import json
import re
from html import unescape


def exportar(html, site):
    fichas = []
    def texto(valor):
        return unescape(re.sub('<[^>]+>', '', valor)).strip()

    for chave, atributos, perfis, corpo in re.findall(
            r'<li id="([^"]+)" ([^>]*?)data-percursos="([^"]+)"[^>]*>(.*?)</li>', html, re.S):
        titulo = re.search(r'<h2><a href="([^"]+)"[^>]*>(.*?)</a>', corpo, re.S)
        def campo(classe):
            return texto(re.search(fr'class="{classe}">(.*?)</', corpo, re.S)[1])
        fichas.append(dict(
            id=chave, titulo=texto(titulo[2]), instituicao=campo('institution'),
            idiomas=campo('language').split(', '), nivel=campo('level'), acesso=campo('access'),
            edicao='encerrada' if 'data-edition="encerrada"' in atributos else 'sem encerramento registrado',
            percursos=perfis.split(), fonte=unescape(titulo[1]),
            ficha=site + 'catalogo.html#' + chave,
            consulta=re.search(r'class="reference">.*?<time datetime="([^"]+)"', corpo, re.S)[1]))
    if len(fichas) != html.count('class="study-next"') or len({r['id'] for r in fichas}) != len(fichas):
        raise ValueError('Fichas ausentes ou repetidas na exportação')
    saida = io.StringIO()
    writer = csv.DictWriter(saida, fieldnames=list(fichas[0]), lineterminator='\n')
    writer.writeheader()
    for ficha in fichas:
        linha = {k: '|'.join(v) if isinstance(v, list) else v for k, v in ficha.items()}
        if any(v.lstrip().startswith(('=', '+', '-', '@')) for v in linha.values()):
            raise ValueError(f"Confira o conteúdo da linha {ficha['id']} antes de abrir em planilha")
        writer.writerow(linha)
    return saida.getvalue(), json.dumps(fichas, ensure_ascii=False, indent=2) + '\n'
