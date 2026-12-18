"""Experiência → inscrição, experiência → nota e inscrição → nota."""
from statistics import mean
efeito = 5
dados = [(curso, int(i < n), 50 + 20*int(i < n) + efeito*curso)
         for curso, n in [(0, 2), (1, 8)] for i in range(10)]


def diferenca(grupo):
    return mean(y for c, x, y in grupo if c) - mean(y for c, x, y in grupo if not c)


ajuste = mean(diferenca([r for r in dados if r[1] == x]) for x in (0, 1))
print('Efeito real | associação bruta | ajuste por experiência')
print(efeito, diferenca(dados), ajuste)
