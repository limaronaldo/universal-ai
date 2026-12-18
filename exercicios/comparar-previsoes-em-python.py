"""Chamadas diárias fictícias. As previsões foram fixadas antes do teste."""
from statistics import mean
corte = '2026-01-01'
ontem = 90
erros = []
for dia, real, modelo in [('2026-01-02', 100, 105), ('2026-01-03', 120, 110)]:
    if dia > corte:
        erros.append((abs(real - ontem), abs(real - modelo)))
        print(dia, 'erros absolutos de persistência e modelo', erros[-1])
    ontem = real
if erros:
    print('MAE de persistência e modelo', [mean(coluna) for coluna in zip(*erros)])
else:
    print('Escolha um corte anterior ao último dia.')
