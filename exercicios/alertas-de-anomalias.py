"""Dados fictícios de latência em milissegundos. Experimente outros cortes."""
normais = [120] * 95 + [240] * 4 + [350]
falhas = [180, 250, 270] + [400] * 7
for corte in (200, 300):
    falsos = sum(ms > corte for ms in normais)
    detectadas = sum(ms > corte for ms in falhas)
    print(corte, 'ms | falsos positivos', f'{falsos / len(normais):.0%}',
          '| falhas detectadas', detectadas, '| perdidas', len(falhas) - detectadas)
