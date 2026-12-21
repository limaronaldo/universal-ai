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
    signals={}
    review={}
    previous=next((r.get('signals',{}) for r in reversed(history) if r['utc']!=second['utc']),{})
    for item in json.loads(Path('dados/catalogo.json').read_text()):
        url=urldefrag(item['fonte'])[0]
        if url in states:
            values[item['id']]=states[url]
            signature=first['tentativas'][url][-1].get('titulo_id')
            if signature and states[url]=='ok':
                titles[item['id']]=signature
            k=item['id']
            sample=first['tentativas'][url][-1].get('editorial')
            if sample is not None and states[url]=='ok':
                signals[k]=sample
                old=previous.get(k,{})
                alerts=[]
                if old.get('cabecalho') and old['cabecalho']!=sample.get('cabecalho'): alerts.append('título principal ou conteúdo')
                if sample.get('situacao'): alerts.append('oferta ou inscrições')
                if sample.get('acesso')=='pagamento' or (old.get('acesso') and old['acesso']!=sample.get('acesso')):
                    alerts.append('gratuidade')
                if old.get('edicao') and old['edicao']!=sample.get('edicao'): alerts.append('semestre ou edição')
                if old.get('tipo')=='disciplina' and sample.get('tipo')!='disciplina': alerts.append('material da disciplina')
                if alerts: review[k]=alerts
        alternate=urldefrag(item.get('alternativa') or '')[0]
        if alternate in states:
            alternatives[item['id']]=states[alternate]
    stamp=second['utc']
    return ([r for r in history if r['utc']!=stamp]+[dict(utc=stamp,values=values,titles=titles,alternatives=alternatives,signals=signals,review=review)])[-12:]


if __name__=='__main__':
    first,second,out=map(Path,sys.argv[1:])
    baseline=Path('disponibilidade.js')
    history=json.loads(baseline.read_text().split('=',1)[1].strip().rstrip(';')) if baseline.exists() else []
    result=combine(history,json.loads(first.read_text()),json.loads(second.read_text()))
    out.write_text('window.linkHistory='+json.dumps(result,ensure_ascii=False,separators=(',',':'))+';\n')
    for key,alerts in result[-1]['review'].items():
        print('Revisão manual',key,', '.join(alerts),'alternativa',result[-1]['alternatives'].get(key,'sem leitura'))
    print('Fichas com histórico na rodada:',len(result[-1]['values']))
