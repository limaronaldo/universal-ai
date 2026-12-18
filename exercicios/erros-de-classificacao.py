"""Linhas da matriz: legítima, spam. Colunas: liberar, bloquear."""
custo_falso, custo_perda = 3, 1
for corte in [0.4, 0.7]:
    matriz = [[0, 0], [0, 0]]
    for real, prob in [(0, .2), (0, .6), (1, .5), (1, .9)]:
        matriz[real][int(prob >= corte)] += 1
    print(corte, matriz, 'custo', matriz[0][1]*custo_falso + matriz[1][0]*custo_perda)
