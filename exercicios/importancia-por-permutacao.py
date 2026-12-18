"""Modelo didático: média dos tempos estimados por distância, em minutos."""
from random import Random
from statistics import mean, pstdev
rng = Random(42)
treino = list(range(1, 11))
teste = list(range(11, 21))
for nomes in [('metros', 'km'), ('metros',)]:
    escala = {'metros': 1000, 'km': 1}
    # Ajuste uma reta pela origem por coluna usando só os dados de treino.
    pesos = {k: sum(x*escala[k]*2*x for x in treino) /
             sum((x*escala[k])**2 for x in treino) for k in nomes}
    for alvo in nomes:
        perdas = []
        for _ in range(5):
            mistura = rng.sample(teste, len(teste))
            estimado = [mean(pesos[k]*escala[k]*(y if k == alvo else x) for k in nomes)
                        for x, y in zip(teste, mistura)]
            # A referência sem permutação tem erro zero neste exemplo sem ruído.
            perdas.append(mean(abs(a-2*x) for a, x in zip(estimado, teste)))
        print(nomes, alvo, 'aumento do MAE ± desvio', round(mean(perdas), 2),
              round(pstdev(perdas), 2), '█'*round(mean(perdas)), perdas)
