"""Consolida a leitura semanal com o histórico publicado, com classificação de restrições."""
import json
from pathlib import Path
import sys
from urllib.parse import urldefrag


def combine(history,first,second):
    retry={q['url']:q for q in second['consultas']}
    states={}
    for url,attempts in first['tentativas'].items():
        results=attempts[-1].get('resultado',['warning'])
        state=next((k for k in ['error','warning','reviewed'] if k in results),'ok')
        if attempts[-1].get('conteudo'):
            state='blocked' if 'bloqueio' in attempts[-1]['conteudo'] else 'warning'
        if retry.get(url,{}).get('disponivel'):
            state='ok'
        elif attempts[-1].get('http') in (401,403,429) or retry.get(url,{}).get('http') in ('401','403','429'):
            state='blocked'
        states[url]=state
    values={}
    titles={}
    alternatives={}
    for item in json.loads(Path('dados/catalogo.json').read_text()):
        url=urldefrag(item['fonte'])[0]
        if url in states:
            values[item['id']]=states[url]
            signature=first['tentativas'][url][-1].get('titulo_id')
            if signature and states[url]=='ok':
                titles[item['id']]=signature
        alternate=urldefrag(item.get('alternativa') or '')[0]
        if alternate in states:
            alternatives[item['id']]=states[alternate]
    stamp=second['utc']
    return ([r for r in history if r['utc']!=stamp]+[dict(utc=stamp,values=values,titles=titles,alternatives=alternatives)])[-12:]


if __name__=='__main__':
    first,second,out=map(Path,sys.argv[1:])
    baseline=Path('disponibilidade.js')
    history=json.loads(baseline.read_text().split('=',1)[1].strip().rstrip(';')) if baseline.exists() else []
    result=combine(history,json.loads(first.read_text()),json.loads(second.read_text()))
    out.write_text('window.linkHistory='+json.dumps(result,ensure_ascii=False,separators=(',',':'))+';\n')
    print('Fichas com histórico na rodada:',len(result[-1]['values']))
