"""Curvas de confiabilidade. Cada linha mostra previsão e frequência de chuva."""
for modelo, previsoes in [('A', [.2, .5, .8]), ('B', [.1, .4, .6])]:
    print(modelo, 'P = previsão, O = observado, X = coincidem. Eixo de 0 a 100%.')
    for p, dias in zip(previsoes, [[1]+[0]*9, [1]*4+[0]*6, [1]*6+[0]*4]):
        observado = sum(dias)/len(dias)
        eixo = ['·'] * 11
        eixo[round(p*10)] = 'P'
        eixo[round(observado*10)] = 'X' if p == observado else 'O'
        print(f'{p:.0%} → {observado:.0%}', 'n =', len(dias), ''.join(eixo))
